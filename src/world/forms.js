// Formes de la nature : branches, écorces, rochers, limbes. Tout ce qui ne doit jamais ressembler à un cylindre.
import * as THREE from 'three';
import { mergeVertices, toCreasedNormals } from 'three/addons/utils/BufferGeometryUtils.js';
import { rng, smooth } from './kit.js';

const V3 = (a) => (a.isVector3 ? a : new THREE.Vector3(...a));

/** Bruit 3D lisse et déterministe, entre -1 et 1. */
export function fuzz(x, y, z, seed = 0) {
  const h = (i, j, k) => { const s = Math.sin(i * 127.1 + j * 311.7 + k * 74.7 + seed * 53.3) * 43758.5453; return s - Math.floor(s); };
  const [i, j, k] = [Math.floor(x), Math.floor(y), Math.floor(z)];
  const f = (t) => t * t * (3 - 2 * t);
  const [u, v, w] = [f(x - i), f(y - j), f(z - k)];
  const m = (a, b, t) => a + (b - a) * t;
  return m(m(m(h(i, j, k), h(i + 1, j, k), u), m(h(i, j + 1, k), h(i + 1, j + 1, k), u), v), m(m(h(i, j, k + 1), h(i + 1, j, k + 1), u), m(h(i, j + 1, k + 1), h(i + 1, j + 1, k + 1), u), v), w) * 2 - 1;
}
/** Bruit à plusieurs échelles. */
export const fbm = (x, y, z, seed = 0, oct = 3) => { let s = 0; let a = 0.55; for (let i = 0; i < oct; i++) { s += a * fuzz(x, y, z, seed + i); x *= 2.03; y *= 2.03; z *= 2.03; a *= 0.5; } return s; };

/**
 * Tronc, branche, racine, liane : un tube qui suit `points` avec les rayons `radii` (interpolés).
 *   seg : côtés ; rings : anneaux ; gnarl : bosses (part du rayon) ; ridge, ridges : cannelures ; flare : évasement du collet, avec `roots` lobes ;
 *   tip : ferme la pointe.
 */
export function limb(points, radii, { seg = 9, rings = Math.max(4, points.length * 3), gnarl = 0.12, ridge = 0, ridges = 7, flare = 0, roots = 5, seed = 1, tip = true } = {}) {
  const curve = new THREE.CatmullRomCurve3(points.map(V3));
  const pos = [];
  const idx = [];
  const at = (t) => { const f = t * (radii.length - 1); const i = Math.min(radii.length - 2, Math.floor(f)); return radii.length < 2 ? radii[0] : radii[i] + (radii[i + 1] - radii[i]) * (f - i); };
  let N = new THREE.Vector3();
  const B = new THREE.Vector3();
  const len = curve.getLength();
  for (let i = 0; i <= rings; i++) {
    const t = i / rings;
    const c = curve.getPoint(t);
    const T = curve.getTangent(t);
    if (!i) N.set(1, 0, 0).addScaledVector(T, -T.x).normalize(); // repère transporté : pas de torsion brusque
    if (Math.abs(T.x) > 0.95 && !i) N.set(0, 0, 1).addScaledVector(T, -T.z).normalize();
    N = N.clone().addScaledVector(T, -N.dot(T)).normalize();
    B.crossVectors(T, N);
    const R = at(t);
    for (let j = 0; j < seg; j++) {
      const a = (j / seg) * Math.PI * 2;
      const [x, z] = [Math.cos(a), Math.sin(a)];
      let r = R * (1 + gnarl * fbm(x * 1.4 + c.x * 0.7, (t * len) / Math.max(0.2, radii[0] * 4), z * 1.4 + c.z * 0.7, seed, 2) * 1.6 + ridge * Math.cos(a * ridges + fuzz(t * 6, 0, 0, seed) * 1.5));
      if (flare) { const q = (1 - smooth(0, 0.22, t)) ** 1.6; r *= 1 + flare * q * (0.45 + 0.75 * Math.max(0, Math.cos(a * roots + seed)) ** 1.5); }
      pos.push(c.x + (N.x * x + B.x * z) * r, c.y + (N.y * x + B.y * z) * r, c.z + (N.z * x + B.z * z) * r);
    }
  }
  for (let i = 0; i < rings; i++) for (let j = 0; j < seg; j++) { const [a, b, c, d] = [i * seg + j, i * seg + ((j + 1) % seg), (i + 1) * seg + j, (i + 1) * seg + ((j + 1) % seg)]; idx.push(a, c, b, b, c, d); }
  if (tip) { const e = curve.getPoint(1).addScaledVector(curve.getTangent(1), at(1) * 0.7); pos.push(e.x, e.y, e.z); const k = pos.length / 3 - 1; for (let j = 0; j < seg; j++) idx.push(rings * seg + j, k, rings * seg + ((j + 1) % seg)); }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

/**
 * Rocher : une masse cassée par des plans, puis usée. Assis sur y = 0 (la base descend jusqu'à -sink).
 *   s : demi-dimensions ; cuts : cassures ; wear : bosses ; crease : angle au-delà duquel l'arête reste vive.
 */
export function rock(seed, { s = [1, 0.7, 0.9], detail = 3, cuts = 7, wear = 0.16, strata = 0, sink = 0.25, crease = 0.6 } = {}) {
  const r = rng(seed * 977 + 13);
  let g = new THREE.IcosahedronGeometry(1, detail);
  g.deleteAttribute('normal'); g.deleteAttribute('uv');
  g = mergeVertices(g, 1e-4);
  const planes = Array.from({ length: cuts }, () => [new THREE.Vector3(r() - 0.5, (r() - 0.35) * 0.9, r() - 0.5).normalize(), r.range(0.55, 0.88)]);
  const p = g.attributes.position;
  const v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i);
    v.multiplyScalar(1 + wear * 1.4 * fbm(v.x * 1.3, v.y * 1.3, v.z * 1.3, seed, 3));
    for (const [n, d] of planes) { const k = v.dot(n) - d; if (k > 0) v.addScaledVector(n, -k * 0.94); }
    if (strata) { const y = v.y * 5 + fuzz(v.x, 0, v.z, seed) * 0.6; const e = (y - Math.floor(y)); const k = 1 - strata * smooth(0.55, 0.95, e) * (1 - smooth(0.95, 1, e)); v.x *= k; v.z *= k; }
    v.addScaledVector(v.clone().normalize(), wear * 0.22 * fuzz(v.x * 6, v.y * 6, v.z * 6, seed + 9));
    v.set(v.x * s[0], v.y * s[1], v.z * s[2]);
    v.y = Math.max(-sink, v.y + s[1] * 0.42);
    p.setXYZ(i, v.x, v.y, v.z);
  }
  return toCreasedNormals(g, crease);
}

