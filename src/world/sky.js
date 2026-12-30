import * as THREE from 'three';

const TIMES = {
  dawn: { top: '#4b78a8', mid: '#e9b98a', low: '#ffdfae', sun: '#ffc98a', light: '#ffd3a0', power: 2.5, dir: [-0.8, 0.34, -0.45], hemi: ['#a9c6e6', '#8a6a52', 2.19], fog: '#e8c4a0', near: 40, far: 420, clouds: 0.55 },
  morning: { top: '#3f86c4', mid: '#a9d2e6', low: '#f6e3bd', sun: '#fff0cc', light: '#ffeccb', power: 2.9, dir: [-0.55, 0.62, 0.35], hemi: ['#b8d8f0', '#9a7a5c', 2.36], fog: '#d9dccb', near: 50, far: 480, clouds: 0.5 },
  road: { top: '#4f93c8', mid: '#b6d8e2', low: '#f1e6c4', sun: '#fff3d2', light: '#fff0d4', power: 2.8, dir: [0.4, 0.7, 0.55], hemi: ['#b9d6ea', '#8a7a55', 2.27], fog: '#cfdccf', near: 60, far: 420, clouds: 0.75 },
  forest: { top: '#7fb0a8', mid: '#c9dcae', low: '#eef0c2', sun: '#fff6cf', light: '#fff0c0', power: 2.7, dir: [0.45, 0.8, 0.3], hemi: ['#bfe0c4', '#4a5a34', 2.19], fog: '#a9c4a0', near: 7, far: 92, clouds: 0.3 },
  coast: { top: '#2f86c9', mid: '#9fd6e8', low: '#f3ecd0', sun: '#fff2cf', light: '#fff0d0', power: 3, dir: [0.62, 0.62, -0.3], hemi: ['#bfe0f2', '#a08a68', 2.35], fog: '#cfe2dc', near: 60, far: 420, clouds: 0.62 },
  mist: { top: '#6b9fc4', mid: '#ecd0a4', low: '#ffe9bd', sun: '#ffd698', light: '#ffdba6', power: 2.6, dir: [-0.62, 0.42, -0.62], hemi: ['#d3deE4', '#93904f', 2.55], fog: '#f2dfb8', near: 12, far: 360, clouds: 0.45 },
  sava: { top: '#3585c2', mid: '#a6d6e0', low: '#f7ebc8', sun: '#fff1c8', light: '#ffefcc', power: 3, dir: [0.5, 0.72, 0.42], hemi: ['#bcdcec', '#a3795a', 2.3], fog: '#d6e0c8', near: 45, far: 330, clouds: 0.58 },
  storm: { top: '#56666f', mid: '#8b9b9f', low: '#b3bdb9', sun: '#8b9797', light: '#c9d6d8', power: 0.75, dir: [0.3, 0.85, -0.3], hemi: ['#aebfc6', '#6a675c', 2.2], fog: '#93a3a5', near: 12, far: 120, clouds: 1.3 },
  after: { top: '#3f7fb8', mid: '#f2c79a', low: '#ffe3a6', sun: '#ffcf80', light: '#ffd9a0', power: 2.9, dir: [-0.3, 0.3, -0.9], hemi: ['#b9d3ea', '#a07a58', 2.2], fog: '#f0d3a6', near: 50, far: 380, clouds: 0.75 },
  evening: { top: '#2f4a86', mid: '#e08a6e', low: '#ffc27a', sun: '#ffa858', light: '#ffc08a', power: 2.1, dir: [-0.8, 0.26, -0.5], hemi: ['#a9b4dc', '#8a6a5a', 2], fog: '#d79a80', near: 60, far: 420, clouds: 0.7 },
  predawn: { top: '#1c2f5e', mid: '#6d7fa8', low: '#d3a396', sun: '#dfe4ee', light: '#c9b4c4', power: 1.35, dir: [0.55, 0.2, -0.75], hemi: ['#93a6d6', '#5c5a58', 2.15], fog: '#8f97b0', near: 14, far: 125, clouds: 0.5 },
  ebb: { top: '#5b95bd', mid: '#c4d8d2', low: '#ffe2b0', sun: '#ffe0a6', light: '#ffe4b8', power: 2.6, dir: [0.6, 0.4, -0.62], hemi: ['#c2dbe4', '#7d7a5a', 2.3], fog: '#d5d6bf', near: 22, far: 150, clouds: 0.45 },
  silver: { top: '#4a93c9', mid: '#b9dbe4', low: '#f4efdc', sun: '#fffbe6', light: '#fff4dc', power: 2.95, dir: [0.35, 0.72, -0.5], hemi: ['#c6e0ee', '#8f8468', 2.35], fog: '#d3e0de', near: 45, far: 260, clouds: 0.7 },
  tamarin: { top: '#3f7fae', mid: '#e7cfa0', low: '#ffdf9e', sun: '#ffd68a', light: '#ffdca4', power: 2.75, dir: [-0.72, 0.38, -0.35], hemi: ['#bcd6e2', '#94805a', 2.25], fog: '#e4d3a8', near: 28, far: 190, clouds: 0.55 },
  moonwater: { top: '#070f26', mid: '#17304c', low: '#3c5f70', sun: '#c4d8ea', light: '#a4c2ea', power: 1.5, dir: [0.5, 0.5, -0.45], hemi: ['#6f8fd6', '#33404f', 1.95], fog: '#142a38', near: 12, far: 95, clouds: 0.3 },
  night: { top: '#0b1430', mid: '#1d3156', low: '#3f5674', sun: '#9fb8d8', light: '#a9c0ee', power: 1.35, dir: [0.45, 0.55, -0.6], hemi: ['#7f9ad0', '#4c5262', 2.3], fog: '#20304a', near: 25, far: 230, clouds: 0.4 },
  dry: { top: '#4a8cc0', mid: '#cfd6c4', low: '#f6dcaa', sun: '#fff0c4', light: '#ffeabf', power: 2.95, dir: [-0.72, 0.6, 0.3], hemi: ['#c4d8e2', '#b0784e', 2.35], fog: '#e6cfa6', near: 36, far: 300, clouds: 0.3 },
  dustcloud: { top: '#d79a62', mid: '#e0a66e', low: '#e2a673', sun: '#ffdc9c', light: '#ffd49a', power: 1.35, dir: [-0.76, 0.46, 0.2], hemi: ['#f0c896', '#c07a4c', 2.5], fog: '#dfa26c', near: 1.5, far: 21, clouds: 0, veil: 1 },
  gold: { top: '#7496ba', mid: '#f5cc9c', low: '#ffe4b0', sun: '#ffcf80', light: '#ffd094', power: 2.9, dir: [-0.88, 0.3, 0.05], hemi: ['#c6cddc', '#b87a50', 2.15], fog: '#efbd86', near: 26, far: 250, clouds: 0.4 },
  past: { top: '#7fa6a0', mid: '#cdd9a8', low: '#f2edbc', sun: '#fff2c2', light: '#fff0c4', power: 2.5, dir: [-0.5, 0.78, 0.24], hemi: ['#cfe4c0', '#5a5a38', 2.35], fog: '#b9c898', near: 9, far: 66, clouds: 0.2 },
  ember: { top: '#38356e', mid: '#e07f68', low: '#ffc27c', sun: '#ff6a34', light: '#ffab6c', power: 2.2, dir: [-0.97, 0.13, -0.1], hemi: ['#b9a4c8', '#8a5a56', 1.95], fog: '#d9785e', near: 40, far: 330, clouds: 0.65 },
  bluenight: { top: '#0c1638', mid: '#24365f', low: '#6a5a70', sun: '#b9c8e4', light: '#a9bdf0', power: 1.3, dir: [0.42, 0.62, 0.4], hemi: ['#8096d2', '#5a4a4e', 2.2], fog: '#2c3350', near: 24, far: 210, clouds: 0.35 },
  firstrain: { top: '#5f7f92', mid: '#b4c4bc', low: '#e4dcba', sun: '#fff0c8', light: '#fff0d2', power: 2.05, dir: [-0.5, 0.68, 0.42], hemi: ['#c4d8dc', '#8f7a50', 2.5], fog: '#c4cdb8', near: 24, far: 210, clouds: 1.05 },
  foot: { top: '#3f86c0', mid: '#b9d8dc', low: '#f3e6c2', sun: '#fff2cc', light: '#fff0cf', power: 2.9, dir: [0.42, 0.62, 0.62], hemi: ['#c2dbe8', '#8c7c5a', 2.2], fog: '#ccd8cc', near: 40, far: 260, clouds: 0.6 },
  canyon: { top: '#4f93c6', mid: '#bcdbe2', low: '#eef0dc', sun: '#fff4d0', light: '#ffeec2', power: 3.4, dir: [0.34, 0.9, -0.24], hemi: ['#d3dde0', '#8a8064', 2.75], fog: '#a5b3ad', near: 9, far: 70, clouds: 0.45 },
  heights: { top: '#3a7fc0', mid: '#b9d7e2', low: '#f6e6c6', sun: '#ffe9c0', light: '#ffe2ae', power: 3.2, dir: [-0.66, 0.5, 0.34], hemi: ['#bdd4e6', '#7c7460', 1.75], fog: '#d6d9cc', near: 36, far: 330, clouds: 0.6 },
  cave: { top: '#3a5a74', mid: '#5f7f8e', low: '#8fa29c', sun: '#ffe2b0', light: '#ffdca0', power: 3.4, dir: [0.1, 0.98, 0.12], hemi: ['#6f8fae', '#3a3430', 0.2], fog: '#06080b', near: 5, far: 40, clouds: 0.2 },
  lateday: { top: '#4a7db4', mid: '#f0cf9e', low: '#ffe0a4', sun: '#ffcf84', light: '#ffd79c', power: 2.9, dir: [-0.62, 0.36, 0.66], hemi: ['#c0d0e0', '#94785a', 2.1], fog: '#e2cba0', near: 36, far: 250, clouds: 0.5 },
  batdusk: { top: '#232a5e', mid: '#b75d74', low: '#ffb064', sun: '#ff9446', light: '#ffb27c', power: 1.9, dir: [-0.86, 0.16, 0.42], hemi: ['#a9a2d4', '#7a5e68', 1.8], fog: '#a8647a', near: 40, far: 320, clouds: 0.6 },
  lagoon: { top: '#2580cc', mid: '#a2dbeb', low: '#f2f0da', sun: '#fff4d2', light: '#fff1d4', power: 3.1, dir: [0.42, 0.78, 0.34], hemi: ['#c6e4f2', '#b0a078', 2.4], fog: '#cbe5e6', near: 80, far: 470, clouds: 0.5 },
  under: { top: '#2a93ad', mid: '#2a93ad', low: '#2a93ad', sun: '#b9fff0', light: '#e2f8ea', power: 2.9, dir: [0.42, 0.78, 0.34], hemi: ['#aee2ec', '#5f8a86', 2.7], fog: '#1c86a6', near: 3, far: 37, clouds: 0, veil: 1 },
  moored: { top: '#26376f', mid: '#d9826e', low: '#ffc588', sun: '#ff9f58', light: '#ffba86', power: 2, dir: [-0.86, 0.2, -0.38], hemi: ['#a9b2dc', '#86686a', 2.05], fog: '#cf8f80', near: 60, far: 460, clouds: 0.6 },
  starsea: { top: '#050b20', mid: '#11243f', low: '#2b4a5e', sun: '#a9c2dc', light: '#a9c4f0', power: 1.9, dir: [-0.4, 0.55, -0.6], hemi: ['#7f9bdc', '#3c4c5e', 2.7], fog: '#0e202f', near: 14, far: 150, clouds: 0.15 },
  undernight: { top: '#04121e', mid: '#04121e', low: '#04121e', sun: '#2f5f7a', light: '#8fb6e0', power: 0.6, dir: [-0.4, 0.8, -0.4], hemi: ['#3c6c94', '#0c1a24', 1.05], fog: '#051825', near: 1.5, far: 21, clouds: 0, veil: 1 },
  milk: { top: '#4a6fa6', mid: '#f0b9a4', low: '#ffe3b4', sun: '#ffd49a', light: '#ffd9ac', power: 2.3, dir: [0.42, 0.17, 0.88], hemi: ['#c3cbe6', '#9a8a90', 2.3], fog: '#f0c9b4', near: 22, far: 330, clouds: 0.5 },
  dusk: { top: '#2b2f63', mid: '#c4607a', low: '#ffb067', sun: '#ff9a4a', light: '#ffb27c', power: 2, dir: [-0.75, 0.16, -0.65], hemi: ['#b0a6d2', '#80606c', 1.84], fog: '#b0657a', near: 60, far: 520, clouds: 0.7 },
};

