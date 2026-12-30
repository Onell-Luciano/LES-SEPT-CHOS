// Forêt de l'Est : écouter, attendre, réparer. La même forêt revient trois semaines plus tard.
import * as THREE from 'three';
import { Kit, MAT, instances, leafCluster, relief, rng, smooth, wind } from '../world/kit.js';
import { bigTrees, fernGeometry, treeFerns } from '../world/plants.js';
import { Human } from '../world/human.js';
import { Indri, chameleon } from '../world/indri.js';
import { Take } from '../core/recorder.js';
import { SOUNDS } from '../content/notebook.js';
import { describe } from '../core/recorder.js';
import { minibus } from '../world/vehicles.js';
import { dot } from '../world/city.js';
import { V } from '../game.js';

const PATH = [[2, 52], [0, 38], [-5, 26], [0, 15], [5, 6], [2, -4], [-6, -13], [-8, -24], [-1, -34], [4, -43]];
const TO_ROCK = [[5, 6], [12, 7.5], [18, 10]];
const TO_BAMBOO = [[-6, -13], [-14, -11], [-22, -8]];
const STREAM = [[60, 26], [38, 20], [24, 17.5], [12, 13.2], [2, 9.4], [-9, 6], [-24, 9], [-44, 3], [-62, 6]];
const ROCK = [21, 11.5];
const BAMBOO = [-25, -7];
const STATION = [5, -48];

function toLine(line, x, z) {
  let best = 1e9;
  for (let i = 1; i < line.length; i++) {
    const [ax, az] = line[i - 1];
    const [bx, bz] = line[i];
    const u = Math.min(1, Math.max(0, ((x - ax) * (bx - ax) + (z - az) * (bz - az)) / ((bx - ax) ** 2 + (bz - az) ** 2)));
    best = Math.min(best, Math.hypot(x - ax - (bx - ax) * u, z - az - (bz - az) * u));
  }
  return best;
}
const pathDist = (x, z) => Math.min(toLine(PATH, x, z), toLine(TO_ROCK, x, z), toLine(TO_BAMBOO, x, z), Math.max(0, Math.hypot(x - ROCK[0] + 1, z - ROCK[1]) - 2.5), Math.max(0, Math.hypot(x - BAMBOO[0], z - BAMBOO[1]) - 3.5), Math.max(0, Math.hypot(x - STATION[0], z - STATION[1] - 3) - 4.5));
const waterY = (x) => -0.55 + (x + 60) * 0.006;
function raw(x, z) {
  const rise = smooth(8, -46, z) * 6.2 + smooth(-14, -60, x) * 3 + smooth(28, 60, x) * 4;
  return relief(x * 1.3, z * 1.3) * 1.5 + rise + smooth(46, 62, Math.hypot(x, z)) * 7;
}
export function ground(x, z) {
  const d = pathDist(x, z);
  let y = raw(x, z);
  if (d < 6) y += (smoothPath(x, z) - y) * (1 - smooth(1.2, 6, d));
  const w = toLine(STREAM, x, z);
  if (w < 5) y = Math.min(y, waterY(x) - 0.35 + smooth(0.6, 4.6, w) * (y - waterY(x) + 0.35));
  return y;
}
const smoothPath = (x, z) => (raw(x, z) + raw(x + 3, z) + raw(x - 3, z) + raw(x, z + 3) + raw(x, z - 3)) / 5;

