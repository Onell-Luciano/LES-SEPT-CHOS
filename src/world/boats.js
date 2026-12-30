// Ce qui flotte à Nosy Be : la pirogue à voile de Mamy, le « Silence », ses voisins, les bouées et les îlots.
import * as THREE from 'three';
import { Kit, MAT, relief, smooth } from './kit.js';
import { laka } from './mangrove.js';
import { sign } from './coast.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
const two = () => { const m = MAT.solid.clone(); m.side = THREE.DoubleSide; return m; };

/** Coque : des sections lissées de la poupe (-z) à la proue (+z). Bandes de couleur par hauteur. */
export function hull({ L = 12, W = 3.6, H = 1.1, draft = 0.9, stern = 0.78, rise = 0.5, color = '#f4f1e8', band = '#2b4a6b', under = '#8a3b2c' }) {
  const N = 22;
  const S = 9;
  const pos = [];
  const col = [];
  const rows = [];
  for (let i = 0; i <= N; i++) {
    const u = i / N;
    const w = (W / 2) * (u < 0.5 ? stern + (1 - stern) * smooth(0, 0.5, u) : Math.max(0.012, 1 - ((u - 0.5) / 0.5) ** 2.3));
    const top = H + rise * smooth(0.45, 1, u) ** 1.4;
    const bot = -draft * Math.sin(Math.PI * Math.min(0.97, 0.12 + 0.86 * u)) - 0.06;
    const z = -L / 2 + L * u + (u > 0.96 ? 0 : 0);
    rows.push(Array.from({ length: S + 1 }, (_, j) => { const v = j / S; const y = top + (bot - top) * v; return [w * Math.max(0.02, 1 - v ** 3.2) * (1 - 0.1 * v), y, z - v * 0.09 * L * smooth(0.7, 1, u)]; }));
  }
  const C = [color, band, under].map((c) => new THREE.Color(c));
  let j0 = 0;
  const put = (...q) => { for (const p of q) { pos.push(...p); (j0 === 1 ? C[1] : p[1] < 0.06 ? C[2] : C[0]).toArray(col, col.length); } };
  for (const s of [1, -1]) for (let i = 0; i < N; i++) for (let j = 0; j < S; j++) {
    j0 = j;
    const [a, b, c, d] = [rows[i][j], rows[i + 1][j], rows[i + 1][j + 1], rows[i][j + 1]].map(([x, y, z]) => [x * s, y, z]);
    if (s > 0) put(a, d, b, b, d, c); else put(a, b, d, b, c, d);
  }
  for (let j = 0; j < S; j++) { const [a, d] = [rows[0][j], rows[0][j + 1]]; const m = ([x, y, z]) => [-x, y, z]; j0 = j; put(a, m(a), d, m(a), m(d), d); }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.computeVertexNormals();
  g.edge = rows.map((r) => [r[0][0], r[0][1], r[0][2]]);
  return g;
}
/** Demi-largeur du pont, à une distance `z` du milieu. */
export const beam = (L, W, stern, z) => { const u = Math.min(1, Math.max(0, z / L + 0.5)); return (W / 2) * (u < 0.5 ? stern + (1 - stern) * smooth(0, 0.5, u) : Math.max(0.012, 1 - ((u - 0.5) / 0.5) ** 2.3)); };
function deck(edge, y, color, light) {
  const pos = [];
  const col = [];
  const [a, b] = [new THREE.Color(color), new THREE.Color(light)];
  const strips = 14;
  for (let i = 0; i < edge.length - 1; i++) for (let j = 0; j < strips; j++) {
    const f = (e, q) => [e[0] * (q / strips * 2 - 1), y, e[2]];
    const [p, q, r, s] = [f(edge[i], j), f(edge[i], j + 1), f(edge[i + 1], j + 1), f(edge[i + 1], j)];
    pos.push(...p, ...r, ...q, ...p, ...s, ...r);
    const c = j % 2 ? a : b;
    for (let n = 0; n < 6; n++) c.toArray(col, col.length);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.computeVertexNormals();
  return g;
}

/** Une voile triangulaire gonflée. `up` de 0 (serrée en bas) à 1 (hissée) ; `full` : ventre. */
export class Sail {
  constructor(parent, { foot, height, color = '#f7f2e2', stripe = '#2b4a6b', side = 1, square = false }) {
    Object.assign(this, { foot, height, side, square, up: 1, full: 1, t: 0 });
    const g = this.g = new THREE.PlaneGeometry(1, 1, 9, 12).translate(0.5, 0.5, 0);
    const c = new Float32Array(g.attributes.position.count * 3);
    const [A, B] = [new THREE.Color(color), new THREE.Color(stripe)];
    for (let i = 0; i < g.attributes.position.count; i++) { const v = g.attributes.position.getY(i); (square ? Math.abs(v - 0.5) < 0.09 : v > 0.72 && v < 0.82) ? B.toArray(c, i * 3) : A.toArray(c, i * 3); }
    g.setAttribute('color', new THREE.BufferAttribute(c, 3));
    this.uv = g.attributes.uv;
    this.m = new THREE.Mesh(g, new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide, emissive: '#5a5344', emissiveIntensity: 0.35 }));
    this.m.castShadow = true;
    parent.add(this.m);
    this.update(0);
  }

  update(dt) {
    this.t += dt;
    const p = this.g.attributes.position;
    const { foot, height, square, up, full } = this;
    const h = Math.max(0.04, up) * height;
    for (let i = 0; i < p.count; i++) {
      const u = this.uv.getX(i);
      const v = this.uv.getY(i);
      const w = square ? 1 : 1 - v * 0.97;
      const flap = (1 - full) * Math.sin(this.t * 9 + u * 6 + v * 4) * 0.16 * u;
      const belly = Math.sin(Math.PI * Math.min(1, u * 1.05)) * Math.sin(Math.PI * (0.12 + v * 0.8)) * full * foot * 0.17 * Math.max(0.2, up);
      p.setXYZ(i, u * foot * w, v * h, (belly + flap) * this.side);
    }
    p.needsUpdate = true;
    this.g.computeVertexNormals();
  }
}

