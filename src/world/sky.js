import * as THREE from 'three';

const TIMES = {
  dawn: { top: '#4b78a8', mid: '#e9b98a', low: '#ffdfae', sun: '#ffc98a', light: '#ffd3a0', power: 2.5, dir: [-0.8, 0.34, -0.45], hemi: ['#a9c6e6', '#8a6a52', 2.19], fog: '#e8c4a0', near: 40, far: 420, clouds: 0.55 },
  morning: { top: '#3f86c4', mid: '#a9d2e6', low: '#f6e3bd', sun: '#fff0cc', light: '#ffeccb', power: 2.9, dir: [-0.55, 0.62, 0.35], hemi: ['#b8d8f0', '#9a7a5c', 2.36], fog: '#d9dccb', near: 50, far: 480, clouds: 0.5 },
  road: { top: '#4f93c8', mid: '#b6d8e2', low: '#f1e6c4', sun: '#fff3d2', light: '#fff0d4', power: 2.8, dir: [0.4, 0.7, 0.55], hemi: ['#b9d6ea', '#8a7a55', 2.27], fog: '#cfdccf', near: 60, far: 420, clouds: 0.75 },
  forest: { top: '#7fb0a8', mid: '#c9dcae', low: '#eef0c2', sun: '#fff6cf', light: '#fff0c0', power: 2.7, dir: [0.45, 0.8, 0.3], hemi: ['#bfe0c4', '#4a5a34', 2.19], fog: '#a9c4a0', near: 7, far: 92, clouds: 0.3 },
  dusk: { top: '#2b2f63', mid: '#c4607a', low: '#ffb067', sun: '#ff9a4a', light: '#ff9d62', power: 1.9, dir: [-0.75, 0.16, -0.65], hemi: ['#8478b8', '#5a3c48', 1.84], fog: '#b0657a', near: 60, far: 520, clouds: 0.7 },
};

/** Ciel dégradé, soleil, nuages, brume et lumière principale. */
export class Sky {
  constructor(scene) {
    this.scene = scene;
    this.u = Object.fromEntries(['uTop', 'uMid', 'uLow', 'uSunC'].map((k) => [k, { value: new THREE.Color() }]));
    Object.assign(this.u, { uSun: { value: new THREE.Vector3() }, uTime: { value: 0 }, uClouds: { value: 0.5 }, uDim: { value: 1 } });
    this.dome = new THREE.Mesh(new THREE.SphereGeometry(700, 32, 20), new THREE.ShaderMaterial({
      side: THREE.BackSide, depthWrite: false, depthTest: false, uniforms: this.u,
      vertexShader: 'varying vec3 vD; void main(){ vD=normalize(position); vec4 p=projectionMatrix*mat4(mat3(modelViewMatrix))*vec4(position,1.); gl_Position=p.xyww; }',
      fragmentShader: /* glsl */ `
        varying vec3 vD; uniform vec3 uTop,uMid,uLow,uSunC,uSun; uniform float uTime,uClouds,uDim;
        float h(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5); }
        float n(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y); }
        void main(){
          vec3 d=normalize(vD); float y=max(d.y,0.);
          vec3 c=mix(uLow,uMid,smoothstep(0.,.2,y)); c=mix(c,uTop,smoothstep(.12,.75,y));
          float s=max(dot(d,uSun),0.);
          c+=uSunC*(pow(s,6.)*.22+pow(s,60.)*.35+smoothstep(.9988,.9994,s)*1.6);
          if(d.y>.02){ vec2 q=d.xz/(d.y+.16)*1.5+uTime*.006; float f=n(q)*.5+n(q*2.1+3.)*.3+n(q*4.3)*.2;
            float k=smoothstep(.62-uClouds*.22,.86,f)*smoothstep(.02,.2,d.y);
            c=mix(c,mix(uMid,vec3(1.),.45)+uSunC*pow(s,3.)*.35,k*.75); }
          gl_FragColor=vec4(c*uDim,1.); }`,
    }));
    this.dome.renderOrder = -10;
    this.dome.frustumCulled = false;
    this.sun = new THREE.DirectionalLight();
    this.sun.castShadow = true;
    this.sun.shadow.bias = -0.0008;
    this.sun.shadow.normalBias = 0.05;
    this.hemi = new THREE.HemisphereLight();
    this.scene.add(this.dome, this.sun, this.sun.target, this.hemi);
    this.scene.fog = new THREE.Fog('#fff', 10, 100);
    this.dim = 1;
    this.wantDim = 1;
    this.set('dawn');
  }

  set(name) {
    const t = this.t = TIMES[name];
    this.u.uTop.value.set(t.top); this.u.uMid.value.set(t.mid); this.u.uLow.value.set(t.low); this.u.uSunC.value.set(t.sun);
    this.dir = new THREE.Vector3(...t.dir).normalize();
    this.u.uSun.value.copy(this.dir);
    this.u.uClouds.value = t.clouds;
    this.sun.color.set(t.light);
    this.hemi.color.set(t.hemi[0]); this.hemi.groundColor.set(t.hemi[1]);
    this.fogColor = new THREE.Color(t.fog);
    this.scene.fog.near = t.near; this.scene.fog.far = t.far;
    this.dim = this.wantDim = this.lift = 1;
  }

  shadows(size, span) {
    const c = this.sun.shadow;
    this.span = span;
    c.mapSize.set(size, size);
    Object.assign(c.camera, { left: -span, right: span, top: span, bottom: -span, near: 1, far: 90 });
    c.camera.updateProjectionMatrix();
    c.map?.dispose();
    c.map = null;
  }

  update(dt, focus) {
    this.dim += (this.wantDim - this.dim) * Math.min(1, dt * 1.6);
    const d = this.dim;
    this.u.uTime.value += dt;
    this.u.uDim.value = d;
    this.sun.intensity = this.t.power * d;
    this.hemi.intensity = this.t.hemi[2] * (this.lift ?? 1) * (0.35 + d * 0.65);
    this.scene.fog.color.copy(this.fogColor).multiplyScalar(d);
    // l'ombre suit le joueur, calée sur sa grille pour ne pas scintiller
    const g = (this.span * 2) / this.sun.shadow.mapSize.x * 8;
    const x = Math.round(focus.x / g) * g;
    const z = Math.round(focus.z / g) * g;
    this.sun.target.position.set(x, focus.y, z);
    this.sun.position.copy(this.dir).multiplyScalar(45).add(this.sun.target.position);
  }
}