function build(G, later) {
  const { state } = G;
  const f = state.flags;
  const crowd = later && (f.station === 'public' || f.photo === 'public');
  const local = later && !crowd && f.station === 'local';
  const root = new THREE.Group();
  const r = rng(77);
  const dens = G.level.density;
  G.sky.set('forest');

  // --- relief
  const geo = new THREE.PlaneGeometry(150, 150, 120, 120).rotateX(-Math.PI / 2);
  const p = geo.attributes.position;
  const col = new Float32Array(p.count * 3);
  const c = new THREE.Color();
  const mix = new THREE.Color();
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i);
    const z = p.getZ(i);
    p.setY(i, ground(x, z));
    const d = pathDist(x, z);
    c.set(['#4c5a2c', '#55602f', '#46532a', '#5d5a34'][Math.floor(r() * 4)]);
    mix.set(r() < 0.5 ? '#8f6a45' : '#99744d');
    c.lerp(mix, 1 - smooth(0.7, 2.1, d + r() * 0.5));
    c.lerp(mix.set('#6b6a58'), 1 - smooth(1.2, 2.6, toLine(STREAM, x, z)));
    c.toArray(col, i * 3);
  }
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  geo.computeVertexNormals();
  const land = new THREE.Mesh(geo, MAT.solid);
  land.receiveShadow = true;
  root.add(land);

  // --- ruisseau
  const rib = [];
  const uv = [];
  const curve = new THREE.CatmullRomCurve3(STREAM.map(([x, z]) => V(x, 0, z)));
  const cp = curve.getSpacedPoints(90);
  for (let i = 1; i < cp.length; i++) {
    const a = cp[i - 1];
    const b = cp[i];
    const n = V(b.z - a.z, 0, a.x - b.x).normalize().multiplyScalar(1.75);
    const q = [[a, 1, i - 1], [b, 1, i], [b, -1, i], [a, 1, i - 1], [b, -1, i], [a, -1, i - 1]];
    for (const [v, s, j] of q) { rib.push(v.x + n.x * s, waterY(v.x), v.z + n.z * s); uv.push(s, j * 1.5); }
  }
  const wg = new THREE.BufferGeometry();
  wg.setAttribute('position', new THREE.Float32BufferAttribute(rib, 3));
  wg.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  const water = new THREE.Mesh(wg, new THREE.ShaderMaterial({
    transparent: true, side: THREE.DoubleSide, uniforms: { uTime: wind.uTime, uFog: { value: G.sky.fogColor } },
    vertexShader: 'varying vec2 u; varying float d; void main(){ u=uv; vec4 m=modelViewMatrix*vec4(position,1.); d=-m.z; gl_Position=projectionMatrix*m; }',
    fragmentShader: /* glsl */ `varying vec2 u; varying float d; uniform float uTime; uniform vec3 uFog;
      float h(vec2 p){ return fract(sin(dot(p,vec2(41.3,289.1)))*43758.5); }
      float n(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y); }
      void main(){ vec2 q=vec2(u.x*3.,u.y*.9-uTime*.9); float a=n(q*1.3)*.6+n(q*vec2(3.1,1.7)+4.)*.4;
        vec3 c=mix(vec3(.05,.13,.11),vec3(.2,.36,.29),smoothstep(.3,.78,a)); c+=smoothstep(.77,.85,a)*.4;
        c=mix(c,uFog,smoothstep(10.,80.,d)); gl_FragColor=vec4(c,.86);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  }));
  root.add(water);

  const solids = [];
  const k = new Kit();
  const stone = (x, z, s, y = 0, color = r.pick(['#6d6f66', '#7b7a6d', '#5f635a'])) => {
    const g = new THREE.IcosahedronGeometry(1, 1);
    const q = g.attributes.position;
    for (let i = 0; i < q.count; i++) { const v = V(q.getX(i), q.getY(i), q.getZ(i)); const j = 1 + Math.sin(v.x * 5 + x) * 0.12 + Math.cos(v.z * 4 + v.y * 5 + z) * 0.12; q.setXYZ(i, v.x * j, v.y * j, v.z * j); }
    g.computeVertexNormals();
    k.add(g, color, { p: [x, ground(x, z) + y, z], r: [0, r() * 6, 0], s: Array.isArray(s) ? s : [s, s * 0.7, s], ao: 0.35, tint: r() < 0.7 ? '#6f8a4c' : undefined });
  };
  for (let i = 0; i < 60; i++) { const v = cp[Math.floor(r() * cp.length)]; stone(v.x + r.range(-3.2, 3.2), v.z + r.range(-2.6, 2.6), r.range(0.15, 0.55)); }
  // gué
  for (let i = 0; i < 6; i++) { const u = i / 5; k.cyl(0.42, 0.5, 0.5, '#85836f', 4.6 - u * 1.2 + (i % 2) * 0.25, waterY(3) - 0.35, 12.4 - u * 5.4, { seg: 9, tint: '#9a9880' }); }

  // --- la pierre creuse où l'eau goutte
  const [rx, rz] = ROCK;
  const ry = ground(rx, rz);
  stone(rx + 2.1, rz + 0.3, [2.1, 2.6, 2.3], 0.6); stone(rx + 0.6, rz + 2.4, [1.7, 1.9, 1.3], 0.3); stone(rx + 0.8, rz - 2.0, [1.6, 1.5, 1.2], 0.2);
  stone(rx + 0.9, rz + 0.2, [1.9, 0.55, 1.7], 2.75);
  k.cyl(0.62, 0.5, 0.42, '#6b6d62', rx - 0.1, ry - 0.02, rz, { seg: 14, ao: 0.3 }).cyl(0.48, 0.48, 0.02, '#9fd0c8', rx - 0.1, ry + 0.4, rz, { seg: 18 });
  solids.push({ x: rx + 2.1, z: rz + 0.3, r: 2, h: 3 }, { x: rx + 0.6, z: rz + 2.4, r: 1.4, h: 2.4 }, { x: rx + 0.8, z: rz - 2, r: 1.25, h: 1.8 }, { x: rx - 0.1, z: rz, r: 0.6, h: 0.5 });

  // --- la station
  const [sx, sz] = STATION;
  const sy = ground(sx, sz);
  k.at(sx, sy, sz, 0);
  k.box(4.2, 0.35, 3.4, '#777a6c', 0, -0.2, 0, { ao: 0.2, tint: '#7f8f63' });
  k.box(3.2, 2.35, 0.25, '#7d8071', 0, 0.1, -1.3, { ao: 0.35, tint: '#87976a' }).box(0.25, 2.35, 2.4, '#7d8071', -1.5, 0.1, -0.2, { ao: 0.35 }).box(0.25, 2.35, 2.4, '#7d8071', 1.5, 0.1, -0.2, { ao: 0.35 });
  k.box(3.8, 0.2, 3.3, '#6f7a58', 0, 2.45, -0.1);
  for (let i = 0; i < 46; i++) k.ball(r.range(0.1, 0.24), r.pick(['#5f7d3c', '#6f8f45', '#4f6a34']), r.range(-1.8, 1.8), 2.66, r.range(-1.6, 1.4), { s: [1.3, 0.45, 1.3], seg: 7, seg2: 5 });
  k.box(1.5, 0.95, 0.62, '#4f6259', 0, 0.12, -0.6, { ao: 0.3 }).box(1.56, 0.07, 0.72, '#66796c', 0, 1.06, -0.58, { r: [0.12, 0, 0] });
  k.box(1.5, 0.75, 0.3, '#455750', 0, 1.18, -0.98, { ao: 0.2 });
  for (let i = 0; i < 3; i++) k.cyl(0.04, 0.05, 0.06, '#c9b27a', -0.35 + i * 0.35, 1.13, -0.4);
  for (let i = 0; i < 7; i++) k.box(0.06, 0.1 + [0.1, 0.22, 0.38, 0.16, 0.46, 0.26, 0.12][i] * 0.6, 0.02, '#c9b27a', -0.42 + i * 0.14, 1.32, -0.82);
  k.cyl(0.05, 0.08, 9, '#8a8f86', 1.95, 0, -1.4);
  for (const y of [5, 6.6, 8.2]) k.box(1.5 - y * 0.1, 0.05, 0.05, '#8a8f86', 1.95, y, -1.4).box(0.05, 0.05, 1.5 - y * 0.1, '#8a8f86', 1.95, y, -1.4);
  k.add(new THREE.SphereGeometry(0.5, 16, 8, 0, 6.3, 0, 1.1), '#a4a898', { p: [1.95, 7.4, -1], r: [Math.PI / 2 - 0.3, 0, 0] });
  k.at();
  solids.push({ x: sx, z: sz - 1.2, w: 3.4, d: 1.2, h: 2.6 }, { x: sx - 1.5, z: sz - 0.2, w: 0.3, d: 2.5, h: 2.6 }, { x: sx + 1.5, z: sz - 0.2, w: 0.3, d: 2.5, h: 2.6 }, { x: sx, z: sz - 0.6, w: 1.6, d: 0.75, h: 1.1 }, { x: sx + 1.95, z: sz - 1.4, r: 0.15, h: 9 });
  const reels = [-0.36, 0.36].map((x) => { const m = new Kit().cyl(0.2, 0.2, 0.03, '#c9b27a', 0, -0.015, 0, { seg: 20 }).cyl(0.13, 0.13, 0.035, '#5a3b28', 0, -0.015, 0, { seg: 20 }).box(0.34, 0.04, 0.04, '#e9d9b0', 0, -0.015, 0).build(); const g = new THREE.Group(); g.position.set(sx + x, sy + 1.68, sz - 0.8); g.rotation.x = Math.PI / 2; g.add(m); root.add(g); return m; });
  const eye = new THREE.Mesh(new THREE.CircleGeometry(0.05, 16), new THREE.MeshBasicMaterial({ color: '#3a2c18' }));
  eye.position.set(sx, sy + 1.68, sz - 0.81);
  root.add(eye);
  const halo = new THREE.PointLight('#ffc06a', 0, 9, 1.6);
  halo.position.set(sx, sy + 1.9, sz + 0.2);
  root.add(halo);

  // --- grands arbres
  const trees = [];
  const free = (x, z, m) => pathDist(x, z) > m && toLine(STREAM, x, z) > 2.2 && Math.hypot(x - BAMBOO[0], z - BAMBOO[1]) > 6.5 && Math.hypot(x - ROCK[0], z - ROCK[1]) > 4.5 && trees.every((t) => Math.hypot(t.p[0] - x, t.p[2] - z) > 2.6);
  const plant = (x, z, w, h) => { trees.push({ p: [x, ground(x, z) - 0.1, z], ry: r() * 6, s: [w, h, w] }); solids.push({ x, z, r: 0.44 * w, h: 9 }); };
  // les arbres des indris, au-delà du sentier
  const PERCH = [[11, -22], [15, -26], [18, -20], [13.5, -31], [20, -29]];
  for (const [x, z] of PERCH) plant(x, z, 0.85, 1.05);
  const TSI = [-1.1, 23.7]; // l'arbre où Tsiory pose la main
  plant(...TSI, 1, 1);
  for (let i = 0; i < 1600 && trees.length < 190 * (0.7 + dens * 0.3); i++) {
    const a = r() * 6.283;
    const d = 5 + r() ** 0.75 * 62;
    const x = Math.cos(a) * d;
    const z = Math.sin(a) * d;
    if (free(x, z, 2.3)) plant(x, z, r.range(0.62, 1.25), r.range(0.85, 1.35));
  }
  // les arbres que le joueur n'approche jamais sont plus simples et ne portent pas d'ombre
  const near = (t) => pathDist(t.p[0], t.p[2]) < 15;
  const leafy = { crowns: dens > 0.7 ? 4 : 3, dark: '#21502c', light: '#93bd57' };
  bigTrees(root, trees.filter(near), r, leafy);
  bigTrees(root, trees.filter((t) => !near(t)), r, { ...leafy, crowns: 3, simple: true, cast: false });
  // lianes
  for (let i = 0; i < 46; i++) { const t = r.pick(trees); const y = t.p[1] + r.range(6, 10); const q = [t.p[0] + r.range(-3.4, 3.4), t.p[2] + r.range(-3.4, 3.4)]; if (pathDist(...q) < 1) continue; k.add(new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(V(t.p[0], y, t.p[2]), V((t.p[0] + q[0]) / 2, y - r.range(3, 6), (t.p[2] + q[1]) / 2), V(q[0], y + 1.5, q[1])), 9, 0.028, 4), '#5d5a3c'); }
  // troncs couchés
  for (const [x, z, a] of [[-11, 31, 0.5], [10, 25, 2.2], [-15, -27, 1.1], [9, -12, 0.2]]) { const y = ground(x, z) + 0.28; k.add(new THREE.CylinderGeometry(0.32, 0.4, 5, 9), '#6b5a44', { p: [x, y, z], r: [Math.PI / 2, 0, a] }); for (let i = 0; i < 9; i++) k.ball(0.2, '#6f8f45', x - Math.sin(-a) * 0 + Math.sin(a) * (i - 4) * -0.5, y + 0.27, z + Math.cos(a) * (i - 4) * 0.5, { s: [1.2, 0.45, 1.2], seg: 7, seg2: 5 }); solids.push({ x, z, r: 0.9, h: 0.6 }); }
  root.add(k.build());

  // --- sous-bois
  const tf = [];
  for (let i = 0; tf.length < 54 * dens + 14 && i < 900; i++) { const x = r.range(-48, 48); const z = r.range(-56, 54); if (free(x, z, 1.5)) { tf.push({ p: [x, ground(x, z) - 0.05, z], ry: r() * 6, s: r.range(0.65, 1.25), tilt: [r.range(-0.1, 0.1), r.range(-0.1, 0.1)] }); solids.push({ x, z, r: 0.14, h: 2.5 }); } }
  treeFerns(root, tf, r);
  const low = [[], [], []];
  for (let i = 0; i < 2300 * dens; i++) {
    const x = r.range(-56, 56);
    const z = r.range(-60, 58);
    const d = pathDist(x, z);
    if (d < 0.85 || toLine(STREAM, x, z) < 1.4 || (d > 14 && r() < 0.55)) continue;
    low[Math.floor(r() * 3)].push({ p: [x, ground(x, z) - 0.03, z], ry: r() * 6, s: r.range(0.6, 1.5) * (d < 2 ? 0.7 : 1), tilt: [r.range(-0.15, 0.15), r.range(-0.15, 0.15)] });
  }
  root.add(instances(fernGeometry(r, { n: 8, segs: 5, dark: '#2d6335', light: '#9bc95c' }), MAT.leaf, low[0], { receive: true }));
  root.add(instances(fernGeometry(r, { n: 6, len: 0.6, width: 0.26, droop: 0.6, segs: 3, dark: '#24573a', light: '#5f9d52' }), MAT.leaf, low[1], { receive: true }));
  root.add(instances(leafCluster(r, { count: 22, size: 0.27, rx: 0.42, ry: 0.4, rz: 0.42, dark: '#2b5a30', light: '#88b455' }), MAT.leaf, low[2].map((o) => ({ ...o, p: [o.p[0], o.p[1] + 0.28, o.p[2]] })), { receive: true }));
  const litter = Array.from({ length: 1300 * dens }, () => { const x = r.range(-30, 30); const z = r.range(-54, 54); return { p: [x, ground(x, z) + 0.02, z], ry: r() * 6, s: r.range(0.7, 1.7), color: new THREE.Color(r.pick(['#b5793f', '#8f5a34', '#c99a4d', '#7f8a44'])) }; });
  root.add(instances(new Kit().add(new THREE.CircleGeometry(0.07, 5).rotateX(-Math.PI / 2), '#fff', { s: [0.6, 1, 1.3] }).geometry(), MAT.solid, litter, { receive: true }));
  // orchidées blanches
  root.add(instances(leafCluster(r, { count: 12, size: 0.08, rx: 0.12, ry: 0.08, rz: 0.12, dark: '#efe6f4', light: '#ffffff' }), MAT.leaf, trees.filter((_, i) => i % 5 === 0).map((t) => ({ p: [t.p[0] + 0.42 * t.s[0], t.p[1] + r.range(1.2, 2.6), t.p[2] + 0.2], ry: r() * 6 }))));

  // --- bambous
  const canes = [];
  const leaves = [];
  for (let i = 0; i < 130; i++) {
    const a = r() * 6.283;
    const d = 2.9 + r() * 3.4;
    const x = BAMBOO[0] + Math.cos(a) * d;
    const z = BAMBOO[1] + Math.sin(a) * d;
    if (toLine(TO_BAMBOO, x, z) < 1.1) continue;
    const h = r.range(0.8, 1.25);
    canes.push({ p: [x, ground(x, z) - 0.1, z], ry: r() * 6, s: [1, h, 1], tilt: [Math.sin(a) * 0.08, -Math.cos(a) * 0.08] });
    if (i % 4 === 0) solids.push({ x, z, r: 0.09, h: 6 });
    for (const y of [4.5, 6, 7.4]) leaves.push({ p: [x + Math.cos(a) * y * 0.08, ground(x, z) + y * h, z + Math.sin(a) * y * 0.08], ry: r() * 6, s: r.range(0.7, 1.15) });
  }
  const cane = new Kit();
  for (let i = 0; i < 9; i++) cane.cyl(0.05 - i * 0.003, 0.054 - i * 0.003, 0.88, i % 2 ? '#a9b85a' : '#9cae52', 0, i * 0.9, 0, { seg: 7 }).cyl(0.06 - i * 0.003, 0.06 - i * 0.003, 0.03, '#d6d79a', 0, i * 0.9 + 0.87, 0, { seg: 7 });
  root.add(instances(cane.geometry(), MAT.leaf, canes, { cast: true }));
  root.add(instances(leafCluster(r, { count: 30, size: 0.32, rx: 0.75, ry: 0.5, rz: 0.75, dark: '#5d8a3a', light: '#cfe07a' }), MAT.leaf, leaves, { cast: true }));

  // --- lumière dans la brume
  const shaftMat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, uniforms: { a: { value: 1 }, uTime: wind.uTime },
    vertexShader: 'varying vec2 u; varying float w; varying float d; void main(){ u=uv; vec4 q=instanceMatrix*vec4(position,1.); w=instanceMatrix[3].x; vec4 m=modelViewMatrix*q; d=-m.z; gl_Position=projectionMatrix*m; }',
    fragmentShader: 'varying vec2 u; varying float w; varying float d; uniform float a,uTime; void main(){ float e=sin(u.x*3.14159); gl_FragColor=vec4(1.,.95,.68,1.)*pow(e,2.)*smoothstep(0.,.35,u.y)*smoothstep(1.,.5,u.y)*a*.13*(.7+.3*sin(uTime*.35+w))*smoothstep(1.5,7.,d)*smoothstep(75.,30.,d); }',
  });
  const shafts = new THREE.InstancedMesh(new THREE.PlaneGeometry(2.6, 19), shaftMat, 26);
  const o = new THREE.Object3D();
  for (let i = 0; i < 26; i++) { const [px, pz] = r.pick(PATH); const x = px + r.range(-15, 15); const z = pz + r.range(-10, 10); o.position.set(x, ground(x, z) + 7.5, z); o.rotation.set(0, r.range(-0.5, 0.5), 0.42); o.scale.setScalar(r.range(0.6, 1.3)); o.updateMatrix(); shafts.setMatrixAt(i, o.matrix); }
  shafts.frustumCulled = false;
  root.add(shafts);
  const dust = new THREE.BufferGeometry();
  dust.setAttribute('position', new THREE.Float32BufferAttribute(Array.from({ length: 420 }, () => { const x = r.range(-30, 30); const z = r.range(-54, 50); return [x, ground(x, z) + r.range(0.4, 6), z]; }).flat(), 3));
  const motes = new THREE.Points(dust, new THREE.PointsMaterial({ color: '#fff3b8', size: 0.07, map: dot(), transparent: true, opacity: 0.75, depthWrite: false, blending: THREE.AdditiveBlending }));
  root.add(motes);
  // pluie
  const N = 900;
  const rg = new THREE.BufferGeometry();
  const rp = new Float32Array(N * 6);
  for (let i = 0; i < N; i++) { const x = r.range(-14, 14); const y = r.range(0, 12); const z = r.range(-14, 14); rp.set([x, y, z, x + 0.03, y + 0.42, z], i * 6); }
  rg.setAttribute('position', new THREE.BufferAttribute(rp, 3));
  const rain = new THREE.LineSegments(rg, new THREE.LineBasicMaterial({ color: '#dff0ea', transparent: true, opacity: 0 }));
  rain.frustumCulled = false;
  root.add(rain);
  // la goutte
  const bead = new Kit().ball(0.035, '#e8fbf6', 0, 0, 0, { s: [0.8, 1.3, 0.8] }).build(MAT.glow);
  const ring = new THREE.Mesh(new THREE.RingGeometry(0.9, 1, 32).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#f2fffb', transparent: true, opacity: 0 }));
  ring.position.set(rx - 0.1, ry + 0.43, rz);
  root.add(bead, ring);

  // --- animaux
  const top = ([x, z], h, a) => ({ x, z, r: 0.3, y: ground(x, z) + h, a });
  const HOME = [top(PERCH[0], 5.0, -1.2), top(PERCH[1], 5.9, -0.9), top(PERCH[2], 4.6, -1.5)];
  const AWAY = [top(PERCH[3], 6.8, 2), top(PERCH[4], 7.4, 2.4), top(PERCH[4], 5.6, 1)];
  const family = [new Indri(1.15), new Indri(1.05), new Indri(0.72)];
  family.forEach((m, i) => { m.cling(HOME[i]); m.root.visible = !crowd; root.add(m.root); });
  const ch = chameleon();
  const chAt = V(-7.4, ground(-7.4, 24.5) + 1.32, 24.5);
  root.add(new Kit().cyl(0.018, 0.03, 1.9, '#6b5a44', chAt.x + 0.1, chAt.y - 0.93, chAt.z, { r: [0.15, 0, 1.25], seg: 6 }).cyl(0.04, 0.06, 1.5, '#6b5a44', chAt.x - 0.75, chAt.y - 1.5, chAt.z, { seg: 7 }).build());
  const br = new THREE.Mesh(leafCluster(r, { count: 40, size: 0.22, rx: 0.5, ry: 0.4, rz: 0.4 }), MAT.leaf);
  br.position.set(chAt.x - 0.8, chAt.y + 0.1, chAt.z - 0.1);
  root.add(br);
  ch.g.position.copy(chAt).add(V(0, 0.02, 0));
  ch.g.rotation.set(0, 1.45, 0);
  ch.g.scale.setScalar(1.7);
  root.add(ch.g);

  // --- personnes
  const humans = [];
  const person = (opt, x, z, yaw, want = 'stand') => { const h = new Human(opt); h.position.set(x, ground(x, z), z); h.yaw = h.root.rotation.y = yaw; h.want = want; root.add(h.root); humans.push(h); return h; };
  const tsiory = person({ skin: '#5c3826', hair: 'court', top: '#d9c08a', over: '#5f7348', bottom: '#4a4436', shoes: '#33261d', hat: '#d9bd7c', band: '#3f5a3a', bag: '#6b5236', height: 1.0 }, later ? -1.4 : -2.2, later ? 21.5 : 24.1, later ? -0.4 : 2.0);
  G.actors.Tsiory = tsiory;
  const visitors = [];
  if (later && !local && crowd) {
    [[3.6, 13.2, 2.6, 'phone', '#e26a4a', 'boucles'], [5.2, 11.6, 2.2, 'phone', '#5fa8c9', 'long'], [-4.6, 27.5, 1.2, 'camera', '#f0d060', 'court'], [2.3, 15.4, 3, 'talk', '#c98bd0', 'tresses'], [-6.6, 20.5, 0.4, 'phone', '#fff', 'court'], [6.6, 14.2, -1.4, 'wave', '#8fb09a', 'chignon']].forEach(([x, z, a, w, cl, hair]) => { const h = person({ skin: r.pick(['#e0b090', '#7a4a30', '#a06a48', '#c98f6a']), hair, hairColor: r.pick(['#17110f', '#5a3a20', '#a8794a']), top: cl, bottom: r.pick(['#39435c', '#8a7350', '#26262c']), shoes: '#efe7da', shorts: r() < 0.5, bag: r.pick([null, '#33384e', '#b5452c']) }, x, z, a, w); if (w !== 'wave' && w !== 'talk') h.hold(w); visitors.push(h); });
    const t = new Kit();
    for (let i = 0; i < 40; i++) { const [px, pz] = r.pick(PATH.slice(1, 5)); const x = px + r.range(-2.4, 2.4); const z = pz + r.range(-4, 4); const y = ground(x, z); if (i % 2) t.cyl(0.035, 0.035, 0.2, r.pick(['#bfe3ee', '#e8f4f6', '#5fa8c9']), x, y, z, { r: [Math.PI / 2, 0, r() * 6], seg: 7 }); else t.box(0.16, 0.015, 0.11, r.pick(['#e2483a', '#f2c14e', '#e9ecee', '#3f8ac9']), x, y + 0.02, z, { r: [0, r() * 6, 0.1] }); }
    root.add(t.build());
  }
  if (local) {
    const t = new Kit();
    const y = ground(2.6, 19.5);
    t.at(2.7, y, 19.4, 0.25).box(0.12, 2, 0.12, '#6b4630', -0.75, 0, 0).box(0.12, 2, 0.12, '#6b4630', 0.75, 0, 0).box(1.9, 0.95, 0.08, '#a8794a', 0, 0.95, 0).box(1.76, 0.82, 0.03, '#f2dfae', 0, 1.02, 0.05).box(2.1, 0.08, 0.3, '#5f7348', 0, 1.95, 0);
    for (let i = 0; i < 7; i++) t.box(0.05, [0.12, 0.26, 0.42, 0.18, 0.5, 0.3, 0.14][i], 0.02, '#b5452c', -0.62 + i * 0.1, 1.42 - [0.12, 0.26, 0.42, 0.18, 0.5, 0.3, 0.14][i] / 2, 0.075);
    for (let i = 0; i < 4; i++) t.box(0.62, 0.035, 0.02, '#3a2a1c', 0.4, 1.2 + i * 0.14, 0.075);
    t.at();
    for (const [x, z] of [[-0.6, 14.3], [-1.9, 16.4]]) t.cyl(0.04, 0.05, 1, '#6b4630', x, ground(x, z), z);
    root.add(t.build());
    [[4.7, 23, -1.9, '#b5452c', 'tresses'], [5.4, 21.8, -1.7, '#e0b75a', 'court'], [4.9, 24.4, -2.2, '#3f6b86', 'boucles']].forEach(([x, z, a, cl, hair], i) => { const h = person({ skin: ['#6a4029', '#8a5a3c', '#7a4a30'][i], hair, top: cl, bottom: '#39435c', shoes: '#efe7da', height: [0.76, 0.72, 0.98][i] }, x, z, a); visitors.push(h); });
  }
  const van = minibus({ band: '#2f6f8f', load: true });
  van.position.set(5.6, ground(5.6, 55), 55.5);
  van.rotation.y = 1.9;
  root.add(van);
  solids.push({ x: 5.6, z: 55.5, w: 5.2, d: 3, h: 2.6 });

  // --- cycles sonores
  const calm = G.opt.calm;
  const easy = G.opt.wide;
  const mic = (id, pos, near, far, len, name) => ({ id, pos, len, name, sounding: false, take: new Take({ near, far, wide: easy }) });
  const drop = mic('drop', V(rx - 0.1, ry + 0.5, rz), 4.2, 10, 3.4, 'Goutte dans la pierre');
  const bamboo = mic('bamboo', V(BAMBOO[0], ground(...BAMBOO) + 1.6, BAMBOO[1]), 6, 14, 5, 'Bambou dans le vent');
  const indri = mic('indri', V(15, ground(15, -24) + 6, -24), 34, 62, 11.5, 'Chant d’indri');
  indri.loud = true;
  const cyc = { drop: 2, bamboo: 5, indri: 12, dn: 0, fall: 1, away: 0, gust: 0 };

  const place = {
    root, humans, solids, tsiory, family, mics: later ? null : [drop, bamboo, indri], drop, bamboo, indri, reels, eye, halo, visitors, crowd, local, ground, cyc, STATION, chAt, TSI, van,
    spawn: later ? { x: 1.2, z: 31, yaw: Math.PI } : { x: 1.5, z: 47.5, yaw: Math.PI }, shadowSpan: 19, view: 'Forêt de l’Est', wet: 0, singing: 0,
    step: (q) => (toLine(STREAM, q.x, q.z) < 2 && q.y < waterY(q.x) + 0.05 ? 'splash' : pathDist(q.x, q.z) < 1.3 ? 'step' : 'leaf'),
    keep(q) {
      const d = pathDist(q.x, q.z);
      const lim = 13;
      if (d > lim) { // on revient doucement vers le sentier
        const e = 0.4;
        const gx = pathDist(q.x + e, q.z) - pathDist(q.x - e, q.z);
        const gz = pathDist(q.x, q.z + e) - pathDist(q.x, q.z - e);
        const n = Math.hypot(gx, gz) || 1;
        q.x -= (gx / n) * (d - lim); q.z -= (gz / n) * (d - lim);
        this.edge = true;
      }
      q.z = Math.min(52, q.z);
    },
    subjects: [
      { id: 'indri', text: 'Un indri, là-haut', range: 46, pos: () => (family[0].root.visible && !family[0].jump ? family[0].root.position.clone().add(V(0, 0.4, 0)) : null), fx: { species: 'indri' }, after: () => { place.shotIndri = true; } },
      { id: 'cameleon', text: 'Le caméléon', range: 6, pos: () => ch.g.position, fx: { species: 'cameleon' } },
      { id: 'tsiory', text: 'Tsiory, dans sa forêt', range: 9, pos: () => tsiory.head(), refuse: () => (state.flags.asked === true ? null : 'Je ne lui ai pas demandé. Pas comme ça.') },
      { id: 'station', text: 'La station VATO', range: 18, pos: () => V(sx, sy + 1.4, sz) },
      { id: 'fern', text: 'Fougères arborescentes', range: 9, pos: () => { const t = tf.find((q) => Math.hypot(q.p[0] - G.nell.position.x, q.p[2] - G.nell.position.z) < 9); return t ? V(t.p[0], t.p[1] + 2.9 * t.s, t.p[2]) : null; } },
    ],
    /** Les indris s'éloignent, puis reviennent quand le calme revient. */
    flee() {
      if (cyc.away > 0 || calm) return;
      cyc.away = 26;
      this.singing = 0;
      indri.sounding = false;
      indri.take.reset();
      cyc.indri = 15;
      family.forEach((m, i) => m.leap(AWAY[i], i * 0.35));
      G.audio.fx('leap');
      G.ui.caption('Des branches craquent, ils s’éloignent');
      state.flags.scared = true;
      G.think('Ils sont partis. C’était moi, le bruit.');
    },
    update(dt, t) {
      const n = G.nell.position;
      // la goutte
      cyc.drop -= dt;
      if (cyc.drop <= 0) {
        if (!drop.sounding) { drop.sounding = true; cyc.dn = 0; cyc.next = 0; cyc.drop = 3.4; } else { drop.sounding = false; cyc.drop = calm ? 2 : r.range(2.6, 4.2); }
      }
      if (drop.sounding) { cyc.next -= dt; if (cyc.next <= 0) { cyc.next = 0.95; cyc.fall = 0; } }
      if (cyc.fall < 1.6) {
        const was = cyc.fall;
        cyc.fall += dt * 2.6;
        bead.position.set(rx - 0.1, ry + 2.35 - 1.92 * Math.min(1, cyc.fall) ** 2, rz);
        bead.visible = cyc.fall < 1;
        if (was < 1 && cyc.fall >= 1) { G.audio.drop(drop.pos); cyc.ring = 0; if (drop.reach > 0.2 && !later) G.ui.caption('Une goutte tombe dans la pierre'); }
      } else bead.visible = false;
      cyc.ring = (cyc.ring ?? 1) + dt * 1.3;
      ring.scale.setScalar(0.05 + Math.min(1, cyc.ring) * 0.42);
      ring.material.opacity = Math.max(0, 1 - cyc.ring) * 0.8;
      // le vent et les bambous
      cyc.bamboo -= dt;
      if (cyc.bamboo <= 0) { bamboo.sounding = !bamboo.sounding; cyc.bamboo = bamboo.sounding ? 5 : calm ? 4 : r.range(6, 9.5); if (bamboo.sounding && !later && !G.busy && (bamboo.reach > 0.05 || state.sounds.bamboo === undefined)) G.ui.caption('Le vent se lève'); }
      cyc.gust += ((bamboo.sounding ? 1 : 0) - cyc.gust) * Math.min(1, dt * 1.6);
      wind.uWind.value = 0.28 + cyc.gust * 0.95;
      G.audio.gust(cyc.gust);
      if (bamboo.sounding) { cyc.creak = (cyc.creak ?? 0) - dt; if (cyc.creak <= 0) { cyc.creak = r.range(0.12, 0.5); G.audio.bamboo(bamboo.pos, cyc.gust); } }
      // les indris
      if (!crowd) {
        const dist = Math.min(...family.map((m) => Math.hypot(m.root.position.x - n.x, m.root.position.z - n.z)));
        if (!later && cyc.away <= 0 && !G.busy && (dist < 7.5 || (dist < 24 && G.nell.speed > 3.6))) this.flee();
        if (cyc.away > 0) { if (G.noise < 0.35 && dist > 9) cyc.away -= dt; if (cyc.away <= 0) { family.forEach((m, i) => m.leap(HOME[i], i * 0.5)); G.ui.caption('Du mouvement dans les branches : ils reviennent'); } }
        const quiet = (G.noise ?? 0) < 0.35;
        if (!indri.sounding) {
          cyc.indri -= dt * (calm ? 1.8 : quiet || later ? 1 : 0.4) * (cyc.away > 0 ? 0.3 : 1) * (state.sounds.indri !== undefined && !later ? 0.4 : 1);
          if (cyc.indri <= 0 && this.quiet !== true) { indri.sounding = true; this.singing = 11.5; G.audio.indri(indri.pos); G.ui.caption('Un chant long monte de la canopée'); }
        } else { this.singing -= dt; if (this.singing <= 0) { indri.sounding = false; cyc.indri = r.range(13, 19); } }
        family.forEach((m, i) => { const landed = m.update(dt, indri.sounding && i < 2 && !m.jump, dist < 17 && i === 0 ? n : null); if (landed) G.audio.fx('leap'); });
      }
      // le caméléon
      ch.eyes[0].rotation.set(Math.sin(t * 0.7) * 0.5, Math.sin(t * 0.43) * 0.9, 0);
      ch.eyes[1].rotation.set(Math.cos(t * 0.9) * 0.5, Math.cos(t * 0.31) * 0.9, 0);
      ch.g.rotation.z = Math.sin(t * 1.1) * 0.05;
      // pluie, brume, station
      const w = this.wetNow = (this.wetNow ?? 0) + (this.wet - (this.wetNow ?? 0)) * Math.min(1, dt * 0.8);
      rain.visible = w > 0.02;
      if (rain.visible) {
        rain.material.opacity = w * 0.42;
        rain.position.set(G.camera.position.x, G.camera.position.y - 6, G.camera.position.z);
        const q = rg.attributes.position;
        for (let i = 0; i < N; i++) { let y = q.array[i * 6 + 1] - dt * 13; if (y < 0) y += 12; q.array[i * 6 + 1] = y; q.array[i * 6 + 4] = y + 0.42; }
        q.needsUpdate = true;
      }
      shaftMat.uniforms.a.value = (1 - w * 0.85) * G.opt.effects;
      motes.rotation.y = Math.sin(t * 0.05) * 0.03;
      motes.position.y = Math.sin(t * 0.3) * 0.3;
      if (this.live) { reels[0].rotation.y += dt * 2.2; reels[1].rotation.y += dt * 2.2; }
      const lit = this.live ? 0.8 + Math.sin(t * 5) * 0.1 * (G.opt.noflash ? 0 : 1) : 0;
      this.lit = (this.lit ?? 0) + (lit - (this.lit ?? 0)) * Math.min(1, dt * 3);
      halo.intensity = this.lit * 9;
      eye.material.color.set('#3a2c18').lerp(c.set('#ffcf7a'), this.lit);
      for (const h of visitors) h.talking = crowd && Math.sin(t * 0.5 + h.t) > 0 ? 0.5 : h.talking;
    },
  };
  return place;
}

export const forest = {
  build: (G) => build(G, false),
  async script(G, P) {
    const { ui, audio, state, nell } = G;
    const f = state.flags;
    G.withBag = true;
    G.dress();
    audio.ambience('forest');
    audio.music('wonder', [26, 55]);
    const spot = (id, pos, label, run, o = {}) => P.spots.push({ id, pos, label, run, ...o });
    const gone = (id) => { P.spots = P.spots.filter((s) => s.id !== id); };
    const above = (h, y = 1.35) => h.position.clone().add(V(0, y, 0));
    const [sx, sz] = P.STATION;
    const sy = ground(sx, sz);
    const T = P.tsiory;
    const ids = ['drop', 'bamboo', 'indri'];
    const have = () => ids.filter((i) => state.sounds[i] !== undefined).length;

    spot('cham', P.chAt, 'Regarder de plus près', async () => { nell.face(P.chAt); gone('cham'); const a = P.chAt.clone(); G.cine(true); G.shot(a.clone().add(V(0.35, 0.32, 0.95)), a.clone().add(V(0, 0.1, 0)), { to: a.clone().add(V(0.6, 0.26, 0.7)), time: 7, fov: 30 }); await G.say('chameleon', { stay: true }); G.cine(false); ui.toast('Atlas vivant', 'Une page de plus dans le carnet.'); }, { r: 2.6 });
    const look = (id, x, z, y, label, r) => spot(id, V(x, ground(x, z) + y, z), label, async (s) => { nell.face(s.pos); await G.wait(0.2); G.think(id); gone(id); await G.wait(0.3); }, { r });
    look('stream', 2.4, 9.6, 0.5, 'Écouter le ruisseau', 2.6);

    if (!f.mission) {
      T.want = 'tree';
      G.cine(true);
      G.shot(V(5, ground(4, 40) + 9, 58), V(-1, ground(0, 20) + 3, 20), { to: V(2.6, ground(2, 50) + 2.2, 51.5), lookTo: V(0, ground(0, 38) + 1.8, 34), time: 8, fov: 50 });
      ui.fade(0, 2);
      ui.card('<h2>Forêt de l’Est</h2><p>Marcher moins vite. Écouter plus loin.</p>', 'place');
      await G.wait(7);
      ui.card('');
      G.cine(false);
      G.yaw = 0;
      G.goal('Rejoindre le guide sur le sentier', 'Tsiory attend un peu plus loin, la main sur un grand arbre.', above(T, 2));
      await G.until(() => nell.position.distanceTo(T.position) < 5.2 && !G.busy);
      T.want = 'stand';
      await G.say('tsioryMeet');
      G.save();
    } else { ui.fade(0, 1.6); G.yaw = 0; }
    T.want = 'stand';

    // --- écouter
    const TARGET = { drop: P.drop.pos.clone().add(V(-0.6, 0.9, 0)), bamboo: P.bamboo.pos.clone(), indri: V(-5, ground(-5, -15) + 1.6, -15) };
    const next = () => ids.find((i) => state.sounds[i] === undefined);
    const refresh = () => {
      const n = have();
      const id = next();
      const text = { drop: 'Enregistrer une goutte dans la pierre', bamboo: 'Enregistrer le bambou dans le vent', indri: 'Enregistrer le chant de l’indri, de loin' }[id];
      const k = ui.key('record');
      const hint = { drop: `Va jusqu’aux rochers, au bord du ruisseau. Sors l’enregistreur (${k}), puis reste immobile.`, bamboo: `Mets-toi au milieu des bambous. Sors l’enregistreur (${k}) et attends le vent sans bouger.`, indri: `Reste sur le sentier, ne cours pas. Sors l’enregistreur (${k}) avant que le chant commence, puis attends.` }[id];
      if (id) G.goal(`${text} (${n}/3)`, hint, TARGET[id]);
    };
    spot('tsiory', above(T), () => 'Demander conseil à Tsiory', async () => { await G.say('tsioryHint'); }, { r: 2.4 });
    if (have() < 3) {
      refresh();
      if (!Object.keys(state.sounds).some((i) => ids.includes(i))) ui.toast('Enregistreur', `Touche ${ui.key('record')} pour le sortir. Ensuite, plus un pas.`);
    }

    // portrait de Tsiory, une seule fois, si l'on revient vers lui
    (async () => {
      await G.until(() => have() >= 1 && !G.busy && nell.position.distanceTo(T.position) < 5 && f.asked === undefined);
      T.want = 'tree';
      await G.wait(0.4);
      await G.say('portrait', { stay: true });
      T.want = 'stand';
      if (f.asked === true) ui.toast('Il a dit oui', `Touche ${ui.key('photo')} pour le photographier.`);
    })().catch(() => {});
    // le bord de la forêt
    (async () => { for (;;) { await G.until(() => P.edge); G.think('Le sous-bois se referme. Mieux vaut rester près du sentier.'); await G.wait(12); P.edge = false; } })().catch(() => {});
    // une averse passe
    (async () => {
      await G.until(() => have() >= 2);
      await G.wait(4);
      P.wet = 1; audio.loopRain(1); G.sky.wantDim = 0.78;
      ui.caption('La pluie arrive sur les feuilles');
      await G.wait(3);
      G.think(f.jacket ? 'La pluie. Merci, la veste.' : 'La pluie. J’aurais dû prendre la veste.');
      await G.wait(20);
      P.wet = 0; audio.loopRain(0); G.sky.wantDim = 1;
    })().catch(() => {});

    let n = have();
    while (have() < 3) {
      await G.until(() => have() !== n);
      n = have();
      if (n < 3) refresh();
    }

    // --- la station
    gone('tsiory');
    G.goal('Monter à la station, au bout du sentier', 'Suis le sentier vers le haut. Un vieil abri couvert de mousse, avec un mât.', V(sx, sy + 2, sz + 0.5));
    await G.until(() => nell.position.distanceTo(T.position) > 16 || nell.position.z < -20);
    T.position.set(sx - 2.7, ground(sx - 2.7, sz + 2.2), sz + 2.2);
    T.yaw = 0.6; T.want = 'stand';
    await G.until(() => nell.position.z < sz + 7.5 && !G.busy);
    await G.say('stationArrive');
    G.goal('Placer les trois sons dans la station', 'Approche-toi du pupitre, sous l’abri.', V(sx, sy + 1.5, sz - 0.4));
    let open;
    const solved = new Promise((r) => { open = r; });
    spot('station', V(sx, sy + 1.2, sz - 0.35), 'Utiliser la station', async () => {
      gone('station');
      G.unlock();
      nell.face(V(sx, 0, sz - 1)); nell.want = 'reach';
      const cards = {};
      for (const i of ['indri', 'drop', 'bamboo']) cards[i] = [SOUNDS[i][0], describe(state.sounds[i])];
      ui.onTape = (i) => ({ drop: () => audio.drop(null), bamboo: () => { audio.bamboo(null); audio.bamboo(null); }, indri: () => audio.echo(0) })[i]?.();
      await G.ask(ui.puzzle(cards, ids));
      G.lock();
      nell.want = 'stand';
      open();
    }, { r: 2.9 });
    await G.ask(solved);
    P.live = true;
    P.voiceShot = [V(sx + 0.5, sy + 1.72, sz + 0.75), V(sx, sy + 1.56, sz - 0.9), { to: V(sx - 0.2, sy + 1.66, sz + 0.5), time: 14, fov: 40 }];
    P.quiet = true;
    audio.music(null);
    G.cine(true);
    ui.caption('Les bobines tournent. Le mât vibre.');
    G.shot(V(sx + 1.0, sy + 1.75, sz + 1.5), V(sx, sy + 1.55, sz - 0.9), { to: V(sx + 0.35, sy + 1.7, sz + 0.75), time: 5, fov: 40 });
    await G.wait(3.6);
    G.shot(V(sx - 7, sy + 2.6, sz + 8), V(sx + 1, sy + 3.6, sz), { to: V(sx - 5, sy + 4.4, sz + 9), lookTo: V(sx + 1.6, sy + 5.5, sz), time: 5, fov: 50 });
    audio.fx('good');
    await G.wait(3.6);
    G.cine(false);
    state.sounds.voice = 0;
    nell.position.set(sx + 0.2, ground(sx, sz + 1.3), sz + 1.3);
    T.position.set(sx - 1.35, ground(sx - 1.3, sz + 1.9), sz + 2.1);
    await G.say('stationVoice', { stay: true });
    P.live = false;
    P.quiet = false;
    await G.wait(0.6);

    if (state.photos.some((q) => q.id === 'indri')) {
      audio.fx('buzz');
      G.think('Un numéro que je ne connais pas.');
      await G.wait(2.4);
      await G.say('aina', { phone: true });
    }

    // --- un dernier chant avant de partir
    G.cine(true);
    G.goal('');
    P.cyc.indri = 0.2;
    if (P.cyc.away > 0) P.cyc.away = 0.01;
    nell.lookAt = V(14, 14, -26); T.lookAt = V(14, 14, -26);
    G.shot(V(sx + 4, sy + 2.4, sz + 9), V(sx - 1, sy + 1.6, sz + 1), { to: V(sx + 6, sy + 6.5, sz + 14), lookTo: V(13, sy + 6, -28), time: 11, fov: 48 });
    await G.wait(9.5);
    await G.fade(1, 2);
    return 'later';
  },
};

export const later = {
  build: (G) => build(G, true),
  async script(G, P) {
    const { ui, audio, state, nell } = G;
    G.withBag = true;
    G.dress();
    audio.ambience('forest');
    if (P.crowd) audio.every('voices', [0.8, 2.5], () => { audio.murmur(['Aina', 'Tahina', 'Noro', 'Nell'][Math.floor(Math.random() * 4)]); });
    audio.music(P.crowd ? 'grave' : 'calm', [14, 26]);
    const T = P.tsiory;
    P.visitors.forEach((h) => { if (P.local) h.lookAt = T.head(); });
    P.quiet = true;
    G.cine(true);
    const y = ground(0, 22);
    G.shot(V(8.5, y + 6.2, 34), V(0, y + 1, 18), { to: V(4.2, y + 2.6, 29.5), lookTo: V(1, y + 1.2, 17), time: 9, fov: 50 });
    ui.fade(0, 2);
    ui.card('<h2>Trois semaines plus tard</h2><p>Forêt de l’Est</p>', 'place');
    await G.wait(4.5);
    ui.card('');
    await G.wait(0.8);
    if (P.crowd) ui.caption('Des voix, des téléphones, un chant d’indri enregistré');
    await G.wait(3);
    G.cine(false);
    G.yaw = 0;
    G.goal('Rejoindre Tsiory', 'Il est un peu plus loin sur le sentier.', T.position.clone().add(V(0, 2, 0)));
    await G.until(() => nell.position.distanceTo(T.position) < 3.4 && !G.busy);
    await G.say('later');
    G.goal('');
    G.cine(true);
    if (P.crowd) {
      G.shot(V(-0.6, y + 1.9, 20), V(4.5, y + 0.9, 13), { to: V(0.4, y + 2.1, 19), time: 7, fov: 44 });
      G.think(state.flags.repaired ? 'Samedi, six heures. Je serai là à cinq heures et demie.' : 'La forêt n’a jamais été aussi pleine. Ni aussi muette.');
      await G.wait(6);
    } else {
      P.quiet = false;
      P.cyc.indri = 0.6;
      const a = P.family[0].root.position;
      G.shot(V(a.x - 6, a.y - 1.2, a.z + 5.5), a.clone().add(V(0, 0.35, 0)), { to: V(a.x - 4.2, a.y - 0.3, a.z + 4), time: 9, fov: 32 });
      await G.wait(8.5);
    }
    await G.fade(1, 1.8);
    return 'dusk';
  },
};
