// Le Menabe : terre rouge, géants, zébus, poussière. Et la forêt qu'il y avait devant.
import * as THREE from 'three';
import { Kit, MAT, instances, leafCluster, relief, smooth } from './kit.js';
import { dot } from './city.js';

const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
const v3 = (x, y, z) => new THREE.Vector3(x, y, z);

// ------------------------------------------------------------ le terrain
/** L'axe de la piste : droit dans l'allée, puis il serpente vers la mer. */
export const roadX = (z) => (z < 34 ? 0 : 9 * Math.sin((z - 34) * 0.036) * smooth(34, 74, z));
export const POND = { x: -27, z: 9, a: 11, b: 7.5 };
export const FIELD = { x0: 24, x1: 58, z0: -38, z1: 14 };
const inPond = (x, z) => Math.hypot((x - POND.x) / POND.a, (z - POND.z) / POND.b);
const inField = (x, z) => x > FIELD.x0 && x < FIELD.x1 && z > FIELD.z0 && z < FIELD.z1;

export function groundAt(x, z) {
  const d = Math.abs(x - roadX(z));
  let y = relief(x * 0.62, z * 0.62) * 0.42 * smooth(3, 13, d);
  y -= 0.07 * (1 - smooth(1.4, 3.4, d));
  y = y * smooth(0.9, 1.7, inPond(x, z)) - 0.42 * (1 - smooth(0.72, 1.12, inPond(x, z)));
  if (x > FIELD.x0 - 4) y *= 1 - 0.9 * smooth(FIELD.x0 - 4, FIELD.x0, x) * smooth(FIELD.z0 - 4, FIELD.z0, z) * (1 - smooth(FIELD.z1, FIELD.z1 + 4, z));
  return y;
}

/** La terre rouge, avec ses ornières. `green` : l'herbe des premières pluies. */
export function redEarth(root, { green = 0, worn = 0 } = {}) {
  const xs = [];
  for (let x = -92; x < -14; x += 4) xs.push(x);
  for (let x = -14; x <= 14; x += 1) xs.push(x);
  for (let x = 18; x <= 92; x += 4) xs.push(x);
  const zs = [];
  for (let z = -128; z <= 214; z += 2.6) zs.push(z);
  const P = [];
  const C = [];
  const R = [];
  const idx = [];
  const c = new THREE.Color();
  const dry = [new THREE.Color('#b4643c'), new THREE.Color('#c98a55'), new THREE.Color('#d8ae72')];
  const wet = new THREE.Color('#7d9147');
  for (const z of zs) for (const x0 of xs) {
    const x = x0 + (Math.abs(x0) <= 14 ? roadX(z) : 0) * (1 - smooth(8, 14, Math.abs(x0)) * 0);
    const d = Math.abs(x - roadX(z));
    P.push(x, groundAt(x, z), z);
    const n = relief(x * 1.7 + 20, z * 1.7) * 0.5 + 0.5;
    c.lerpColors(dry[0], dry[1], n).lerp(dry[2], smooth(5, 16, d) * 0.42 * n);
    c.lerp(wet, green * smooth(3, 9, d) * (0.35 + 0.5 * n));
    if (worn) c.lerp(new THREE.Color('#d9b28c'), worn * (1 - smooth(8, 17, d)) * 0.6);
    c.toArray(C, C.length);
    R.push(x - roadX(z));
  }
  const W = xs.length;
  for (let j = 0; j < zs.length - 1; j++) for (let i = 0; i < W - 1; i++) {
    const a = j * W + i;
    const mx = (P[a * 3] + P[(a + 1) * 3]) / 2;
    const mz = (P[a * 3 + 2] + P[(a + W) * 3 + 2]) / 2;
    if (inPond(mx, mz) < 0.55) continue; // le bord exact est découpé au pixel près
    idx.push(a, a + W, a + 1, a + 1, a + W, a + W + 1);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3));
  g.setAttribute('aRoad', new THREE.Float32BufferAttribute(R, 1));
  g.setIndex(idx);
  g.computeVertexNormals();
  const m = new THREE.MeshStandardMaterial({ vertexColors: true });
  m.onBeforeCompile = (sh) => {
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute float aRoad; varying float vR; varying vec3 vW;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvR=aRoad; vW=(modelMatrix*vec4(position,1.)).xyz;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
      varying float vR; varying vec3 vW;
      float h5(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5); }
      float n5(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h5(i),h5(i+vec2(1,0)),f.x),mix(h5(i+vec2(0,1)),h5(i+vec2(1,1)),f.x),f.y); }`)
      .replace('#include <color_fragment>', `#include <color_fragment>
        vec2 q5=(vW.xz-vec2(${POND.x}.,${POND.z}.))/vec2(${POND.a}.,${POND.b.toFixed(1)}); if(length(q5)+(n5(vW.xz*.9)-.5)*.14<.94) discard;
        float w5=n5(vW.xz*.55)*.6+n5(vW.xz*2.1)*.4;
        float r5=abs(vR+(w5-.5)*.7);
        float lane=1.-smoothstep(1.5,2.7,r5);
        float rut=1.-smoothstep(.12,.42,abs(r5-.78));
        float sand=smoothstep(2.1,3.1,r5)*(1.-smoothstep(4.4,7.,r5));
        diffuseColor.rgb*=.86+.26*w5;
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.70,.32,.17)*(.9+.2*w5),lane*.6);
        diffuseColor.rgb*=1.-rut*.2;
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.86,.56,.34),sand*.45);
        diffuseColor.rgb*=.93+.12*n5(vW.xz*11.);
        diffuseColor.rgb*=.62+.38*smoothstep(.96,1.16,length(q5));`);
  };
  const mesh = new THREE.Mesh(g, m);
  mesh.receiveShadow = true;
  root.add(mesh);
  return mesh;
}

/** Rideau lointain : ce qu'il reste de forêt, à l'horizon. */
export function horizon(root, { gap = false, lo = '#6b4a3a', hi = '#9a7657', h = 5 } = {}) {
  const P = [];
  const C = [];
  const a = new THREE.Color(lo);
  const b = new THREE.Color(hi);
  const N = 190;
  const top = (i) => h * (0.75 + 0.22 * Math.sin(i * 0.37) + 0.14 * Math.sin(i * 1.3 + 1) + 0.1 * Math.sin(i * 3.1));
  const at = (i) => { const q = (i / N) * Math.PI * 2; return [Math.cos(q) * 178, 40 + Math.sin(q) * 236]; };
  for (let i = 0; i < N; i++) {
    const [x0, z0] = at(i);
    const [x1, z1] = at(i + 1);
    if (gap && z0 > 190) continue; // là, c'est la mer
    const [t0, t1] = [top(i), top((i + 1) % N)];
    for (const [x, y, z, k] of [[x0, -6, z0, a], [x1, -6, z1, a], [x1, t1, z1, b], [x0, -6, z0, a], [x1, t1, z1, b], [x0, t0, z0, b]]) { P.push(x, y, z); k.toArray(C, C.length); }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(new Float32Array(P.length).map((_, i) => (i % 3 === 1 ? 1 : 0)), 3));
  root.add(new THREE.Mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, side: THREE.DoubleSide })));
}

// ------------------------------------------------------------ les géants
/** Branche qui s'affine. */
function limb(points, r0, r1, seg = 7, rad = 6) {
  const curve = new THREE.CatmullRomCurve3(points);
  const g = new THREE.TubeGeometry(curve, seg, 1, rad);
  const p = g.attributes.position;
  const c = new THREE.Vector3();
  for (let i = 0; i <= seg; i++) {
    curve.getPointAt(i / seg, c);
    const k = r0 + (r1 - r0) * (i / seg);
    for (let j = 0; j <= rad; j++) { const n = i * (rad + 1) + j; p.setXYZ(n, c.x + (p.getX(n) - c.x) * k, c.y + (p.getY(n) - c.y) * k, c.z + (p.getZ(n) - c.z) * k); }
  }
  return g;
}

/** L'écorce : lisse, un peu rose, avec de grands plis couchés et des taches de lichen. */
const bark = () => {
  const m = new THREE.MeshStandardMaterial({ vertexColors: true });
  m.onBeforeCompile = (sh) => {
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vB; varying vec3 vO;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvB=position; vO=(instanceMatrix*vec4(0.,0.,0.,1.)).xyz;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
      varying vec3 vB; varying vec3 vO;
      float hb(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5); }
      float nb(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(hb(i),hb(i+vec2(1,0)),f.x),mix(hb(i+vec2(0,1)),hb(i+vec2(1,1)),f.x),f.y); }`)
      .replace('#include <color_fragment>', `#include <color_fragment>
        float ab=atan(vB.z,vB.x); vec2 pb=vec2(cos(ab),sin(ab))*2.+vO.xz;
        float fb=nb(vec2(dot(pb,vec2(1.7,1.3)),vB.y*2.6))*.6+nb(vec2(dot(pb,vec2(3.1,-2.7)),vB.y*7.))*.4;
        float lb=nb(vec2(dot(pb,vec2(1.1,.7)),vB.y*.9))*.6+nb(vec2(dot(pb,vec2(2.9,-1.9)),vB.y*2.4))*.4;
        diffuseColor.rgb*=.8+.34*fb;
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.74,.70,.62),smoothstep(.58,.8,lb)*.24);
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.44,.22,.15),smoothstep(1.7,.1,vB.y+fb*.7)*.5);`);
  };
  return m;
};

