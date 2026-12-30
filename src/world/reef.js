// Le lagon : un seul relief, une eau qu'on lit par la couleur, et tout ce qui vit dessous.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { Kit, MAT, relief, rng, smooth } from './kit.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
const seg = (l, x, z) => {
  let best = 1e9;
  for (let i = 0; i < l.length - 1; i++) {
    const [ax, az] = l[i];
    const [dx, dz] = [l[i + 1][0] - ax, l[i + 1][1] - az];
    const u = Math.min(1, Math.max(0, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz)));
    best = Math.min(best, Math.hypot(x - ax - dx * u, z - az - dz * u));
  }
  return best;
};

// ------------------------------------------------------------ le plan du lagon
/** Le rond : au milieu, l'ancre ; tout autour, ce que la chaîne a cassé. */
export const SCAR = { x: 66, z: -78, r: 15 };
/** Le récif vivant. */
export const ALIVE = { x: 30, z: -66 };
/** L'herbier, où broute la tortue. */
export const MEADOW = { x: 2, z: -78, r: 13 };
/** L'îlot de sable. */
export const ISLET = { x: -34, z: -122, r: 15 };
/** La route bleue : ce que Mamy lit dans la couleur de l'eau. */
export const BLUE = [[8, 62], [-4, 52], [-18, 40], [-16, 28], [6, 18], [24, 8], [22, -6], [-2, -14], [-20, -24], [-14, -40], [4, -52], [16, -60]];
/** Trois barrières de corail, chacune avec sa passe. */
const BARS = [[41, -18], [8, 24], [-24, -20]];
const [X0, X1, Z0, Z1, NX, NZ] = [-150, 150, -170, 124, 200, 196];
export const shoreZ = (x) => 78 + Math.sin(x * 0.035 + 0.6) * 5 + Math.sin(x * 0.11) * 1.3 + Math.max(0, Math.abs(x) - 46) * -0.35;

/** Ce qu'il y a au fond, en un point : [hauteur, corail, cassé, herbe]. */
export function seabed(x, z) {
  const rel = relief(x * 2.3, z * 2.3);
  const fine = relief(x * 6.1 + 4, z * 5.7);
  const s = shoreZ(x) - z; // distance au rivage, vers le large
  let y = s < 0 ? Math.min(2.6, -s * 0.13 + smooth(4, 16, -s) * 0.5) : -0.1 - Math.min(2.7, s * 0.075) + rel * 0.18;
  let coral = 0;
  let grass = 0;
  // le large se creuse
  const deep = smooth(-92, -128, z + rel * 6 - Math.max(0, x - 40) * 0.1) + smooth(96, 132, Math.abs(x) + rel * 6);
  if (s > 0) y -= Math.min(1, deep) * 24;
  // la route bleue
  const b = seg(BLUE, x, z);
  if (s > 6) y -= smooth(12, 3.5, b + fine * 1.5) * 4.2 * (1 - Math.min(1, deep));
  // les barrières, et des pâtés isolés
  for (const [bz, gap] of BARS) {
    const w = 5.5 + rel * 3.4;
    const k = smooth(w, w * 0.35, Math.abs(z - bz - Math.sin(x * 0.07 + bz) * 4)) * smooth(6.5, 10.5, Math.abs(x - gap) + fine * 1.2) * smooth(112, 90, Math.abs(x));
    if (k > 0.02) { y += (-0.34 + fine * 0.12 - y) * Math.min(1, k * 1.2); coral = Math.max(coral, k * (0.75 + fine * 0.3)); }
  }
  const lump = relief(x * 3.3 + 21, z * 3.1 - 8);
  if (s > 16 && z > -46 && b > 9 && lump > 0.42) { const k = smooth(0.42, 0.66, lump); y += (-0.6 - y) * k * 0.85; coral = Math.max(coral, k * 0.9); }
  // le récif vivant : un dos de baleine, et un tombant
  const e = Math.hypot((x - ALIVE.x) / 27, (z - ALIVE.z) / 17) + rel * 0.13;
  const R = smooth(1.12, 0.42, e);
  const base = -6.4 + rel * 0.5;
  const zone = smooth(1.75, 1.2, Math.hypot((x - 40) / 62, (z + 74) / 34)) * (1 - Math.min(1, deep));
  y += (base - y) * zone;
  if (R > 0) { y += (-2.6 + fine * 0.5 - y) * R; coral = Math.max(coral, smooth(0.04, 0.3, R)); }
  // de petits jardins entre les deux
  const plot = relief(x * 4.4 - 9, z * 4.7 + 3);
  const ds = Math.hypot(x - SCAR.x, z - SCAR.z);
  if (zone > 0.5 && R < 0.3 && plot > 0.34) { const k = smooth(0.34, 0.6, plot) * zone; y += k * 1.4; coral = Math.max(coral, k * 0.85); }
  const near = smooth(SCAR.r + 9, SCAR.r + 1.5, ds + fine);
  if (near > 0) { y += (-5.7 + fine * 0.25 - y) * near; coral = Math.max(coral, near * 0.9); }
  const hurt = smooth(SCAR.r + 1, SCAR.r - 0.8, ds + fine * 0.7);
  if (hurt > 0) y += (-6.25 + fine * 0.12 - y) * hurt;
  // l'herbier
  const m = smooth(MEADOW.r + 3, MEADOW.r - 3, Math.hypot(x - MEADOW.x, z - MEADOW.z) + rel * 3);
  if (m > 0) { y += (-3.6 + rel * 0.3 - y) * m; grass = m; coral *= 1 - m; }
  // l'îlot
  const i = Math.hypot((x - ISLET.x) * 0.72, z - ISLET.z) + rel * 2;
  const isle = smooth(ISLET.r + 22, ISLET.r - 9, i);
  if (isle > 0) y += (1.9 - y) * isle ** 1.35;
  return [y, coral, hurt, grass];
}

/** Le relief, calculé une fois et partagé par toutes les scènes du lagon. */
export class Lagoon {
  constructor() {
    this.data = Lagoon.cache ??= (() => {
      const d = new Float32Array(NX * NZ * 4);
      for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) d.set(seabed(X0 + ((X1 - X0) * i) / (NX - 1), Z0 + ((Z1 - Z0) * j) / (NZ - 1)), (j * NX + i) * 4);
      return d;
    })();
    const half = new Uint16Array(this.data.length);
    for (let i = 0; i < half.length; i++) half[i] = THREE.DataUtils.toHalfFloat(this.data[i]);
    this.map = new THREE.DataTexture(half, NX, NZ, THREE.RGBAFormat, THREE.HalfFloatType);
    this.map.magFilter = this.map.minFilter = THREE.LinearFilter;
    this.map.needsUpdate = true;
    this.level = 0;
  }

  read(x, z, k = 0) {
    const a = Math.min(NX - 1.001, Math.max(0, ((x - X0) / (X1 - X0)) * (NX - 1)));
    const b = Math.min(NZ - 1.001, Math.max(0, ((z - Z0) / (Z1 - Z0)) * (NZ - 1)));
    const [i, j] = [Math.floor(a), Math.floor(b)];
    const [u, v] = [a - i, b - j];
    const q = (j * NX + i) * 4 + k;
    const D = this.data;
    return (D[q] * (1 - u) + D[q + 4] * u) * (1 - v) + (D[q + NX * 4] * (1 - u) + D[q + NX * 4 + 4] * u) * v;
  }

  depth(x, z) { return this.level - this.read(x, z, 0); }
}

// ------------------------------------------------------------ la lumière sous l'eau
let causTex;
/** Les mailles de lumière au fond : une petite image qui se répète. */
function caustics() {
  if (causTex) return causTex;
  const N = 192;
  const r = rng(5);
  const pts = Array.from({ length: 26 }, () => [r() * N, r() * N]);
  const d = new Uint8Array(N * N * 4);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    let a = 1e9;
    let b = 1e9;
    const wx = x + Math.sin((y / N) * Math.PI * 4) * 5;
    const wy = y + Math.sin((x / N) * Math.PI * 6) * 4;
    for (const [px, py] of pts) {
      let dx = Math.abs(wx - px); if (dx > N / 2) dx = N - dx;
      let dy = Math.abs(wy - py); if (dy > N / 2) dy = N - dy;
      const q = Math.sqrt(dx * dx + dy * dy);
      if (q < a) { b = a; a = q; } else if (q < b) b = q;
    }
    const v = Math.max(0, 1 - (b - a) / 11) ** 2.2;
    d.set([v * 255, v * 255, v * 255, 255], (y * N + x) * 4);
  }
  causTex = new THREE.DataTexture(d, N, N);
  causTex.wrapS = causTex.wrapT = THREE.RepeatWrapping;
  causTex.magFilter = THREE.LinearFilter;
  causTex.minFilter = THREE.LinearMipmapLinearFilter;
  causTex.generateMipmaps = true;
  causTex.needsUpdate = true;
  return causTex;
}