/** Limbe : une feuille longue, pliée sur sa nervure, arquée. Base à l'origine, pousse vers +x, s'arque vers le bas. */
export function blade({ len = 1, wide = 0.12, segs = 5, fold = 0.25, arch = 0.5, rise = 0.6, notch = 0, twist = 0, dark = '#2f6a36', light = '#8fbd52', shape = (u) => Math.sin(Math.PI * Math.min(1, u * 0.86 + 0.12)) ** 0.8 } = {}) {
  const [a, b, c] = [new THREE.Color(dark), new THREE.Color(light), new THREE.Color()];
  const pos = [];
  const col = [];
  let [x, y, ang] = [0, 0, rise];
  const rows = [];
  for (let i = 0; i <= segs; i++) {
    const u = i / segs;
    const w = wide * (i === segs ? 0.02 : shape(u)) * (notch && i % 2 ? 1 - notch : 1);
    const t = twist * u;
    const [nx, ny] = [-Math.sin(ang), Math.cos(ang)];
    const row = [-1, 0, 1].map((k) => { const lift = Math.abs(k) * fold * w + k * w * Math.sin(t); return [x + nx * lift, y + ny * lift, k * w * Math.cos(t)]; });
    rows.push([row, c.copy(a).lerp(b, 0.15 + 0.85 * u).toArray()]);
    x += Math.cos(ang) * (len / segs); y += Math.sin(ang) * (len / segs);
    ang -= (arch * 2 * (0.35 + u)) / segs * 1.4;
  }
  for (let i = 0; i < segs; i++) for (const k of [0, 1]) {
    const [[p, cp], [q, cq]] = [rows[i], rows[i + 1]];
    for (const [v, k2] of [[p[k], cp], [p[k + 1], cp], [q[k + 1], cq], [p[k], cp], [q[k + 1], cq], [q[k], cq]]) { pos.push(...v); const s = k ? 1.04 : 0.92; col.push(k2[0] * s, k2[1] * s, k2[2] * s); }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  const m = mergeVertices(new THREE.BufferGeometry().setAttribute('position', g.attributes.position), 1e-5); // normales lissées le long du limbe
  m.computeVertexNormals();
  const nor = new Float32Array(pos.length);
  for (let i = 0; i < m.index.count; i++) { const j = m.index.getX(i); nor[i * 3] = m.attributes.normal.getX(j); nor[i * 3 + 1] = m.attributes.normal.getY(j); nor[i * 3 + 2] = m.attributes.normal.getZ(j); }
  g.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
  return g;
}