const PROFILE = [[1.86, -0.4], [1.72, 0.2], [1.58, 1], [1.5, 2.2], [1.47, 4], [1.5, 6], [1.46, 8.4], [1.36, 10.6], [1.18, 12.2], [0.86, 13.3], [0.3, 13.9], [0.01, 14]];
export const trunkR = (y) => { for (let i = 1; i < PROFILE.length; i++) if (y < PROFILE[i][1]) { const [[a, u], [b, v]] = [PROFILE[i - 1], PROFILE[i]]; return a + ((b - a) * (y - u)) / (v - u); } return 0.1; };

/** Un renala : un fût énorme et lisse, et des branches tout en haut, comme des racines. Renvoie la forme et le bout des branches. */
function giant(r) {
  const k = new Kit();
  const g = new THREE.LatheGeometry(PROFILE.map(([x, y]) => new THREE.Vector2(x, y)), 18);
  const p = g.attributes.position;
  const ph = [r() * 6, r() * 6, r() * 6];
  for (let i = 0; i < p.count; i++) {
    const [x, y, z] = [p.getX(i), p.getY(i), p.getZ(i)];
    const a = Math.atan2(z, x);
    const f = 1 + 0.045 * Math.sin(a * 3 + ph[0] + y * 0.12) + 0.028 * Math.sin(a * 5 + ph[1] - y * 0.3) + 0.03 * Math.sin(y * 0.9 + ph[2]);
    p.setXYZ(i, x * f + Math.sin(y * 0.16 + ph[0]) * 0.02 * y, y, z * f);
  }
  g.computeVertexNormals();
  k.add(g, '#9a7c73', { tint: '#cdb1a3', ao: 0.1 });
  const tips = [];
  const n = 9;
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2 + r.range(-0.22, 0.22);
    const y = r.range(11.6, 13.5);
    const L = r.range(3.1, 5.5);
    const [c, s] = [Math.cos(a), Math.sin(a)];
    const up = r.range(0.9, 2);
    const at = (q, h) => v3(c * q, y + h, s * q);
    k.add(limb([at(0.55, -0.35), at(L * 0.4, up * 0.42), at(L * 0.72, up * 0.6), at(L, up)], 0.46, 0.13), '#957666', { tint: '#b99a88' });
    tips.push([c * L, y + up, s * L]);
    for (let j = 0; j < 3; j++) {
      const q = L * r.range(0.4, 0.88);
      const b = a + (j % 2 ? 1 : -1) * r.range(0.5, 1.05);
      const l = r.range(1, 2.1);
      const h = up * (0.42 + 0.3 * (q / L));
      const e = [c * q + Math.cos(b) * l, y + h + r.range(0.25, 0.95), s * q + Math.sin(b) * l];
      k.add(limb([at(q, h), v3(c * q + Math.cos(b) * l * 0.55, y + h + 0.12, s * q + Math.sin(b) * l * 0.55), v3(...e)], 0.17, 0.05, 4, 5), '#957666', { tint: '#b39482' });
      tips.push(e);
    }
  }
  return { geo: k.geometry(), tips };
}

/** Tous les géants d'une liste { x, z, s, ry }. `leaf` : 0 en saison sèche, 1 après la pluie. */
export function giants(root, list, r, { leaf = 0, mirror = null } = {}) {
  const kinds = [0, 1, 2].map(() => giant(r));
  const skin = bark();
  const tufts = [];
  const groups = kinds.map(() => []);
  const tones = ['#ffffff', '#f3e2da', '#ffeadf', '#e9dcd8'].map((c) => new THREE.Color(c));
  list.forEach((t, i) => {
    t.kind ??= i % 3;
    t.y = groundAt(t.x, t.z);
    groups[t.kind].push({ p: [t.x, t.y, t.z], ry: t.ry, s: t.s, color: tones[i % 4] });
    const [c, s] = [Math.cos(t.ry), Math.sin(t.ry)];
    t.tips = [];
    t.bare = [];
    for (const [j, [a, b, d]] of kinds[t.kind].tips.entries()) {
      t.tips.push(v3(t.x + (a * c + d * s) * t.s, t.y + b * t.s, t.z + (-a * s + d * c) * t.s));
      if (!leaf && (j * 7 + i) % 5 > 2) { t.bare.push(t.tips.at(-1)); continue; }
      tufts.push({ p: [t.x + (a * c + d * s) * t.s, t.y + (b + 0.1) * t.s, t.z + (-a * s + d * c) * t.s], ry: j, s: (leaf ? r.range(0.95, 1.35) : r.range(0.45, 0.75)) * t.s, near: mirror?.(t) });
    }
  });
  groups.forEach((g, i) => g.length && root.add(instances(kinds[i].geo, skin, g, { cast: true, receive: true })));
  const crown = leafCluster(r, { count: leaf ? 24 : 20, size: leaf ? 0.42 : 0.34, rx: 1.05, ry: 0.42, rz: 1.05, ...(leaf ? { dark: '#2f5f2c', light: '#9cc254' } : { dark: '#6a6a36', light: '#b9a862' }) });
  root.add(instances(crown, MAT.leaf, tufts, { cast: true }));
  if (mirror) { // les géants dans la mare, la tête en bas
    const m = new THREE.Group();
    kinds.forEach((k, i) => { const l = list.filter((t) => t.kind === i && mirror(t)).map((t) => ({ p: [t.x, t.y, t.z], ry: t.ry, s: t.s })); if (l.length) m.add(instances(k.geo, MAT.solid, l)); });
    m.add(instances(crown, MAT.leaf, tufts.filter((t) => t.near)));
    m.scale.y = -1;
    m.position.y = -0.36;
    root.add(m);
    return m;
  }
  return null;
}