/** Tout ce que l'eau partage : le niveau, le temps, la lumière qui danse, et les ronds de son. */
export const aqua = {
  uSeaT: { value: 0 }, uSea: { value: 0 }, uCaus: { value: null }, uCa: { value: 1 }, uSwell: { value: 1 },
  uPulse: { value: [V(0, 0, 0), V(0, 0, 0), V(0, 0, 0), V(0, 0, 0)] }, uPulseK: { value: new THREE.Matrix4() }, uPulseC: { value: new THREE.Color('#5fe8ff') },
};
/** Matière mouillée. `sway` : balance avec la houle ; `fish` : ondule en nageant. */
export function wet({ sway = 0, fish = false, side = THREE.FrontSide, emissive = 0 } = {}) {
  aqua.uCaus.value ??= caustics();
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, side });
  m.customProgramCacheKey = () => `mouille-${sway}-${fish}-${emissive}`;
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, aqua);
    const at = '#ifdef USE_INSTANCING\n vec4 wq=modelMatrix*instanceMatrix*vec4(position,1.);\n #else\n vec4 wq=modelMatrix*vec4(position,1.);\n #endif\n';
    sh.vertexShader = sh.vertexShader.replace('#include <common>', `#include <common>\nvarying vec3 vQ; uniform float uSeaT,uSwell; ${fish ? 'attribute vec2 aSwim;' : ''}`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>\n${at}
        ${sway ? `float sw=max(0.,position.y)*${sway.toFixed(2)}*uSwell; transformed.x+=(sin(uSeaT*1.1+wq.x*.5+wq.z*.3)+.35*sin(uSeaT*2.7+wq.x*2.+position.y*3.))*sw; transformed.z+=cos(uSeaT*.9+wq.z*.5)*sw*.6;` : ''}
        ${fish ? 'float bz=position.z; transformed.x+=sin(uSeaT*aSwim.y+aSwim.x-bz*5.)*(.035+max(0.,-bz)*.2);' : ''}
        vQ=wq.xyz;`);
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
        varying vec3 vQ; uniform float uSea,uSeaT,uCa; uniform sampler2D uCaus; uniform vec3 uPulse[4]; uniform mat4 uPulseK; uniform vec3 uPulseC;`)
      .replace('#include <opaque_fragment>', `
        float dw=max(0.,uSea-vQ.y);
        float under=step(.001,dw);
        vec2 cq=vQ.xz*.085+vQ.y*.03;
        float ca=min(texture2D(uCaus,cq+vec2(uSeaT*.011,uSeaT*.007)).r,texture2D(uCaus,cq*1.31+vec2(-uSeaT*.009,uSeaT*.012)).r);
        outgoingLight*=1.+under*uCa*(ca*4.4-.22)*exp(-dw*.13)*smoothstep(-.35,.6,normalize(vNormal).y*.5+.4);
        outgoingLight*=mix(vec3(1.),vec3(exp(-dw*.13),exp(-dw*.032),exp(-dw*.012)),under);
        ${emissive ? `outgoingLight+=diffuseColor.rgb*${emissive.toFixed(2)};` : ''}
        for(int i=0;i<4;i++){ float R=uPulseK[i][0]; float a=uPulseK[i][1]; if(a>.004){ float q=(length(vQ-uPulse[i])-R)/(.5+R*.05); outgoingLight+=uPulseC*a*exp(-q*q)*(.35+diffuseColor.rgb); } }
        #include <opaque_fragment>`);
  };
  return m;
}

/** Des ronds de son qui s'élargissent et éclairent ce qu'ils touchent. */
export class Pulses {
  constructor() { this.n = 0; this.all = [null, null, null, null]; aqua.uPulseK.value.set(...new Array(16).fill(0)); }
  send(pos, { a = 1, speed = 7, far = 26 } = {}) { const i = this.n++ % 4; this.all[i] = { t: 0, a, speed, far }; aqua.uPulse.value[i].copy(pos); }
  update(dt) {
    const e = aqua.uPulseK.value.elements;
    this.all.forEach((p, i) => {
      if (!p) { e[i * 4 + 1] = 0; return; }
      p.t += dt;
      const R = p.t * p.speed;
      e[i * 4] = R;
      e[i * 4 + 1] = p.a * Math.max(0, 1 - R / p.far) ** 1.4;
      if (R > p.far) this.all[i] = null;
    });
  }
}

const mapGLSL = /* glsl */ `
  uniform sampler2D uLand;
  vec4 land(vec2 p){ return texture2D(uLand,((p-vec2(${X0.toFixed(1)},${Z0.toFixed(1)}))/vec2(${(X1 - X0).toFixed(1)},${(Z1 - Z0).toFixed(1)})*vec2(${(NX - 1).toFixed(1)},${(NZ - 1).toFixed(1)})+.5)/vec2(${NX.toFixed(1)},${NZ.toFixed(1)})); }
  float h1(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5); }
  float n1(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+vec2(1,1)),f.x),f.y); }`;