/** La pirogue de Mamy : balancier, mât court, voile rectangulaire cousue et recousue. */
export function sailCanoe() {
  const root = new THREE.Group();
  const body = laka('#e0a83a', '#2f7f86');
  body.scale.set(1.35, 1.2, 1.42);
  root.add(body);
  const k = new Kit();
  k.cyl(0.05, 0.07, 4.6, '#a5825a', 0, 0.3, 1.15, { seg: 7 });
  k.cyl(0.018, 0.018, 1.7, '#c79a62', 0.1, 0.35, -3.45, { r: [0.55, 0, 0], seg: 6 }).box(0.06, 0.62, 0.34, '#8a6a4c', 0.1, -0.35, -3.95, { r: [0.2, 0, 0] });
  k.box(0.5, 0.26, 0.4, '#5f7f86', 0, 0.44, -0.62).ball(0.12, '#f2c230', 0.05, 0.83, -0.62, { seg: 10 }).cyl(0.09, 0.09, 0.22, '#d8412c', 0.22, 0.44, 0.2);
  root.add(k.build());
  const rig = new THREE.Group();
  rig.position.set(0, 1.35, 1.15);
  rig.rotation.y = -0.72; // elle déborde à droite et laisse voir devant
  const s = new Sail(rig, { foot: 3.1, height: 3.1, color: '#f3e8cf', stripe: '#d8412c', square: true });
  const spar = new Kit();
  spar.cyl(0.03, 0.035, 3.3, '#a5825a', 1.55, -0.04, 0, { r: [0, 0, Math.PI / 2], seg: 6 }).box(0.5, 0.5, 0.01, '#8fb0b4', 0.7, 0.45, 0.16).box(0.42, 0.36, 0.01, '#d9a05a', 2.2, 1.7, 0.3);
  rig.add(spar.build());
  const yard = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.035, 3.3, 6).rotateZ(Math.PI / 2).translate(1.55, 0, 0), new THREE.MeshLambertMaterial({ color: '#a5825a' }));
  rig.add(yard);
  root.add(rig);
  root.userData = { sail: s, rig, tick(dt) { s.update(dt); yard.position.y = Math.max(0.04, s.up) * s.height; } };
  return root;
}