/** Sept traits dans l'écorce, à hauteur de mains. */
export const LINES = [0.5, 0.95, 0.7, 1.25, 0.8, 1.05, 0.55];
export function scar(k, t, toward) {
  const a = Math.atan2(toward[0] - t.x, toward[1] - t.z);
  const R = trunkR(1.7) * t.s * 1.035;
  k.at(t.x, groundAt(t.x, t.z), t.z, a);
  const N = 18; // le bois à nu : un ovale déchiré, dont le bord rentre sous l'écorce
  const patch = new THREE.PlaneGeometry(1, 1, N, 8);
  const q = patch.attributes.position;
  for (let i = 0; i < q.count; i++) {
    const [u, v] = [q.getX(i) * 2, q.getY(i) * 2];
    const h = 1.02 * Math.sqrt(Math.max(0, 1 - Math.abs(u) ** 2.6)) * (1 + 0.05 * Math.sin(u * 9 + t.x) + 0.03 * Math.sin(u * 23));
    const edge = Math.max(Math.abs(u) ** 6, Math.abs(v) ** 8);
    const rad = R * (1.006 - 0.05 * edge);
    q.setXYZ(i, Math.sin(u * 0.64) * rad, v * h, Math.cos(u * 0.64) * rad);
  }
  patch.computeVertexNormals();
  k.add(patch, '#b08570', { p: [0, 1.76, 0], tint: '#c79f8a' });
  LINES.forEach((h, i) => { const w = (i - 3) * 0.155; k.box(0.085, h * 1.15, 0.05, '#4d2c22', Math.sin(w) * (R - 0.012), 1.76 - h * 0.575, Math.cos(w) * (R - 0.012), { r: [0, w, 0], tint: '#6b4030' }); });
  k.at();
  return v3(t.x + Math.sin(a) * (R + 0.06), groundAt(t.x, t.z) + 1.75, t.z + Math.cos(a) * (R + 0.06));
}

/** Le géant mort : un puits de bois, trois ouvertures fermées par des planches. */
export function hollowGiant(root, x, z, planks) {
  const k = new Kit().at(x, groundAt(x, z), z);
  const wall = new THREE.CylinderGeometry(1.5, 1.86, 3.6, 26, 3, true);
  const p = wall.attributes.position;
  for (let i = 0; i < p.count; i++) { // le bord est cassé, l'écorce ondule
    const a = Math.atan2(p.getZ(i), p.getX(i));
    if (p.getY(i) > 1.7) p.setY(i, 1.35 + 0.42 * Math.sin(a * 3 + 1) + 0.26 * Math.sin(a * 7) + 0.14 * Math.sin(a * 13));
    const f = 1 + 0.05 * Math.sin(a * 4 + p.getY(i));
    p.setX(i, p.getX(i) * f); p.setZ(i, p.getZ(i) * f);
  }
  wall.computeVertexNormals();
  const skin = bark();
  skin.side = THREE.DoubleSide;
  root.add(instances(new Kit().add(wall, '#8f7268', { p: [0, 1.7, 0], tint: '#c2a698' }).geometry(), skin, [{ p: [x, groundAt(x, z), z] }], { cast: true, receive: true }));
  const inner = wall.clone().scale(0.86, 1, 0.86);
  k.add(inner, '#2a1a14', { p: [0, 1.68, 0], tint: '#6a4a3a' });
  const holes = new Kit().at(x, groundAt(x, z), z);
  const boards = planks.map(({ a }) => {
    const [sx, sz] = [Math.sin(a), Math.cos(a)];
    holes.add(new THREE.CircleGeometry(0.52, 14).scale(0.8, 1.2, 1), '#0d0705', { p: [sx * 1.84, 1.25, sz * 1.84], r: [0, a, 0] });
    const b = new Kit();
    for (let i = -1; i <= 1; i++) b.box(0.34, 1.5, 0.05, ['#a9845a', '#b8936a', '#9a774f'][i + 1], i * 0.35, -0.75, 0, { ao: 0.2 });
    b.box(1.06, 0.09, 0.05, '#7d5c3c', 0, 0.4, 0.045).box(1.06, 0.09, 0.05, '#7d5c3c', 0, -0.5, 0.045);
    LINES.forEach((h, i) => b.box(0.045, h * 0.42, 0.02, '#c8472f', (i - 3) * 0.105, -0.05 - h * 0.21, 0.035));
    const m = b.build();
    m.position.set(x + sx * 1.94, groundAt(x, z) + 1.25, z + sz * 1.94);
    m.rotation.y = a;
    m.home = m.position.clone();
    root.add(m);
    return m;
  });
  // l'oreille : un pavillon de cuivre, posé sur le bord. Rien à voir avec une station.
  const horn = new THREE.LatheGeometry([[0.05, 0], [0.07, 0.35], [0.14, 0.65], [0.3, 0.86], [0.52, 0.96]].map(([a, b]) => new THREE.Vector2(a, b)), 18);
  k.add(horn, '#b98338', { p: [-0.7, 3.05, 0.5], r: [0.5, 0, 0.85], tint: '#f0c56a' }).cyl(0.03, 0.03, 1.1, '#6a4a30', -0.62, 2.3, 0.44, { seg: 6 });
  k.at();
  root.add(k.build(MAT.leaf), holes.build(MAT.glow, { cast: false, receive: false }));
  return boards;
}

// ------------------------------------------------------------ ce qui pousse
const blade = (n, w, h, a, b, r) => {
  const P = [];
  const N = [];
  const C = [];
  const [ca, cb] = [new THREE.Color(a), new THREE.Color(b)];
  for (let i = 0; i < n; i++) {
    const q = r() * 6.28;
    const [c, s] = [Math.cos(q), Math.sin(q)];
    const l = r.range(0.1, 0.42);
    const o = [r.range(-0.12, 0.12), r.range(-0.12, 0.12)];
    const H = h * r.range(0.65, 1.1);
    P.push(o[0] - s * w, 0, o[1] + c * w, o[0] + s * w, 0, o[1] - c * w, o[0] + c * l, H, o[1] + s * l);
    for (let j = 0; j < 3; j++) { N.push(0, 1, 0); (j === 2 ? cb : ca).toArray(C, C.length); }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3));
  return g;
};

