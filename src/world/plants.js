// Végétation partagée par la route et la forêt.
import * as THREE from 'three';
import { Kit, MAT, instances, leafCluster } from './kit.js';

/** Fronde : bande arquée et découpée. */
function frond(len, width, droop, segs, dark, light) {
  const pos = [];
  const nor = [];
  const col = [];
  const a = new THREE.Color(dark);
  const b = new THREE.Color(light);
  const at = (u) => [len * Math.sin(Math.min(1.45, u * 1.25)) * 0.95, len * (0.42 * u - droop * u * u)];
  for (let i = 0; i < segs; i++) {
    const u0 = i / segs;
    const u1 = (i + 1) / segs;
    const [r0, y0] = at(u0);
    const [r1, y1] = at(u1);
    const w = width * Math.sin(Math.PI * Math.min(1, u0 * 0.9 + 0.12)) + 0.012;
    for (const s of [-1, 1]) { // une foliole de chaque côté
      const tip = [r0 + (r1 - r0) * 1.5, y0 - w * 0.28, s * w];
      const tri = s > 0 ? [[r0, y0, 0], tip, [r1, y1, 0]] : [[r0, y0, 0], [r1, y1, 0], tip];
      const c = a.clone().lerp(b, u0);
      for (const p of tri) { pos.push(...p); nor.push(0.25, 0.95, 0.1 * s); col.push(c.r, c.g, c.b); }
    }
  }
  return { pos, nor, col };
}

export function fernGeometry(r, { n = 9, len = 0.9, width = 0.17, droop = 0.42, segs = 7, y = 0, dark = '#23542f', light = '#86b84c' } = {}) {
  const P = [];
  const N = [];
  const C = [];
  for (let i = 0; i < n; i++) {
    const f = frond(len * r.range(0.8, 1.15), width, droop * r.range(0.8, 1.25), segs, dark, light);
    const a = (i / n) * Math.PI * 2 + r.range(-0.2, 0.2);
    const c = Math.cos(a);
    const s = Math.sin(a);
    for (let j = 0; j < f.pos.length; j += 3) {
      P.push(f.pos[j] * c - f.pos[j + 2] * s, y + f.pos[j + 1], f.pos[j] * s + f.pos[j + 2] * c);
      N.push(f.nor[j] * c - f.nor[j + 2] * s, f.nor[j + 1], f.nor[j] * s + f.nor[j + 2] * c);
      C.push(f.col[j], f.col[j + 1], f.col[j + 2]);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3));
  return g;
}

/** Fougère arborescente. */
export function treeFerns(root, spots, r, o = {}) {
  const trunk = new Kit().cyl(0.075, 0.13, 3, '#4a3a2a', 0, 0, 0, { seg: 7, ao: 0.4 });
  for (let i = 0; i < 14; i++) trunk.add(new THREE.ConeGeometry(0.03, 0.14, 4), '#5d4a34', { p: [Math.cos(i * 2.4) * 0.105, 0.4 + i * 0.18, Math.sin(i * 2.4) * 0.105], r: [0.5, i, 0] });
  root.add(instances(trunk.geometry(), MAT.solid, spots, { cast: true }));
  root.add(instances(fernGeometry(r, { n: 13, len: 2.1, width: 0.42, droop: 0.52, segs: 10, y: 2.95, dark: '#1f5030', light: '#8dbf55', ...o }), MAT.leaf, spots, { cast: true }));
}

/** Grands arbres à contreforts : troncs et houppiers instanciés. */
export function bigTrees(root, trees, r, { dark = '#1b4527', light = '#6f9f45', crowns = 4, simple = false, cast = true } = {}) {
  if (!trees.length) return;
  const k = new Kit();
  k.cyl(0.24, 0.42, 9, '#8a7a66', 0, -0.4, 0, { seg: simple ? 6 : 9, ao: 0.35, tint: '#6d6a58' });
  k.cyl(0.13, 0.24, 5, '#77705c', 0, 8.5, 0, { seg: 5 });
  for (let i = 0; i < (simple ? 0 : 5); i++) { // contreforts
    const a = (i / 5) * 6.283 + 0.3;
    const s = new THREE.Shape([new THREE.Vector2(0.2, -0.5), new THREE.Vector2(1.15, -0.5), new THREE.Vector2(0.42, 0.75), new THREE.Vector2(0.26, 1.9)]);
    k.add(new THREE.ExtrudeGeometry(s, { depth: 0.09, bevelEnabled: false }), '#7d705c', { p: [Math.sin(a) * 0.045, 0, Math.cos(a) * -0.045], r: [0, a, 0], ao: 0.4 });
  }
  for (let i = 0; i < (simple ? 2 : 5); i++) { const a = i * 1.35; k.cyl(0.05, 0.11, 3.4, '#77705c', Math.cos(a) * 1.05, 8.2 + i * 0.75, -Math.sin(a) * 1.05, { r: [-Math.sin(a) * 0.85, 0, -Math.cos(a) * 0.85], seg: 4 }); }
  for (let i = 0; i < (simple ? 0 : 7); i++) k.ball(0.12, '#5f7d3c', Math.cos(i * 2.4) * (0.37 - i * 0.006), 0.2 + i * 0.26, Math.sin(i * 2.4) * (0.37 - i * 0.006), { seg: 5, seg2: 3, s: [1, 1.3, 1] });
  root.add(instances(k.geometry(), MAT.solid, trees, { cast, receive: !simple }));
  const list = [];
  for (const t of trees) for (let i = 0; i < crowns; i++) {
    const a = (i / Math.max(1, crowns - 1)) * 6.283 + t.p[0];
    const top = i === crowns - 1;
    const d = (top ? 0 : 1.9) * (t.s[0] ?? 1);
    const sy = t.s[1] ?? 1;
    list.push({ p: [t.p[0] + Math.cos(a) * d, t.p[1] + ((top ? 13.4 : 10.4 + (i % 2) * 1.3)) * sy, t.p[2] + Math.sin(a) * d], ry: r() * 6, s: r.range(0.85, 1.25) * (t.s[0] ?? 1), color: new THREE.Color().setHSL(0.27 + r() * 0.05, 0.25, r.range(0.75, 1)) });
  }
  root.add(instances(leafCluster(r, { count: simple ? 40 : 64, size: simple ? 1.15 : 0.88, rx: 2.5, ry: 1.35, rz: 2.5, dark, light }), MAT.leaf, list, { cast }));
}