/** Le « Silence » : vingt mètres, des voiles qui n'ont jamais servi, et un groupe électrogène. Pont à y = DECK. */
export const DECK = 1.42;
export const SIZE = { L: 21, W: 5.5, stern: 0.82 };
export function silenceYacht({ lit = false, gen = true } = {}) {
  const root = new THREE.Group();
  const h = hull({ L: SIZE.L, W: SIZE.W, H: DECK + 0.26, draft: 1.5, stern: SIZE.stern, rise: 0.75, color: '#23405f', band: '#e9d9a8', under: '#7a2f2a' });
  const k = new Kit();
  const g = new THREE.Mesh(h, two());
  g.castShadow = g.receiveShadow = true;
  const d = new THREE.Mesh(deck(h.edge, DECK, '#b98a56', '#c99c68'), two());
  d.receiveShadow = true;
  root.add(g, d);
  // roufle, hublots, capot
  k.box(2.7, 0.62, 6.2, '#f4efe0', 0, DECK, 1.4, { ao: 0.12 }).box(2.9, 0.07, 6.5, '#8a5c38', 0, DECK + 0.62, 1.4).box(1.5, 0.3, 1.1, '#8a5c38', 0, DECK + 0.66, 0.1).box(1.2, 0.05, 0.9, '#9fc7cf', 0, DECK + 0.96, 0.1);
  for (const s of [-1, 1]) for (const z of [-0.9, 0.5, 1.9, 3.3]) k.add(new THREE.CylinderGeometry(0.17, 0.17, 0.03, 14), lit ? '#ffdf9a' : '#35525c', { p: [s * 1.36, DECK + 0.33, z], r: [0, 0, Math.PI / 2] });
  // filières
  const rail = h.edge.filter((_, i) => i % 2 === 0 && i > 0);
  for (const s of [-1, 1]) for (let i = 0; i < rail.length; i++) {
    const [x, y, z] = rail[i];
    k.cyl(0.018, 0.018, 0.72, '#dfe4e4', s * x * 0.97, y - 0.03, z, { seg: 5 });
    if (!i) continue;
    const [px, py, pz] = rail[i - 1];
    for (const e of [0.4, 0.68]) { const a = V(s * px * 0.97, py + e, pz); const b = V(s * x * 0.97, y + e, z); const c = b.clone().sub(a); k.add(new THREE.CylinderGeometry(0.009, 0.009, c.length(), 4), '#cfd6d6', { p: a.clone().add(b).multiplyScalar(0.5).toArray(), r: new THREE.Euler().setFromQuaternion(new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), c.normalize())).toArray().slice(0, 3) }); }
  }
  // mât, bôme, haubans
  k.cyl(0.085, 0.13, 19, '#c99c68', 0, DECK, 3.4, { seg: 10 }).cyl(0.06, 0.07, 7.6, '#c99c68', 0, DECK + 2.35, -0.4, { r: [Math.PI / 2, 0, 0], p: [0, DECK + 2.35, -0.45], seg: 8 });
  for (const [x, z] of [[2.55, 3], [-2.55, 3], [0, 10.2], [0, -10.2]]) { const a = V(x, DECK + 0.3, z); const b = V(0, DECK + 18.6, 3.4); const c = b.clone().sub(a); k.add(new THREE.CylinderGeometry(0.012, 0.012, c.length(), 4), '#aeb6b6', { p: a.clone().add(b).multiplyScalar(0.5).toArray(), r: new THREE.Euler().setFromQuaternion(new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), c.normalize())).toArray().slice(0, 3) }); }
  // cockpit : banquettes, table, chaises (Zaliha les a comptées), barre
  for (const s of [-1, 1]) k.box(0.62, 0.42, 3.4, '#efe6cf', s * 1.78, DECK, -4.2, { ao: 0.15 }).box(0.62, 0.1, 3.3, '#d9604a', s * 1.78, DECK + 0.42, -4.2);
  k.box(1.15, 0.06, 1.5, '#a5744a', 0, DECK + 0.68, -4.3).box(0.16, 0.68, 0.5, '#8a5c38', 0, DECK, -4.3);
  k.cyl(0.05, 0.07, 0.95, '#dfe4e4', 0, DECK, -6.9, { seg: 8 }).add(new THREE.TorusGeometry(0.5, 0.028, 6, 26), '#a5744a', { p: [0, DECK + 1.02, -6.78] });
  for (let i = 0; i < 6; i++) k.add(new THREE.CylinderGeometry(0.012, 0.012, 1, 4), '#a5744a', { p: [0, DECK + 1.02, -6.78], r: [0, 0, (i * Math.PI) / 6] });
  // le groupe, au fond : un coffre qui tremble et un gros bouton rouge
  if (gen) k.box(1.5, 0.82, 0.8, '#5d6664', 0, DECK, -8.9, { ao: 0.2 }).box(1.56, 0.06, 0.86, '#3d4442', 0, DECK + 0.82, -8.9).cyl(0.07, 0.07, 0.5, '#2b2e2e', 0.55, DECK + 0.86, -9.05).box(0.34, 0.34, 0.04, '#e8d9a0', 0, DECK + 0.32, -8.48);
  root.add(k.build());
  const name = sign('SILENCE', { w: 1.9, h: 0.38, bg: null, fg: '#f4e3ae', font: '700 78px "Alegreya"' });
  name.position.set(0, 1.02, -SIZE.L / 2 - 0.03);
  name.rotation.y = Math.PI;
  root.add(name);
  const mk = (o, x, y, z, ry) => { const a = new THREE.Group(); a.position.set(x, y, z); a.rotation.y = ry; root.add(a); const s = new Sail(a, o); return s; };
  const main = mk({ foot: 7.2, height: 15.2, color: '#fbf5e4', stripe: '#d9604a', side: 1 }, 0, DECK + 2.5, 3.3, Math.PI / 2);
  const jib = mk({ foot: 6, height: 15.6, color: '#fbf5e4', stripe: '#d9604a', side: 1 }, 0, DECK + 0.7, 9.9, Math.PI / 2 + 0.07);
  const roll = new THREE.Mesh(new THREE.CapsuleGeometry(0.2, 7, 4, 9).rotateX(Math.PI / 2).translate(0, DECK + 2.6, -0.3), new THREE.MeshLambertMaterial({ color: '#e9dfc4' }));
  root.add(roll);
  const set = (u) => { for (const s of [main, jib]) { s.up = u; s.m.visible = u > 0.03; s.full = smooth(0.7, 1, u); } roll.visible = u < 0.5; };
  set(0);
  root.userData = { main, jib, set, tick(dt) { if (main.m.visible) { main.update(dt); jib.update(dt); } } };
  return root;
}
/** Ce qui arrête le pas sur le pont, dans le repère du bateau. */
export const DECK_SOLIDS = [
  { x: 0, z: 1.4, w: 2.9, d: 6.4, h: 0.9 }, { x: -1.78, z: -4.2, w: 0.62, d: 3.4, h: 0.5 }, { x: 1.78, z: -4.2, w: 0.62, d: 3.4, h: 0.5 }, { x: 0, z: -4.3, w: 1.15, d: 1.5, h: 0.7 }, { x: 0, z: -6.8, w: 1, d: 0.3, h: 1 }, { x: 0, z: -8.9, w: 1.5, d: 0.8, h: 0.9 },
];