/** Herbe sèche et buissons, là où personne ne marche. */
export function scrub(root, r, { green = 0, free = () => true, z0 = -110, z1 = 90, n = 1500 } = {}) {
  const grass = [];
  const bush = [];
  for (let i = 0; i < n * 3 && grass.length < n; i++) {
    const [x, z] = [r.range(-64, 64), r.range(z0, z1)];
    if (Math.abs(x - roadX(z)) < 4.6 || inPond(x, z) < 1.08 || inField(x, z) || !free(x, z)) continue;
    if (relief(x * 2.1, z * 2.1) < -0.18) continue;
    grass.push({ p: [x, groundAt(x, z) - 0.02, z], ry: r() * 6, s: r.range(0.8, 1.7) });
  }
  for (let i = 0; i < 700 && bush.length < 120; i++) {
    const [x, z] = [r.range(-66, 66), r.range(z0, z1)];
    if (Math.abs(x - roadX(z)) < 9 || inPond(x, z) < 1.3 || inField(x, z) || !free(x, z, 1.4)) continue;
    bush.push({ p: [x, groundAt(x, z) + 0.35, z], ry: r() * 6, s: r.range(0.55, 1.2) });
  }
  root.add(instances(blade(9, 0.022, 0.62, green ? '#6d8a3a' : '#a87f45', green ? '#b8cf6a' : '#e8cf8e', r), MAT.leaf, grass, { receive: true }));
  root.add(instances(leafCluster(r, { count: 44, size: 0.28, rx: 0.9, ry: 0.6, rz: 0.9, dark: green ? '#355f30' : '#5c5a34', light: green ? '#8fb556' : '#a89a5c' }), MAT.leaf, bush, { cast: true }));
}

/** La rizière : des carrés d'eau, des digues, et du vert qui n'existe nulle part ailleurs. */
export function rice(root, r) {
  const k = new Kit();
  const w = new Kit();
  const list = [];
  for (let i = 0; i < 4; i++) for (let j = 0; j < 5; j++) {
    const x = FIELD.x0 + 4.2 + i * 8.5;
    const z = FIELD.z0 + 5.2 + j * 10.4;
    w.box(7.9, 0.02, 9.8, (i + j) % 3 ? '#7fa08a' : '#93b7ae', x, 0.03, z);
    if ((i * 3 + j) % 4) for (let n = 0; n < 62; n++) list.push({ p: [x - 3.6 + (n % 8) * 1.02 + r.range(-0.1, 0.1), 0.04, z - 4.4 + Math.floor(n / 8) * 1.22], ry: r() * 6, s: r.range(0.7, 1) });
  }
  for (let i = 0; i <= 4; i++) k.box(0.5, 0.26, 52, '#a8683f', FIELD.x0 + i * 8.5, -0.05, (FIELD.z0 + FIELD.z1) / 2, { tint: '#c08a58' });
  for (let j = 0; j <= 5; j++) k.box(34, 0.26, 0.5, '#a8683f', (FIELD.x0 + FIELD.x1) / 2, -0.05, FIELD.z0 + j * 10.4, { tint: '#c08a58' });
  root.add(k.build(), w.build(MAT.solid, { cast: false }), instances(blade(8, 0.02, 0.6, '#4f8f3a', '#b6dc62', r), MAT.leaf, list));
}

/** La mare : de l'eau fine, posée sur le reflet. */
export function lilyPond(root, r) {
  const g = new THREE.CircleGeometry(1.06, 48).rotateX(-Math.PI / 2).scale(POND.a, 1, POND.b);
  const water = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color: '#7d8a74', transparent: true, opacity: 0.36, depthWrite: false }));
  water.position.set(POND.x, -0.17, POND.z);
  water.renderOrder = 1;
  root.add(water);
  const pads = [];
  const buds = new Kit();
  for (let i = 0; i < 90; i++) {
    const a = r() * 6.28;
    const q = Math.sqrt(r()) * 0.94;
    if (q < 0.42 && r() < 0.8) continue;
    const [x, z] = [POND.x + Math.cos(a) * q * POND.a, POND.z + Math.sin(a) * q * POND.b];
    pads.push({ p: [x, -0.15, z], ry: r() * 6, s: r.range(0.7, 1.4) });
    if (i % 6 === 0) for (let j = 0; j < 7; j++) buds.add(new THREE.ConeGeometry(0.035, 0.2, 4), '#f6e7f2', { p: [x + Math.cos(j * 0.9) * 0.06, -0.04, z + Math.sin(j * 0.9) * 0.06], r: [Math.sin(j * 0.9) * 0.6, 0, -Math.cos(j * 0.9) * 0.6], tint: '#d98ab8' });
  }
  const pad = new THREE.CircleGeometry(0.26, 12, 0.25, 5.8).rotateX(-Math.PI / 2);
  const m = instances(new Kit().add(pad, '#5f8f4c').geometry(), MAT.solid, pads, { receive: true });
  root.add(m, buds.build(MAT.solid, { cast: false }));
}

// ------------------------------------------------------------ les bêtes, la charrette
/** Un zébu : la bosse, le fanon, les grandes cornes, et une certaine idée de lui-même. */
export class Zebu {
  constructor({ coat = '#8a5a3c', light = '#c49a72', s = 1 } = {}) {
    this.root = new THREE.Group();
    this.root.scale.setScalar(s);
    const k = new Kit();
    k.ball(0.42, coat, 0, 1.08, 0, { s: [0.84, 0.95, 1.95], seg: 14, seg2: 9, tint: light }).ball(0.24, coat, 0, 1.56, 0.42, { s: [0.7, 1.15, 0.95], tint: light }).ball(0.3, coat, 0, 1.12, -0.62, { s: [0.95, 0.95, 0.8] });
    k.add(new THREE.SphereGeometry(0.2, 8, 6), light, { p: [0, 0.82, 0.72], s: [0.28, 1.5, 1.3] });
    this.root.add(k.build());
    const h = this.head = new THREE.Group();
    h.position.set(0, 1.28, 0.72);
    k.cyl(0.17, 0.25, 0.55, coat, 0, 0, 0, { r: [1.05, 0, 0], p: [0, 0.06, 0.2], seg: 9 });
    k.ball(0.17, coat, 0, 0.16, 0.5, { s: [0.85, 0.95, 1.2], seg: 10, seg2: 7 }).ball(0.12, light, 0, 0.03, 0.72, { s: [0.85, 0.85, 1.25], seg: 8, seg2: 6 }).ball(0.09, '#2c1d18', 0, 0, 0.84, { s: [0.95, 0.7, 0.6], seg: 8, seg2: 5 });
    for (const q of [-1, 1]) {
      k.ball(0.022, '#140c0a', q * 0.125, 0.2, 0.58, { seg: 6, seg2: 5 }).add(new THREE.SphereGeometry(0.1, 7, 5), coat, { p: [q * 0.24, 0.18, 0.42], s: [1.2, 0.5, 0.35], r: [0, 0, q * -0.35] });
      k.add(limb([v3(q * 0.09, 0.28, 0.44), v3(q * 0.3, 0.42, 0.42), v3(q * 0.42, 0.72, 0.42), v3(q * 0.32, 1.02, 0.4)], 0.05, 0.012, 7, 6), '#efe3c8', { tint: '#4a3a30' });
    }
    h.add(k.build());
    this.root.add(h);
    this.legs = [[-0.22, 0.52], [0.22, 0.52], [-0.2, -0.6], [0.2, -0.6]].map(([x, z]) => {
      const g = new THREE.Group();
      g.position.set(x, 0.86, z);
      k.cyl(0.09, 0.055, 0.5, coat, 0, -0.46, 0, { seg: 7 }).cyl(0.05, 0.05, 0.36, light, 0, -0.8, 0, { seg: 6 }).cyl(0.06, 0.07, 0.09, '#2c1d18', 0, -0.87, 0, { seg: 6 });
      g.add(k.build());
      this.root.add(g);
      return g;
    });
    const t = this.tail = new THREE.Group();
    t.position.set(0, 1.3, -0.84);
    k.cyl(0.03, 0.02, 0.75, coat, 0, -0.75, 0, { seg: 5 }).ball(0.05, '#2c1d18', 0, -0.8, 0, { s: [1, 1.8, 1], seg: 6, seg2: 5 });
    t.add(k.build());
    this.root.add(t);
    this.w = Math.random() * 6;
    this.t = Math.random() * 9;
  }

