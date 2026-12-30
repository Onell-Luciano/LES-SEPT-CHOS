// Le rendu final : occlusion, rayons, halo discret, étalonnage. Une seule chaîne, dosée selon la machine.
import * as THREE from 'three';
import { FullScreenQuad } from 'three/addons/postprocessing/Pass.js';

const VERT = 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=vec4(position.xy,0.,1.); }';
const DEPTH = /* glsl */ `
  uniform highp sampler2D tDepth; uniform mat4 uProj,uInv; uniform vec2 uPix;
  vec2 snap(vec2 uv){ return (floor(uv/uPix+.25)+.5)*uPix; } // toujours au centre d'un pixel, sinon les plans se strient
  float viewZ(vec2 uv){ float d=textureLod(tDepth,snap(uv),0.).r*2.-1.; return uProj[3][2]/(d+uProj[2][2]); } // distance positive
  vec3 viewPos(vec2 uv){ uv=snap(uv); float z=viewZ(uv); vec4 p=uInv*vec4(uv*2.-1.,0.,1.); vec3 r=p.xyz/p.w; return r*(z/-r.z); }`;
const mat = (frag, uniforms, defines = {}) => new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: `varying vec2 vUv;\n${frag}`, uniforms, defines, depthTest: false, depthWrite: false });
const V1 = (v = 0) => ({ value: v });

/** Étalonnage neutre ; chaque ciel peut en changer une partie (voir world/moods). */
export const GRADE = { expo: 1, sat: 1, contrast: 1, lo: '#ffffff', hi: '#ffffff', vig: 0.22, haze: 0.5, rays: 0, bloom: 0.35, ao: 1 };