/** Ciel dégradé, soleil, nuages, brume et lumière principale. */
export class Sky {
  constructor(scene) {
    this.scene = scene;
    this.u = Object.fromEntries(['uTop', 'uMid', 'uLow', 'uSunC'].map((k) => [k, { value: new THREE.Color() }]));
    Object.assign(this.u, { uSun: { value: new THREE.Vector3() }, uTime: { value: 0 }, uClouds: { value: 0.5 }, uDim: { value: 1 }, uVeil: { value: 0 }, uVeilC: { value: new THREE.Color() } });
    this.dome = new THREE.Mesh(new THREE.SphereGeometry(700, 32, 20), new THREE.ShaderMaterial({
      side: THREE.BackSide, depthWrite: false, depthTest: false, uniforms: this.u,
      vertexShader: 'varying vec3 vD; void main(){ vD=normalize(position); vec4 p=projectionMatrix*mat4(mat3(modelViewMatrix))*vec4(position,1.); gl_Position=p.xyww; }',
      fragmentShader: /* glsl */ `
        varying vec3 vD; uniform vec3 uTop,uMid,uLow,uSunC,uSun; uniform float uTime,uClouds,uDim,uVeil; uniform vec3 uVeilC;
        float h(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5); }
        float n(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y); }
        void main(){
          vec3 d=normalize(vD); d.y=abs(d.y); float y=d.y;
          vec3 c=mix(uLow,uMid,smoothstep(0.,.2,y)); c=mix(c,uTop,smoothstep(.12,.75,y));
          float s=max(dot(d,uSun),0.);
          c+=uSunC*(pow(s,6.)*.22+pow(s,60.)*.35+smoothstep(.9988,.9994,s)*1.6);
          if(d.y>.02){ vec2 q=d.xz/(d.y+.16)*1.5+uTime*.006; float f=n(q)*.5+n(q*2.1+3.)*.3+n(q*4.3)*.2;
            float k=smoothstep(.62-uClouds*.22,.86,f)*smoothstep(.02,.2,d.y);
            c=mix(c,mix(uMid,vec3(1.),.45)+uSunC*pow(s,3.)*.35,k*.75); }
          c=mix(c,uVeilC+uSunC*pow(s,9.)*.12,uVeil*(1.-.3*smoothstep(.1,.95,y)));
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
    this.mix = null;
    this.u.uTop.value.set(t.top); this.u.uMid.value.set(t.mid); this.u.uLow.value.set(t.low); this.u.uSunC.value.set(t.sun);
    this.dir = new THREE.Vector3(...t.dir).normalize();
    this.u.uSun.value.copy(this.dir);
    this.u.uClouds.value = t.clouds;
    this.u.uVeil.value = t.veil ?? 0;
    this.sun.color.set(t.light);
    this.hemi.color.set(t.hemi[0]); this.hemi.groundColor.set(t.hemi[1]);
    (this.fogColor ??= new THREE.Color()).set(t.fog); // même objet : la mer s'en sert
    this.scene.fog.near = t.near; this.scene.fog.far = t.far;
    this.dim = this.wantDim = this.lift = 1;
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
    this.t.veil = this.u.uVeil.value;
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
    c.map?.dispose();
    c.map = null;
  }

  update(dt, focus) {
    this.dim += (this.wantDim - this.dim) * Math.min(1, dt * 1.6);
    if (this.mix) this.mixing(dt);
    const d = this.dim;
    this.u.uTime.value += dt;
    this.u.uDim.value = d;
    this.u.uVeilC.value.copy(this.fogColor); // sans effets, le ciel sort tel quel : on convertit à la main
    if (this.flat) this.u.uVeilC.value.convertLinearToSRGB();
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