  update(dt, v = 0) {
    this.t += dt;
    this.w += dt * v * 2.7;
    const a = Math.min(1, v / 1.2) * 0.42;
    this.legs.forEach((l, i) => { l.rotation.x = Math.sin(this.w + [0, Math.PI, Math.PI * 0.9, -0.1][i]) * a; });
    this.head.rotation.x = Math.sin(this.w * 2) * 0.05 * a + Math.sin(this.t * 0.7) * 0.05 + (this.low ?? 0);
    this.head.rotation.y = Math.sin(this.t * 0.33) * 0.16 * (v > 0.3 ? 0.3 : 1);
    this.tail.rotation.set(0.12, 0, Math.sin(this.t * 2.6) * 0.32 * (0.4 + 0.6 * Math.max(0, Math.sin(this.t * 0.5))));
  }
}

/** La charrette de Ravo, et son chargement. */
export function cartMesh(load = true) {
  const root = new THREE.Group();
  const k = new Kit();
  const W = '#9a7048';
  for (let i = 0; i < 6; i++) k.box(0.2, 0.05, 2.5, i % 2 ? '#a87c52' : '#96693f', -0.55 + i * 0.22, 0.86, -0.2, { ao: 0.1 });
  for (const s of [-1, 1]) {
    k.box(0.07, 0.07, 2.6, W, s * 0.66, 1.3, -0.2).box(0.07, 0.07, 2.6, W, s * 0.66, 0.9, -0.2);
    for (let i = 0; i < 6; i++) k.box(0.05, 0.42, 0.05, W, s * 0.66, 0.9, -1.35 + i * 0.46);
  }
  k.cyl(0.055, 0.05, 3.7, '#7d5836', 0, 0, 0, { p: [0, 0.96, 2.4], r: [Math.PI / 2 - 0.06, 0, 0], seg: 7 });
  k.cyl(0.055, 0.055, 1.9, '#7d5836', 0, 0, 0, { p: [0, 1.46, 3.42], r: [0, 0, Math.PI / 2], seg: 7 }); // le joug
  for (const s of [-1, 1]) k.box(0.05, 0.42, 0.05, '#7d5836', s * 0.3, 1.08, 3.42).box(0.05, 0.42, 0.05, '#7d5836', s * 0.76, 1.08, 3.42);
  k.cyl(0.05, 0.05, 1.7, '#5a3f28', 0, 0, 0, { p: [0, 0.72, -0.2], r: [0, 0, Math.PI / 2], seg: 7 });
  if (load) {
    for (const [x, q] of [[-0.42, 0.2], [0.4, -0.18]]) k.add(new THREE.TorusGeometry(0.5, 0.05, 6, 20), '#8a5f3a', { p: [x, 1.42, -1.15], r: [0.12, Math.PI / 2 + q, 0] }).ball(0.09, '#5a3f28', x, 1.42, -1.15);
    k.box(0.9, 0.05, 1.3, '#4f8f8a', 0, 0.94, -0.95, { r: [0.05, 0, 0.03] });
  }
  root.add(k.build());
  const wheels = [-1, 1].map((s) => {
    const g = new THREE.Group();
    g.position.set(s * 0.86, 0.72, -0.2);
    k.add(new THREE.TorusGeometry(0.67, 0.055, 6, 26), '#6b4a2e', { r: [0, Math.PI / 2, 0] }).cyl(0.12, 0.12, 0.2, '#5a3f28', 0, 0, 0, { p: [0, 0, 0], r: [0, 0, Math.PI / 2], seg: 10 });
    for (let i = 0; i < 5; i++) k.box(0.05, 1.3, 0.06, '#8a623c', 0, 0, 0, { p: [0, 0, 0], r: [(i / 5) * Math.PI, 0, 0] });
    g.add(k.build());
    root.add(g);
    return g;
  });
  return { root, wheels };
}

/** Conduire deux zébus : lentement, et avec leur accord. Même contrat que Ride. */
export class ZebuCart {
  constructor(G, { load = true, coats = [{ coat: '#4c3a34', light: '#8a7468' }, { coat: '#a8623c', light: '#e0b088' }] } = {}) {
    const c = cartMesh(load);
    Object.assign(this, { G, mesh: new THREE.Group(), cart: c.root, wheels: c.wheels, v: 0, steer: 0, yaw: 0, x: 0, z: 0, on: false, auto: false, route: [], i: 0, dist: 0, spirit: 1, mates: [] });
    this.team = coats.map((o) => new Zebu(o));
    this.team.forEach((b, i) => { b.root.position.set(i ? 0.53 : -0.53, 0, 2.86); this.mesh.add(b.root); });
    this.mesh.add(c.root);
    this.keysHud = () => [['forward', 'avancer'], ['left', ''], ['right', 'tourner'], ['use', 'appeler les zébus'], ['Espace', this.auto ? 'reprendre les rênes' : 'conduite facile'], ['hint', 'indice']];
    this.words = [['Conduite facile', 'Samedi connaît le chemin. Regarde le pays.'], ['À toi les rênes', '']];
  }

  place(x, z, yaw) { Object.assign(this, { x, z, yaw, v: 0, steer: 0 }); this.pose(0); }
  start(route = []) {
    const { G } = this;
    Object.assign(this, { route, i: 0, on: true, hold: false });
    G.ride = this;
    G.nell.want = 'drive';
    this.mates.forEach((h) => { h.want = 'sit'; h.solid = false; });
    G.yaw = this.yaw + Math.PI;
    G.pitch = -0.1;
    G.camD = undefined;
    this.pose(0);
  }

  stop() {
    const { G } = this;
    this.on = false;
    this.v = 0;
    G.ride = null;
    G.nell.want = 'stand';
    this.mates.forEach((h) => { h.want = 'stand'; h.solid = true; });
    [G.nell, ...this.mates].forEach((h, i) => { const s = i % 2 ? -1 : 1; const q = 1.7; const b = -0.4 - Math.floor(i / 2) * 0.9; h.position.set(this.x + Math.cos(this.yaw) * q * s + Math.sin(this.yaw) * b, 0, this.z - Math.sin(this.yaw) * q * s + Math.cos(this.yaw) * b); h.position.y = groundAt(h.position.x, h.position.z); h.yaw = h.root.rotation.y = this.yaw; });
    G.yaw = this.yaw + Math.PI;
  }

  /** Appeler : ils repartent, un peu plus vite, un moment. */
  honk() { this.G.audio.fx('call'); if (this.spirit < 0.9 || this.v < 0.4) this.G.audio.fx('moo'); this.spirit = 1.25; this.called = (this.called ?? 0) + 1; }
  get done() { return this.i >= this.route.length; }
  get end() { const [x, z] = this.route.at(-1) ?? [this.x, this.z]; return Math.hypot(x - this.x, z - this.z); }
  off(x = this.x, z = this.z) { return Math.abs(x - roadX(z)); }