export class Look {
  constructor(renderer) {
    this.r = renderer;
    renderer.toneMapping = THREE.NoToneMapping; // la courbe est appliquée une seule fois, à la fin
    this.size = new THREE.Vector2();
    this.quad = new FullScreenQuad();
    this.grade = {};
    for (const [k, v] of Object.entries(GRADE)) this.grade[k] = typeof v === 'string' ? new THREE.Color(v) : v;
    this.lens = { uProj: V1(), uInv: V1(), tDepth: V1(), uPix: { value: new THREE.Vector2(1, 1) } };
    this.aoMat = mat(/* glsl */ `${DEPTH}
      uniform float uAspect;
      void main(){
        vec2 uTexel=uPix; float z0=viewZ(vUv); if(z0>70.){ gl_FragColor=vec4(1.); return; }
        vec3 p=viewPos(vUv);
        vec3 a=viewPos(vUv+vec2(uTexel.x,0.))-p, b=p-viewPos(vUv-vec2(uTexel.x,0.)), c=viewPos(vUv+vec2(0.,uTexel.y))-p, d=p-viewPos(vUv-vec2(0.,uTexel.y));
        vec3 n=normalize(cross(abs(a.z)<abs(b.z)?a:b,abs(c.z)<abs(d.z)?c:d));
        float ph=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))*6.2832;
        float near=0., wide=0.;
        for(int i=0;i<TAPS;i++){ // deux échelles : le contact, puis le creux
          float k=(float(i)+.5)/float(TAPS), t=ph+float(i)*2.39996; bool big=(i&1)==1;
          float R=big?.85:.2; vec2 o=vec2(cos(t),sin(t))*sqrt(k)*R*uProj[1][1]*.5/z0; o=min(abs(o),vec2(.12))*sign(o); o.x/=uAspect;
          vec3 v=viewPos(vUv+o)-p; float l=length(v)+1e-4;
          float h=max(0.,dot(v,n)/l-.09)*smoothstep(R*2.2,R*.6,l);
          if(big) wide+=h; else near+=h; }
        float ao=1.-clamp(near*2.6/float(TAPS)+wide*2.3/float(TAPS),0.,.88);
        gl_FragColor=vec4(mix(ao,1.,smoothstep(38.,70.,z0)),0.,0.,1.); }`, { ...this.lens, uAspect: V1(1) }, { TAPS: 12 });
    this.blurMat = mat(/* glsl */ `${DEPTH}
      uniform sampler2D tAO; uniform vec2 uStep;
      void main(){ float z=viewZ(vUv), s=0., w=0.;
        for(int i=-2;i<=2;i++){ vec2 u=vUv+uStep*float(i); float k=exp(-float(i*i)*.22)*step(abs(viewZ(u)-z),.04*z+.05)+1e-4; s+=texture2D(tAO,u).r*k; w+=k; }
        gl_FragColor=vec4(s/w,0.,0.,1.); }`, { ...this.lens, tAO: V1(), uStep: { value: new THREE.Vector2() } });
    // ciel visible autour du soleil, étiré vers le spectateur
    this.maskMat = mat('uniform highp sampler2D tDepth; uniform sampler2D tMap; void main(){ vec3 c=min(texture2D(tMap,vUv).rgb,vec3(1.6)); gl_FragColor=vec4(c*step(.99999,texture2D(tDepth,vUv).r),1.); }', { tDepth: this.lens.tDepth, tMap: V1() });
    this.rayMat = mat(/* glsl */ `uniform sampler2D tMap; uniform vec2 uSunAt; uniform float uAspect;
      void main(){ vec2 d=(uSunAt-vUv); float far=length(d*vec2(uAspect,1.)); d*=min(1.,.6/max(far,.001))/20.; vec2 u=vUv; float j=fract(52.98*fract(dot(gl_FragCoord.xy,vec2(.0671,.00584)))); u+=d*j;
        vec3 s=vec3(0.); float w=1.; for(int i=0;i<20;i++){ s+=textureLod(tMap,u,0.).rgb*w; u+=d; w*=.94; } gl_FragColor=vec4(s/12.*smoothstep(1.35,.05,far),1.); }`, { tMap: V1(), uSunAt: { value: new THREE.Vector2() }, uAspect: V1(1) });
    this.downMat = mat(/* glsl */ `uniform sampler2D tMap; uniform vec2 uTexel; uniform float uFirst;
      void main(){ vec4 s=vec4(0.); for(int i=0;i<4;i++){ vec2 o=vec2(i&1,i>>1)*2.-1.; vec3 c=texture2D(tMap,vUv+o*uTexel).rgb; float l=max(c.r,max(c.g,c.b));
        if(uFirst>.5) c*=smoothstep(1.,2.4,l)/(1.+l*.25); s+=vec4(c,1.); } gl_FragColor=vec4(s.rgb*.25,1.); }`, { tMap: V1(), uTexel: { value: new THREE.Vector2() }, uFirst: V1() });
    this.upMat = mat('uniform sampler2D tMap,tAdd; uniform vec2 uTexel; void main(){ vec3 s=vec3(0.); for(int i=0;i<4;i++){ vec2 o=vec2(i&1,i>>1)*2.-1.; s+=texture2D(tMap,vUv+o*uTexel).rgb; } gl_FragColor=vec4(s*.25*.85+texture2D(tAdd,vUv).rgb,1.); }', { tMap: V1(), tAdd: V1(), uTexel: { value: new THREE.Vector2() } });
    this.u = { ...this.lens, tMap: V1(), tAO: V1(), tBloom: V1(), tRays: V1(), uAO: V1(), uBloom: V1(), uRays: V1(), uHaze: V1(), uFog: { value: new THREE.Vector2() }, uSunV: { value: new THREE.Vector3() }, uSunC: { value: new THREE.Color() }, uSat: V1(1), uContrast: V1(1), uLo: { value: new THREE.Color() }, uHi: { value: new THREE.Color() }, uVig: V1(), uSeed: V1(), toneMappingExposure: V1(1) };
    this.outMat = mat(/* glsl */ `
      ${DEPTH}
      uniform sampler2D tMap,tAO,tBloom,tRays; uniform float uAO,uBloom,uRays,uHaze,uSat,uContrast,uVig,uSeed; uniform vec2 uFog; uniform vec3 uSunV,uSunC,uLo,uHi;
      #include <tonemapping_pars_fragment>
      void main(){
        vec3 c=texture2D(tMap,vUv).rgb; vec4 q=uInv*vec4(vUv*2.-1.,0.,1.); vec3 dir=normalize(q.xyz/q.w); float raw=texture2D(tDepth,vUv).r;
        float z=viewZ(vUv); float air=raw>.99999?0.:smoothstep(uFog.x,uFog.y,z);
        #ifdef AO
          float ao=mix(1.,texture2D(tAO,vUv).r,uAO*(1.-air)); float lum=dot(c,vec3(.3,.6,.1));
          c*=mix(ao,1.,.45*smoothstep(.5,2.2,lum))*mix(vec3(1.),vec3(1.06,.99,.95),(1.-ao)*.6); // une ombre de contact garde un peu de chaleur
        #endif
        // l'air s'éclaire du côté du soleil
        float s=max(dot(dir,uSunV),0.); c+=uSunC*uHaze*air*(.1*pow(s,2.)+.3*pow(s,10.));
        #ifdef GLOW
          c+=texture2D(tBloom,vUv).rgb*uBloom;
          c+=texture2D(tRays,vUv).rgb*uSunC*uRays;
        #endif
        vec2 v=(vUv-.5)*vec2(1.05,.95); c*=1.-uVig*smoothstep(.12,.62,dot(v,v)*1.6);
        c=sRGBTransferOETF(vec4(mix(AgXToneMapping(c),NeutralToneMapping(c*.72),.5),1.)).rgb; // la suite se règle à l'œil, en valeurs d'écran
        float l=dot(c,vec3(.2126,.7152,.0722));
        c=max(mix(vec3(l),c,uSat*1.14),0.); c=mix(c,c*c*(3.-2.*c),.5*uContrast);
        c*=mix(vec3(1.),mix(uLo,uHi,smoothstep(.02,.5,l)),.4);
        gl_FragColor=vec4(clamp(c,0.,1.),1.);
        gl_FragColor.rgb+=(fract(sin(dot(gl_FragCoord.xy+uSeed,vec2(12.9898,78.233)))*43758.5)-.5)/210.; }`, this.u);
    this.outMat.toneMapped = false;
    this.after = mat('uniform sampler2D tMap,tOld; uniform float uKeep; void main(){ gl_FragColor=mix(texture2D(tMap,vUv),texture2D(tOld,vUv),uKeep); }', { tMap: V1(), tOld: V1(), uKeep: V1(0.45) });
  }

