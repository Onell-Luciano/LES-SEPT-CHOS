// La SAVA : lianes, fleur, claies, cour et petites bêtes.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { Kit, MAT, instances, leafCluster, roofGeometry } from './kit.js';
import { dot } from './city.js';

/** Feuille épaisse pliée sur sa nervure, longueur 1 selon +y. */
export function leaf(w = 0.18, fold = 0.06, bend = 0.12) {
  const v = [[0, 0, 0], [-w, 0.42, fold], [0, 0.45, 0], [w, 0.42, fold], [-w * 0.6, 0.76, fold * 0.6 - bend * 0.5], [0, 0.78, -bend * 0.5], [w * 0.6, 0.76, fold * 0.6 - bend * 0.5], [0, 1, -bend]];
  const f = [[0, 2, 1], [0, 3, 2], [1, 2, 4], [2, 5, 4], [2, 3, 5], [3, 6, 5], [4, 5, 7], [5, 6, 7]];
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(f.flatMap((t) => t.flatMap((i) => v[i])), 3));
  g.computeVertexNormals();
  return g;
}

/** Pétale lisse, longueur 1 selon +y, recourbé vers l'arrière. */
function petal(w = 0.16, cup = 0.05, curl = 0.3) {
  const pos = [];
  const idx = [];
  const N = 9;
  for (let i = 0; i <= N; i++) for (let j = 0; j < 5; j++) {
    const u = i / N;
    const s = (j - 2) / 2;
    const W = w * Math.sin(Math.PI * Math.min(1, 0.12 + u * 0.9)) ** 0.8;
    pos.push(s * W, u, (1 - s * s) * -cup * Math.sin(u * 3) - curl * u * u + Math.sin(u * 11 + s * 2) * 0.008);
    if (i < N && j < 4) { const a = i * 5 + j; idx.push(a, a + 1, a + 5, a + 1, a + 6, a + 5); }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

/** Moitié du labelle : une trompe crème dont le bord se plisse et jaunit. Axe +z. */
function trumpet(side) {
  const pos = [];
  const col = [];
  const idx = [];
  const A = new THREE.Color('#e3e9a8');
  const B = new THREE.Color('#fbf6d2');
  const C = new THREE.Color('#f3bd3a');
  const c = new THREE.Color();
  const M = 14;
  const N = 30;
  for (let i = 0; i <= M; i++) for (let j = 0; j <= N; j++) {
    const u = i / M;
    const a = (side > 0 ? -Math.PI / 2 : Math.PI / 2) + (j / N) * Math.PI;
    const flare = Math.max(0, (u - 0.66) / 0.34);
    const R = 0.017 + 0.021 * Math.sin(u * 1.5) + flare * flare * (0.024 + 0.0065 * Math.sin(a * 11) + 0.004 * Math.sin(a * 23 + 1));
    pos.push(Math.cos(a) * R, Math.sin(a) * R * 1.06, u * 0.115 - flare * flare * (0.012 + 0.005 * Math.sin(a * 11 + 1)) - (Math.sin(a) > 0 ? flare * 0.01 : -flare * 0.012));
    c.lerpColors(A, B, Math.min(1, u * 1.5)).lerp(C, Math.min(1, Math.max(0, (u - 0.78) / 0.2)) ** 1.6 * 0.85);
    col.push(c.r, c.g, c.b);
    if (i < M && j < N) { const q = i * (N + 1) + j; idx.push(q, q + 1, q + N + 1, q + 1, q + N + 2, q + N + 1); }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

/** Une liane grimpe sur son tuteur, passe la fourche et redescend à hauteur de main. */
export function vineGeometry(r) {
  const k = new Kit();
  const L = new Kit();
  k.cyl(0.05, 0.075, 2.5, '#8d8570', 0, -0.1, 0, { seg: 6, ao: 0.3, tint: '#a8a288' });
  for (const [a, b] of [[0.5, 0.4], [-0.6, 2.4], [0.45, 4.3]]) k.cyl(0.02, 0.04, 1.1, '#9a927a', Math.cos(b) * 0.22, 2.2, Math.sin(b) * 0.22, { r: [Math.sin(b) * a, 0, -Math.cos(b) * Math.abs(a)], seg: 5 });
  const path = [];
  for (let i = 0; i <= 13; i++) { const a = i * 0.75; path.push([Math.cos(a) * 0.09, 0.05 + i * 0.145, Math.sin(a) * 0.09]); }
  for (let i = 1; i <= 10; i++) { const u = i / 10; path.push([0.09 + Math.sin(u * 1.7) * 0.27, 1.95 + Math.sin(u * 3.1) * 0.16 - u * u * 1.15, 0.06 + u * 0.1]); }
  const a = new THREE.Vector3();
  const b = new THREE.Vector3();
  const q = new THREE.Quaternion();
  const e = new THREE.Euler();
  for (let i = 0; i < path.length - 1; i++) {
    a.set(...path[i]); b.set(...path[i + 1]);
    const d = b.clone().sub(a);
    e.setFromQuaternion(q.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.clone().normalize()));
    k.add(new THREE.CylinderGeometry(0.014, 0.014, d.length() * 1.06, 4), '#5f8f3a', { p: a.clone().add(b).multiplyScalar(0.5).toArray(), r: [e.x, e.y, e.z] });
    for (let n = 0; n < (i > 5 ? 3 : 2); n++) {
      const y = i * 2.3 + n * 3.1 + r.range(-0.4, 0.4);
      const s = r.range(0.25, 0.35);
      L.add(leaf(0.23, 0.07, 0.2), r.pick(['#2f6b33', '#3a7a38', '#2a5f33']), { p: [path[i][0], path[i][1] + n * 0.06, path[i][2]], r: [Math.cos(y) * r.range(0.9, 1.35), y, -Math.sin(y) * r.range(0.9, 1.35)], s, tint: '#7fb04a' });
    }
  }
  return { stem: k.geometry(), leaves: L.geometry() };
}

export function vines(root, list, r, { cast = true } = {}) {
  const { stem, leaves } = vineGeometry(r);
  root.add(instances(stem, MAT.solid, list, { cast }), instances(leaves, MAT.leaf, list, { cast }));
  root.add(instances(leafCluster(r, { count: 84, size: 0.19, rx: 0.95, ry: 0.42, rz: 0.95, dark: '#4d7f3a', light: '#bdd672' }), MAT.leaf, list.map((t) => ({ p: [t.p[0], t.p[1] + 2.95 * (t.s ?? 1), t.p[2]], ry: r() * 6, s: r.range(0.8, 1.2) })), { cast }));
}

/** Balai de gousses vertes, accroché à la liane. */
export function greenPods(k, x, y, z, r, n = 8, color = '#5f9440') {
  for (let i = 0; i < n; i++) { const a = (i / n) * 6.28; const l = r.range(0.16, 0.22); k.add(new THREE.CapsuleGeometry(0.0085, l, 2, 5), color, { p: [x + Math.cos(a) * 0.04, y - l / 2, z + Math.sin(a) * 0.04], r: [Math.sin(a) * -0.26, 0, Math.cos(a) * 0.26], tint: '#86b04e' }); }
  k.cyl(0.012, 0.016, 0.06, '#6f9a3e', x, y - 0.02, z, { seg: 5 });
}

/** Petite fleur vue de loin. */
export function flowerSmall(k, x, y, z, ry = 0) {
  k.at(x, y, z, ry);
  for (let i = 0; i < 5; i++) { const a = Math.PI / 2 + (i / 5) * 6.283; k.add(leaf(0.16, 0.05, 0.2), '#d7e2a0', { r: [0.5, 0, a - Math.PI / 2], s: 0.085, tint: '#f4f3cb' }); }
  k.add(new THREE.CylinderGeometry(0.026, 0.01, 0.06, 7, 1, true), '#f3efb4', { p: [0, 0, 0.03], r: [Math.PI / 2, 0, 0], tint: '#f0cf5a' });
  k.at();
}

/** Grande fleur articulée pour les gros plans : s'ouvre, s'écarte, se presse. Regarde vers +z. */
export class Flower {
  constructor(skin = '#7d4c31') {
    this.root = new THREE.Group();
    this.open = 1;
    this.lip = 0;
    this.lift = 0;
    this.press = 0;
    this.tool = 0;
    const mat = this.mat = MAT.leaf.clone();
    mat.onBeforeCompile = () => {};
    const mesh = (k, parent) => { const m = k.build(mat, { cast: false }); parent.add(m); return m; };
    this.tepals = Array.from({ length: 5 }, (_, i) => {
      const spin = new THREE.Group();
      spin.rotation.z = (i / 5) * Math.PI * 2;
      const hinge = new THREE.Group();
      spin.add(hinge);
      mesh(new Kit().add(petal(i % 2 ? 0.17 : 0.2), i % 2 ? '#b9cf7e' : '#c6d98c', { s: 0.155, tint: '#fbf8da' }), hinge);
      this.root.add(spin);
      return hinge;
    });
    // le tube du labelle, en deux moitiés
    this.halves = [-1, 1].map((s) => {
      const g = new THREE.Group();
      g.add(new THREE.Mesh(trumpet(s), mat));
      this.root.add(g);
      return g;
    });
    // colonne, languette, pollen, stigmate
    mesh(new Kit().add(new THREE.CapsuleGeometry(0.011, 0.075, 4, 10), '#f7f6da', { p: [0, 0.006, 0.055], r: [Math.PI / 2, 0, 0] }).ball(0.0078, '#7fa84a', 0, -0.007, 0.083, { s: [1, 0.5, 1.2] }), this.root);
    this.flap = new THREE.Group();
    this.flap.position.set(0, 0.0035, 0.088);
    mesh(new Kit().add(new THREE.SphereGeometry(0.0095, 10, 6), '#fbf7dc', { p: [0, -0.004, 0.007], s: [1, 0.28, 1.1] }), this.flap);
    this.root.add(this.flap);
    this.pollen = new THREE.Group();
    mesh(new Kit().ball(0.0062, '#f2b92e', -0.004, 0, 0).ball(0.0062, '#f6c944', 0.004, 0, 0), this.pollen);
    this.root.add(this.pollen);
    this.stick = new THREE.Group();
    mesh(new Kit().add(new THREE.CylinderGeometry(0.0062, 0.0018, 0.26, 7), '#c9a25e', { p: [0, -0.13, 0], r: [Math.PI, 0, 0] }), this.stick);
    this.root.add(this.stick);
    this.thumb = new THREE.Group();
    mesh(new Kit().add(new THREE.CapsuleGeometry(0.017, 0.06, 5, 12), skin, { p: [0, 0.048, 0] }).add(new THREE.SphereGeometry(0.0125, 10, 8), new THREE.Color(skin).lerp(new THREE.Color('#f0c8b0'), 0.55), { p: [0, 0.027, 0.0155], s: [0.8, 1.1, 0.3] }), this.thumb);
    this.root.add(this.thumb);
    this.update();
  }

  update() {
    const o = this.open;
    this.tepals.forEach((h, i) => { h.rotation.x = 1.42 - o * (1.15 + (i % 2) * 0.12); h.scale.setScalar(0.7 + o * 0.3); });
    this.halves.forEach((g, i) => { g.scale.setScalar(0.45 + o * 0.55); g.rotation.y = (i ? 1 : -1) * this.lip * 0.62; g.position.x = (i ? 1 : -1) * this.lip * 0.012; });
    this.flap.rotation.x = -this.lift * 1.5;
    this.pollen.position.set(0, 0.0105 - this.press * 0.013, 0.094 - this.press * 0.006);
    this.stick.visible = this.thumb.visible = this.tool > 0.01;
    this.stick.position.set(-0.028 - (1 - this.tool) * 0.2, -0.004 + this.lift * 0.012, 0.105);
    this.stick.rotation.set(0.5, 0, 1.15);
    this.thumb.position.set(0.055 + (1 - this.tool) * 0.2 - this.press * 0.032, 0.03 - this.press * 0.012, 0.118 - this.press * 0.008);
    this.thumb.rotation.set(0.35, -0.6, -0.95);
  }
}

// ------------------------------------------------------------ cour et préparation
/** Une claie : cadre, couverture brune, gousses alignées. */
export function trayGeometry(r, { w = 1.55, d = 0.86, pods = 24 } = {}) {
  const k = new Kit().box(w, 0.05, d, '#a07a4e', 0, 0, 0, { ao: 0.2 }).box(w - 0.08, 0.02, d - 0.08, '#6f4630', 0, 0.045, 0);
  for (const z of [-0.28, 0.28]) k.box(w - 0.1, 0.004, 0.05, '#b5652f', 0, 0.066, z);
  for (let i = 0; i < pods; i++) for (const z of [-0.19, 0.2]) k.add(new THREE.CylinderGeometry(0.0125, 0.01, r.range(0.27, 0.35), 5), r.pick(['#2b1610', '#38201a', '#44261a', '#30180f']), { p: [-w / 2 + 0.1 + ((w - 0.2) / (pods - 1)) * i, 0.076, z + r.range(-0.015, 0.015)], r: [Math.PI / 2, 0, r.range(-0.07, 0.07)] });
  return k.geometry();
}

export function rackLegs(k, x, z, w = 1.55, d = 0.86) {
  for (const s of [-1, 1]) for (const q of [-1, 1]) k.box(0.06, 0.74, 0.06, '#8a6642', x + s * (w / 2 - 0.09), 0, z + q * (d / 2 - 0.09));
  for (const q of [-1, 1]) k.box(w - 0.1, 0.05, 0.05, '#94704a', x, 0.7, z + q * (d / 2 - 0.09));
}

/** Botte de gousses nouée au raphia. */
export function bundle(k, x, y, z, ry = 0, s = 1) {
  k.add(new THREE.CapsuleGeometry(0.034 * s, 0.2 * s, 3, 8), '#2b1610', { p: [x, y, z], r: [Math.PI / 2, 0, ry], tint: '#4a2a1c' });
  for (const q of [-0.02, 0.02]) k.add(new THREE.TorusGeometry(0.036 * s, 0.005 * s, 4, 10), '#e3c98a', { p: [x + Math.sin(-ry) * q, y, z + Math.cos(ry) * q], r: [0, -ry, 0] });
}

/** Maison de bois sur pilotis, murs de ravinala, tôle. Façade vers +z. */
export function stiltHouse(k, r, { w = 5, d = 4, lift = 0.7, h = 2.3, roof = r.pick(['#9aa5a2', '#a5533f', '#8d9a9c', '#b8905a']), wall = r.pick(['#b9925c', '#a8855a', '#c4a26c']), stairs = true } = {}) {
  for (const x of [-w / 2 + 0.2, 0, w / 2 - 0.2]) for (const z of [-d / 2 + 0.2, d / 2 - 0.2]) k.box(0.18, lift + 0.05, 0.18, '#6b4f38', x, 0, z);
  k.box(w, 0.12, d + 1.1, '#94704a', 0, lift, 0.55);
  k.box(w - 0.1, h, d, wall, 0, lift + 0.12, 0, { ao: 0.25 });
  for (let x = -w / 2 + 0.12; x < w / 2; x += 0.36) k.box(0.045, h, 0.03, '#8c6a42', x, lift + 0.12, d / 2 + 0.01);
  k.box(0.95, 1.85, 0.06, '#5a3b28', -w * 0.22, lift + 0.12, d / 2 + 0.02).box(0.9, 0.8, 0.06, '#33241a', w * 0.22, lift + 0.95, d / 2 + 0.02).box(1, 0.06, 0.1, '#e6cf94', w * 0.22, lift + 0.9, d / 2 + 0.05);
  for (const s of [-1, 1]) k.box(0.1, h, 0.1, '#7a5638', s * (w / 2 - 0.1), lift + 0.1, d / 2 + 0.98);
  k.add(roofGeometry(w + 0.8, 1.35, d + 2.4), roof, { p: [0, lift + h + 0.08, 0.35], ao: 0.25 });
  if (stairs) for (let i = 0; i < 3; i++) k.box(1, 0.07, 0.24, '#8a6642', -w * 0.22, (lift / 3) * (i + 0.6), d / 2 + 1.75 - i * 0.22);
}

/** Bananiers : quelques grandes palmes déchirées. */
export function bananas(root, list, r) {
  const k = new Kit().cyl(0.09, 0.14, 1.7, '#7f8f4a', 0, 0, 0, { seg: 7, ao: 0.3 });
  for (let i = 0; i < 8; i++) { const a = i * 2.4; k.add(leaf(0.2, 0.08, 0.6), i % 2 ? '#3f8a3a' : '#4c9a40', { p: [0, 1.6, 0], r: [Math.cos(a) * 0.75, a, -Math.sin(a) * 0.75], s: [1.7, r.range(1.7, 2.3), 1.7], tint: '#a8cf5e' }); }
  root.add(instances(k.geometry(), MAT.leaf, list, { cast: true }));
}

/** 4x4 de location, un peu trop propre. */
export function jeep(body = '#e9e5da') {
  const k = new Kit();
  k.box(1.8, 0.75, 4.1, body, 0, 0.5, 0, { ao: 0.2 }).box(1.66, 0.7, 2.5, body, 0, 1.25, -0.5).box(1.7, 0.5, 2.3, '#2f3d44', 0, 1.32, -0.5).box(1.5, 0.52, 2.56, '#2f3d44', 0, 1.32, -0.5).box(1.7, 0.08, 2.6, body, 0, 1.92, -0.5).box(1.86, 0.2, 0.2, '#3a3f42', 0, 0.5, 2.05).box(1.86, 0.2, 0.2, '#3a3f42', 0, 0.5, -2.05);
  for (const x of [-0.65, 0.65]) k.ball(0.13, '#fff6d8', x, 0.95, 2.03, { s: [1, 1, 0.4] });
  for (const x of [-0.86, 0.86]) for (const z of [-1.3, 1.3]) k.cyl(0.4, 0.4, 0.26, '#22242a', x, 0.27, z, { r: [0, 0, Math.PI / 2], seg: 16 }).cyl(0.18, 0.18, 0.29, '#c9c5b8', x, 0.255, z, { r: [0, 0, Math.PI / 2], seg: 8 });
  k.box(1.7, 0.25, 1, '#8a5a34', 0, 0.42, 1.2, { s: 0.999 });
  return k.build();
}

// ------------------------------------------------------------ petites bêtes
export function gecko() {
  const g = new THREE.Group();
  const k = new Kit();
  k.add(new THREE.CapsuleGeometry(0.02, 0.085, 4, 10), '#3fae3c', { s: [1, 1, 0.75], tint: '#6fd04a' }).ball(0.021, '#4fc042', 0, 0.075, 0.002, { s: [0.95, 1.25, 0.8] });
  k.add(new THREE.ConeGeometry(0.013, 0.13, 7), '#49b83f', { p: [0.008, -0.12, 0], r: [Math.PI, 0, 0.12] });
  for (const [x, y] of [[0, 0.03], [-0.006, 0.002], [0.007, -0.02]]) k.ball(0.0058, '#d8412c', x, y, 0.0155, { s: [1, 1.4, 0.35], seg: 8, seg2: 6 });
  for (const s of [-1, 1]) {
    k.ball(0.0062, '#141414', s * 0.0165, 0.083, 0.008).box(0.004, 0.022, 0.003, '#c8352a', s * 0.009, 0.082, 0.0155, { r: [0, 0, s * 0.35] });
    for (const y of [0.042, -0.04]) k.add(new THREE.CapsuleGeometry(0.0055, 0.032, 2, 6), '#46b53e', { p: [s * 0.032, y + 0.006, 0], r: [0, 0, s * -1.05] }).ball(0.0075, '#5fc84a', s * 0.052, y + 0.018, 0, { s: [1, 1, 0.4], seg: 8, seg2: 6 });
  }
  g.add(k.build(MAT.solid, { cast: false }));
  g.update = (t) => { g.children[0].rotation.z = Math.sin(t * 0.7) > 0.93 ? 0.16 : 0; g.children[0].scale.x = 1 + Math.sin(t * 5) * 0.03; };
  return g;
}

export function sunbird() {
  const g = new THREE.Group();
  const k = new Kit();
  k.ball(0.036, '#e8d36a', 0, 0, 0, { s: [0.85, 0.85, 1.35] }).ball(0.033, '#1f6f5c', 0, 0.022, -0.004, { s: [0.9, 0.7, 1.35] }).ball(0.024, '#2a8f78', 0, 0.03, 0.046).box(0.026, 0.006, 0.055, '#2b3a3a', 0, 0.006, -0.068);
  k.add(new THREE.TorusGeometry(0.042, 0.0026, 4, 8, 1.1), '#1c1c1c', { p: [0, -0.008, 0.07], r: [0, -Math.PI / 2, 0.35] });
  for (const s of [-1, 1]) k.ball(0.0042, '#0c0c0c', s * 0.018, 0.036, 0.058, { seg: 6, seg2: 5 });
  g.add(k.build(MAT.solid, { cast: false }));
  g.wings = [-1, 1].map((s) => { const w = new THREE.Group(); w.add(new Kit().add(leaf(0.24, 0.02, 0.05), '#3a4a40', { r: [Math.PI / 2, 0, s * -Math.PI / 2], s: 0.085 }).build(MAT.leaf, { cast: false })); w.position.set(s * 0.018, 0.028, 0); g.add(w); return w; });
  return g;
}

export function hen(color = '#a8562c') {
  const g = new THREE.Group();
  const k = new Kit();
  k.ball(0.14, color, 0, 0.24, 0, { s: [0.85, 0.85, 1.2] }).ball(0.06, color, 0, 0.42, 0.15).add(new THREE.CapsuleGeometry(0.045, 0.11, 3, 8), color, { p: [0, 0.34, 0.12], r: [0.5, 0, 0] });
  for (const a of [-0.35, 0, 0.35]) k.add(leaf(0.2, 0.03, 0.2), '#3a2a22', { p: [0, 0.28, -0.13], r: [-0.65, 0, a], s: 0.2 });
  k.add(new THREE.ConeGeometry(0.018, 0.045, 5), '#e2a83c', { p: [0, 0.415, 0.225], r: [Math.PI / 2, 0, 0] }).box(0.012, 0.035, 0.05, '#c8352a', 0, 0.465, 0.15);
  for (const s of [-1, 1]) k.cyl(0.009, 0.009, 0.14, '#e2a83c', s * 0.05, 0, 0.01, { seg: 5 }).ball(0.007, '#111', s * 0.045, 0.432, 0.18, { seg: 6, seg2: 5 });
  g.add(k.build());
  return g;
}

// ------------------------------------------------------------ air
/** Nappes de brume : de grands voiles très transparents. */
export function mist(root, list, color = '#ffeccb', opacity = 0.2) {
  const mat = new THREE.SpriteMaterial({ map: dot(), color, transparent: true, opacity, depthWrite: false, fog: false });
  const all = list.map(([x, y, z, s]) => { const m = new THREE.Sprite(mat); m.position.set(x, y, z); m.scale.set(s, s * 0.3, 1); root.add(m); m.x0 = x; return m; });
  return (t, k = 1) => { mat.opacity = opacity * k; all.forEach((m, i) => { m.position.x = m.x0 + Math.sin(t * 0.05 + i * 1.7) * 2.4; }); };
}

/** Rayons de soleil entre les arbres. */
export function shafts(root, list, dir, color = '#ffe2a0') {
  const c = document.createElement('canvas');
  c.width = 32; c.height = 64;
  const x = c.getContext('2d');
  const g = x.createLinearGradient(0, 0, 0, 64);
  g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(0.25, 'rgba(255,255,255,1)'); g.addColorStop(1, 'rgba(255,255,255,0)');
  x.fillStyle = g; x.fillRect(0, 0, 32, 64);
  x.globalCompositeOperation = 'destination-in';
  const h = x.createLinearGradient(0, 0, 32, 0);
  h.addColorStop(0, 'rgba(0,0,0,0)'); h.addColorStop(0.5, 'rgba(0,0,0,1)'); h.addColorStop(1, 'rgba(0,0,0,0)');
  x.fillStyle = h; x.fillRect(0, 0, 32, 64);
  const mat = new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), color, transparent: true, opacity: 0.16, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false });
  const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(...dir).normalize());
  const geo = mergeGeometries([new THREE.PlaneGeometry(1, 1), new THREE.PlaneGeometry(1, 1).rotateY(Math.PI / 2)]);
  const m = new THREE.InstancedMesh(geo, mat, list.length);
  const M = new THREE.Matrix4();
  list.forEach(([px, py, pz, w, l], i) => m.setMatrixAt(i, M.compose(new THREE.Vector3(px, py, pz), q, new THREE.Vector3(w, l, w))));
  m.computeBoundingSphere();
  root.add(m);
  return (t) => { mat.opacity = 0.15 + Math.sin(t * 0.4) * 0.035; };
}