/** Un voisin au mouillage. kind : 'sail', 'cata' ou 'motor'. Une seule forme, vue de loin. */
export function neighbour(kind = 'sail', { L = 11, color = '#f4f1e8', band = '#2b4a6b' } = {}) {
  const k = new Kit();
  const put = (geo, x = 0) => k.parts.push(geo.translate(x, 0, 0));
  if (kind === 'cata') {
    for (const s of [-1, 1]) put(hull({ L, W: 1.5, H: 1.2, draft: 0.5, stern: 0.8, rise: 0.25, color, band }), s * 2.3);
    k.box(5.4, 0.3, L * 0.6, color, 0, 1.05, -0.8).box(3.8, 1, 3.6, color, 0, 1.35, -0.3, { ao: 0.1 }).box(3.86, 0.42, 3.66, '#31454f', 0, 1.7, -0.3).box(4.4, 0.08, 5.6, '#f7f3ea', 0, 2.4, -1.2).cyl(0.07, 0.09, L * 1.15, '#dfe4e4', 0, 1.3, 1.6, { seg: 6 }).cyl(0.13, 0.13, 4.6, band, 0, 3, -0.7, { r: [Math.PI / 2, 0, 0], p: [0, 3, -0.7], seg: 7 });
  } else {
    put(hull({ L, W: L * 0.3, H: 1.05, draft: 0.6, stern: 0.76, rise: 0.4, color, band }));
    k.box(L * 0.29, 0.06, L * 0.62, '#c9a06c', 0, 0.94, -L * 0.12);
    if (kind === 'motor') k.box(L * 0.24, 1.15, L * 0.3, color, 0, 1, 0).box(L * 0.245, 0.5, L * 0.305, '#31454f', 0, 1.5, 0).box(L * 0.27, 0.07, L * 0.44, '#f7f3ea', 0, 2.15, -0.3);
    else k.box(L * 0.17, 0.5, L * 0.36, color, 0, 1, 0.4, { ao: 0.1 }).box(L * 0.174, 0.2, L * 0.33, '#31454f', 0, 1.16, 0.4).cyl(0.06, 0.09, L * 1.2, '#dfe4e4', 0, 1, L * 0.1, { seg: 6 }).cyl(0.13, 0.13, L * 0.36, band, 0, 2.1, -L * 0.08, { r: [Math.PI / 2, 0, 0], p: [0, 2.1, -L * 0.08], seg: 7 });
  }
  const m = k.build(two());
  return m;
}
/** Bouée jaune de mouillage : `s` pour la taille. */
export function buoy(s = 1) {
  const k = new Kit();
  k.ball(0.42 * s, '#f2c230', 0, 0.1, 0, { seg: 16, seg2: 11 }).add(new THREE.CylinderGeometry(0.425 * s, 0.425 * s, 0.13 * s, 18), '#2f7f86', { p: [0, 0.12, 0] }).cyl(0.05 * s, 0.05 * s, 0.3 * s, '#6f746c', 0, 0.45 * s, 0).add(new THREE.TorusGeometry(0.1 * s, 0.025 * s, 6, 12), '#6f746c', { p: [0, 0.82 * s, 0] });
  return k.build();
}