  /** level : { msaa, ao, taps, glow } ; blur : flou de mouvement ; effects : 0..1. */
  set(level, { blur = false, effects = 1, bright = 1 } = {}) {
    Object.assign(this, { level, blur, effects, bright });
    this.aoMat.defines.TAPS = level.taps; this.aoMat.needsUpdate = true;
    this.glow = level.glow && effects > 0;
    this.outMat.defines = { ...(level.ao ? { AO: 1 } : {}), ...(this.glow ? { GLOW: 1 } : {}) };
    this.outMat.needsUpdate = true;
    this.resize();
  }

  resize() {
    if (!this.level) return;
    const { x, y } = this.r.getDrawingBufferSize(this.size);
    if (x === this.w && y === this.h && this.made === this.level && this.was === this.blur) return;
    Object.assign(this, { w: x, h: y, made: this.level, was: this.blur });
    this.free();
    const rt = (w, h, o) => new THREE.WebGLRenderTarget(Math.max(1, w | 0), Math.max(1, h | 0), { depthBuffer: false, type: THREE.HalfFloatType, ...o });
    this.main = rt(x, y, { depthBuffer: true, samples: this.level.msaa, format: THREE.RGBFormat, type: THREE.UnsignedInt101111Type });
    this.main.depthTexture = new THREE.DepthTexture(x, y, THREE.UnsignedIntType);
    this.main.depthTexture.minFilter = this.main.depthTexture.magFilter = THREE.NearestFilter;
    this.targets = [this.main];
    const more = (...a) => { const t = rt(...a); this.targets.push(t); return t; };
    const k = this.level.taps > 8 ? 2 : 3;
    if (this.level.ao) this.ao = [0, 1].map(() => more(x / k, y / k, { type: THREE.UnsignedByteType, format: THREE.RedFormat }));
    if (this.glow) { this.mips = [2, 4, 8, 16, 32].map((k) => more(x / k, y / k)); this.ups = [2, 4, 8, 16].map((k) => more(x / k, y / k)); this.rays = [0, 1].map(() => more(x / 4, y / 4)); }
    if (this.blur) this.olds = [0, 1, 2].map(() => more(x, y, { type: THREE.UnsignedByteType }));
    this.lens.uPix.value.set(1 / x, 1 / y);
  }

  free() { this.targets?.forEach((t) => { t.depthTexture?.dispose(); t.dispose(); }); this.targets = null; }

  pass(m, target) { this.quad.material = m; this.r.setRenderTarget(target); this.quad.render(this.r); }