/** Une odeur que l'on suit les yeux fermés : un ruban de poussière dorée qui va de `from` vers `to`. */
export function ribbon(root, points, color, n = 300) {
  const curve = new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(...p)));
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3));
  const mat = new THREE.PointsMaterial({ color, size: 0.34, map: dot(), transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, fog: false });
  const m = new THREE.Points(g, mat);
  m.frustumCulled = false;
  root.add(m);
  const seed = Array.from({ length: n }, (_, i) => [i / n, (i * 2.399) % 6.283, 0.12 + ((i * 0.618) % 1) * 0.55]);
  const base = Array.from({ length: 121 }, (_, i) => curve.getPoint(i / 120));
  const p = g.attributes.position;
  return {
    mesh: m, mat,
    update(t) {
      if (!m.visible) return;
      seed.forEach(([u0, a, w], i) => {
        const u = (u0 + t * 0.035) % 1;
        const q = base[Math.min(120, Math.floor(u * 120))];
        const k = w * (0.35 + u);
        p.setXYZ(i, q.x + Math.cos(a + u * 9) * k, q.y + Math.sin(a * 1.7 + u * 11 + t * 0.4) * k * 0.6, q.z + Math.sin(a + u * 9) * k);
      });
      p.needsUpdate = true;
    },
  };
}