/** Un îlot vert et bossu, à l'horizon. */
export function hill({ R = 60, H = 26, seed = 1, color = '#4f7a45', dark = '#2f5a3a' } = {}) {
  const g = new THREE.ConeGeometry(1, 1, 34, 12, true);
  const p = g.attributes.position;
  const c = new Float32Array(p.count * 3);
  const [A, B, S, K] = [color, dark, '#e6d6ac', new THREE.Color()].map((x) => new THREE.Color(x));
  for (let i = 0; i < p.count; i++) {
    const a = Math.atan2(p.getZ(i), p.getX(i));
    const e = 0.5 - p.getY(i); // 0 au sommet, 1 au bord
    const w = 1 + 0.18 * Math.sin(a * 2 + seed) + 0.09 * Math.sin(a * 5 + seed * 2.3);
    const y = H * (1 - e) ** 1.25 * (1 + 0.3 * Math.sin(a * 3 + seed * 1.7) * e) + relief(Math.cos(a) * e * 40 + seed * 30, Math.sin(a) * e * 40) * H * 0.12 * e * (1 - e) * 4;
    p.setXYZ(i, Math.cos(a) * R * e * w, y - 0.6, Math.sin(a) * R * e * w * 0.7);
    K.copy(A).lerp(B, 0.5 + 0.5 * relief(a * 30 + seed, e * 60)).lerp(S, smooth(0.93, 1, e) * 0.9).toArray(c, i * 3);
  }
  g.setAttribute('color', new THREE.BufferAttribute(c, 3));
  g.computeVertexNormals();
  return new THREE.Mesh(g, MAT.solid);
}

/** Tenir la barre : la voile fait le reste. La couleur de l'eau dit où passer. */
export class Helm {
  constructor(G, { mesh, lagoon, mates = [] }) {
    Object.assign(this, { G, mesh, lagoon, mates, v: 0, steer: 0, yaw: 0, x: 0, z: 0, on: false, auto: false, route: [], i: 0, eye: 2.7, dist: 7.4, dry: 0, camera: true });
    this.words = [['Barre facile', 'Mamy garde le cap. Regarde l’eau.'], ['À toi la barre', '']];
  }

  keysHud() { return [['left', ''], ['right', 'tenir la barre'], ['forward', 'plus vite'], ['back', 'ralentir'], ['Espace', this.auto ? 'reprendre la barre' : 'barre facile'], ['hint', 'indice'], ['photo', 'photo']]; }
  place(x, z, yaw) { Object.assign(this, { x, z, yaw, v: 0, steer: 0 }); this.pose(0); }
  start(route) { Object.assign(this, { route, i: 0, on: true }); const { G } = this; G.ride = this; G.nell.want = 'paddle'; G.yaw = this.yaw + Math.PI; G.pitch = -0.2; G.camD = undefined; }
  stop() { this.on = false; this.v = 0; this.G.ride = null; this.G.nell.want = 'stand'; }
  honk() { this.G.audio.fx('wood'); }
  get done() { return this.i >= this.route.length; }