  step(dt) {
    const { G } = this;
    while (this.i < this.route.length && Math.hypot(this.route[this.i][0] - this.x, this.route[this.i][1] - this.z) < 4) this.i++;
    let go = 0;
    let turn = 0;
    if (!G.busy && !this.hold) {
      const K = G.keys;
      go = (G.act('forward') || K.has('ArrowUp') ? 1 : 0) - (G.act('back') || K.has('ArrowDown') ? 1 : 0);
      turn = (G.act('left') || K.has('ArrowLeft') ? 1 : 0) - (G.act('right') || K.has('ArrowRight') ? 1 : 0);
      if (this.auto && !this.done) {
        const [x, z] = this.route[this.i];
        turn = turn || Math.max(-1, Math.min(1, wrap(Math.atan2(x - this.x, z - this.z) - this.yaw) * 2.8));
        if (!go) go = 1;
        if (this.spirit < 0.45) this.honk();
      }
    }
    const sand = this.sand = smooth(2.1, 3.5, this.off());
    this.spirit = Math.max(0, this.spirit - dt * (this.spirit > 1 ? 0.08 : 0.018) * (1 + sand * 3)); // le sable les décourage
    const mood = this.spirit > 0.12 ? 0.55 + 0.45 * Math.min(1.3, this.spirit) : 0;
    const top = 4.1 * mood * (1 - 0.6 * sand);
    const want = go > 0 ? top : go < 0 ? -0.7 : 0;
    this.v += (want - this.v) * Math.min(1, dt * (go ? 0.9 : this.hold || G.busy ? 2.4 : 1));
    if (Math.abs(this.v) < 0.03 && !go) this.v = 0;
    this.steer += (turn - this.steer) * Math.min(1, dt * 2.6);
    this.yaw += this.steer * dt * 0.62 * Math.sign(this.v || 1) * Math.min(1, Math.abs(this.v) / 1.6);
    this.x += Math.sin(this.yaw) * this.v * dt;
    this.z += Math.cos(this.yaw) * this.v * dt;
    this.dist += Math.abs(this.v) * dt;
    const d = this.x - roadX(this.z);
    if (Math.abs(d) > 5.6) { // les zébus n'ont aucune envie d'aller dans les épines
      this.x = roadX(this.z) + Math.sign(d) * 5.6;
      const y = roadX(this.z - 8);
      this.yaw += wrap(Math.atan2(y - this.x, -8) - this.yaw) * Math.min(1, dt * 1.6);
    }
    this.pose(dt);
    this.look = Math.max(0, (this.look ?? 0) - dt);
    if (!this.look) { G.yaw += wrap(this.yaw + Math.PI - G.yaw) * Math.min(1, dt * 1.7); G.pitch += ((this.tilt ?? -0.08) - G.pitch) * Math.min(1, dt * 2); }
  }

  pose(dt) {
    const { G } = this;
    const bump = Math.sin(this.dist * 2.3) * 0.5 + Math.sin(this.dist * 5.1) * 0.5;
    const k = Math.min(1, Math.abs(this.v) / 2);
    const y = groundAt(this.x, this.z) + 0.06;
    this.mesh.position.set(this.x, y, this.z);
    this.mesh.rotation.y = this.yaw;
    this.cart.rotation.set(bump * 0.012 * k, 0, bump * 0.022 * k + this.steer * 0.02);
    this.wheels.forEach((w) => { w.rotation.x = this.dist / 0.72; });
    this.team.forEach((b, i) => { b.update(dt, Math.abs(this.v)); b.root.rotation.y = this.steer * 0.14; b.root.position.z = 2.86 + Math.sin(this.dist * 1.1 + i * 2) * 0.04; });
    if (!this.on) return;
    const put = (h, f, q) => { h.position.set(this.x + Math.sin(this.yaw) * f + Math.cos(this.yaw) * q, y + 0.42 + bump * 0.012 * k, this.z + Math.cos(this.yaw) * f - Math.sin(this.yaw) * q); h.yaw = h.root.rotation.y = this.yaw + (h.turnBack ?? 0); h.speed = 0; };
    put(G.nell, 0.62, 0.26);
    this.mates.forEach((h, i) => put(h, i ? -0.35 : 0.62, i ? 0 : -0.34));
  }
}

// ------------------------------------------------------------ poussière et vent
/** Bouffées de poussière : des disques doux qui gonflent, dérivent et s'effacent. */
export class Dust {
  constructor(root, n = 150, color = '#e2a673') {
    this.n = n;
    this.list = Array.from({ length: n }, () => ({ t: 1, life: 1 }));
    this.i = 0;
    const g = this.g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3));
    g.setAttribute('aS', new THREE.BufferAttribute(new Float32Array(n * 2), 2));
    this.u = { uC: { value: new THREE.Color(color) }, uH: { value: 700 } };
    const m = new THREE.Points(g, new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, uniforms: this.u,
      vertexShader: 'attribute vec2 aS; varying float vA; uniform float uH; void main(){ vec4 p=modelViewMatrix*vec4(position,1.); vA=aS.y*smoothstep(.4,2.2,-p.z); gl_PointSize=min(900.,aS.x*uH/max(.3,-p.z)); gl_Position=projectionMatrix*p; }',
      fragmentShader: 'varying float vA; uniform vec3 uC; void main(){ float d=length(gl_PointCoord-.5)*2.; float a=smoothstep(1.,.05,d)*vA; if(a<.004) discard; gl_FragColor=vec4(uC*(1.06-.16*d),a); }',
    }));
    m.frustumCulled = false;
    m.renderOrder = 6;
    root.add(m);
  }

  emit(x, y, z, { s = 1.2, life = 3, vx = 0, vz = 0, a = 0.3, up = 0.35 } = {}) {
    Object.assign(this.list[this.i], { x: x + (Math.random() - 0.5) * s * 0.5, y, z: z + (Math.random() - 0.5) * s * 0.5, s, life, vx, vz, a, up, t: 0 });
    this.i = (this.i + 1) % this.n;
  }

  update(dt) {
    const p = this.g.attributes.position;
    const q = this.g.attributes.aS;
    this.u.uH.value = innerHeight * 0.95;
    this.list.forEach((d, i) => {
      if (d.t >= d.life) { q.setXY(i, 0, 0); return; }
      d.t += dt;
      const k = d.t / d.life;
      d.x += d.vx * dt; d.z += d.vz * dt; d.y += d.up * dt * (1 - k);
      p.setXYZ(i, d.x, d.y, d.z);
      q.setXY(i, d.s * (0.6 + 1.7 * k), d.a * Math.min(1, k * 6) * (1 - k) ** 1.4);
    });
    p.needsUpdate = q.needsUpdate = true;
  }
}

/** Le vent, rendu visible : de fins traits de poussière qui filent tous du même côté. */
export class Streaks {
  constructor(root, n = 170) {
    this.a = Array.from({ length: n }, () => ({ x: Math.random() * 26 - 13, y: 0.15 + Math.random() ** 1.6 * 2.6, z: Math.random() * 26 - 13, v: 3.4 + Math.random() * 3, l: 0.5 + Math.random() * 1.3 }));
    this.g = new THREE.BufferGeometry();
    this.g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 6), 3));
    this.mat = new THREE.LineBasicMaterial({ color: '#ffe2b4', transparent: true, opacity: 0, depthWrite: false });
    const m = new THREE.LineSegments(this.g, this.mat);
    m.frustumCulled = false;
    root.add(m);
  }

  update(dt, t, at, v, [dx, dz] = [1, 0]) {
    this.mat.opacity += (Math.min(1, v * 1.15) - this.mat.opacity) * Math.min(1, dt * 2);
    const p = this.g.attributes.position;
    const wrap13 = (q) => ((((q + 13) % 26) + 26) % 26) - 13;
    this.a.forEach((s, i) => {
      s.x += dx * s.v * dt; s.z += dz * s.v * dt;
      const x = at.x + wrap13(s.x - at.x);
      const z = at.z + wrap13(s.z - at.z);
      const y = at.y + s.y + Math.sin(t * 1.3 + i) * 0.06;
      p.setXYZ(i * 2, x, y, z);
      p.setXYZ(i * 2 + 1, x - dx * s.l, y - 0.02, z - dz * s.l);
    });
    p.needsUpdate = true;
  }
}

