// La mangrove : un seul relief, une seule mer qui monte et descend, et tout ce qui vit entre les deux.
import * as THREE from 'three';
import { Kit, MAT, instances, leafCluster, relief, rng, smooth } from './kit.js';
import { dot } from './city.js';

// ------------------------------------------------------------ le plan : chenaux [x, z, demi-largeur, fond]
export const MAIN = [[0, 31, 2.4, -0.2], [1, 24, 3.2, -1.5], [3, 12, 3.8, -2.5], [-9, -10, 4, -2.9], [6, -34, 4.4, -2.9], [-14, -58, 4, -2.95], [-4, -84, 4.6, -2.9], [10, -106, 6, -2.8], [8, -128, 8, -2.7]];
export const OLD = [[6, -34, 3, -2.6], [24, -41, 2.7, -2], [40, -30, 2.7, -2], [58, -38, 2.8, -2], [72, -24, 2.9, -2], [78, -10, 5, -2.2]];
export const DEAD = [[[24, -41, 2.6, -2], [35, -57, 3, -2], [36, -66, 3.8, -2.1]], [[40, -30, 2.6, -2], [45, -12, 3, -2], [42, -4, 3.8, -2.1]], [[58, -38, 2.6, -2], [75, -48, 3, -2], [84, -51, 3.8, -2.1]]];
export const LOW = -2.35; // basse mer ordinaire
export const HIGH = 0.72; // pleine mer
const [X0, X1, Z0, Z1, NX, NZ] = [-78, 104, -192, 66, 146, 206];
const FIRM = [[[9, -117], [4, -127], [-9, -133], [-21, -141]], [[4, -127], [14, -136], [24, -139], [38, -133]], [[-9, -133], [-3, -146], [5, -152]], [[14, -136], [5, -152]]];

/** Distance d'un point à une ligne brisée ; renvoie aussi le segment et la position dessus. */
export function along(line, x, z) {
  let best = { d: 1e9 };
  for (let i = 0; i < line.length - 1; i++) {
    const [ax, az] = line[i];
    const [bx, bz] = line[i + 1];
    const dx = bx - ax;
    const dz = bz - az;
    const L = dx * dx + dz * dz;
    const u = Math.min(1, Math.max(0, ((x - ax) * dx + (z - az) * dz) / L));
    const d = Math.hypot(x - ax - dx * u, z - az - dz * u);
    if (d < best.d) best = { d, i, u, dx: dx / Math.sqrt(L), dz: dz / Math.sqrt(L), w: line[i][2] + (line[i + 1][2] - line[i][2]) * u, y: line[i][3] + (line[i + 1][3] - line[i][3]) * u };
  }
  return best;
}

/** Où la vase porte (0) et où elle avale (1). */
function softness(x, z) {
  if (z > -112) return 0.35 + 0.3 * smooth(-0.2, 0.5, relief(x * 5, z * 5));
  const d = Math.min(...FIRM.map((l) => along(l, x, z).d));
  return smooth(1.5, 3, d + relief(x * 6, z * 6) * 0.9);
}

/** Le relief, calculé une fois : hauteur, courant, tenue du sol. `wide` : le chenal a été élargi à la machine. */
export class Shore {
  constructor({ wide = false } = {}) {
    this.wide = wide;
    this.data = new Float32Array(NX * NZ * 4);
    for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) {
      const x = X0 + ((X1 - X0) * i) / (NX - 1);
      const z = Z0 + ((Z1 - Z0) * j) / (NZ - 1);
      this.data.set(this.make(x, z), (j * NX + i) * 4);
    }
    this.map = new THREE.DataTexture(this.data, NX, NZ, THREE.RGBAFormat, THREE.FloatType);
    this.map.magFilter = this.map.minFilter = THREE.NearestFilter; // interpolé à la main dans les shaders
    this.map.needsUpdate = true;
  }

  make(x, z) {
    let y = 0.12 + relief(x * 2.2, z * 2.2) * 0.3;
    const home = smooth(25, 33, z - Math.abs(x) * 0.12 + relief(x * 2, 9) * 2);
    y += (1.5 + relief(x * 1.4, z * 1.4) * 0.25 + smooth(46, 66, z) * 1.6 - y) * home;
    const bay = smooth(-111, -124, z + relief(x * 2, 3) * 5);
    y += (-1.55 + (z + 124) * 0.011 + relief(x * 3.4, z * 3.4) * 0.16 - y) * bay;
    y -= smooth(-176, -191, z) * 1.6; // le large
    let fx = 0;
    let fz = 0;
    const cut = (line, flow, k = 1) => {
      const c = along(line, x, z);
      const w = c.w * k;
      const t = smooth(w + 2.1, w * 0.45, c.d) * (1 - smooth(-118, -132, z));
      if (y > c.y) y += (c.y + relief(x * 5, z * 5) * 0.16 - y) * t;
      if (t > 0.02 && flow) { fx += c.dx * t * flow; fz += c.dz * t * flow; }
    };
    for (const d of DEAD) cut(d, 0);
    cut(OLD, -1); // le vieux chenal se jette dans le grand : son courant va vers lui
    cut(MAIN, 1, this.wide && z < 6 ? 1.75 : 1);
    if (bay > 0.5 && !fx && !fz) fz = -0.35;
    const L = Math.hypot(fx, fz);
    if (L > 1) { fx /= L; fz /= L; }
    return [y, fx, fz, softness(x, z)];
  }

  /** Lecture interpolée : [hauteur, courant x, courant z, mollesse]. */
  read(x, z, k) {
    const a = Math.min(NX - 1.001, Math.max(0, ((x - X0) / (X1 - X0)) * (NX - 1)));
    const b = Math.min(NZ - 1.001, Math.max(0, ((z - Z0) / (Z1 - Z0)) * (NZ - 1)));
    const i = Math.floor(a);
    const j = Math.floor(b);
    const u = a - i;
    const v = b - j;
    const q = (j * NX + i) * 4 + k;
    const D = this.data;
    return (D[q] * (1 - u) + D[q + 4] * u) * (1 - v) + (D[q + NX * 4] * (1 - u) + D[q + NX * 4 + 4] * u) * v;
  }
}

const SAMPLE = /* glsl */ `
  uniform sampler2D uLand;
  vec4 land(vec2 p){
    vec2 q=clamp((p-vec2(${X0.toFixed(1)},${Z0.toFixed(1)}))/vec2(${(X1 - X0).toFixed(1)},${(Z1 - Z0).toFixed(1)}),0.,1.)*vec2(${(NX - 1).toFixed(1)},${(NZ - 1).toFixed(1)});
    ivec2 i=ivec2(min(floor(q),vec2(${(NX - 2).toFixed(1)},${(NZ - 2).toFixed(1)}))); vec2 f=q-vec2(i);
    return mix(mix(texelFetch(uLand,i,0),texelFetch(uLand,i+ivec2(1,0),0),f.x),mix(texelFetch(uLand,i+ivec2(0,1),0),texelFetch(uLand,i+ivec2(1,1),0),f.x),f.y);
  }
  float h1(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5); }
  float n1(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+vec2(1,1)),f.x),f.y); }`;