  step(dt) {
    const { G } = this;
    const K = G.keys;
    while (this.i < this.route.length && Math.hypot(this.route[this.i][0] - this.x, this.route[this.i][1] - this.z) < 4.6) this.i++;
    let turn = 0;
    let pace = 1;
    if (!G.busy && !this.hold) {
      turn = (G.act('left') || K.has('ArrowLeft') ? 1 : 0) - (G.act('right') || K.has('ArrowRight') ? 1 : 0);
      if (G.act('forward') || K.has('ArrowUp')) pace = 1.45;
      if (G.act('back') || K.has('ArrowDown')) pace = 0.35;
      if (this.auto && !this.done) { const [x, z] = this.route[this.i]; turn = turn || Math.max(-1, Math.min(1, wrap(Math.atan2(x - this.x, z - this.z) - this.yaw) * 2.4)); }
      if (turn || pace !== 1) this.touched = true;
    }
    const still = this.hold || G.busy || this.done;
    const d = this.lagoon.depth(this.x + Math.sin(this.yaw) * 3, this.z + Math.cos(this.yaw) * 3);
    const free = smooth(0.55, 1.5, d);
    const want = still ? 0 : 3.5 * pace * (0.22 + 0.78 * free);
    this.v += (want - this.v) * Math.min(1, dt * (want < this.v ? 1.5 : 0.8));
    this.steer += (turn - this.steer) * Math.min(1, dt * 3);
    this.yaw += this.steer * dt * (0.3 + 0.3 * Math.min(1, this.v / 2.5)) * (still ? 0.25 : 1);
    this.x += Math.sin(this.yaw) * this.v * dt;
    this.z += Math.cos(this.yaw) * this.v * dt;
    // le brun repousse : la barre se relève, la coque glisse le long
    let hit = 0;
    for (const q of [3.4, 0, -3]) {
      const x = this.x + Math.sin(this.yaw) * q;
      const z = this.z + Math.cos(this.yaw) * q;
      const e = this.lagoon.depth(x, z);
      if (e >= 0.85) continue;
      hit = Math.max(hit, 0.85 - e);
      let gx = this.lagoon.depth(x + 1.4, z) - this.lagoon.depth(x - 1.4, z);
      let gz = this.lagoon.depth(x, z + 1.4) - this.lagoon.depth(x, z - 1.4);
      const l = Math.hypot(gx, gz) || 1;
      gx /= l; gz /= l;
      const push = Math.min(3, (0.85 - e) * 6 + 0.4) * dt;
      this.x += gx * push; this.z += gz * push;
      if (q > 0) this.yaw += wrap(Math.atan2(gx, gz) - this.yaw) * Math.min(1, dt * 0.55);
    }
    this.dry = hit ? Math.min(1, this.dry + dt * 2) : Math.max(0, this.dry - dt);
    this.pose(dt);
    this.look = Math.max(0, (this.look ?? 0) - dt);
    if (!this.look && !G.shooting) { G.yaw += wrap(this.yaw + Math.PI - G.yaw) * Math.min(1, dt * 1.7); G.pitch += ((this.tilt ?? -0.2) - G.pitch) * Math.min(1, dt * 2); }
  }

  pose(dt) {
    const { mesh, G } = this;
    const t = G.t;
    const y = Math.sin(t * 1.05) * 0.05 - 0.04;
    mesh.position.set(this.x, y, this.z);
    mesh.rotation.set(Math.sin(t * 0.85) * 0.02 - this.v * 0.006, this.yaw, -0.035 * Math.min(1, this.v / 3) + Math.sin(t * 1.2) * 0.018 - this.steer * 0.05);
    const { sail, tick } = mesh.userData;
    if (sail) { sail.full += (Math.min(1, 0.25 + this.v / 3) - sail.full) * Math.min(1, dt * 2 || 1); tick(dt); }
    if (!this.on) return;
    const put = (h, q, up = 0) => { h.position.set(this.x + Math.sin(this.yaw) * q, y + 0.1 + up, this.z + Math.cos(this.yaw) * q); h.yaw = h.root.rotation.y = this.yaw + (h.turnBack ?? 0); h.speed = 0; };
    put(G.nell, -2.75);
    this.mates.forEach(([h, q]) => put(h, q));
  }
}