/** Le fil rouge, tendu entre deux points. */
export class Thread {
  constructor(root) {
    this.m = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 1, 5), new THREE.MeshBasicMaterial({ color: '#e0301e' }));
    this.halo = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 1, 5, 1, true), new THREE.MeshBasicMaterial({ color: '#ff6a4a', transparent: true, opacity: 0.22, depthWrite: false }));
    this.m.add(this.halo);
    this.m.frustumCulled = false;
    root.add(this.m);
  }

  set(a, b) {
    this.m.position.lerpVectors(a, b, 0.5);
    this.m.scale.y = a.distanceTo(b);
    this.m.quaternion.setFromUnitVectors(v3(0, 1, 0), b.clone().sub(a).normalize());
  }
}

// ------------------------------------------------------------ le passé
/** La forêt d'avant : elle apparaît grain par grain, comme une photo dans son bain. */
export class Past {
  /** `clear(x, z)` : vrai s'il ne faut rien planter là. */
  constructor(root, r, centers, clear, statues = [], must = []) {
    this.root = new THREE.Group();
    this.k = 0;
    const own = (side) => new THREE.MeshStandardMaterial({ vertexColors: true, side, alphaHash: true, opacity: 0 });
    this.mats = [own(THREE.FrontSide), own(THREE.DoubleSide)];
    const trunks = [];
    const crowns = [];
    const low = [];
    const R = 33;
    for (const [px, pz] of must) { const y = groundAt(px, pz); trunks.push({ p: [px, y - 0.2, pz], ry: r() * 6, s: [2.6, 1.15, 2.6] }); crowns.push({ p: [px, y + 8.6, pz], ry: r() * 6, s: 1.7 }); }
    for (const [cx, cz] of centers) for (let x = -R; x <= R; x += 3.5) for (let z = -R; z <= R; z += 3.5) {
      const px = cx + x + r.range(-1.4, 1.4);
      const pz = cz + z + r.range(-1.4, 1.4);
      if (Math.hypot(px - cx, pz - cz) > R || clear(px, pz) || trunks.some((t) => Math.hypot(t.p[0] - px, t.p[2] - pz) < 2.3)) continue;
      const s = r.range(0.8, 1.3);
      const y = groundAt(px, pz);
      trunks.push({ p: [px, y - 0.2, pz], ry: r() * 6, s: [s * r.range(0.8, 1.5), s, s * r.range(0.8, 1.5)], tilt: [r.range(-0.05, 0.05), r.range(-0.05, 0.05)] });
      crowns.push({ p: [px, y + 7.6 * s, pz], ry: r() * 6, s: s * r.range(1.05, 1.5) });
      if (r() < 0.5) crowns.push({ p: [px + r.range(-1.3, 1.3), y + 5.5 * s, pz + r.range(-1.3, 1.3)], ry: r() * 6, s: s * 0.85 });
      if (r() < 0.55) low.push({ p: [px + r.range(-1.6, 1.6), y + 0.4, pz + r.range(-1.6, 1.6)], ry: r() * 6, s: r.range(0.5, 1) });
    }
    this.trees = trunks.map((t) => [t.p[0], t.p[2]]);
    const trunk = new Kit().cyl(0.09, 0.15, 8, '#8d8376', 0, 0, 0, { seg: 6, tint: '#b9b0a0' });
    for (const [a, y] of [[0.4, 4.6], [2.6, 5.4], [4.6, 6]]) trunk.cyl(0.03, 0.06, 2, '#9a9082', 0, 0, 0, { p: [Math.cos(a) * 0.7, y + 0.7, Math.sin(a) * 0.7], r: [Math.sin(a) * 0.75, 0, -Math.cos(a) * 0.75], seg: 4 });
    const leaf = leafCluster(r, { count: 36, size: 0.55, rx: 1.7, ry: 0.95, rz: 1.7, dark: '#24502c', light: '#a3c45a' });
    this.sets = [instances(trunk.geometry(), this.mats[0], trunks, { cast: true, receive: true }), instances(leaf, this.mats[1], crowns, { cast: true }), instances(leaf, this.mats[1], low)];
    this.root.add(...this.sets);
    this.people = statues.map((g) => { const m = new THREE.Mesh(g, this.mats[0]); m.castShadow = true; this.root.add(m); return m; });
    this.root.visible = false;
    root.add(this.root);
  }

  /** 0 : rien. 1 : tu y es. Entre les deux : un souvenir. */
  show(k) {
    this.k = k;
    this.root.visible = k > 0.01;
    for (const m of this.mats) { m.opacity = k; const h = k < 0.995; if (m.alphaHash !== h) { m.alphaHash = h; m.needsUpdate = true; } }
    this.sets[0].castShadow = this.sets[1].castShadow = k > 0.55;
    this.people.forEach((p) => { p.castShadow = k > 0.55; });
  }
}

