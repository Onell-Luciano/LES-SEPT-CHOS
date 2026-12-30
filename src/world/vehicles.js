import * as THREE from 'three';
import { Kit, MAT } from './kit.js';

const wheels = (k, list, r, w = 0.18) => { for (const [x, z] of list) k.cyl(r, r, w, '#23252a', x, r - w / 2, z, { r: [0, 0, Math.PI / 2], seg: 16 }).cyl(r * 0.55, r * 0.55, w + 0.1, '#c9ccca', x, r - w / 2 - 0.05, z, { r: [0, 0, Math.PI / 2], seg: 12 }); };
/** Volume à pans inclinés : profil (z, y) extrudé sur x. */
function hull(k, profile, w, color, o = {}) {
  const s = new THREE.Shape(profile.map(([z, y]) => new THREE.Vector2(-z, y)));
  const b = o.bevel ?? 0.07;
  const g = new THREE.ExtrudeGeometry(s, { depth: w - b * 2, bevelEnabled: true, bevelSize: b, bevelThickness: b, bevelSegments: 2 });
  g.translate(0, 0, -(w - b * 2) / 2);
  g.rotateY(Math.PI / 2);
  k.add(g, color, { ao: 0.2, ...o });
}

/** Taxi crème de Tana, silhouette de petite voiture haute des années soixante. Avant : +z. */
export function taxi() {
  const k = new Kit();
  const c = '#efe0b8';
  hull(k, [[1.75, 0.38], [1.78, 0.75], [0.85, 0.95], [-1.7, 0.95], [-1.78, 0.4]], 1.5, c);
  hull(k, [[0.86, 0.92], [0.42, 1.5], [-1.4, 1.52], [-1.72, 0.92]], 1.34, c);
  k.box(1.46, 0.36, 0.7, '#39464e', 0, 1.03, -0.02).box(1.46, 0.36, 0.66, '#39464e', 0, 1.03, -0.98);
  k.box(1.16, 0.4, 0.04, '#46565e', 0, 1.0, 0.7, { r: [-0.63, 0, 0] });
  k.box(1.5, 0.12, 0.08, '#c9ccca', 0, 0.36, 1.86).box(1.5, 0.12, 0.08, '#c9ccca', 0, 0.36, -1.86).box(0.9, 0.2, 0.03, '#3a3f42', 0, 0.55, 1.85);
  for (const x of [-0.56, 0.56]) k.cyl(0.11, 0.11, 0.05, '#fff3cf', x, 0.63, 1.85, { r: [Math.PI / 2, 0, 0] }).box(0.1, 0.14, 0.03, '#b5452c', x * 1.15, 0.6, -1.84);
  k.box(0.46, 0.16, 0.2, '#fffaf0', 0, 1.6, -0.2).box(0.4, 0.09, 0.21, '#b5452c', 0, 1.63, -0.2);
  wheels(k, [[-0.68, 1.15], [0.68, 1.15], [-0.68, -1.2], [0.68, -1.2]], 0.31);
  return k.build();
}

/** Taxi-be ou taxi-brousse. `load` : bagages sur le toit. */
export function minibus({ body = '#f3eee0', band = '#2f6f8f', load = false } = {}) {
  const k = new Kit();
  hull(k, [[2.35, 0.42], [2.42, 0.95], [2.05, 1.25], [1.6, 2.1], [-2.35, 2.12], [-2.42, 0.45]], 1.86, body, { bevel: 0.1 });
  k.box(1.92, 0.24, 4.4, band, 0, 0.82, -0.12);
  for (let i = 0; i < 4; i++) k.box(1.9, 0.5, 0.78, '#33424a', 0, 1.34, 0.92 - i * 0.92);
  k.box(1.6, 0.72, 0.04, '#43545c', 0, 1.28, 1.93, { r: [-0.48, 0, 0] }).box(1.5, 0.5, 0.04, '#33424a', 0, 1.35, -2.46);
  k.box(1.9, 0.14, 0.1, '#3b3f42', 0, 0.38, 2.46).box(1.9, 0.14, 0.1, '#3b3f42', 0, 0.38, -2.46);
  for (const x of [-0.7, 0.7]) k.cyl(0.13, 0.13, 0.06, '#fff3cf', x, 0.72, 2.47, { r: [Math.PI / 2, 0, 0] }).box(0.12, 0.24, 0.04, '#b5452c', x * 1.12, 0.72, -2.52);
  k.box(1.1, 0.17, 0.03, '#fffaf0', 0, 1.02, 2.4, { r: [-0.9, 0, 0] });
  wheels(k, [[-0.82, 1.5], [0.82, 1.5], [-0.82, -1.45], [0.82, -1.45]], 0.36, 0.22);
  if (load) {
    k.box(1.7, 0.06, 3.6, '#6d7276', 0, 2.25, -0.3);
    const bag = [['#b5452c', 0.7, 0.4, 0.8, -0.4, 1], ['#2f6f8f', 0.8, 0.5, 0.7, 0.4, 0.9], ['#e0b75a', 0.6, 0.62, 0.9, -0.45, -0.1], ['#6d7a4a', 0.9, 0.42, 0.9, 0.35, -0.15], ['#e9d9b0', 0.7, 0.55, 0.8, -0.35, -1.2], ['#7a3b52', 0.75, 0.45, 0.9, 0.42, -1.3]];
    for (const [c, w, h, d, x, z] of bag) k.box(w, h, d, c, x, 2.3, z, { r: [0, x * 0.3, 0], ao: 0.3 });
    k.add(new THREE.TorusGeometry(0.3, 0.02, 6, 20), '#26262c', { p: [0, 2.95, 0.4], r: [0.2, 0.4, 0] });
    for (const z of [0.9, 0, -1]) k.box(1.75, 0.03, 0.05, '#3a2a1c', 0, 2.86, z);
  }
  const m = k.build(MAT.solid);
  return m;
}
