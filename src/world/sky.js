import * as THREE from 'three';
import tana from './moods/tana.js';
import east from './moods/east.js';
import port from './moods/port.js';
import sava from './moods/sava.js';
import mangrove from './moods/mangrove.js';
import menabe from './moods/menabe.js';
import tsingy from './moods/tsingy.js';
import nosybe from './moods/nosybe.js';
import { lite } from './surface.js';

const TIMES = { ...tana, ...east, ...port, ...sava, ...mangrove, ...menabe, ...tsingy, ...nosybe };

// Deux cartes d'ombre pour un seul soleil : l'une fine et proche, l'autre large et lointaine, rarement redessinée.
// La seconde lumière ne sert qu'à porter sa carte : elle n'éclaire rien.
THREE.ShaderChunk.lights_fragment_begin = THREE.ShaderChunk.lights_fragment_begin.replace(/#if \( NUM_DIR_LIGHTS > 0 \) && defined\( RE_Direct \)[\s\S]*?#pragma unroll_loop_end\s*#endif/, `
#if ( NUM_DIR_LIGHTS > 0 ) && defined( RE_Direct )
  getDirectionalLightInfo( directionalLights[ 0 ], directLight );
  #if defined( USE_SHADOWMAP ) && NUM_DIR_LIGHT_SHADOWS > 0
  if ( receiveShadow ) {
    DirectionalLightShadow sh0 = directionalLightShadows[ 0 ];
    vec3 q0 = abs( vDirectionalShadowCoord[ 0 ].xyz * 2. - 1. );
    float edge = smoothstep( .8, .98, max( q0.x, q0.y ) );
    float lit = edge < 1. ? getShadow( directionalShadowMap[ 0 ], sh0.shadowMapSize, sh0.shadowIntensity, sh0.shadowBias, sh0.shadowRadius, vDirectionalShadowCoord[ 0 ] ) : 1.;
    #if NUM_DIR_LIGHT_SHADOWS > 1
    if ( edge > 0. ) {
      DirectionalLightShadow sh1 = directionalLightShadows[ 1 ];
      lit = mix( lit, getShadow( directionalShadowMap[ 1 ], sh1.shadowMapSize, sh1.shadowIntensity, sh1.shadowBias, sh1.shadowRadius, vDirectionalShadowCoord[ 1 ] ), edge );
    }
    #endif
    directLight.color *= lit;
  }
  #endif
  RE_Direct( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
#endif`);

const ENV = 0.62; // part du ciel dans la lumière indirecte

/** Ciel dégradé, soleil, nuages, brume et lumière principale. */
export class Sky {
  constructor(scene, renderer) {
    this.scene = scene;
    this.renderer = renderer;
    this.pmrem = new THREE.PMREMGenerator(renderer);
    this.u = Object.fromEntries(['uTop', 'uMid', 'uLow', 'uSunC'].map((k) => [k, { value: new THREE.Color() }]));
    Object.assign(this.u, { uSun: { value: new THREE.Vector3() }, uTime: { value: 0 }, uClouds: { value: 0.5 }, uDim: { value: 1 }, uVeil: { value: 0 }, uVeilC: { value: new THREE.Color() }, uStars: { value: 0 }, uEnv: { value: 0 }, uGround: { value: new THREE.Color() } });
    this.dome = new THREE.Mesh(new THREE.SphereGeometry(700, 32, 20), new THREE.ShaderMaterial({
      side: THREE.BackSide, depthWrite: false, depthTest: false, uniforms: this.u,
      vertexShader: 'varying vec3 vD; void main(){ vD=normalize(position); vec4 p=projectionMatrix*mat4(mat3(modelViewMatrix))*vec4(position,1.); gl_Position=p.xyww; }',
      fragmentShader: /* glsl */ `
        varying vec3 vD; uniform vec3 uTop,uMid,uLow,uSunC,uSun,uVeilC,uGround; uniform float uTime,uClouds,uDim,uVeil,uStars,uEnv;
        float h(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5); }
        float n(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y); }
        float puff(vec2 q){ return n(q)*.48+n(q*2.07+3.)*.27+n(q*4.3+7.)*.15+n(q*8.9)*.1; }
        void main(){
          vec3 d=normalize(vD); float under=d.y; d.y=abs(d.y); float y=d.y;
          vec3 c=mix(uLow,uMid,smoothstep(0.,.2,y)); c=mix(c,uTop,smoothstep(.1,.75,y));
          float s=max(dot(d,uSun),0.), low=1.-smoothstep(.1,.5,uSun.y);
          c=mix(c,uLow*1.05,(.25+.35*low)*exp(-y*9.)*(.5+.5*pow(s,2.))); // l'air épais de l'horizon
          c+=uSunC*(pow(s,5.)*(.12+.12*low)+pow(s,40.)*.28);
          if(uEnv<.5) c+=uSunC*(pow(s,900.)*1.4+smoothstep(.99965,.99985,s)*9.*(1.-uStars*.7));
          float cover=0.;
          if(y>.015 && uClouds>.01){ vec2 q=d.xz/(y+.14)*1.35+uTime*.005; float f=puff(q);
            float lo=.64-uClouds*.24; cover=smoothstep(lo,lo+.2,f)*smoothstep(.015,.16,y);
            float lit=clamp(.5+(f-puff(q+uSun.xz*.22))*3.2,0.,1.); float core=smoothstep(lo+.08,lo+.42,f);
            vec3 shade=mix(uMid*.8,uTop,.35)*.86+uLow*.12, sunny=mix(uLow,vec3(1.),.35)*1.08+uSunC*(.14+.5*pow(s,4.));
            c=mix(c,mix(shade,sunny,clamp(lit*(1.-.45*core)+.12,0.,1.)),cover*.86); }
          if(uStars>0.&&uEnv<.5){ vec3 g=d*150.; vec3 id=floor(g); float r=h(id.xy+id.z*17.3); vec3 o=fract(g)-.5; float tw=.65+.35*sin(uTime*(1.+3.*fract(r*91.))+r*80.);
            float st=smoothstep(.985,1.,r)*smoothstep(.42,.0,length(o))*tw*(.4+1.6*fract(r*713.));
            float band=exp(-pow(dot(d,normalize(vec3(.55,.42,-.72))),2.)*14.); float milk=band*(.4+.6*n(d.xz*9.+d.y*7.))*n(d.xy*4.+3.);
            c+=(vec3(.9,.95,1.)*st*1.5+vec3(.5,.58,.8)*milk*.09)*uStars*(1.-cover)*smoothstep(.02,.22,y); }
          c=mix(c,uVeilC+uSunC*pow(s,9.)*.12,uVeil*(1.-.3*smoothstep(.1,.95,y)));
          if(uEnv>.5) c=mix(c,uGround,smoothstep(.06,-.12,under)); // le sol renvoie sa couleur
          gl_FragColor=vec4(c*uDim,1.); }`,
    }));
    this.dome.renderOrder = -10;
    this.dome.frustumCulled = false;
    this.sun = new THREE.DirectionalLight();
    this.sun.castShadow = true;
    this.sun.shadow.bias = -0.0008;
    this.sun.shadow.normalBias = 0.05;
    this.sun.shadow.radius = 1.6;
    this.wide = new THREE.DirectionalLight('#000', 1e-6); // porte la carte d'ombre lointaine
    this.wide.castShadow = true;
    Object.assign(this.wide.shadow, { bias: -0.0012, normalBias: 0.25, radius: 1.3, autoUpdate: false });
    this.hemi = new THREE.HemisphereLight();
    this.scene.add(this.dome, this.sun, this.sun.target, this.wide, this.wide.target, this.hemi);
    this.room = new THREE.Scene(); // ce que voient les reflets : le ciel, et la couleur du sol
    this.room.add(new THREE.Mesh(this.dome.geometry, this.dome.material));
    this.indoor = 1; // part du ciel qui atteint l'endroit (un intérieur en reçoit peu)
    this.scene.fog = new THREE.Fog('#fff', 10, 100);
    this.dim = 1;
    this.wantDim = 1;
    this.set('dawn');
  }

  set(name) {
    const t = this.t = TIMES[name];
    this.mix = null;
    this.u.uTop.value.set(t.top); this.u.uMid.value.set(t.mid); this.u.uLow.value.set(t.low); this.u.uSunC.value.set(t.sun);
    this.dir = new THREE.Vector3(...t.dir).normalize();
    this.u.uSun.value.copy(this.dir);
    this.u.uClouds.value = t.clouds;
    this.u.uVeil.value = t.veil ?? 0;
    this.u.uStars.value = t.stars ?? 0;
    this.sun.color.set(t.light);
    this.hemi.color.set(t.hemi[0]); this.hemi.groundColor.set(t.hemi[1]);
    (this.fogColor ??= new THREE.Color()).set(t.fog); // même objet : la mer s'en sert
    this.scene.fog.near = t.near; this.scene.fog.far = t.far;
    this.dim = this.wantDim = this.lift = this.indoor = 1;
    this.stale = true;
    this.snap = true; // l'étalonnage change d'un coup avec le décor
  }

  /** Passe doucement d'un ciel à un autre. `from` : d'où part le soleil, pour qu'à l'aube il se lève. */
  blend(name, sec = 6, from = null) {
    const a = this.t;
    const b = TIMES[name];
    const C = (k) => [new THREE.Color(a[k]), new THREE.Color(b[k])];
    this.mix = {
      k: 0, sec, a, b, dir: [from ? new THREE.Vector3(...from).normalize() : this.dir.clone(), new THREE.Vector3(...b.dir).normalize()],
      col: [[this.u.uTop.value, C('top')], [this.u.uMid.value, C('mid')], [this.u.uLow.value, C('low')], [this.u.uSunC.value, C('sun')], [this.sun.color, C('light')], [this.fogColor, C('fog')], [this.hemi.color, [new THREE.Color(a.hemi[0]), new THREE.Color(b.hemi[0])]], [this.hemi.groundColor, [new THREE.Color(a.hemi[1]), new THREE.Color(b.hemi[1])]]],
    };
    this.t = { ...a };
  }

  mixing(dt) {
    const m = this.mix;
    m.k = Math.min(1, m.k + dt / m.sec);
    const k = m.k * m.k * (3 - 2 * m.k);
    const l = (x, y) => x + (y - x) * k;
    for (const [out, [a, b]] of m.col) out.lerpColors(a, b, k);
    this.dir.lerpVectors(m.dir[0], m.dir[1], k).normalize();
    this.u.uSun.value.copy(this.dir);
    this.u.uClouds.value = l(m.a.clouds, m.b.clouds);
    this.u.uVeil.value = l(m.a.veil ?? 0, m.b.veil ?? 0);
    this.u.uStars.value = l(m.a.stars ?? 0, m.b.stars ?? 0);
    this.t.veil = this.u.uVeil.value; this.t.stars = this.u.uStars.value;
    this.t.env = l(m.a.env ?? ENV, m.b.env ?? ENV);
    this.t.grade = m.b.grade;
    if (m.k >= 1 || m.k - (m.lit ?? 0) > 0.12) { m.lit = m.k; this.stale = true; }
    this.t.power = l(m.a.power, m.b.power);
    this.t.hemi = [m.b.hemi[0], m.b.hemi[1], l(m.a.hemi[2], m.b.hemi[2])];
    this.scene.fog.near = l(m.a.near, m.b.near);
    this.scene.fog.far = l(m.a.far, m.b.far);
    if (m.k >= 1) { this.t = m.b; this.mix = null; }
  }

  shadows(size, span) {
    const c = this.sun.shadow;
    this.span = span;
    c.mapSize.set(size, size);
    Object.assign(c.camera, { left: -span, right: span, top: span, bottom: -span, near: 1, far: 90 });
    c.camera.updateProjectionMatrix();
    const w = this.wide.shadow;
    const far = this.far = Math.max(70, span * 3.4);
    w.mapSize.set(size, size);
    Object.assign(w.camera, { left: -far, right: far, top: far, bottom: -far, near: 1, far: 420 });
    w.camera.updateProjectionMatrix();
    for (const q of [c, w]) { q.map?.depthTexture?.dispose(); q.map?.dispose(); q.map = null; }
    this.last = null;
  }

  /** À appeler quand un grand décor a bougé ou changé : l'ombre lointaine se redessine. */
  recast() { this.last = null; }

  /** Capture le ciel pour la lumière indirecte et les reflets. */
  reflect() {
    this.stale = false;
    const { u } = this;
    const dim = u.uDim.value;
    u.uEnv.value = 1; u.uDim.value = 1;
    u.uGround.value.copy(this.hemi.groundColor).lerp(this.fogColor, 0.25).multiplyScalar(0.42);
    const old = this.env;
    this.env = this.pmrem.fromScene(this.room, 0, 1, 900, { size: 64 });
    u.uEnv.value = 0; u.uDim.value = dim;
    this.scene.environment = this.env.texture;
    old?.dispose();
  }

  update(dt, focus) {
    this.dim += (this.wantDim - this.dim) * Math.min(1, dt * 1.6);
    if (this.mix) this.mixing(dt);
    const d = this.dim;
    this.u.uTime.value += dt;
    this.u.uDim.value = d;
    this.u.uVeilC.value.copy(this.fogColor);
    this.sun.intensity = this.t.power * d;
    this.hemi.intensity = this.t.hemi[2] * (this.lift ?? 1) * (0.35 + d * 0.65) * (lite.on ? 1.55 : 1);
    this.scene.environmentIntensity = (this.t.env ?? ENV) * this.indoor * (0.3 + d * 0.7);
    if (this.stale && !lite.on) this.reflect();
    if (lite.on) this.scene.environment = null;
    this.scene.fog.color.copy(this.fogColor).multiplyScalar(d);
    // l'ombre suit le joueur, calée sur sa grille pour ne pas scintiller
    const g = (this.span * 2) / this.sun.shadow.mapSize.x * 8;
    const x = Math.round(focus.x / g) * g;
    const z = Math.round(focus.z / g) * g;
    this.sun.target.position.set(x, focus.y, z);
    this.sun.position.copy(this.dir).multiplyScalar(45).add(this.sun.target.position);
    const L = this.last;
    if (!L || Math.hypot(L.x - focus.x, L.z - focus.z) > this.far * 0.16 || L.dir.angleTo(this.dir) > 0.02) {
      this.last = { x: focus.x, z: focus.z, dir: this.dir.clone() };
      this.wide.target.position.set(focus.x, focus.y, focus.z);
      this.wide.position.copy(this.dir).multiplyScalar(210).add(this.wide.target.position);
      this.wide.shadow.needsUpdate = true;
    }
  }
}