/** Le sol : vase mouillée qui brille juste au-dessus de l'eau, rides là où elle porte. */
export function groundMesh(root, G, shore, sea) {
  const geo = new THREE.PlaneGeometry(X1 - X0, Z1 - Z0, NX - 1, NZ - 1).rotateX(-Math.PI / 2).translate((X0 + X1) / 2, 0, (Z0 + Z1) / 2);
  const p = geo.attributes.position;
  const col = new Float32Array(p.count * 3);
  const c = new THREE.Color();
  const D = shore.data;
  const [mud, dark, silt, sand, sand2, moss] = ['#7d6a55', '#4d443a', '#a3937a', '#c79f6c', '#b5885a', '#7f8a4c'].map((x) => new THREE.Color(x));
  const r = rng(8);
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i);
    const z = p.getZ(i);
    const y = D[i * 4];
    p.setY(i, y);
    c.copy(mud).lerp(dark, smooth(-0.2, -2.6, y) * 0.8);
    if (z < -112) c.copy(silt).lerp(dark, D[i * 4 + 3] * 0.95);
    c.lerp(moss, smooth(0.15, 0.6, y) * 0.5 * (0.5 + relief(x * 4, z * 4)));
    c.lerp(sand, smooth(0.85, 1.35, y)).lerp(sand2, smooth(0.9, 1.4, y) * (0.35 + 0.4 * relief(x * 3, z * 3)));
    if (z > 46) c.lerp(moss, smooth(46, 56, z) * 0.7);
    c.multiplyScalar(0.93 + r() * 0.1).toArray(col, i * 3);
  }
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  geo.computeVertexNormals();
  const m = new THREE.MeshStandardMaterial({ vertexColors: true });
  const u = { uLand: { value: shore.map }, uSea: sea, uSky: G.sky.u.uMid, uSkyLow: G.sky.u.uLow, uDimG: G.sky.u.uDim };
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, u);
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vG;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvG=(modelMatrix*vec4(position,1.)).xyz;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vG; uniform float uSea,uDimG; uniform vec3 uSky,uSkyLow; ${SAMPLE}`)
      .replace('#include <opaque_fragment>', `
        float mudK=1.-smoothstep(.75,1.15,vG.y);
        vec4 L=land(vG.xz);
        float firm=(1.-smoothstep(.25,.6,L.a))*step(vG.z,-110.);
        float grain=n1(vG.xz*7.)*.6+n1(vG.xz*19.)*.4;
        float rib=sin(vG.z*7.5+n1(vG.xz*.8)*7.+vG.x*1.3);
        outgoingLight*=.9+.2*grain;
        outgoingLight*=1.+firm*rib*.16;
        float wet=mudK*(1.-smoothstep(.05,1.5,vG.y-uSea+n1(vG.xz*1.7)*.5))+mudK*.35*step(vG.z,-108.);
        wet=clamp(wet,0.,1.);
        outgoingLight*=mix(1.,.66,wet);
        vec3 eye=normalize(cameraPosition-vG);
        float fr=pow(1.-clamp(eye.y,0.,1.),2.5);
        float film=smoothstep(.35,.75,n1(vG.xz*.55)+L.a*.25-firm*rib*.12);
        float soft=L.a*step(vG.z,-110.);
        outgoingLight*=1.-soft*.28;
        outgoingLight+=mix(uSkyLow,uSky,.6)*uDimG*wet*(.05+fr*mix(.36,.62,step(vG.z,-110.)))*film*(1.-soft*.62);
        #include <opaque_fragment>`);
  };
  const land = new THREE.Mesh(geo, m);
  land.receiveShadow = true;
  root.add(land);
  return land;
}