/** La surface. De dessus : la couleur dit la profondeur. De dessous : une fenêtre ronde sur le ciel, et un miroir autour. */
export function surface(root, G, lagoon) {
  const s = G.sky.u;
  const u = {
    uTop: s.uTop, uMid: s.uMid, uLow: s.uLow, uSunC: s.uSunC, uSun: s.uSun, uDim: s.uDim, uFog: { value: G.sky.fogColor }, uSeaT: aqua.uSeaT,
    uLand: { value: lagoon.map }, uNear: { value: 60 }, uFar: { value: 420 }, uDay: { value: 1 }, uGlow: { value: 0 }, uWake: { value: new THREE.Vector4(0, 0, 0, 0) }, uSee: { value: 1 }, uUnder: { value: 0 }, uAir: { value: new THREE.Color('#bfe9f2') }, uMove: { value: new THREE.Vector2() },
  };
  const m = new THREE.ShaderMaterial({
    uniforms: u, transparent: true, depthWrite: false, side: THREE.DoubleSide,
    vertexShader: 'varying vec3 vW; void main(){ vec4 p=modelMatrix*vec4(position,1.); vW=p.xyz; gl_Position=projectionMatrix*viewMatrix*p; }',
    fragmentShader: /* glsl */ `
      varying vec3 vW; uniform vec3 uTop,uMid,uLow,uSunC,uSun,uFog; uniform vec4 uWake; uniform vec3 uAir; uniform vec2 uMove; uniform float uSeaT,uDim,uNear,uFar,uDay,uGlow,uSee,uUnder;
      ${mapGLSL}
      void main(){
        vec2 p=vW.xz+uMove; float t=uSeaT;
        vec3 v=cameraPosition-vW; float d=length(v); v/=d;
        float e=.42/(1.+d*.022);
        float a=n1(p*.5+vec2(t*.55,t*.25))+.5*n1(p*1.4-vec2(t*.5,t*.8)), b=n1(p*.47-vec2(t*.32,t*.5)+9.)+.5*n1(p*1.6+vec2(t*.8,-t*.4));
        vec3 N=normalize(vec3((a-.75)*e,1.,(b-.75)*e));
        if(uUnder>.5){ // vue de dessous
          float c0=abs(v.y)+(a-.75)*.17+(b-.75)*.12;
          vec3 up=vec3(-v.x,abs(v.y),-v.z);
          float win=smoothstep(.6,.72,c0);
          vec3 sky=uAir;
          float sun=pow(max(dot(normalize(up+vec3((a-.75)*.5,0.,(b-.75)*.5)),normalize(vec3(uSun.x*.72,uSun.y+.35,uSun.z*.72))),0.),26.);
          sky+=uSunC*sun*1.5;
          float rip=pow(1.-abs(a-.75)*1.7,9.)*.5+pow(1.-abs(b-.75)*1.7,9.)*.5;
          vec3 mir=uFog*(.72+.5*rip);
          vec3 c=mix(mir,sky,win);
          c+=uSunC*rip*.12*win;
          if(uGlow>.01) c+=vec3(.1,.5,.6)*uGlow*rip*.3;
          float k=smoothstep(6.,34.,d);
          c=mix(c*uDim,uFog*uDim,k);
          gl_FragColor=vec4(c,1.-k*k);
        } else {
          vec4 L=land(p+N.xz*.9); float dep=-L.r;
          if(land(p).r>.03) discard;
          vec3 R=reflect(-v,N); R.y=abs(R.y);
          vec3 sky=mix(uLow,uMid,smoothstep(0.,.25,R.y)); sky=mix(sky,uTop,smoothstep(.15,.8,R.y));
          vec3 c=mix(vec3(.58,.92,.83),vec3(.13,.68,.68),smoothstep(.15,2.3,dep));
          c=mix(c,vec3(.03,.36,.6),smoothstep(2.4,6.6,dep));
          c=mix(c,vec3(.015,.13,.36),smoothstep(6.,15.,dep));
          float gr=.75+.5*n1(p*1.7)+.3*(n1(p*5.)-.5);
          c=mix(c,vec3(.27,.155,.05)*gr*(1.+.45*smoothstep(1.5,.2,dep)),smoothstep(.12,.7,L.g*(1.-L.b))*(1.-smoothstep(3.6,10.,dep))*.96);
          c=mix(c,vec3(.5,.7,.62)*(.8+.3*n1(p*.9)),L.b*.62);
          c=mix(c,vec3(.05,.27,.22)*gr,L.a*.75);
          c=c*uDay*(.35+.65*uMid);
          float fr=.02+.62*pow(1.-max(dot(v,normalize(mix(vec3(0.,1.,0.),N,.45))),0.),5.);
          c=mix(c,sky,clamp(fr,0.,1.));
          c+=uSunC*pow(max(dot(R,uSun),0.),240.)*1.5;
          float edge=smoothstep(.34,.0,dep-.1*sin(t*.8+p.x*.12)-.07*n1(p*2.+t*.4))+.5*smoothstep(.12,.0,abs(dep-.42-.2*sin(t*.55+p.x*.05))+n1(p*2.2-t*.3)*.16);
          edge*=1.-smoothstep(.1,.5,L.g);
          edge+=smoothstep(.55,.95,L.g)*smoothstep(.75,.3,dep)*smoothstep(.66,.84,n1(p*.8+vec2(t*.35,0.))*.6+n1(p*3.-t*.5)*.4)*.75; // l'eau frise sur le corail
          c=mix(c,vec3(.96,.98,.95)*(.25+.75*uMid),clamp(edge,0.,.9)*uDay);
          vec2 q=vW.xz-uWake.xy; float ql=length(q);
          float wk=uWake.z*smoothstep(3.6,.4,ql)*smoothstep(.52,.8,n1(p*7.+t*1.3)*.6+n1(p*15.-t)*.4);
          c=mix(c,vec3(.95,.98,.97)*uDay,wk*.8*step(uGlow,.01));
          float al=mix(1.,clamp(.38+dep*.085+fr,0.,1.),uSee*smoothstep(26.,8.,d));
          if(uGlow>.01){ float sp=smoothstep(.6,.95,n1(p*6.+t*.7)*n1(p*12.-t)*1.9); float g=uGlow*(uWake.z*smoothstep(4.,.3,ql)*(.35+1.6*sp)+edge*.5*sp); c+=vec3(.16,.8,.95)*g; al=clamp(al+g,0.,1.); }
          float k=smoothstep(uNear,uFar,d);
          c=mix(c*uDim,uFog*uDim,k);
          gl_FragColor=vec4(c,mix(al,1.,k));
        }
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
  const w = new THREE.Mesh(new THREE.PlaneGeometry(1400, 1400, 40, 40).rotateX(-Math.PI / 2), m);
  w.frustumCulled = false;
  w.renderOrder = 2;
  root.add(w);
  return Object.assign(u, { mesh: w });
}

/** Le sol : plage au sec, sable ridé, roche du récif. `box` : la partie dessinée, `step` : sa finesse. */
export function bottom(root, lagoon, { x0 = -120, x1 = 120, z0 = -150, z1 = 118, step = 2.4 } = {}) {
  const nx = Math.round((x1 - x0) / step);
  const nz = Math.round((z1 - z0) / step);
  const g = new THREE.PlaneGeometry(x1 - x0, z1 - z0, nx, nz).rotateX(-Math.PI / 2).translate((x0 + x1) / 2, 0, (z0 + z1) / 2);
  const p = g.attributes.position;
  const col = new Float32Array(p.count * 3);
  const C = Object.fromEntries(Object.entries({ dry: '#ecd8ac', damp: '#c9ab7c', sand: '#eadcb8', rock: '#7d6b52', rock2: '#5c5142', hurt: '#b9b19c', hurt2: '#8f8a7c', grass: '#5f7a4a', soil: '#8f8a52' }).map(([k, v]) => [k, new THREE.Color(v)]));
  const c = new THREE.Color();
  const r = rng(3);
  for (let i = 0; i < p.count; i++) {
    const [x, z] = [p.getX(i), p.getZ(i)];
    const [y, coral, hurt, grass] = seabed(x, z);
    p.setY(i, y + (y < -1 && coral < 0.2 ? Math.sin(z * 2.1 + relief(x * 3, z * 2) * 5) * 0.035 : 0));
    c.copy(C.sand).lerp(C.damp, smooth(-0.3, 0.05, y) * (1 - smooth(0.15, 0.55, y))).lerp(C.dry, smooth(0.25, 0.7, y));
    if (y > 1.7 && z > 60) c.lerp(C.soil, smooth(1.9, 2.6, y) * 0.75);
    c.lerp(r() < 0.5 ? C.rock : C.rock2, coral * 0.85 * (1 - hurt));
    c.lerp(r() < 0.6 ? C.hurt : C.hurt2, hurt * 0.9).lerp(C.grass, grass * 0.7);
    c.multiplyScalar(0.93 + r() * 0.12).toArray(col, i * 3);
  }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  g.computeVertexNormals();
  const m = new THREE.Mesh(g, wet());
  m.receiveShadow = true;
  root.add(m);
  return m;
}

// ------------------------------------------------------------ coraux
const paint = (g, fn) => { const p = g.attributes.position; const n = g.attributes.normal; const a = new Float32Array(p.count * 3); const c = new THREE.Color(); for (let i = 0; i < p.count; i++) { fn(c, p.getX(i), p.getY(i), p.getZ(i), n?.getY(i) ?? 0); c.toArray(a, i * 3); } g.setAttribute('color', new THREE.BufferAttribute(a, 3)); return g; };
const bare = (g) => { const q = g.index ? g.toNonIndexed() : g; for (const k of Object.keys(q.attributes)) if (k !== 'position' && k !== 'normal') q.deleteAttribute(k); return q; };
const UP = V(0, 1, 0);
function twig(a, b, r1, r2, sides = 5) {
  const d = b.clone().sub(a);
  return bare(new THREE.CylinderGeometry(r2, r1, d.length(), sides, 1, true)).applyQuaternion(new THREE.Quaternion().setFromUnitVectors(UP, d.clone().normalize())).translate((a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2);
}
/** Corne de cerf : elle pousse vite, et casse pour rien. */
function staghorn(r) {
  const parts = [];
  const grow = (a, dir, len, w, n) => {
    const b = a.clone().addScaledVector(dir, len);
    parts.push(twig(a, b, w, w * 0.72, 4));
    if (!n) { parts.push(bare(new THREE.OctahedronGeometry(w * 0.85, 0)).translate(b.x, b.y, b.z)); return; }
    for (let i = 0; i < (n > 1 ? 2 : 2); i++) grow(b, dir.clone().multiplyScalar(0.7).add(V(r.range(-0.8, 0.8), r.range(0.15, 0.8), r.range(-0.8, 0.8))).normalize(), len * r.range(0.62, 0.9), w * 0.76, n - 1);
  };
  for (let i = 0; i < 6; i++) { const q = i * 1.05 + r(); grow(V(Math.cos(q) * 0.1, -0.05, Math.sin(q) * 0.1), V(Math.cos(q) * 0.75, r.range(0.55, 1.1), Math.sin(q) * 0.75).normalize(), 0.34, 0.052, 2); }
  return paint(mergeGeometries(parts), (c, x, y) => c.set('#8a7a5c').lerp(new THREE.Color('#ffffff'), smooth(0.05, 0.85, y)));
}
/** Table : un plateau sur un pied, à l'ombre de laquelle on dort. */
function table(r) {
  const g = bare(new THREE.CylinderGeometry(1, 0.62, 0.13, 15, 1)).translate(0, 0.62, 0);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) { const a = Math.atan2(p.getZ(i), p.getX(i)); const R = Math.hypot(p.getX(i), p.getZ(i)); const k = 1 + 0.13 * Math.sin(a * 3 + 1) + 0.07 * Math.sin(a * 7); p.setX(i, p.getX(i) * k); p.setZ(i, p.getZ(i) * k); p.setY(i, p.getY(i) + R * 0.1 * Math.sin(a * 2)); }
  const nubs = [];
  for (let i = 0; i < 22; i++) { const a = i * 2.4; const R = Math.sqrt((i + 0.6) / 22) * 0.92; nubs.push(bare(new THREE.ConeGeometry(0.05, 0.13, 4)).translate(Math.cos(a) * R, 0.74 + R * 0.1 * Math.sin(a * 2), Math.sin(a) * R)); }
  void r;
  const all = mergeGeometries([g, bare(new THREE.CylinderGeometry(0.2, 0.34, 0.66, 7)).translate(0, 0.27, 0), ...nubs]);
  all.computeVertexNormals();
  return paint(all, (c, x, y) => c.set('#6f6048').lerp(new THREE.Color('#ffffff'), smooth(0.45, 0.8, y)));
}
/** Massif : un cerveau de deux cents ans. */
function brain() {
  const g = new THREE.SphereGeometry(1, 20, 12, 0, Math.PI * 2, 0, Math.PI * 0.62);
  const p = g.attributes.position;
  const w = (x, y, z) => Math.sin(x * 9 + Math.sin(z * 7) * 1.6 + y * 4) * Math.cos(z * 8 + Math.sin(x * 6) * 1.5);
  for (let i = 0; i < p.count; i++) { const [x, y, z] = [p.getX(i), p.getY(i), p.getZ(i)]; const k = 0.94 + 0.05 * w(x, y, z) + 0.1 * Math.sin(x * 2.2 + z * 1.7); p.setXYZ(i, x * k, y * k * 0.78, z * k); }
  g.computeVertexNormals();
  return paint(bare(g), (c, x, y, z) => c.set('#ffffff').multiplyScalar((0.62 + 0.38 * smooth(-0.5, 0.6, w(x, y, z))) * (0.55 + 0.45 * smooth(-0.1, 0.6, y))));
}
/** Éventail : une dentelle plate, en travers du courant. */
function fan(r) {
  const parts = [];
  const grow = (a, ang, len, w, n) => {
    const b = a.clone().add(V(Math.sin(ang) * len, Math.cos(ang) * len, r.range(-0.02, 0.02)));
    parts.push(twig(a, b, w, w * 0.7, 3));
    if (n) for (const s of [-1, 1]) grow(b, ang + s * r.range(0.16, 0.5), len * 0.82, w * 0.68, n - 1);
  };
  grow(V(0, -0.05, 0), 0, 0.32, 0.04, 5);
  return paint(mergeGeometries(parts), (c, x, y) => c.set('#ffffff').multiplyScalar(0.55 + 0.45 * smooth(0, 1.2, y)));
}
/** Feuilles de corail en rosace. */
function rose(r) {
  const parts = [];
  for (let i = 0; i < 9; i++) { const a = i * 2.4; const g = bare(new THREE.CircleGeometry(0.42, 7, 0, Math.PI)); g.rotateX(-0.5 - (i % 3) * 0.3).translate(0, 0.06 + (i % 3) * 0.05, 0.14).rotateY(a); parts.push(g); }
  void r;
  const g = mergeGeometries(parts);
  g.computeVertexNormals();
  return paint(g, (c, x, y, z) => c.set('#ffffff').multiplyScalar(0.55 + 0.5 * smooth(0.1, 0.5, Math.hypot(x, z))));
}
/** Débris : des doigts de corail, cassés, couchés. */
function rubbleGeo(r) {
  const parts = [];
  for (let i = 0; i < 9; i++) { const a = V(r.range(-0.6, 0.6), r.range(0.02, 0.09), r.range(-0.6, 0.6)); const q = r() * 6.3; parts.push(twig(a, a.clone().add(V(Math.cos(q) * r.range(0.14, 0.34), r.range(-0.02, 0.05), Math.sin(q) * r.range(0.14, 0.34))), 0.035, 0.022, 4)); }
  return paint(mergeGeometries(parts), (c, x, y) => c.set('#d8d2c2').multiplyScalar(0.6 + r() * 0.35 + y));
}
/** Anémone : un tapis de doigts, et ses locataires. */
function anemoneGeo(r) {
  const parts = [bare(new THREE.CylinderGeometry(0.42, 0.3, 0.2, 10)).translate(0, 0.02, 0)];
  for (let i = 0; i < 46; i++) { const a = i * 2.4; const R = Math.sqrt(i / 46) * 0.44; const x = Math.cos(a) * R; const z = Math.sin(a) * R; const o = V(x * 1.5, 0.42 - R * 0.35 + r() * 0.06, z * 1.5); parts.push(twig(V(x, 0.1, z), o, 0.027, 0.02, 4), bare(new THREE.OctahedronGeometry(0.032, 0)).translate(o.x, o.y, o.z)); }
  return paint(mergeGeometries(parts), (c, x, y) => c.set('#8d6f52').lerp(new THREE.Color('#f6e2ad'), smooth(0.08, 0.45, y)));
}
function grassGeo(r) {
  const pos = [];
  const nor = [];
  for (let i = 0; i < 15; i++) { const [x, z] = [r.range(-0.5, 0.5), r.range(-0.5, 0.5)]; const a = r() * 3.1; const h = r.range(0.22, 0.5); const w = 0.018; const [cx, cz] = [Math.cos(a) * w, Math.sin(a) * w]; const bx = r.range(-0.08, 0.08); pos.push(x - cx, 0, z - cz, x + cx, 0, z + cz, x + bx, h, z, x - cx, 0, z - cz, x + bx, h, z, x - cx * 0.4 + bx, h * 0.96, z - cz * 0.4); for (let q = 0; q < 6; q++) nor.push(0, 1, 0); }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  return paint(g, (c, x, y) => c.set('#2f5a34').lerp(new THREE.Color('#9fc463'), smooth(0, 0.45, y)));
}
const TINTS = {
  horn: ['#e8b45a', '#7fb3e0', '#c58ad0', '#f0d8a0', '#8fd0a8', '#e88a72'], table: ['#d9a05a', '#8fbf9a', '#c9a0c4', '#e0c47a'], brain: ['#c9b04a', '#7fa86a', '#c98a5a', '#9a8fc0', '#d8c890'],
  fan: ['#d8416a', '#8a4ac0', '#f0a030', '#c8362f'], rose: ['#d07a9a', '#a8b45a', '#7a9ac8', '#e0a868'],
};
const _m = new THREE.Matrix4();
const _q = new THREE.Quaternion();
const _e = new THREE.Euler();
const _s = V(0, 0, 0);
const _p = V(0, 0, 0);

/** Des instances rangées par carrés : on ne dessine que ce que l'eau laisse voir. */
export class Garden {
  constructor(root, cell = 13) { this.root = root; this.cell = cell; this.cells = new Map(); this.far = 40; this.mats = {}; }

  put(kind, geo, mat, list) {
    const by = new Map();
    for (const it of list) { const key = `${Math.floor(it.p[0] / this.cell)}/${Math.floor(it.p[2] / this.cell)}`; (by.get(key) ?? by.set(key, []).get(key)).push(it); }
    for (const [key, items] of by) {
      const m = new THREE.InstancedMesh(geo, mat, items.length);
      items.forEach((it, i) => { _m.compose(_p.set(...it.p), _q.setFromEuler(_e.set(it.tilt?.[0] ?? 0, it.ry ?? 0, it.tilt?.[1] ?? 0)), Array.isArray(it.s) ? _s.set(...it.s) : _s.setScalar(it.s ?? 1)); m.setMatrixAt(i, _m); if (it.color) m.setColorAt(i, it.color); });
      m.computeBoundingSphere();
      m.userData.kind = kind;
      this.root.add(m);
      const [cx, cz] = key.split('/').map((v) => (Number(v) + 0.5) * this.cell);
      const c = this.cells.get(key) ?? this.cells.set(key, { x: cx, z: cz, all: [] }).get(key);
      c.all.push(m);
    }
  }

  update(p) { for (const c of this.cells.values()) { const on = Math.hypot(c.x - p.x, c.z - p.z) < this.far + this.cell * 0.7; for (const m of c.all) m.visible = on; } }
}

/** Plante le récif dans une boîte. `alive` : de 0 (tout est gris) à 1. */
export function plantReef(root, lagoon, { x0, x1, z0, z1, seed = 12, density = 1, young = 0 } = {}) {
  const r = rng(seed);
  const G = new Garden(root);
  const L = { horn: [], table: [], brain: [], fan: [], rose: [], rubble: [], anem: [], grass: [], stub: [] };
  const step = 1.12 / Math.sqrt(density);
  const tint = (k, dull) => { const c = new THREE.Color(r.pick(TINTS[k])); return dull ? c.lerp(new THREE.Color('#a9a596'), dull) : c.multiplyScalar(r.range(0.85, 1.12)); };
  for (let x = x0; x < x1; x += step) for (let z = z0; z < z1; z += step) {
    const px = x + r.range(-0.5, 0.5);
    const pz = z + r.range(-0.5, 0.5);
    const [y, coral, hurt, grass] = [0, 1, 2, 3].map((k) => lagoon.read(px, pz, k));
    const it = (o) => ({ p: [px, y - 0.04, pz], ry: r() * 6.3, ...o });
    if (grass > 0.45) { if (r() < 0.95) L.grass.push(it({ s: [1.3, r.range(0.8, 1.5), 1.3] })); if (r() < 0.6) L.grass.push(it({ p: [px + 0.5, y - 0.04, pz + 0.4], s: [1.2, r.range(0.7, 1.3), 1.2] })); continue; }
    const ds = Math.hypot(px - SCAR.x, pz - SCAR.z);
    if (hurt > 0.4) {
      if (r() < 0.62) L.rubble.push(it({ p: [px, y + 0.01, pz], s: r.range(0.8, 1.5) }));
      if (r() < 0.05 && ds > 4) L.brain.push(it({ p: [px, y - 0.2, pz], s: r.range(0.3, 0.6), tilt: [r.range(-0.9, 0.9), r.range(-0.6, 0.6)], color: tint('brain', 0.92) }));
      if (young && r() < young * 0.12 && ds > 2.5) L.horn.push(it({ s: r.range(0.16, 0.3), color: tint('horn') }));
      continue;
    }
    if (coral < 0.28) { if (r() < 0.012) L.rubble.push(it({ s: 0.7 })); continue; }
    if (r() > 0.5 + coral * 0.5) continue;
    const edge = smooth(SCAR.r + 9, SCAR.r + 2, ds); // la vie s'éteint en approchant du rond
    const dull = edge > 0.15 ? Math.min(0.85, edge * r.range(0.5, 1.1)) : 0;
    const k = r();
    const big = lagoon.level - y > 4 ? 1.25 : 1;
    if (edge > 0.5 && r() < 0.4) { L.rubble.push(it({ s: 1.1 })); continue; }
    if (k < 0.36) L.horn.push(it({ s: r.range(0.65, 1.35) * big, color: tint('horn', dull) }));
    else if (k < 0.5) L.table.push(it({ s: [r.range(0.7, 1.5) * big, r.range(0.7, 1.2), r.range(0.7, 1.5) * big], color: tint('table', dull) }));
    else if (k < 0.7) L.brain.push(it({ p: [px, y - 0.12, pz], s: r.range(0.35, 1.05) * big, color: tint('brain', dull) }));
    else if (k < 0.78 && lagoon.level - y > 2.6) L.fan.push(it({ ry: 0.5 + r.range(-0.4, 0.4), s: r.range(0.8, 1.5), color: tint('fan', dull) }));
    else if (k < 0.965) L.rose.push(it({ s: r.range(0.8, 1.7), color: tint('rose', dull) }));
    else if (!dull) L.anem.push(it({ s: r.range(0.85, 1.25) }));
  }
  const hard = wet();
  const two = wet({ side: THREE.DoubleSide });
  G.put('horn', staghorn(r), hard, L.horn);
  G.put('table', table(r), hard, L.table);
  G.put('brain', brain(), hard, L.brain);
  G.put('fan', fan(r), wet({ sway: 0.06, side: THREE.DoubleSide }), L.fan);
  G.put('rose', rose(r), two, L.rose);
  G.put('rubble', rubbleGeo(r), hard, L.rubble);
  G.put('anem', anemoneGeo(r), wet({ sway: 0.16 }), L.anem);
  G.put('grass', grassGeo(r), wet({ sway: 0.3, side: THREE.DoubleSide }), L.grass);
  G.lists = L;
  return G;
}

// ------------------------------------------------------------ poissons
const F = (a, b, c) => { const l = [a, b, c].map((x) => new THREE.Color(x)); return l; };
const FISH = {
  sergent: { h: 0.36, w: 0.11, col: F('#e8e6d2', '#f2cf3a', '#23262c'), paint: (c, [a, b, k], x, y, z) => c.copy(a).lerp(b, smooth(0, 0.3, y)).lerp(k, Math.sin(z * 19) > 0.35 && Math.abs(z) < 0.42 ? 0.92 : 0) },
  fusilier: { h: 0.2, w: 0.1, col: F('#6fb8e6', '#ffd83a', '#f4f6f2'), paint: (c, [a, b, k], x, y, z) => c.copy(y < -0.02 ? k : a).lerp(b, y > 0.055 || z < -0.4 ? 1 : 0) },
  papillon: { h: 0.46, w: 0.07, col: F('#f7f3dc', '#f6c62a', '#1f2126'), paint: (c, [a, b, k], x, y, z) => c.copy(a).lerp(b, smooth(0.05, -0.35, z)).lerp(k, Math.abs(z - 0.33) < 0.05 || Math.abs(z + 0.42) < 0.03 ? 1 : 0) },
  chirurgien: { h: 0.38, w: 0.09, col: F('#2f62c8', '#f4d23a', '#15203a'), paint: (c, [a, b, k], x, y, z) => c.copy(a).lerp(b, z < -0.45 || y > 0.2 ? 1 : 0).lerp(k, z > 0.36 ? 0.8 : 0) },
  clown: { h: 0.32, w: 0.13, col: F('#1f1c1c', '#f7f2e4', '#f0a322'), paint: (c, [a, b, k], x, y, z) => c.copy(a).lerp(b, Math.abs(z - 0.24) < 0.055 || Math.abs(z + 0.06) < 0.07 ? 1 : 0).lerp(k, z < -0.42 || (y < -0.09 && z > 0) ? 1 : 0) },
  perroquet: { h: 0.32, w: 0.15, col: F('#3fb7a8', '#e87a9a', '#4a78d8'), paint: (c, [a, b, k], x, y, z) => c.copy(a).lerp(b, Math.sin(z * 30 + y * 22) > 0.4 ? 0.5 : 0).lerp(k, z < -0.42 || y > 0.24 || z > 0.42 ? 0.9 : 0) },
  larve: { h: 0.24, w: 0.08, col: F('#c9f4ff', '#ffffff', '#7fe6ff'), paint: (c, [a, b, k], x, y, z) => c.copy(a).lerp(k, smooth(0, -0.5, z)).lerp(b, z > 0.3 ? 0.8 : 0) },
};
function fishGeo({ h, w, col, paint: P }) {
  const body = new THREE.SphereGeometry(1, 7, 9);
  body.rotateX(Math.PI / 2);
  const p = body.attributes.position;
  for (let i = 0; i < p.count; i++) { const z = p.getZ(i); const k = z < 0 ? (1 + z * 0.72) : 1 - z * z * 0.18; p.setXYZ(i, p.getX(i) * w * k, p.getY(i) * h * k, z * 0.5); }
  body.computeVertexNormals();
  const flat = (pts) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pts.flat(), 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(pts.map(() => [0.3, 0.8, 0]).flat(), 3)); return g; };
  const y = h * 0.62;
  const fins = flat([[0, 0.03, -0.44], [0, y, -0.72], [0, 0, -0.58], [0, -0.03, -0.44], [0, 0, -0.58], [0, -y, -0.72], [0, h * 0.72, 0.18], [0, h * 1.28, -0.2], [0, h * 0.42, -0.32], [0, -h * 0.72, 0.05], [0, -h * 0.4, -0.3], [0, -h * 1.12, -0.2]]);
  const eyes = [-1, 1].map((s) => bare(new THREE.OctahedronGeometry(0.03, 0)).translate(s * w * 0.72, h * 0.2, 0.33));
  const g = mergeGeometries([bare(body), fins, ...eyes]);
  const n0 = g.attributes.position.count - eyes[0].attributes.position.count * 2;
  let i = 0;
  return paint(g, (c, x, yy, z) => { if (i++ >= n0) c.set('#0f1114'); else P(c, col, x, yy, z); });
}

/** Un banc : chacun suit le centre à sa façon, et s'écarte de qui arrive trop vite. */
export class Shoal {
  constructor(root, kind, n, { at, R = 3, size = 0.3, speed = 1, flat = 0.5, seed = 1, glow = 0 }) {
    const r = rng(seed * 31 + n);
    this.mat = wet({ fish: true, side: THREE.DoubleSide, emissive: glow });
    const g = fishGeo(FISH[kind]);
    const a = new Float32Array(n * 2);
    this.m = new THREE.InstancedMesh(g, this.mat, n);
    this.m.frustumCulled = false;
    this.c = at.clone();
    this.R = R; this.speed = speed; this.flat = flat; this.n = n; this.fear = 0; this.shown = 1;
    this.f = Array.from({ length: n }, (_, i) => {
      a.set([r() * 6.3, 9 + r() * 5], i * 2);
      const q = V(r.range(-1, 1), r.range(-1, 1) * flat, r.range(-1, 1)).multiplyScalar(R);
      return { p: at.clone().add(q), v: V(r.range(-1, 1), 0, r.range(-1, 1)).multiplyScalar(speed), a: r() * 6.3, k: r.range(0.35, 1), w: r.range(0.5, 1.2) * (r() < 0.5 ? -1 : 1), h: r.range(-1, 1) * flat, s: size * r.range(0.75, 1.25), yaw: 0 };
    });
    g.setAttribute('aSwim', new THREE.InstancedBufferAttribute(a, 2));
    root.add(this.m);
  }

  /** `scare` : un point qui dérange, et à quelle distance. */
  update(dt, t, { scare, range = 1.7, floor, tame = false, eye, always = false } = {}) {
    this.fear = Math.max(0, this.fear - dt * 0.5);
    const { c, R } = this;
    if (!this.m.visible && !always) return;
    const kv = Math.min(1, dt * (1.6 + this.fear * 3));
    for (let i = 0; i < this.n; i++) {
      const f = this.f[i];
      const a = f.a + t * 0.28 * f.w * this.speed;
      const e = R * f.k * (1 + this.fear * 1.6);
      let [x, y, z] = [c.x + Math.cos(a) * e - f.p.x, c.y + f.h * R + Math.sin(t * 0.6 + f.a) * 0.15 - f.p.y, c.z + Math.sin(a * 1.13) * e - f.p.z];
      const d = Math.hypot(x, y, z) || 1;
      const v = Math.min(this.speed * (1.1 + this.fear * 2.4), d * 1.4) / d;
      x *= v; y *= v; z *= v;
      if (scare && !tame) { const [dx, dy, dz] = [f.p.x - scare.x, f.p.y - scare.y, f.p.z - scare.z]; const q = Math.hypot(dx, dy, dz) || 1; if (q < range) { const k = ((range - q) / range) * 5.5 / q; x += dx * k; y += dy * k * 0.6; z += dz * k; } }
      f.v.x += (x - f.v.x) * kv; f.v.y += (y - f.v.y) * kv; f.v.z += (z - f.v.z) * kv;
      f.p.addScaledVector(f.v, dt);
      if (floor) { const b = floor(f.p.x, f.p.z) + 0.25; if (f.p.y < b) f.p.y += (b - f.p.y) * Math.min(1, dt * 5); }
      if (f.p.y > -0.25) f.p.y = -0.25;
      const h = Math.hypot(f.v.x, f.v.z);
      if (h > 0.04) f.yaw += wrap(Math.atan2(f.v.x, f.v.z) - f.yaw) * Math.min(1, dt * 7);
      _m.compose(f.p, _q.setFromEuler(_e.set(-Math.atan2(f.v.y, h + 0.3) * 0.8, f.yaw, 0, 'YXZ')), _s.setScalar(i < this.n * this.shown ? f.s * (eye ? smooth(0.5, 1.4, f.p.distanceTo(eye)) : 1) : 0)); // personne ne se colle à l'objectif
      this.m.setMatrixAt(i, _m);
    }
    this.m.instanceMatrix.needsUpdate = true;
  }
}

/** Les poissons-clowns, chacun chez soi : ils sortent voir, puis rentrent. */
export function clowns(root, spots, seed = 4) {
  const all = spots.map(([x, y, z], i) => new Shoal(root, 'clown', 2, { at: V(x, y + 0.42, z), R: 0.42, size: 0.11, speed: 0.75, flat: 0.35, seed: seed + i }));
  return { all, update(dt, t, o) { for (const s of all) { s.m.visible = !o?.near || Math.hypot(s.c.x - o.near.x, s.c.z - o.near.z) < 22; s.update(dt, t, { scare: o?.scare, range: 0.9 }); } } };
}

/** Tortue verte : elle broute, elle remonte respirer, et personne ne se met entre elle et l'air. */
export class Turtle {
  constructor(s = 1) {
    this.root = new THREE.Group();
    const mat = wet();
    const shell = bare(new THREE.SphereGeometry(1, 18, 9, 0, Math.PI * 2, 0, Math.PI / 2));
    shell.scale(0.42, 0.2, 0.54);
    paint(shell, (c, x, y, z) => { const q = Math.min(Math.abs(Math.sin(x * 11)), Math.abs(Math.sin(z * 9.5 + (Math.abs(x) > 0.14 ? 0.8 : 0)))); c.set(q < 0.22 ? '#3f3a22' : '#7d7038').lerp(new THREE.Color('#a59a56'), q > 0.7 ? 0.5 : 0); });
    const under = paint(bare(new THREE.SphereGeometry(1, 14, 6, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2)).scale(0.4, 0.09, 0.52), (c) => c.set('#efe4b8'));
    const head = paint(bare(new THREE.SphereGeometry(0.12, 10, 8)).scale(0.85, 0.8, 1.25).translate(0, 0.02, 0.66), (c, x, y, z) => c.set(y > 0.03 ? '#6b6236' : '#d8cc92').lerp(new THREE.Color('#101010'), Math.abs(x) > 0.075 && Math.abs(y - 0.045) < 0.03 && z > 0.68 ? 1 : 0));
    const neck = paint(bare(new THREE.CylinderGeometry(0.075, 0.1, 0.24, 8)).rotateX(Math.PI / 2).translate(0, 0, 0.53), (c) => c.set('#b8ac70'));
    const body = new THREE.Mesh(mergeGeometries([shell, under, head, neck]), mat);
    this.root.add(body);
    const flip = (l, w) => { const g = bare(new THREE.SphereGeometry(1, 8, 6)).scale(l, 0.022, w); const p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, p.getZ(i) - (p.getX(i) / l + 1) ** 2 * w * 0.55); return paint(g.translate(l, 0, 0), (c, x, y, z) => c.set(Math.sin(x * 34) * Math.sin(z * 40) > 0.1 ? '#5a5330' : '#8d824a').lerp(new THREE.Color('#d9ce96'), y < -0.004 ? 0.7 : 0)); };
    this.fins = [[1, 0.36, 0.3, 0.13], [-1, 0.36, 0.3, 0.13], [1, 0.27, -0.42, 0.09], [-1, 0.27, -0.42, 0.09]].map(([side, x, z, w], i) => { const j = new THREE.Group(); j.position.set(side * x, -0.02, z); const m = new THREE.Mesh(flip(i < 2 ? 0.3 : 0.14, w), mat); m.scale.x = side; j.add(m); this.root.add(j); m.material.side = THREE.DoubleSide; return j; });
    this.root.scale.setScalar(s);
    this.v = 0;
    this.t = 0;
    this.path = null;
  }

  get position() { return this.root.position; }
  /** Va à un point, tranquillement. Rend vrai une fois arrivée. */
  go(p, dt, v = 0.75) {
    const q = this.root.position;
    const d = q.distanceTo(p);
    this.v += ((d < 0.25 ? 0 : v) - this.v) * Math.min(1, dt * 1.4);
    if (d < 0.25) return true;
    _p.copy(p).sub(q).normalize();
    q.addScaledVector(_p, Math.min(d, this.v * dt));
    const yaw = Math.atan2(_p.x, _p.z);
    if (Math.hypot(_p.x, _p.z) > 0.15) this.root.rotation.y += wrap(yaw - this.root.rotation.y) * Math.min(1, dt * 1.2);
    this.tilt = -Math.asin(Math.max(-0.8, Math.min(0.8, _p.y)));
    return false;
  }

  update(dt) {
    this.t += dt * (0.7 + this.v * 2.1);
    this.root.rotation.order = 'YXZ';
    this.root.rotation.x += ((this.graze ? 0.28 : this.tilt ?? 0) - this.root.rotation.x) * Math.min(1, dt * 1.5);
    const s = Math.sin(this.t);
    this.fins.forEach((j, i) => { const side = i % 2 ? -1 : 1; const k = i < 2 ? 0.25 + 0.6 * Math.min(1, this.v) : 0.16; j.rotation.set(Math.cos(this.t) * 0.28 * k, side * (i < 2 ? 0.42 + 0.22 * Math.cos(this.t) * k : 0.5), side * s * k); });
  }
}

/** Le grand corps qui passe : une baleine à bosse, et son temps à elle. */
export class Whale {
  constructor(s = 1) {
    this.root = new THREE.Group();
    this.u = { value: 0 };
    const rows = [[-7.6, 0.16, 0.3, 0.1], [-6, 0.34, 0.62, 0.1], [-4, 0.72, 1.05, 0.05], [-1.5, 1.28, 1.5, 0], [1, 1.62, 1.72, -0.05], [3.2, 1.66, 1.66, -0.1], [5, 1.42, 1.34, -0.1], [6.4, 0.98, 0.86, -0.02], [7.2, 0.42, 0.42, 0.05], [7.35, 0.02, 0.02, 0.08]];
    const S = 18;
    const pos = [];
    const ring = ([z, w, h, y]) => Array.from({ length: S + 1 }, (_, i) => { const a = (i / S) * Math.PI * 2; return [Math.sin(a) * w, y + Math.cos(a) * h * (Math.cos(a) > 0 ? 0.86 : 1.05), z]; });
    const all = rows.map(ring);
    for (let i = 0; i < all.length - 1; i++) for (let j = 0; j < S; j++) pos.push(...all[i][j], ...all[i + 1][j], ...all[i + 1][j + 1], ...all[i][j], ...all[i + 1][j + 1], ...all[i][j + 1]);
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.computeVertexNormals();
    const dark = new THREE.Color('#2f3c48');
    const pale = new THREE.Color('#dfe3dc');
    paint(g, (c, x, y, z) => { c.copy(dark).lerp(pale, smooth(-0.5, -1.05, y) * smooth(-5, -1, z)); if (y < -0.2 && z > 0.5 && Math.sin(Math.atan2(x, -y) * 26) > 0.35) c.multiplyScalar(0.62); });
    const parts = [g];
    const r = rng(9);
    for (let i = 0; i < 26; i++) { const z = r.range(4.6, 7); const w = 1.5 - (z - 4.6) * 0.4; const a = r.range(-1.2, 1.2); parts.push(paint(bare(new THREE.OctahedronGeometry(0.09, 0)).translate(Math.sin(a) * w * 0.92, Math.cos(a) * w * 0.8, z), (c) => c.set('#4a5a66'))); }
    parts.push(paint(bare(new THREE.ConeGeometry(0.42, 0.6, 5)).scale(0.35, 1, 1.5).rotateX(-0.5).translate(0, 1.35, -3), (c) => c.copy(dark)));
    const fluke = (s2) => { const q = bare(new THREE.SphereGeometry(1, 10, 6)).scale(1.35, 0.07, 0.5); const p = q.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, p.getZ(i) - ((p.getX(i) / 1.35 + 1) / 2) ** 2 * 0.9); return paint(q.translate(1.25, 0, 0).scale(s2, 1, 1).translate(0, 0.1, -7.9), (c, x, y) => c.copy(dark).lerp(pale, y < 0.09 ? 0.6 : 0)); };
    parts.push(fluke(1), fluke(-1));
    const bend = (sh) => { sh.uniforms.uBeat = this.u; sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nuniform float uBeat;').replace('#include <begin_vertex>', '#include <begin_vertex>\nfloat bz=clamp((2.5-position.z)/10.,0.,1.); transformed.y+=sin(uBeat-bz*2.4)*bz*bz*1.5;'); };
    const mat = wet({ side: THREE.DoubleSide });
    const was = mat.onBeforeCompile;
    mat.onBeforeCompile = (sh) => { was(sh); bend(sh); };
    mat.customProgramCacheKey = () => 'baleine';
    this.root.add(new THREE.Mesh(mergeGeometries(parts), mat));
    this.arms = [1, -1].map((side) => { const j = new THREE.Group(); j.position.set(side * 1.45, -0.5, 3.1); const q = bare(new THREE.SphereGeometry(1, 10, 6)).scale(2.1, 0.09, 0.42).translate(2, 0, 0); const p = q.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, p.getZ(i) - (p.getX(i) / 4) ** 2 * 1.1 + Math.sin(p.getX(i) * 5) * 0.05); const m = new THREE.Mesh(paint(q.scale(side, 1, 1), (c, x, y) => c.copy(pale).lerp(dark, y > 0.02 ? 0.35 : 0)), wet({ side: THREE.DoubleSide })); j.add(m); this.root.add(j); return j; });
    this.root.scale.setScalar(s);
    this.root.traverse((o) => { o.frustumCulled = false; });
  }

  update(dt, k = 1) { this.u.value += dt * 1.15 * k; const s = Math.sin(this.u.value * 0.5); this.arms.forEach((j, i) => { const side = i ? -1 : 1; j.rotation.set(0.1, side * 0.35, side * (-0.35 + s * 0.2)); }); }
}

// ------------------------------------------------------------ nager
/** Nager et plonger : Z avance vers où l'on regarde, E descend, Espace remonte. L'air ne tue pas : il fait remonter. */
export class Swim {
  constructor(G, { lagoon, floor, wall, keep, top = 1.75 }) {
    Object.assign(this, { G, lagoon, floor: floor ?? ((x, z) => lagoon.read(x, z, 0)), wall, bounds: keep, top, p: V(0, -0.2, 0), v: V(0, 0, 0), yaw: 0, tilt: 0, air: 1, on: false, auto: false, kick: 0, calm: 1, dive: true, still: 0, roll: 0 });
    this.eye = 0.35; this.dist = 3.6; this.free = true; this.camera = true; this.up_ = 0;
  }

  keysHud() {
    const u = this.under;
    return [['forward', 'nager'], ...(this.dive ? [['use', u ? 'descendre' : 'plonger'], [this.rise === 'Space' ? 'Espace' : 'crouch', 'remonter']] : []), ['Souris', 'regarder'], ['hint', 'indice'], ['photo', 'photo'], ...(this.extra ?? [])];
  }

  /** Remonter, c'est Espace. Si Espace sert déjà à autre chose, c'est la touche « s'accroupir ». */
  get rise() { const k = this.G.opt.keys; return Object.entries(k).some(([a, c]) => c === 'Space' && a !== 'crouch') ? k.crouch : 'Space'; }
  get riseName() { return this.rise === 'Space' ? 'Espace' : this.G.ui.key('crouch'); }
  get under() { return this.p.y < -0.55; }
  /** La caméra est dans l'eau, ou dehors. Jamais entre les deux. */
  cam(pos) {
    const { boat, p } = this;
    if (boat && pos.y > -0.8) { // et jamais dans la coque : elle se rapproche de Nell
      const c = Math.cos(boat.yaw);
      const s = Math.sin(boat.yaw);
      const [ox, oy, oz] = [pos.x, pos.y, pos.z];
      for (let k = 0; k <= 0.85; k += 0.05) {
        pos.set(ox + (p.x - ox) * k, oy + (p.y + 0.5 - oy) * k, oz + (p.z - oz) * k);
        const [x, z] = [pos.x - boat.x, pos.z - boat.z];
        if (Math.abs(x * c - z * s) > 1.35 || Math.abs(x * s + z * c) > 5.2) break;
      }
    }
    pos.y = this.under ? Math.min(pos.y, -0.32) : Math.max(pos.y, 0.36);
  }
  place(x, y, z, yaw) { this.p.set(x, y, z); this.v.set(0, 0, 0); this.yaw = yaw; this.tilt = 0; this.pose(0); }
  start() { const { G } = this; this.on = true; G.ride = this; G.nell.want = 'swim'; G.yaw = this.yaw + Math.PI; G.pitch = -0.12; G.camD = undefined; }
  stop() { this.on = false; this.G.ride = null; const n = this.G.nell; n.want = 'stand'; n.kick = undefined; n.body.rotation.set(0, 0, 0); n.body.position.set(0, 0, 0); }
  step(dt) {
    const { G, p, v } = this;
    const K = G.keys;
    let go = 0;
    let side = 0;
    let up = 0;
    if (!G.busy && !this.hold) {
      go = (G.act('forward') || K.has('ArrowUp') ? 1 : 0) - (G.act('back') || K.has('ArrowDown') ? 0.6 : 0);
      side = (G.act('right') || K.has('ArrowRight') ? 1 : 0) - (G.act('left') || K.has('ArrowLeft') ? 1 : 0);
      if (this.dive) up = (K.has(this.rise) ? 1 : 0) - (G.act('use') && !G.spot ? 1 : 0);
      if (G.auto_) [go, side, up] = G.auto_();
      if (go || side || up) this.touched = true;
    }
    const fast = (G.opt.run === 'toggle' ? G.running : G.act('run')) && !this.slow ? 1.55 : 1;
    const top = this.top * fast * (this.lag ?? 1);
    const cp = Math.cos(G.pitch);
    // en surface, on avance à plat ; dessous, on va vers où l'on regarde
    const lift = this.under ? Math.sin(G.pitch) * go : 0;
    const w = _p.set((-Math.sin(G.yaw) * go * cp + Math.cos(G.yaw) * side * 0.7), lift + up * 0.85, (-Math.cos(G.yaw) * go * cp - Math.sin(G.yaw) * side * 0.7));
    if (w.length() > 1) w.normalize();
    w.multiplyScalar(top);
    if (this.drift) w.add(this.drift);
    if (this.air <= 0 && this.under) { this.rising = true; }
    if (this.rising) { w.y = Math.max(w.y, 1.5); if (!this.under) this.rising = false; }
    if (!up && !this.under && p.y > -0.6) w.y += (-0.22 - p.y) * 2.4; // on flotte
    v.lerp(w, 1 - Math.exp(-dt * (go || side || up ? 2.4 : 1.7)));
    p.addScaledVector(v, dt);
    const top0 = -0.2 + Math.sin(G.t * 1.2) * 0.03;
    if (p.y > top0) { p.y = top0; v.y = Math.min(0, v.y); }
    const b = this.floor(p.x, p.z) + 0.55;
    if (p.y < b) { p.y += (b - p.y) * Math.min(1, dt * 9); v.y = Math.max(0, v.y); }
    this.bounds?.(p, v);
    this.wall?.(p, v);
    // l'air : deux minutes d'histoire tiennent dans un souffle
    const was = this.under;
    if (this.under) { if (!G.busy) this.air = Math.max(0, this.air - dt / (this.breath ?? 34) * (fast > 1 ? 1.3 : 1)); } else this.air = Math.min(1, this.air + dt / 1.6);
    if (this.wasUnder !== was) { this.wasUnder = was; this.G.audio.fx(was ? 'plunge' : 'breathe'); this.flip?.(was); }
    const sp = v.length();
    this.speed = sp;
    this.still = sp < 0.25 ? this.still + dt : 0;
    if (Math.hypot(v.x, v.z) > 0.2) this.yaw += wrap(Math.atan2(v.x, v.z) - this.yaw) * Math.min(1, dt * 5);
    this.tilt += ((sp > 0.25 ? Math.max(-1.2, Math.min(1.2, Math.atan2(v.y, Math.hypot(v.x, v.z) + 0.25))) : this.under ? 0.12 : 0.1) - this.tilt) * Math.min(1, dt * 3);
    this.kick += (Math.min(1, sp / 1.4) - this.kick) * Math.min(1, dt * 3);
    this.swum = (this.swum ?? 0) + sp * dt;
    if (sp > 0.6 && Math.floor(this.swum / 1.7) !== this.beat) { this.beat = Math.floor(this.swum / 1.7); G.audio.fx(this.under ? 'finkick' : 'paddle'); }
    if (this.under && Math.random() < dt * 0.55) this.bubbles?.(this.G.nell.head());
    this.pose(dt);
  }

  pose(dt = 0) {
    const n = this.G.nell;
    const { p } = this;
    n.position.copy(p);
    n.yaw = n.root.rotation.y = this.yaw;
    n.speed = 0;
    n.kick = this.kick;
    this.up_ += ((this.sign ? 1 : 0) - this.up_) * Math.min(1, dt * 4);
    if (this.on && n.want !== 'record') n.want = this.sign ?? 'swim';
    const a = (Math.PI / 2 - this.tilt) * (1 - this.up_) + 0.16 * this.up_; // allongé, ventre vers le fond ; debout pour parler avec les mains
    n.body.rotation.x = a;
    n.body.position.set(0, -0.95 * Math.cos(a), -0.95 * Math.sin(a));
  }
}

/** Un autre nageur : il va d'un point à l'autre, ou se tient debout dans l'eau pour parler avec les mains. */
export class Diver {
  constructor(G, h, floor) { Object.assign(this, { G, h, floor, p: V(0, -1, 0), yaw: 0, tilt: 0, v: 0, up: 0, sign: null }); h.kick = 0.3; h.solid = false; }
  place(x, y, z, yaw) { this.p.set(x, y, z); this.yaw = yaw; this.v = 0; this.pose(); }
  /** Rend vrai quand le point est atteint. */
  go(q, dt, speed = 1.7) {
    _p.copy(q).sub(this.p);
    const d = _p.length();
    this.v += ((d < 0.35 ? 0 : Math.min(speed, d * 1.2)) - this.v) * Math.min(1, dt * 2);
    if (d > 0.05) this.p.addScaledVector(_p, (this.v * dt) / d);
    const b = this.floor(this.p.x, this.p.z) + 0.6;
    if (this.p.y < b) this.p.y += (b - this.p.y) * Math.min(1, dt * 6);
    this.p.y = Math.min(-0.22, this.p.y);
    if (this.v > 0.25) { this.yaw += wrap(Math.atan2(_p.x, _p.z) - this.yaw) * Math.min(1, dt * 3.5); this.tilt += (Math.atan2(_p.y, Math.hypot(_p.x, _p.z) + 0.3) - this.tilt) * Math.min(1, dt * 2.5); }
    return d < 0.4;
  }

  face(q, dt) { this.yaw += wrap(Math.atan2(q.x - this.p.x, q.z - this.p.z) - this.yaw) * Math.min(1, dt * 4); }
  update(dt) {
    const stand = this.sign || this.v < 0.22;
    this.up += ((stand ? 1 : 0) - this.up) * Math.min(1, dt * 2.6);
    this.h.want = this.sign ?? (stand ? 'float' : 'swim');
    this.h.kick += ((stand ? 0.35 : 0.3 + this.v * 0.4) - this.h.kick) * Math.min(1, dt * 3);
    this.pose();
  }

  pose() {
    const { h, p } = this;
    const a = (Math.PI / 2 - this.tilt) * (1 - this.up) + 0.16 * this.up;
    h.position.copy(p);
    h.yaw = h.root.rotation.y = this.yaw;
    h.speed = 0;
    h.body.rotation.x = a;
    h.body.position.set(0, -0.95 * Math.cos(a), -0.95 * Math.sin(a));
  }
}

/** Les crevettes-pistolets, rendues visibles : une étincelle à chaque claquement. `life` : de 0 à 1. */
export class Clicks {
  constructor(root, spots, n = 60) {
    this.spots = spots; this.n = n; this.i = 0; this.life = 1;
    this.p = new Float32Array(n * 3).fill(-999);
    this.a = new Float32Array(n);
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(this.p, 3));
    g.setAttribute('aA', new THREE.BufferAttribute(this.a, 1));
    this.u = { uH: { value: 720 }, uC: { value: new THREE.Color('#fff3b0') } };
    this.m = new THREE.Points(g, new THREE.ShaderMaterial({
      uniforms: this.u, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
      vertexShader: 'attribute float aA; varying float vA; uniform float uH; void main(){ vA=aA; vec4 q=viewMatrix*vec4(position,1.); gl_PointSize=min(60.,(.1+aA*.16)*uH/-q.z); gl_Position=projectionMatrix*q; }',
      fragmentShader: 'varying float vA; uniform vec3 uC; void main(){ vec2 q=gl_PointCoord-.5; float d=length(q)*2.; float a=smoothstep(1.,0.,d); float s=max(0.,1.-abs(q.x)*22.)*smoothstep(.5,.0,abs(q.y))+max(0.,1.-abs(q.y)*22.)*smoothstep(.5,.0,abs(q.x)); gl_FragColor=vec4(uC*(a*a*a*1.4+s*.8)*vA,1.); }',
    }));
    this.m.frustumCulled = false;
    this.m.renderOrder = 3;
    root.add(this.m);
  }

  /** Ce qui claque autour de `at` : rend la densité entendue, de 0 à 1. */
  update(dt, at, R = 11) {
    this.u.uH.value = innerHeight;
    for (let i = 0; i < this.n; i++) this.a[i] *= Math.exp(-dt * 11);
    let tries = Math.floor(dt * 260 * this.life + Math.random());
    while (tries-- > 0) {
      const s = this.spots[Math.floor(Math.random() * this.spots.length)];
      if (!s || Math.hypot(s[0] - at.x, s[2] - at.z) > R) continue;
      const j = this.i++ % this.n;
      this.p.set([s[0] + (Math.random() - 0.5) * 0.5, s[1] + 0.12 + Math.random() * 0.35, s[2] + (Math.random() - 0.5) * 0.5], j * 3);
      this.a[j] = 0.7 + Math.random() * 0.5;
    }
    this.m.geometry.attributes.position.needsUpdate = true;
    this.m.geometry.attributes.aA.needsUpdate = true;
  }
}

/** Combien ça vit, ici : 1 sur le récif, 0 au milieu du rond, un peu partout ailleurs. */
export function alive(x, z) {
  const near = smooth(34, 12, Math.hypot(x - ALIVE.x, (z - ALIVE.z) * 1.25));
  return Math.max(0.12, near) * smooth(SCAR.r - 7, SCAR.r + 13, Math.hypot(x - SCAR.x, z - SCAR.z));
}

/** Un câble posé entre des points, qui s'allonge derrière le nageur. */
export class Cable {
  constructor(root, n = 90, color = '#f2a03a') {
    this.max = n;
    this.pts = [];
    this.pos = new Float32Array(n * 2 * 3);
    const idx = [];
    for (let i = 0; i < n - 1; i++) idx.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2);
    this.g = new THREE.BufferGeometry();
    this.g.setAttribute('position', new THREE.BufferAttribute(this.pos, 3));
    this.g.setIndex(idx);
    this.m = new THREE.Mesh(this.g, new THREE.MeshBasicMaterial({ color, side: THREE.DoubleSide }));
    this.m.frustumCulled = false;
    root.add(this.m);
  }

  /** Le fil accepte toujours un point de plus : s'il est trop long, on en garde un sur deux. */
  add(p) { if (this.pts.length >= this.max - 1) this.pts = this.pts.filter((_, i) => i % 2 === 0); this.pts.push(p.clone()); }
  update(head, cam, w = 0.022) {
    const l = head ? [...this.pts, head] : this.pts;
    this.g.setDrawRange(0, Math.max(0, l.length - 1) * 6);
    const s = V(0, 0, 0);
    const d = V(0, 0, 0);
    l.forEach((p, i) => { d.copy(l[Math.min(l.length - 1, i + 1)]).sub(l[Math.max(0, i - 1)]); s.copy(cam).sub(p).cross(d).normalize().multiplyScalar(w); this.pos.set([p.x + s.x, p.y + s.y, p.z + s.z, p.x - s.x, p.y - s.y, p.z - s.z], i * 6); });
    this.g.attributes.position.needsUpdate = true;
  }
}

// ------------------------------------------------------------ bulles, plancton, rais de lumière
/** Des bulles qui montent. */
export class Bubbles {
  constructor(root, n = 70) {
    this.p = new Float32Array(n * 3).fill(-999);
    this.a = Array.from({ length: n }, () => ({ t: 9 }));
    this.i = 0;
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(this.p, 3));
    const c = document.createElement('canvas'); c.width = c.height = 32;
    const x = c.getContext('2d'); x.strokeStyle = '#fff'; x.lineWidth = 3; x.beginPath(); x.arc(16, 16, 11, 0, 7); x.stroke(); x.fillStyle = 'rgba(255,255,255,.25)'; x.fill(); x.fillStyle = '#fff'; x.beginPath(); x.arc(12, 11, 3, 0, 7); x.fill();
    this.m = new THREE.Points(g, new THREE.PointsMaterial({ map: new THREE.CanvasTexture(c), size: 0.07, transparent: true, depthWrite: false, opacity: 0.8 }));
    this.m.frustumCulled = false;
    this.m.renderOrder = 1;
    root.add(this.m);
  }
  emit(q, n = 3) { for (let k = 0; k < n; k++) { const j = this.i++ % this.a.length; this.a[j] = { t: 0, x: Math.random() * 6 }; this.p.set([q.x + (Math.random() - 0.5) * 0.12, q.y + Math.random() * 0.1, q.z + (Math.random() - 0.5) * 0.12], j * 3); } }
  update(dt, t) { this.a.forEach((b, j) => { if (b.t > 8) return; b.t += dt; const y = this.p[j * 3 + 1] + dt * (this.fall ? -0.32 : 0.75); if (y > -0.03) { b.t = 9; this.p[j * 3 + 1] = -999; return; } this.p[j * 3 + 1] = y; this.p[j * 3] += Math.sin(t * 5 + b.x) * dt * 0.12; }); this.m.geometry.attributes.position.needsUpdate = true; }
}

/** Le plancton : poussière le jour, étoiles la nuit, là où l'on bouge. */
export class Plankton {
  constructor(root, { n = 500, R = 6, night = false } = {}) {
    this.R = R; this.night = night; this.n = n;
    const p = new Float32Array(n * 3);
    for (let i = 0; i < p.length; i++) p[i] = (Math.random() - 0.5) * 2 * R;
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(p, 3));
    this.k = new Float32Array(n).fill(night ? 0 : 1);
    g.setAttribute('aK', new THREE.BufferAttribute(this.k, 1));
    this.u = { uAt: { value: V(0, 0, 0) }, uR: { value: R }, uSize: { value: night ? 0.05 : 0.018 }, uC: { value: new THREE.Color(night ? '#7ff2ff' : '#dff6f2') }, uA: { value: night ? 1 : 0.35 }, uH: { value: 720 } };
    this.m = new THREE.Points(g, new THREE.ShaderMaterial({
      uniforms: this.u, transparent: true, depthWrite: false, blending: night ? THREE.AdditiveBlending : THREE.NormalBlending,
      vertexShader: 'attribute float aK; varying float vA; uniform float uSize,uR,uH; uniform vec3 uAt; void main(){ vec4 q=viewMatrix*vec4(position,1.); float d=length(position-uAt); vA=aK*smoothstep(uR,uR*.6,d); if(position.y>-.05) vA=0.; gl_PointSize=min(26.,uSize*(.6+aK*.7)*uH/-q.z); gl_Position=projectionMatrix*q; }',
      fragmentShader: 'varying float vA; uniform vec3 uC; uniform float uA; void main(){ float d=length(gl_PointCoord-.5)*2.; float a=smoothstep(1.,.0,d); gl_FragColor=vec4(uC,a*a*vA*uA); }',
    }));
    this.m.frustumCulled = false;
    this.m.renderOrder = 3;
    root.add(this.m);
  }

  /** `stir` : [point, rayon, force] qui remuent l'eau. */
  update(dt, t, at, stir = []) {
    const p = this.m.geometry.attributes.position.array;
    const { R, k } = this;
    this.u.uAt.value.copy(at);
    this.u.uH.value = innerHeight;
    const c = [at.x, at.y, at.z];
    for (let i = 0; i < this.n; i++) {
      for (let q = 0; q < 3; q++) { const j = i * 3 + q; p[j] += Math.sin(t * 0.4 + i * (1.3 + q)) * dt * 0.05; const d = p[j] - c[q]; if (d > R) p[j] -= 2 * R; else if (d < -R) p[j] += 2 * R; }
      if (!this.night) continue;
      k[i] *= Math.exp(-dt * 1.15);
      for (const [o, rad, f] of stir) { const d = Math.hypot(p[i * 3] - o.x, p[i * 3 + 1] - o.y, p[i * 3 + 2] - o.z); if (d < rad) k[i] = Math.min(1.4, k[i] + dt * f * 7 * (1 - d / rad)); }
      if (Math.random() < dt * 0.012) k[i] = 0.7;
    }
    this.m.geometry.attributes.position.needsUpdate = true;
    if (this.night) this.m.geometry.attributes.aK.needsUpdate = true;
  }
}

/** Des rais de soleil qui plongent et se balancent. */
export function beams(root, list) {
  const pos = [];
  const uv = [];
  for (const [x, z, w, h] of list) { const a = 0.6; const [cx, cz] = [Math.cos(a) * w, Math.sin(a) * w]; const lx = h * 0.32; const q = [[-cx, 0, -cz, 0, 1], [cx, 0, cz, 1, 1], [cx * 2 + lx, -h, cz * 2, 1, 0], [-cx * 2 + lx, -h, -cz * 2, 0, 0]]; for (const i of [0, 1, 2, 0, 2, 3]) { pos.push(x + q[i][0], q[i][1], z + q[i][2]); uv.push(q[i][3], q[i][4]); } }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  const u = { uSeaT: aqua.uSeaT, uK: { value: 1 } };
  const m = new THREE.Mesh(g, new THREE.ShaderMaterial({
    uniforms: u, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending,
    vertexShader: 'varying vec2 vU; varying float vS; varying float vD; uniform float uSeaT; void main(){ vU=uv; vec3 p=position; p.x+=sin(uSeaT*.35+position.z)*(1.-uv.y)*.7; vS=position.x*.31+position.z*.17; vec4 q=viewMatrix*modelMatrix*vec4(p,1.); vD=-q.z; gl_Position=projectionMatrix*q; }',
    fragmentShader: 'varying vec2 vU; varying float vS; varying float vD; uniform float uSeaT,uK; void main(){ float a=smoothstep(0.,.5,vU.x)*smoothstep(1.,.5,vU.x); a*=.6+.4*sin(uSeaT*.7+vS*9.+vU.x*7.); a*=smoothstep(0.,.55,vU.y)*smoothstep(1.4,4.,vD)*smoothstep(26.,12.,vD); gl_FragColor=vec4(vec3(.65,.95,.9)*a*.4*uK,1.); }',
  }));
  m.frustumCulled = false;
  m.renderOrder = 3;
  root.add(m);
  return u;
}

/** Le micro de VATO : un bidon de métal, une grille, un œil de cuivre. */
export function hydrophone(k, x, y, z, { ear = true } = {}) {
  k.at(x, y, z);
  k.cyl(0.05, 0.16, 0.5, '#8a8f86', 0, -0.05, 0, { seg: 8 }).cyl(0.2, 0.2, 0.05, '#6f746c', 0, 0, 0, { seg: 12 });
  if (ear) { k.ball(0.17, '#c98a4a', 0, 0.62, 0, { seg: 12, seg2: 9 }); for (let i = 0; i < 4; i++) k.add(new THREE.TorusGeometry(0.19, 0.012, 5, 16), '#e0b070', { p: [0, 0.62, 0], r: [0, (i * Math.PI) / 4, 0] }); } else { k.add(new THREE.CylinderGeometry(0.3, 0.12, 0.34, 14, 1, true), '#c98a4a', { p: [0, 0.62, 0.1], r: [Math.PI / 2 - 0.4, 0, 0], tint: '#e8bf80' }).cyl(0.13, 0.13, 0.05, '#3a332a', 0, 0.55, 0, { r: [Math.PI / 2 - 0.4, 0, 0] }); }
  k.box(0.2, 0.09, 0.012, '#d9c48a', 0, 0.2, 0.12);
  k.at();
}
/** Une ancre, et la chaîne qui en part. */
export function anchorMesh(k, x, y, z) {
  k.at(x, y, z, 0.7);
  k.cyl(0.05, 0.06, 1.5, '#5a5f62', 0, 0, 0, { r: [1.2, 0, 0], seg: 7 });
  for (const s of [-1, 1]) k.add(new THREE.TorusGeometry(0.5, 0.05, 6, 9, 1.1), '#5a5f62', { p: [0, 0.18, -0.6], r: [0, s > 0 ? 0.3 : Math.PI - 0.3, 0.5] }).box(0.24, 0.05, 0.34, '#6a6f72', s * 0.46, 0.4, -0.72, { r: [0.5, 0, s * 0.5] });
  k.at();
}
/** La chaîne : des maillons posés sur le fond, puis qui montent. */
export function chain(points, link = 0.17) {
  const c = new THREE.CatmullRomCurve3(points.map((q) => V(...q)));
  const L = c.getLength();
  const n = Math.floor(L / (link * 0.72));
  const g = paint(bare(new THREE.TorusGeometry(link * 0.42, link * 0.1, 4, 8)).scale(0.7, 1.15, 1).rotateX(Math.PI / 2), (q) => q.set('#7c8387'));
  const m = new THREE.InstancedMesh(g, wet(), n);
  for (let i = 0; i < n; i++) { const u = i / n; const d = c.getTangentAt(u); _m.compose(c.getPointAt(u), _q.setFromUnitVectors(V(0, 0, 1), d).multiply(new THREE.Quaternion().setFromAxisAngle(V(0, 0, 1), i % 2 ? 1.57 : 0)), _s.setScalar(1)); m.setMatrixAt(i, _m); }
  m.computeBoundingSphere();
  return m;
}