/** L'odeur de vanille, partout… sauf autour d'un point. */
export function haze(root, { x, z, r: R }, area, color, r, n = 620) {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3));
  const mat = new THREE.PointsMaterial({ color, size: 0.38, map: dot(), transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, fog: false });
  const m = new THREE.Points(g, mat);
  m.frustumCulled = false;
  root.add(m);
  const near = Math.floor(n * 0.45); // la moitié dessine le bord du vide
  const s = Array.from({ length: n }, (_, i) => (i < near ? [x + Math.cos(i * 2.4) * R * r.range(1, 1.9), r.range(0.1, 3), z + Math.sin(i * 2.4) * R * r.range(1, 1.9), r() * 6] : [r.range(area[0], area[1]), r.range(0.2, 3), r.range(area[2], area[3]), r() * 6]));
  const p = g.attributes.position;
  return {
    mesh: m, mat,
    update(t) {
      if (!m.visible) return;
      s.forEach(([a, b, c, d], i) => {
        let px = a + Math.sin(t * 0.3 + d) * 0.7;
        let pz = c + Math.cos(t * 0.24 + d * 1.3) * 0.7;
        const dx = px - x;
        const dz = pz - z;
        const D = Math.hypot(dx, dz) || 1;
        if (D < R) { px = x + (dx / D) * R; pz = z + (dz / D) * R; }
        p.setXYZ(i, px, b + Math.sin(t * 0.5 + d * 2) * 0.25, pz);
      });
      p.needsUpdate = true;
    },
  };
}