/** L'eau : profondeur, courant, reflet des arbres, écume au bord ; et le plancton la nuit. */
export function tideWater(root, G, shore, sea) {
  const s = G.sky.u;
  const u = {
    uTop: s.uTop, uMid: s.uMid, uLow: s.uLow, uSunC: s.uSunC, uSun: s.uSun, uTime: s.uTime, uDim: s.uDim, uFog: { value: G.sky.fogColor }, uNear: { value: 20 }, uFar: { value: 120 },
    uLand: { value: shore.map }, uSea: sea, uFlow: { value: 1 }, uGlow: { value: 0 }, uBoat: { value: new THREE.Vector4(0, 0, 0, 0) }, uTrees: { value: 1 },
    uDeep: { value: new THREE.Color('#2f5a50') }, uClear: { value: new THREE.Color('#7f9a6c') }, uLeaf: { value: new THREE.Color('#1d3a24') },
  };
  const m = new THREE.ShaderMaterial({
    uniforms: u, transparent: true, depthWrite: false,
    vertexShader: 'varying vec3 vW; uniform float uSea; void main(){ vec4 p=modelMatrix*vec4(position,1.); p.y=uSea; vW=p.xyz; gl_Position=projectionMatrix*viewMatrix*p; }',
    fragmentShader: /* glsl */ `
      varying vec3 vW; uniform vec3 uTop,uMid,uLow,uSunC,uSun,uFog,uDeep,uClear,uLeaf; uniform vec4 uBoat; uniform float uTime,uDim,uNear,uFar,uSea,uFlow,uGlow,uTrees;
      ${SAMPLE}
      void main(){
        vec2 p=vW.xz; vec4 L=land(p); float dep=uSea-L.r;
        if(dep<.0) discard;
        vec3 v=cameraPosition-vW; float d=length(v); v/=d; float t=uTime;
        vec2 f=L.gb*uFlow; float sp=length(f);
        float a1=fract(t*.22), a2=fract(t*.22+.5), mixA=abs(a1*2.-1.);
        float w1=n1(p*vec2(1.3)-f*a1*5.+3.)*.6+n1(p*3.1-f*a1*9.)*.4;
        float w2=n1(p*vec2(1.3)-f*a2*5.+31.)*.6+n1(p*3.1-f*a2*9.+17.)*.4;
        float w=mix(w1,w2,mixA);
        float bx=n1(p*.8+vec2(t*.35,-t*.2)), bz=n1(p*.8-vec2(t*.25,t*.3)+8.);
        float e=(.1+.16*sp)/(1.+d*.03);
        vec3 N=normalize(vec3((w-.5)*e+(bx-.5)*.07,1.,(w-.45)*e*.8+(bz-.5)*.07));
        vec3 R=reflect(-v,N); R.y=abs(R.y);
        vec3 sky=mix(uLow,uMid,smoothstep(0.,.25,R.y)); sky=mix(sky,uTop,smoothstep(.15,.8,R.y));
        // la rive se couche dans l'eau : plus on est près du bord, plus elle monte
        float open=smoothstep(-100.,-118.,p.y);
        float top=mix(.62,.3,smoothstep(.4,3.,dep))*(1.-open)+.03;
        float stems=n1(vec2(atan(R.x,R.z)*26.,R.y*3.));
        float tr=smoothstep(top+.12,top-.1,R.y+(n1(R.xz*9.+R.y*7.)-.5)*.22)*uTrees;
        vec3 wood=mix(uLeaf,uLeaf*1.9+uMid*.05,stems*.6+R.y*.6)*(.35+.65*uMid);
        sky=mix(sky,wood,tr*.88);
        vec3 body=mix(uClear,uDeep,smoothstep(.1,2.2,dep))*(.3+.7*uMid);
        float fr=.1+.86*pow(1.-max(dot(v,N),0.),3.);
        vec3 c=mix(body,sky,fr);
        c+=uSunC*pow(max(dot(R,uSun),0.),220.)*1.4*(1.-tr);
        // lignes d'écume portées par le courant
        float line=smoothstep(.71,.8,w)*sp*smoothstep(.3,1.2,dep);
        float edge=smoothstep(.16,.0,dep-.05*sin(t*1.3+p.x*2.+p.y*1.7))*(.4+.6*n1(p*6.+t*.3));
        c=mix(c,vec3(.93,.94,.86)*(.25+.75*uMid),clamp(line*.3+edge*.5,0.,1.));
        float al=clamp(.42+smoothstep(.0,1.1,dep)*.5+fr*.4,0.,1.)*smoothstep(0.,.07,dep);
        // plancton : il ne s'allume que là où on le dérange
        if(uGlow>.01){
          vec2 q=p-uBoat.xy; float bd=length(q);
          float spark=smoothstep(.62,.95,n1(p*7.+t*.8)*n1(p*13.-t)*1.9);
          float wake=smoothstep(4.2,.4,bd)*uBoat.z+smoothstep(.12,.0,abs(bd-uBoat.w))*smoothstep(9.,1.,uBoat.w)*.8;
          float bank=smoothstep(.35,.0,dep)*(.4+.6*sin(t*1.1+p.x*3.)*sin(t*.7+p.y*2.));
          float g=uGlow*(wake*(.3+1.7*spark)+max(0.,bank)*.35);
          c+=vec3(.18,.85,.95)*g; al=clamp(al+g*.6,0.,1.);
        }
        float k=smoothstep(uNear,uFar,d);
        c=mix(c*uDim,uFog*uDim,k);
        gl_FragColor=vec4(c,mix(al,1.,k));
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
  const w = new THREE.Mesh(new THREE.PlaneGeometry(900, 900, 60, 60).rotateX(-Math.PI / 2), m);
  w.position.set(8, 0, -60);
  w.frustumCulled = false;
  w.renderOrder = 2;
  root.add(w);
  return u;
}

// ------------------------------------------------------------ palétuviers
const arch = (a, from, reach, r, drop = -0.7) => {
  const [c, s] = [Math.cos(a), Math.sin(a)];
  return new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(new THREE.Vector3(c * 0.06, from, s * 0.06), new THREE.Vector3(c * reach * 0.72, from * 0.98, s * reach * 0.72), new THREE.Vector3(c * reach, drop, s * reach)), 5, r, 4);
};
function rhizoGeometry(r, simple) {
  const k = new Kit();
  const bark = { ao: 0.45, tint: '#a08a70' };
  k.cyl(0.075, 0.13, 3.4, '#6d5a48', 0, 1.15, 0, { seg: simple ? 5 : 7, tint: '#8a7a66' });
  const n = simple ? 5 : 10;
  for (let i = 0; i < n; i++) k.add(arch(i * 2.4 + r(), r.range(0.9, 2.3), r.range(0.75, 2.1), simple ? 0.05 : 0.042), '#5a4a3b', bark);
  if (!simple) for (let i = 0; i < 4; i++) { const a = i * 1.7 + 0.4; k.cyl(0.028, 0.05, 1.9, '#7d6c58', Math.cos(a) * 0.55, 3.1 + i * 0.3, Math.sin(a) * 0.55, { r: [Math.sin(a) * 0.75, 0, -Math.cos(a) * 0.75], seg: 4 }); }
  if (!simple) for (let i = 0; i < 3; i++) { const a = i * 2.1; k.cyl(0.018, 0.022, 2.6, '#6d5a48', Math.cos(a) * 1.1, 1.3, Math.sin(a) * 1.1, { seg: 4 }); } // racines qui descendent des branches
  return k.geometry();
}

/** Forêt de palétuviers, découpée en carrés pour ne dessiner que ce qu'on voit. */
export function mangroves(root, list, r) {
  const kinds = [false, true].map((simple) => ({ wood: rhizoGeometry(r, simple), leaf: leafCluster(r, simple ? { count: 40, size: 0.68, rx: 2, ry: 1.3, rz: 2, dark: '#24502c', light: '#86ab4c' } : { count: 74, size: 0.46, rx: 1.75, ry: 1.05, rz: 1.75, dark: '#235029', light: '#9cc058' }) }));
  const cells = new Map();
  for (const t of list) { const key = `${Math.floor(t.p[0] / 30)}/${Math.floor(t.p[2] / 30)}/${t.far ? 1 : 0}`; cells.set(key, [...(cells.get(key) ?? []), t]); }
  for (const [key, trees] of cells) {
    const far = key.endsWith('1');
    const { wood, leaf } = kinds[far ? 1 : 0];
    root.add(instances(wood, MAT.solid, trees, { cast: !far, receive: false }));
    const crowns = [];
    for (const t of trees) {
      const s = t.s;
      const tint = () => new THREE.Color().setHSL(0.23 + r() * 0.07, 0.22, r.range(0.72, 1));
      crowns.push({ p: [t.p[0], t.p[1] + 4.6 * s, t.p[2]], ry: r() * 6, s: s * r.range(0.9, 1.15), color: tint() });
      if (t.edge > 8.5) crowns.push({ p: [t.p[0], t.p[1] + 2.1 * s, t.p[2]], ry: r() * 6, s: s * 1.15, color: tint().multiplyScalar(0.62) }); // le fond du bois est sombre
      if (!far) for (let i = 0; i < 2; i++) { const a = r() * 6.28; crowns.push({ p: [t.p[0] + Math.cos(a) * 1.3 * s, t.p[1] + r.range(3.5, 4.2) * s, t.p[2] + Math.sin(a) * 1.3 * s], ry: r() * 6, s: s * r.range(0.65, 0.9), color: tint() }); }
    }
    root.add(instances(leaf, MAT.leaf, crowns, { cast: !far }));
  }
}

/** Où poussent les arbres : le long des chenaux, sur deux ou trois rangs. `skip` retire ceux qu'on a coupés. */
export function plant(shore, r, skip = () => false) {
  const out = [];
  const lines = [[MAIN, shore.wide ? 1.75 : 1], [OLD, 1], ...DEAD.map((d) => [d, 1])];
  for (let x = -40; x < 98; x += 3.05) for (let z = -116; z < 25; z += 3.05) {
    const px = x + r.range(-1.2, 1.2);
    const pz = z + r.range(-1.2, 1.2);
    let edge = 1e9;
    for (const [l, k] of lines) { const c = along(l, px, pz); edge = Math.min(edge, c.d - c.w * (pz < 6 ? k : 1)); }
    if (edge < 1.25 || edge > 15 || (edge > 8 && r() < 0.35) || Math.hypot(px - 78, pz + 10) < 8 || skip(px, pz, edge)) continue;
    const y = shore.read(px, pz, 0);
    if (y < -0.7) continue;
    out.push({ p: [px, y, pz], ry: r() * 6, s: r.range(0.85, 1.3) * (edge > 6 ? 1.15 : 1), far: edge > 4.4, edge });
  }
  return out;
}

/** Racines-crayons : elles respirent quand la mer s'en va. */
export function pencils(root, spots, r) {
  const k = new Kit();
  for (let i = 0; i < 12; i++) { const a = i * 2.4; const d = 0.12 + Math.sqrt(i) * 0.2; k.cyl(0.006, 0.018, r.range(0.14, 0.3), '#6b5a48', Math.cos(a) * d, -0.02, Math.sin(a) * d, { seg: 4, tint: '#9a8a70' }); }
  root.add(instances(k.geometry(), MAT.solid, spots, { receive: true }));
}

// ------------------------------------------------------------ pirogue à balancier
export function laka(color = '#2f7f86', stripe = '#f1e3c4') {
  const k = new Kit();
  const half = (sx, sy, sz, c, y, o = {}) => k.add(new THREE.SphereGeometry(1, 18, 7, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), c, { s: [sx, sy, sz], p: [0, y, 0], ...o });
  half(0.4, 0.5, 2.85, color, 0.5, { tint: stripe });
  half(0.33, 0.42, 2.68, '#5f4433', 0.51);
  for (const z of [-1.95, -1.1, 0.1, 1.25]) k.box(0.74 - Math.abs(z) * 0.09, 0.035, 0.2, '#93714e', 0, 0.36, z);
  k.box(0.1, 0.24, 0.16, stripe, 0, 0.46, 2.72, { r: [-0.35, 0, 0] }).box(0.1, 0.2, 0.14, stripe, 0, 0.46, -2.7, { r: [0.35, 0, 0] });
  for (const z of [-0.75, 0.85]) {
    k.add(new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(new THREE.Vector3(-0.42, 0.56, z), new THREE.Vector3(0.9, 0.78, z), new THREE.Vector3(1.62, 0.16, z)), 8, 0.03, 5), '#a5825a');
    k.box(0.1, 0.1, 0.1, '#e6d3a4', 0.36, 0.52, z).box(0.1, 0.1, 0.1, '#e6d3a4', -0.36, 0.5, z); // ligatures
  }
  k.add(new THREE.CapsuleGeometry(0.085, 3.1, 4, 8), '#b7966a', { p: [1.62, 0.12, 0.05], r: [Math.PI / 2, 0, 0] });
  const m = k.build();
  m.material = MAT.solid.clone();
  m.material.side = THREE.DoubleSide;
  return m;
}
export function paddle() {
  return new Kit().cyl(0.017, 0.02, 1.45, '#b08a5c', 0, -0.95, 0, { seg: 6 }).box(0.17, 0.46, 0.022, '#c79a62', 0, -1.32, 0, { tint: '#a5764a' }).box(0.1, 0.035, 0.03, '#8a6a4c', 0, 0.48, 0).build();
}

const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));

/** Pagayer : des coups, puis on glisse. Le courant pousse ou freine. Même interface que le bajaj. */
export class Canoe {
  constructor(G, { mesh, shore, sea, mate }) {
    Object.assign(this, { G, mesh, shore, sea, mate, v: 0, steer: 0, yaw: 0, x: 0, z: 0, on: false, auto: false, route: [], i: 0, phase: 0, side: 1, noise: 0, flow: 0, bob: 0, dist: 0 });
    this.keysHud = () => [['forward', 'pagayer'], ['left', ''], ['right', 'tourner'], ['use', 'planter la pagaie'], ['Espace', this.auto ? 'reprendre la pagaie' : 'pagaie facile'], ['hint', 'indice']];
    this.words = [['Pagaie facile', 'La pirogue suit le chenal toute seule. Regarde autour de toi.'], ['À toi la pagaie', '']];
    this.oar = paddle();
    mesh.add(this.oar);
    this.oar.position.set(0.45, 0.9, -1.1);
  }

  place(x, z, yaw) { Object.assign(this, { x, z, yaw, v: 0, steer: 0 }); this.pose(); }
  start(route = []) {
    Object.assign(this, { route, i: 0, on: true, hold: false });
    const { G } = this;
    G.ride = this;
    G.nell.want = 'paddle';
    if (this.mate) this.mate.want = 'sit';
    G.yaw = this.yaw + Math.PI;
    G.pitch = -0.1;
    G.camD = undefined;
  }

  stop() { this.on = false; this.v = 0; this.G.ride = null; this.G.nell.want = 'stand'; this.G.nell.stroke = 0; if (this.mate) this.mate.want = 'stand'; }
  honk() { this.brake = 1.6; this.G.audio.fx('wood'); }
  get done() { return this.i >= this.route.length; }
  get end() { const [x, z] = this.route.at(-1) ?? [this.x, this.z]; return Math.hypot(x - this.x, z - this.z); }
  depth(x, z) { return this.sea.value - this.shore.read(x, z, 0); }

  step(dt) {
    const { G, shore } = this;
    while (this.i < this.route.length && Math.hypot(this.route[this.i][0] - this.x, this.route[this.i][1] - this.z) < 3.4) this.i++;
    let go = 0;
    let turn = 0;
    if (!G.busy && !this.hold) {
      const K = G.keys;
      go = (G.act('forward') || K.has('ArrowUp') ? 1 : 0) - (G.act('back') || K.has('ArrowDown') ? 1 : 0);
      turn = (G.act('left') || K.has('ArrowLeft') ? 1 : 0) - (G.act('right') || K.has('ArrowRight') ? 1 : 0);
      if (this.auto && !this.done) {
        const [x, z] = this.route[this.i];
        const d = wrap(Math.atan2(x - this.x, z - this.z) - this.yaw);
        turn = turn || Math.max(-1, Math.min(1, d * 2.6));
        if (!go) go = this.quiet || Math.abs(d) > 0.9 ? 0 : 1;
      }
    }
    this.brake = Math.max(0, (this.brake ?? 0) - dt);
    if (this.brake) go = 0;
    // un coup de pagaie toutes les secondes environ
    const was = this.phase;
    if (go) { this.phase += dt * 1.02; if (Math.floor(this.phase) !== Math.floor(was)) { this.side *= -1; } } else this.phase += (Math.round(this.phase) - this.phase) * Math.min(1, dt * 5);
    const f = this.phase - Math.floor(this.phase);
    const bite = go ? Math.max(0, Math.sin(f * Math.PI * 2)) : 0; // la moitié du temps dans l'eau
    if (go && f > 0.08 && (was - Math.floor(was)) <= 0.08) { G.audio.stroke?.(); this.splash = 1; }
    this.bite = bite;
    this.v += go * bite * dt * (go > 0 ? 4.4 : 2.6);
    this.v *= Math.exp(-dt * (this.brake || this.hold || G.busy ? 2.4 : 0.62));
    this.v = Math.max(-1.3, Math.min(this.max ?? 3.7, this.v));
    this.noise += ((go ? 1 : this.brake ? 0.15 : 0) - this.noise) * Math.min(1, dt * (go ? 7 : 2.4));
    this.steer += (turn - this.steer) * Math.min(1, dt * 3.4);
    this.yaw += this.steer * dt * (0.5 + 0.42 * Math.min(1, Math.abs(this.v) / 2));
    const cur = this.brake || this.hold ? 0 : this.flow;
    const fx = shore.read(this.x, this.z, 1) * cur;
    const fz = shore.read(this.x, this.z, 2) * cur;
    this.x += (Math.sin(this.yaw) * this.v + fx) * dt;
    this.z += (Math.cos(this.yaw) * this.v + fz) * dt;
    this.dist += Math.abs(this.v) * dt;
    this.keep(dt);
    this.pose();
    this.look = Math.max(0, (this.look ?? 0) - dt);
    if (!this.look) { G.yaw += wrap(this.yaw + Math.PI - G.yaw) * Math.min(1, dt * 1.9); G.pitch += ((this.tilt ?? -0.1) - G.pitch) * Math.min(1, dt * 2); }
  }

  /** La coque glisse le long de la vase au lieu de s'y arrêter. */
  keep(dt) {
    const min = 0.42;
    let hit = false;
    for (const q of [1.9, 0, -1.7]) {
      const x = this.x + Math.sin(this.yaw) * q;
      const z = this.z + Math.cos(this.yaw) * q;
      const d = this.depth(x, z);
      if (d >= min) continue;
      hit = true;
      const e = 0.7;
      let gx = this.depth(x + e, z) - this.depth(x - e, z);
      let gz = this.depth(x, z + e) - this.depth(x, z - e);
      const L = Math.hypot(gx, gz) || 1;
      gx /= L; gz /= L;
      const push = Math.min(2.6, (min - d) * 5 + 0.5) * dt;
      this.x += gx * push;
      this.z += gz * push;
      if (q > 0 && this.v > 0.5) this.yaw += wrap(Math.atan2(gx, gz) - this.yaw) * Math.min(1, dt * 0.9);
    }
    if (hit) { this.v *= Math.exp(-dt * 0.9); this.touch = Math.min(1, (this.touch ?? 0) + dt * 2); } else this.touch = Math.max(0, (this.touch ?? 0) - dt);
  }

  pose() {
    const { mesh, G } = this;
    const t = G.t;
    const y = Math.max(this.sea.value - 0.13 + Math.sin(t * 1.1) * 0.018, this.shore.read(this.x, this.z, 0) - 0.02);
    const f = this.phase - Math.floor(this.phase);
    const s = Math.sin(f * Math.PI * 2);
    mesh.position.set(this.x, y, this.z);
    mesh.rotation.set(Math.sin(t * 0.9) * 0.008 - this.v * 0.004, this.yaw, Math.sin(t * 1.3) * 0.014 + this.side * (this.bite ?? 0) * 0.018);
    const active = Math.min(1, this.noise * 1.4);
    this.oar.position.set(this.side * (0.3 + 0.16 * active), 0.86 + 0.1 * active - 0.16 * Math.max(0, s) * active, -0.62 + (Math.cos(f * Math.PI * 2) * 0.42) * active);
    this.oar.rotation.set((0.5 - Math.cos(f * Math.PI * 2) * 0.75) * active + (1 - active) * 1.35, 0, this.side * (0.22 * active));
    this.splash = Math.max(0, (this.splash ?? 0) - 0.03);
    if (!this.on) return;
    const put = (h, q) => { h.position.set(this.x + Math.sin(this.yaw) * q, y + 0.0, this.z + Math.cos(this.yaw) * q); h.yaw = h.root.rotation.y = this.yaw + (h.turnBack ?? 0); h.speed = 0; };
    put(G.nell, -1.1);
    G.nell.stroke = -Math.cos(f * Math.PI * 2) * active;
    G.nell.strokeSide = this.side;
    if (this.mate) put(this.mate, 1.25);
  }
}

// ------------------------------------------------------------ bêtes
/** Aigrettes au dortoir : posées, puis envolées d'un seul coup. */
export class Egrets {
  constructor(root, perches, r) {
    const body = new Kit().ball(0.13, '#fbfaf4', 0, 0.27, 0, { s: [0.75, 0.8, 1.5], seg: 8, seg2: 6 }).cyl(0.02, 0.035, 0.3, '#fbfaf4', 0, 0.34, 0.17, { r: [0.25, 0, 0], seg: 5 }).ball(0.045, '#fbfaf4', 0, 0.65, 0.23, { s: [0.8, 0.8, 1.2], seg: 6, seg2: 4 }).cyl(0.004, 0.012, 0.15, '#e8b84a', 0, 0.565, 0.34, { r: [Math.PI / 2, 0, 0], seg: 4 });
    for (const s of [-1, 1]) body.cyl(0.008, 0.008, 0.2, '#2b2b26', s * 0.04, 0, 0, { seg: 3 });
    const wing = (s) => new Kit().add(new THREE.SphereGeometry(1, 7, 5), '#ffffff', { p: [s * 0.32, 0.31, -0.02], s: [0.36, 0.018, 0.13] }).geometry();
    const mat = new THREE.MeshStandardMaterial({ vertexColors: true, emissive: '#6a6f6c' });
    this.sets = [body.geometry(), wing(-1), wing(1)].map((g) => { const m = new THREE.InstancedMesh(g, mat, perches.length); m.frustumCulled = false; m.castShadow = true; root.add(m); return m; });
    this.birds = perches.map((p) => ({ p: new THREE.Vector3(...p), ry: r() * 6.28, up: 0, wait: r() * 1.6, a: r.range(-0.7, 0.7), v: r.range(4.6, 6.6), ph: r() * 6 }));
    this.home = this.birds.map((b) => b.p.clone());
    this.gone = 0;
    this.fly = false;
    this.away = -1.9;
    this.draw(0);
  }

  scare(dir = -1.9) { if (this.fly) return false; this.fly = true; this.away = dir; return true; }
  back() { this.fly = false; this.birds.forEach((b, i) => { b.p.copy(this.home[i]); b.up = 0; }); this.draw(0); }
  hide() { this.sets.forEach((m) => { m.visible = false; }); }

  draw(t) {
    const M = new THREE.Matrix4();
    const W = new THREE.Matrix4();
    const q = new THREE.Quaternion();
    const one = new THREE.Vector3(1.15, 1.15, 1.15);
    this.birds.forEach((b, i) => {
      M.compose(b.p, q.setFromEuler(new THREE.Euler(b.up ? 0.25 : 0, b.ry, 0)), one);
      this.sets[0].setMatrixAt(i, M);
      const f = b.up ? Math.sin(t * 7.5 + b.ph) * 0.75 : -1.25; // pliées quand l'oiseau dort
      for (const s of [0, 1]) this.sets[1 + s].setMatrixAt(i, W.copy(M).multiply(new THREE.Matrix4().makeRotationZ((s ? 1 : -1) * f)));
    });
    this.sets.forEach((m) => { m.instanceMatrix.needsUpdate = true; });
  }

  update(dt, t) {
    if (!this.fly) return;
    for (const b of this.birds) {
      b.wait -= dt;
      if (b.wait > 0) continue;
      b.up = Math.min(1, b.up + dt);
      const a = this.away + b.a;
      b.ry += Math.atan2(Math.sin(a - b.ry), Math.cos(a - b.ry)) * Math.min(1, dt * 3);
      b.p.x += Math.sin(b.ry) * b.v * dt * b.up;
      b.p.z += Math.cos(b.ry) * b.v * dt * b.up;
      b.p.y += dt * (b.p.y < 24 ? 2.1 : 0);
    }
    this.draw(t);
  }
}

/** Grand rapace : l'aigle pêcheur (ankoay). */
export function fishEagle() {
  const g = new THREE.Group();
  g.add(new Kit().ball(0.17, '#6b4630', 0, 0, 0, { s: [0.85, 0.85, 1.9], seg: 9, seg2: 6 }).ball(0.095, '#cdb79a', 0, 0.06, 0.32, { seg: 8, seg2: 6 }).add(new THREE.ConeGeometry(0.03, 0.1, 5), '#2c2a28', { p: [0, 0.05, 0.44], r: [Math.PI / 2, 0, 0] }).box(0.24, 0.02, 0.3, '#f4efe4', 0, -0.01, -0.42).build());
  g.wings = [-1, 1].map((s) => { const j = new THREE.Group(); j.position.set(s * 0.1, 0.03, 0.05); j.add(new Kit().add(new THREE.SphereGeometry(1, 8, 5), '#5a3a28', { p: [s * 0.48, 0, 0], s: [0.55, 0.025, 0.2] }).add(new THREE.SphereGeometry(1, 7, 4), '#432b1f', { p: [s * 1, 0, -0.06], s: [0.36, 0.02, 0.15] }).build()); g.add(j); return j; });
  g.glide = (t, x, y, z, R) => { const a = t * 0.16; g.position.set(x + Math.cos(a) * R, y + Math.sin(t * 0.3) * 1.5, z + Math.sin(a) * R); g.rotation.set(0, -a, -0.24); const f = Math.sin(t * 0.5) > 0.72 ? Math.sin(t * 7) * 0.4 : 0.1; g.wings.forEach((w, i) => { w.rotation.z = (i ? 1 : -1) * f; }); };
  return g;
}

/** Crabes violonistes : ils saluent de loin et disparaissent de près. */
export function fiddlers(root, spots, r, ground) {
  const k = new Kit().ball(0.05, '#3f4a55', 0, 0.045, 0, { s: [1.3, 0.62, 0.9], seg: 7, seg2: 5 }).ball(0.034, '#f0893c', 0.075, 0.075, 0.045, { s: [1.9, 0.8, 0.6], seg: 6, seg2: 4 }).box(0.075, 0.014, 0.014, '#f7c069', 0.12, 0.09, 0.05);
  for (const s of [-1, 1]) { k.cyl(0.004, 0.005, 0.045, '#3f4a55', s * 0.02, 0.07, 0.035, { seg: 3 }); for (let i = 0; i < 3; i++) k.box(0.075, 0.009, 0.01, '#2c343c', s * 0.075, 0.018, -0.03 + i * 0.025, { r: [0, s * (i - 1) * 0.4, s * -0.35] }); }
  const m = new THREE.InstancedMesh(k.geometry(), MAT.solid, spots.length);
  m.frustumCulled = false;
  root.add(m);
  const all = spots.map(([x, z]) => ({ x, z, y: ground(x, z), ry: r() * 6, ph: r() * 6, up: 1 }));
  const M = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const e = new THREE.Euler();
  const p = new THREE.Vector3();
  const s = new THREE.Vector3();
  m.near = (o, d) => all.some((c) => c.up > 0.8 && Math.hypot(c.x - o.x, c.z - o.z) < d);
  m.first = (o) => { const c = all.filter((a) => a.up > 0.6).sort((a, b) => Math.hypot(a.x - o.x, a.z - o.z) - Math.hypot(b.x - o.x, b.z - o.z))[0]; return c ? new THREE.Vector3(c.x, c.y + 0.06, c.z) : null; };
  m.update = (dt, t, who, sea) => {
    all.forEach((c, i) => {
      const hide = Math.hypot(who.x - c.x, who.z - c.z) < 2.3 || c.y < sea + 0.03;
      c.up += ((hide ? 0 : 1) - c.up) * Math.min(1, dt * (hide ? 9 : 0.8));
      const wave = Math.max(0, Math.sin(t * 2.6 + c.ph)) ** 3;
      M.compose(p.set(c.x, c.y - (1 - c.up) * 0.12, c.z), q.setFromEuler(e.set(-wave * 0.25, c.ry, wave * 0.4)), s.setScalar(1.35 * Math.max(0.01, c.up)));
      m.setMatrixAt(i, M);
    });
    m.instanceMatrix.needsUpdate = true;
  };
  return m;
}

/** Périophtalmes : des poissons qui ont choisi la terre, par petits sauts. */
export function skippers(root, spots, r, ground) {
  const k = new Kit().add(new THREE.CapsuleGeometry(0.026, 0.12, 3, 7), '#7d7a5c', { p: [0, 0.035, 0], r: [Math.PI / 2, 0, 0] }).ball(0.034, '#8a8766', 0, 0.045, 0.085, { seg: 7, seg2: 5 }).ball(0.013, '#2a2a20', 0.016, 0.082, 0.09, { seg: 5, seg2: 4 }).ball(0.013, '#2a2a20', -0.016, 0.082, 0.09, { seg: 5, seg2: 4 }).box(0.008, 0.045, 0.06, '#4f8fa5', 0, 0.06, -0.005).box(0.09, 0.01, 0.03, '#6b684c', 0, 0.02, 0.05);
  const m = new THREE.InstancedMesh(k.geometry(), MAT.solid, spots.length);
  m.frustumCulled = false;
  root.add(m);
  const all = spots.map(([x, z]) => ({ x, z, ry: r() * 6, k: 1, wait: r() * 4, fx: x, fz: z, tx: x, tz: z }));
  const M = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const e = new THREE.Euler();
  const p = new THREE.Vector3();
  const s = new THREE.Vector3(1.5, 1.5, 1.5);
  m.first = (o) => { const c = all.slice().sort((a, b) => Math.hypot(a.x - o.x, a.z - o.z) - Math.hypot(b.x - o.x, b.z - o.z))[0]; return new THREE.Vector3(c.x, ground(c.x, c.z) + 0.08, c.z); };
  m.update = (dt, who) => {
    all.forEach((c, i) => {
      if (c.k >= 1) {
        c.wait -= dt * (Math.hypot(who.x - c.x, who.z - c.z) < 2.4 ? 6 : 1);
        if (c.wait <= 0) { c.ry += r.range(-1.3, 1.3); const d = r.range(0.25, 0.7); Object.assign(c, { k: 0, fx: c.x, fz: c.z, tx: c.x + Math.sin(c.ry) * d, tz: c.z + Math.cos(c.ry) * d, wait: r.range(0.8, 4.5) }); if (Math.hypot(c.tx - spots[i][0], c.tz - spots[i][1]) > 3.5) c.ry += Math.PI; }
      } else { c.k = Math.min(1, c.k + dt * 4.2); c.x = c.fx + (c.tx - c.fx) * c.k; c.z = c.fz + (c.tz - c.fz) * c.k; }
      const h = c.k < 1 ? Math.sin(c.k * Math.PI) : 0;
      M.compose(p.set(c.x, ground(c.x, c.z) + h * 0.16, c.z), q.setFromEuler(e.set(-h * 0.5 + 0.1, c.ry, 0)), s);
      m.setMatrixAt(i, M);
    });
    m.instanceMatrix.needsUpdate = true;
  };
  return m;
}

/** Le crabe de mangrove, celui qu'on prend au crochet. */
export function mudCrab(cm = 12) {
  const c = '#4f5f3c';
  const k = new Kit().ball(0.5, c, 0, 0.1, 0, { s: [1, 0.36, 0.66], tint: '#7f8a4f', seg: 14, seg2: 8 });
  for (const s of [-1, 1]) {
    k.ball(0.2, '#6a7440', s * 0.6, 0.12, 0.32, { s: [0.8, 0.6, 1], seg: 8, seg2: 6 }).ball(0.24, '#7d6a3c', s * 0.72, 0.16, 0.66, { s: [0.72, 0.62, 1.3], seg: 9, seg2: 6 }).add(new THREE.ConeGeometry(0.09, 0.34, 6), '#c9793c', { p: [s * 0.64, 0.17, 1.02], r: [Math.PI / 2, 0, s * 0.25] });
    for (let i = 0; i < 4; i++) k.add(new THREE.CapsuleGeometry(0.04, 0.42, 2, 5), '#5a6440', { p: [s * 0.68, 0.06, 0.12 - i * 0.17], r: [0, s * (0.3 - i * 0.25), s * -1.2] });
    k.ball(0.04, '#1b1b16', s * 0.12, 0.22, 0.31, { seg: 5, seg2: 4 });
  }
  const m = k.build();
  m.scale.setScalar(cm / 100);
  return m;
}

// ------------------------------------------------------------ objets
/** L'échelle de marée : un pieu sculpté, une encoche par chose importante. */
export function tidePole(k, x, y, z) {
  k.at(x, y, z);
  k.cyl(0.075, 0.095, 4.3, '#9a7a52', 0, 0, 0, { seg: 8, tint: '#c7a372' });
  const C = ['#4d443a', '#8aa07a', '#e8b84a', '#e8b84a', '#c8472f'];
  for (let i = 0; i < 5; i++) k.cyl(0.1, 0.1, 0.09, C[i], 0, 0.75 + i * 0.68, 0, { seg: 8 }).box(0.3, 0.05, 0.05, '#7a5a3a', 0.16, 0.77 + i * 0.68, 0);
  k.ball(0.13, '#7a4a30', 0, 4.38, 0, { seg: 8, seg2: 6 }).add(new THREE.ConeGeometry(0.1, 0.2, 8), '#c8472f', { p: [0, 4.55, 0] });
  k.at();
}

/** La station : un coffre sur pilotis, au bout du vieux chenal. */
export function relay(k, x, y, z) {
  k.at(x, y, z, -0.5);
  for (const [a, b] of [[-1.1, -0.9], [1.1, -0.9], [-1.1, 0.9], [1.1, 0.9]]) k.cyl(0.07, 0.1, 5.2, '#6b5a48', a, 0, b, { seg: 6, tint: '#a08a70', r: [b * 0.03, 0, -a * 0.03] });
  for (let i = 0; i < 9; i++) k.box(2.9, 0.06, 0.24, i % 2 ? '#8f7350' : '#7d6445', 0, 3.72, -1.05 + i * 0.262);
  for (const s of [-1, 1]) k.box(0.06, 0.06, 4.2, '#6b5a48', s * 1.12, 1.9, 0, { r: [0.55 * s, 0, 0] });
  k.box(1.15, 1.1, 0.75, '#3f6b62', 0.1, 3.78, -0.45, { ao: 0.25 }).box(1.25, 0.08, 0.85, '#2f4f48', 0.1, 4.88, -0.45).box(0.5, 0.62, 0.03, '#2f4f48', -0.12, 3.98, -0.06);
  for (let i = 0; i < 7; i++) k.box(0.035, [0.1, 0.2, 0.32, 0.14, 0.38, 0.22, 0.12][i], 0.02, '#e8d9b0', 0.3 + i * 0.055, 4.28 - [0.1, 0.2, 0.32, 0.14, 0.38, 0.22, 0.12][i] / 2, -0.06);
  k.cyl(0.03, 0.04, 2.6, '#8d8468', 1, 3.7, -0.8, { seg: 5, r: [0, 0, -0.35] });
  for (let i = 0; i < 6; i++) k.box(0.5, 0.05, 0.06, '#8a6a4c', -1.35 - i * 0.03, 1.4 + i * 0.4, 0.4);
  k.at();
}

/** Le mât tombé, et la boîte prise dans la vase. */
export function fallenMast(k, x, y, z) {
  k.at(x, y, z, 0.6);
  k.cyl(0.06, 0.09, 6.4, '#7d6f58', 0, 0.35, 0, { seg: 6, r: [1.42, 0, 0.1] }).box(1.4, 0.06, 0.06, '#9aa0a2', 0.2, 0.75, 2.6, { r: [0, 0.4, 0.3] }).box(1, 0.05, 0.05, '#9aa0a2', 0.1, 0.6, 1.9, { r: [0, 0.4, -0.2] });
  k.at();
}
export function sunkBox() {
  const k = new Kit().box(0.78, 0.5, 0.52, '#3f6b62', 0, 0, 0, { ao: 0.5 }).box(0.84, 0.08, 0.58, '#2f4f48', 0, 0.48, 0).box(0.24, 0.14, 0.03, '#d9c79a', 0, 0.2, 0.27);
  for (const [x, y, z] of [[-0.3, 0.55, 0.1], [0.28, 0.3, 0.27], [-0.2, 0.12, 0.27], [0.36, 0.52, -0.16]]) k.ball(0.055, '#cfc7b4', x, y, z, { seg: 6, seg2: 4, s: [1, 0.7, 1] });
  return k.add(new THREE.TorusGeometry(0.1, 0.018, 5, 12), '#b5a37a', { p: [0, 0.62, 0] }).build();
}

/** Filets qui sèchent. */
export function nets(root, k, x, y, z, ry = 0, w = 4.6) {
  k.at(x, y, z, ry);
  for (const s of [-1, 0, 1]) k.cyl(0.035, 0.05, 1.9, '#7d6a50', (s * w) / 2, 0, 0, { seg: 5 });
  k.box(w, 0.03, 0.03, '#7d6a50', 0, 1.82, 0);
  for (let i = 0; i < 9; i++) k.ball(0.05, i % 2 ? '#e8893c' : '#f1e3c4', -w / 2 + ((i + 0.5) * w) / 9, 1.78, 0.04, { seg: 5, seg2: 4 });
  k.at();
  const g = new THREE.PlaneGeometry(w, 1.6, 12, 5);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) { const v = 0.5 - p.getY(i) / 1.6; p.setZ(i, Math.sin(p.getX(i) * 3) * 0.12 * v); p.setY(i, p.getY(i) - Math.abs(Math.sin(p.getX(i) * 1.4)) * 0.1 * v); }
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const d = c.getContext('2d');
  d.strokeStyle = '#cfd8c4'; d.lineWidth = 3;
  d.beginPath(); d.moveTo(0, 32); d.lineTo(32, 0); d.lineTo(64, 32); d.lineTo(32, 64); d.closePath(); d.stroke();
  const map = new THREE.CanvasTexture(c);
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(w * 6, 9);
  const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ map, transparent: true, side: THREE.DoubleSide, alphaTest: 0.2 }));
  m.position.set(x, y + 1.02, z);
  m.rotation.y = ry;
  root.add(m);
}

/** Feuilles et débris qui flottent : elles montrent où va l'eau. */
export function floaters(root, shore, sea, r, n = 90) {
  const g = new THREE.CircleGeometry(0.11, 6).rotateX(-Math.PI / 2).scale(1.7, 1, 0.75);
  const m = new THREE.InstancedMesh(g, new THREE.MeshStandardMaterial({ side: THREE.DoubleSide, emissive: '#000000' }), n);
  const C = ['#d9b84a', '#c9803c', '#9fb04c', '#e8d17a'].map((c) => new THREE.Color(c));
  const all = Array.from({ length: n }, (_, i) => { m.setColorAt(i, C[i % 4]); return { x: 0, z: 0, life: 0, ry: r() * 6, s: r.range(0.8, 1.35) }; });
  m.frustumCulled = false;
  m.renderOrder = 3;
  root.add(m);
  const M = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const e = new THREE.Euler();
  const p = new THREE.Vector3();
  const s = new THREE.Vector3();
  m.update = (dt, t, who, flow, reach = 15) => {
    all.forEach((l, i) => {
      l.life -= dt;
      if (l.life <= 0 || Math.hypot(l.x - who.x, l.z - who.z) > reach * 1.35 || sea.value - shore.read(l.x, l.z, 0) < 0.12) {
        l.life = 0;
        for (let k = 0; k < 6; k++) { const a = r() * 6.28; const d = Math.sqrt(r()) * reach; const x = who.x + Math.cos(a) * d; const z = who.z + Math.sin(a) * d; if (sea.value - shore.read(x, z, 0) > 0.5) { Object.assign(l, { x, z, life: r.range(5, 14), age: 0 }); break; } }
      }
      l.age = (l.age ?? 0) + dt;
      l.x += (shore.read(l.x, l.z, 1) * flow + Math.sin(t * 0.7 + i) * 0.04) * dt;
      l.z += (shore.read(l.x, l.z, 2) * flow + Math.cos(t * 0.6 + i * 2) * 0.04) * dt;
      l.ry += dt * 0.25;
      M.compose(p.set(l.x, sea.value + 0.025, l.z), q.setFromEuler(e.set(0, l.ry, 0)), s.setScalar(l.life > 0 ? l.s * Math.min(1, l.age * 1.5, l.life) : 0.001));
      m.setMatrixAt(i, M);
    });
    m.instanceMatrix.needsUpdate = true;
  };
  m.glow = (v) => { m.material.emissive.set('#e8d17a').multiplyScalar(v); };
  return m;
}

/** Le sillage lumineux : chaque coup de pagaie allume l'eau. */
export function sparks(root, n = 240) {
  const g = new THREE.BufferGeometry();
  const P = new Float32Array(n * 3);
  const C = new Float32Array(n * 3);
  g.setAttribute('position', new THREE.BufferAttribute(P, 3));
  g.setAttribute('color', new THREE.BufferAttribute(C, 3));
  const m = new THREE.Points(g, new THREE.PointsMaterial({ size: 0.13, map: dot(), vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }));
  m.frustumCulled = false;
  m.renderOrder = 4;
  root.add(m);
  const all = Array.from({ length: n }, () => ({ t: 1, x: 0, y: -99, z: 0, vx: 0, vz: 0 }));
  let i = 0;
  m.emit = (x, y, z, k = 6, R = 0.3) => { for (let j = 0; j < k; j++) { const a = Math.random() * 6.28; Object.assign(all[i], { t: 0, x: x + Math.cos(a) * R * Math.random(), y: y + 0.03, z: z + Math.sin(a) * R * Math.random(), vx: Math.cos(a) * 0.25, vz: Math.sin(a) * 0.25 }); i = (i + 1) % n; } };
  m.update = (dt) => {
    all.forEach((s, j) => { s.t = Math.min(1, s.t + dt * 0.42); s.x += s.vx * dt; s.z += s.vz * dt; const b = (1 - s.t) ** 2; P.set([s.x, s.t >= 1 ? -99 : s.y, s.z], j * 3); C.set([0.25 * b, 1 * b, 1.1 * b], j * 3); });
    g.attributes.position.needsUpdate = g.attributes.color.needsUpdate = true;
  };
  return m;
}

/** Lucioles. */
export function fireflies(root, spots, r) {
  const g = new THREE.BufferGeometry();
  const P = new Float32Array(spots.length * 3);
  const C = new Float32Array(spots.length * 3);
  g.setAttribute('position', new THREE.BufferAttribute(P, 3));
  g.setAttribute('color', new THREE.BufferAttribute(C, 3));
  const m = new THREE.Points(g, new THREE.PointsMaterial({ size: 0.16, map: dot(), vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }));
  m.frustumCulled = false;
  root.add(m);
  const ph = spots.map(() => [r() * 6, r() * 6, r.range(0.8, 1.7)]);
  m.update = (t) => { spots.forEach(([x, y, z], i) => { const [a, b, v] = ph[i]; P.set([x + Math.sin(t * 0.5 * v + a) * 0.7, y + Math.sin(t * 0.7 + b) * 0.4, z + Math.cos(t * 0.4 * v + b) * 0.7], i * 3); const k = Math.max(0, Math.sin(t * 1.4 * v + a)) ** 6; C.set([0.95 * k, 0.9 * k, 0.35 * k], i * 3); }); g.attributes.position.needsUpdate = g.attributes.color.needsUpdate = true; };
  return m;
}