  /** Glisse vers l'étalonnage du ciel courant. */
  aim(g, dt) {
    const k = 1 - Math.exp(-dt * 2.2);
    for (const [key, base] of Object.entries(GRADE)) {
      const v = g?.[key] ?? base;
      if (typeof base === 'string') this.grade[key].lerp((this.tmp ??= new THREE.Color()).set(v), k); else this.grade[key] += (v - this.grade[key]) * k;
    }
  }

  render(scene, camera, sky) {
    const { r, u, grade: G, lens } = this;
    const sun = (this.sv ??= new THREE.Vector3()).copy(sky.dir).transformDirection(camera.matrixWorldInverse);
    r.setRenderTarget(this.main);
    r.render(scene, camera);
    lens.tDepth.value = this.main.depthTexture; lens.uProj.value = camera.projectionMatrix; lens.uInv.value = camera.projectionMatrixInverse;
    const asp = this.w / this.h;
    if (this.level.ao) {
      this.aoMat.uniforms.uAspect.value = asp;
      this.pass(this.aoMat, this.ao[0]);
      const b = this.blurMat.uniforms;
      b.tAO.value = this.ao[0].texture; b.uStep.value.set(2 / this.w, 0); this.pass(this.blurMat, this.ao[1]);
      b.tAO.value = this.ao[1].texture; b.uStep.value.set(0, 2 / this.h); this.pass(this.blurMat, this.ao[0]);
      u.tAO.value = this.ao[0].texture;
    }
    u.uRays.value = 0;
    if (this.glow) {
      const d = this.downMat.uniforms;
      let src = this.main;
      this.mips.forEach((m, i) => { d.tMap.value = src.texture; d.uTexel.value.set(0.5 / m.width, 0.5 / m.height); d.uFirst.value = i ? 0 : 1; this.pass(this.downMat, m); src = m; });
      const q = this.upMat.uniforms;
      for (let i = 3; i >= 0; i--) { q.tMap.value = src.texture; q.tAdd.value = this.mips[i].texture; q.uTexel.value.set(0.7 / src.width, 0.7 / src.height); this.pass(this.upMat, this.ups[i]); src = this.ups[i]; }
      u.tBloom.value = src.texture;
      if (G.rays > 0.01 && sun.z < -0.05) {
        const p = (this.sp ??= new THREE.Vector3()).copy(sun).applyMatrix4(camera.projectionMatrix);
        const edge = Math.max(Math.abs(p.x), Math.abs(p.y));
        if (edge < 2.4) {
          this.maskMat.uniforms.tMap.value = this.main.texture; this.pass(this.maskMat, this.rays[0]);
          const y = this.rayMat.uniforms; y.tMap.value = this.rays[0].texture; y.uSunAt.value.set(p.x * 0.5 + 0.5, p.y * 0.5 + 0.5); y.uAspect.value = asp;
          this.pass(this.rayMat, this.rays[1]);
          u.tRays.value = this.rays[1].texture; u.uRays.value = G.rays * this.effects * (1 - THREE.MathUtils.smoothstep(edge, 1.3, 2.4));
        }
      }
    }
    u.tMap.value = this.main.texture;
    u.uAO.value = G.ao; u.uBloom.value = G.bloom * 0.5 * this.effects; u.uHaze.value = G.haze * sky.dim;
    u.uFog.value.set(scene.fog.near, scene.fog.far); u.uSunV.value.copy(sun); u.uSunC.value.copy(sky.u.uSunC.value);
    u.uSat.value = G.sat; u.uContrast.value = G.contrast; u.uLo.value.copy(G.lo); u.uHi.value.copy(G.hi); u.uVig.value = G.vig * Math.min(1, 0.4 + this.effects);
    u.toneMappingExposure.value = 1.5 * G.expo * this.bright; u.uSeed.value = (u.uSeed.value + 1.37) % 97;
    if (!this.blur) { this.pass(this.outMat, null); return; }
    this.pass(this.outMat, this.olds[2]);
    const f = this.after.uniforms; f.tMap.value = this.olds[2].texture; f.tOld.value = this.olds[0].texture;
    this.pass(this.after, this.olds[1]); this.olds.splice(0, 2, this.olds[1], this.olds[0]);
    f.tMap.value = f.tOld.value = this.olds[0].texture; this.pass(this.after, null);
  }
}