// ------------------------------------------------------------ la fleur du soir
/** Un bouton brun, cinq pétales blancs, et six cents étamines. Elle s'ouvre en une minute, à la nuit tombée. */
export class DuskFlower {
  constructor() {
    this.root = new THREE.Group();
    const k = new Kit();
    k.cyl(0.03, 0.04, 0.16, '#6a5240', 0, -0.16, 0, { seg: 7 }).ball(0.075, '#5a3f2c', 0, 0.02, 0, { s: [1, 0.8, 1] });
    this.root.add(k.build());
    const petal = (w, l, color, tint) => {
      const g = new THREE.PlaneGeometry(w, l, 4, 8).translate(0, l / 2, 0);
      const p = g.attributes.position;
      for (let i = 0; i < p.count; i++) { const y = p.getY(i) / l; const x = p.getX(i); p.setXYZ(i, x * Math.sin(Math.min(1, y * 0.85 + 0.2) * Math.PI) * 1.25, p.getY(i), 0.05 * Math.sin(y * Math.PI) - x * x * 3); }
      g.computeVertexNormals();
      return new Kit().add(g, color, { tint }).build(MAT.leaf);
    };
    this.petals = [];
    for (let i = 0; i < 5; i++) for (const [kind, l] of [['sepal', 0.3], ['petal', 0.34]]) {
      const h = new THREE.Group();
      h.rotation.y = (i / 5) * Math.PI * 2 + (kind === 'petal' ? 0.6 : 0);
      const t = new THREE.Group();
      t.position.z = 0.055;
      t.add(kind === 'petal' ? petal(0.15, l, '#fffaf0', '#fff6da') : petal(0.12, l, '#6e4a34', '#a87a5a'));
      h.add(t);
      this.root.add(h);
      this.petals.push([t, kind]);
    }
    const P = [];
    for (let i = 0; i < 420; i++) { // la houppe
      const a = i * 2.39996;
      const e = Math.acos(1 - (i / 420) * 0.92);
      const L = 0.3 + ((i * 37) % 17) * 0.003;
      const d = [Math.sin(e) * Math.cos(a), Math.cos(e), Math.sin(e) * Math.sin(a)];
      P.push(d[0] * 0.03, 0.1 + d[1] * 0.03, d[2] * 0.03, d[0] * L, 0.1 + d[1] * L, d[2] * L);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
    this.brush = new THREE.LineSegments(g, new THREE.LineBasicMaterial({ color: '#fff3cf' }));
    this.root.add(this.brush);
    const tips = new THREE.BufferGeometry();
    tips.setAttribute('position', new THREE.Float32BufferAttribute(P.filter((_, i) => i % 6 > 2), 3));
    this.brush.add(new THREE.Points(tips, new THREE.PointsMaterial({ color: '#ffd97a', size: 0.016, map: dot(), transparent: true, depthWrite: false })));
    this.open(0);
  }

  open(k) {
    this.petals.forEach(([t, kind], i) => { const q = smooth(0, 1, Math.min(1, Math.max(0, k * 1.35 - (i % 5) * 0.06))); t.rotation.x = -0.16 + q * (kind === 'petal' ? 1.72 : 2.5); });
    this.brush.scale.set(0.16 + 0.84 * k, 0.75 + 0.25 * k, 0.16 + 0.84 * k);
    this.brush.visible = k > 0.03;
  }
}

/** Le sphinx : il arrive tard, et il ne se pose pas. */
export function hawkmoth() {
  const root = new THREE.Group();
  const k = new Kit();
  k.ball(0.035, '#6a5a50', 0, 0, 0, { s: [0.85, 0.85, 2.6], tint: '#b7a48e' }).ball(0.03, '#8a7868', 0, 0.008, 0.09, { s: [1, 1, 1.1] }).cyl(0.003, 0.002, 0.2, '#2c211c', 0, 0, 0, { p: [0, -0.03, 0.2], r: [1.9, 0, 0], seg: 4 });
  root.add(k.build());
  root.wings = [-1, 1].map((s) => {
    const g = new THREE.Group();
    const sh = new THREE.Shape();
    sh.moveTo(0, 0.05); sh.quadraticCurveTo(0.12, 0.1, 0.24, 0.02); sh.quadraticCurveTo(0.12, -0.05, 0.02, -0.07); sh.lineTo(0, 0.05);
    g.add(new Kit().add(new THREE.ShapeGeometry(sh, 6).rotateX(-Math.PI / 2).scale(s, 1, -1), '#7a6656', { tint: '#c9b294' }).build(MAT.leaf));
    root.add(g);
    return g;
  });
  root.beat = (t) => root.wings.forEach((w, i) => { w.rotation.z = (i ? 1 : -1) * Math.sin(t * 46) * 0.8; });
  return root;
}

// ------------------------------------------------------------ petites choses
/** Un jeune baobab, à sa place, avec sa clôture. */
export function sapling(k, r, x, z, fence = true) {
  const y = groundAt(x, z);
  k.at(x, y, z, r() * 6).cyl(0.018, 0.045, 0.85, '#8a6f5c', 0, 0, 0, { seg: 6 }).cyl(0.4, 0.5, 0.06, '#7a3f28', 0, 0, 0, { seg: 12 });
  for (let i = 0; i < 9; i++) { const a = i * 2.4; k.ball(0.09, '#6f9f3c', Math.cos(a) * 0.16, 0.6 + (i % 4) * 0.09, Math.sin(a) * 0.16, { s: [1.5, 0.3, 0.7], seg: 6, seg2: 4, r: [0.3 * Math.sin(a), a, 0.3], tint: '#b8dc6a' }); }
  if (fence) for (let i = 0; i < 9; i++) { const a = (i / 9) * 6.28; k.cyl(0.02, 0.028, 0.9, '#a88a64', Math.cos(a) * 0.72, -0.05, Math.sin(a) * 0.72, { seg: 5, r: [r.range(-0.08, 0.08), 0, r.range(-0.08, 0.08)] }); if (i % 3) k.cyl(0.012, 0.012, 0.55, '#8f7350', 0, 0, 0, { p: [Math.cos(a + 0.35) * 0.68, 0.55, Math.sin(a + 0.35) * 0.68], r: [Math.PI / 2, 0, 0], seg: 4 }); }
  k.at();
}

/** Un petit géant de bois, comme en fait Ravo. */
export function carved(k, x, y, z, s = 1) {
  k.cyl(0.028 * s, 0.036 * s, 0.13 * s, '#a87850', x, y, z, { seg: 8, tint: '#d8a878' });
  for (let i = 0; i < 6; i++) { const a = i * 1.05; k.cyl(0.004 * s, 0.009 * s, 0.07 * s, '#a87850', 0, 0, 0, { p: [x + Math.cos(a) * 0.035 * s, y + 0.145 * s, z + Math.sin(a) * 0.035 * s], r: [Math.sin(a) * 1.05, 0, -Math.cos(a) * 1.05], seg: 4 }); }
}

/** Un feu de veillée. */
export function campfire(root, x, z) {
  const y = groundAt(x, z);
  const k = new Kit().at(x, y, z);
  for (let i = 0; i < 9; i++) { const a = i * 0.7; k.ball(0.13, '#6a5a50', Math.cos(a) * 0.55, 0.05, Math.sin(a) * 0.55, { s: [1, 0.7, 1], seg: 7, seg2: 5 }); }
  for (let i = 0; i < 5; i++) k.cyl(0.05, 0.06, 0.9, '#3a261c', 0, 0, 0, { p: [0, 0.16, 0], r: [1.35, i * 1.26, 0], seg: 6 });
  root.add(k.build());
  const flames = Array.from({ length: 16 }, (_, i) => { // des langues de feu : elles naissent larges, montent, et s'effilent
    const m = new THREE.Sprite(new THREE.SpriteMaterial({ map: dot(), color: ['#ff6a1c', '#ff9a34', '#ffc86a', '#ff7f28'][i % 4], transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }));
    root.add(m);
    return m;
  });
  const light = new THREE.PointLight('#ff9a4a', 30, 16, 1.5);
  light.position.set(x, y + 1.3, z);
  root.add(light);
  const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: dot(), color: '#ff8a3a', transparent: true, opacity: 0.35, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }));
  glow.scale.setScalar(4.4);
  glow.position.set(x, y + 0.7, z);
  root.add(glow);
  return (t) => {
    flames.forEach((m, i) => {
      const q = (i / 16 + t * (0.85 + (i % 3) * 0.12)) % 1;
      const a = i * 2.4;
      const R = 0.2 * (1 - q);
      m.position.set(x + Math.cos(a) * R + Math.sin(t * 4 + i) * 0.07 * q, y + 0.22 + q * 0.95, z + Math.sin(a) * R);
      m.scale.set(0.55 * (1 - q * 0.75), 0.95 * (1 - q * 0.45), 1);
      m.material.opacity = Math.min(1, q * 6) * (1 - q) ** 1.2 * 0.95;
    });
    light.intensity = 30 + Math.sin(t * 9) * 3 + Math.sin(t * 23) * 2.4;
    glow.material.opacity = 0.32 + Math.sin(t * 9) * 0.04;
  };
}
