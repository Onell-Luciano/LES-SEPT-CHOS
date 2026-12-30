import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { MATTER, Surface, leafDepth, wind } from './surface.js';

/** Hasard reproductible : le monde est le même à chaque partie. */
export function rng(seed) {
  let s = seed >>> 0;
  const next = () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  next.range = (a, b) => a + next() * (b - a);
  next.pick = (list) => list[Math.floor(next() * list.length)];
  return next;
}

export { wind };
export const MAT = {
  solid: new Surface(),
  inside: new Surface({ wetness: false }),
  two: new Surface({ side: THREE.DoubleSide }), // tissus, tôles fines : les deux faces
  sheer: new Surface({ side: THREE.DoubleSide, through: 0.7 }), // toile, voile, papier : la lumière passe
  glow: new THREE.MeshBasicMaterial({ vertexColors: true }),
  leaf: new Surface({ leaf: true, side: THREE.DoubleSide }),
};

const _m = new THREE.Matrix4();
const _q = new THREE.Quaternion();
const _e = new THREE.Euler();
const _p = new THREE.Vector3();
const _s = new THREE.Vector3();

/** Boîte aux arêtes adoucies : 44 triangles, et la lumière accroche les bords. */
export function softBox(w, h, d, b = 0.012) {
  b = Math.min(b, w * 0.45, h * 0.45, d * 0.45);
  const H = [w / 2, h / 2, d / 2];
  const I = H.map((v) => v - b);
  const pos = [];
  const nor = [];
  // sommet de la face `ax` (signe s) pour le coin (sx, sy, sz)
  const vert = (ax, c) => { const p = [0, 1, 2].map((i) => c[i] * (i === ax ? H[i] : I[i])); const n = [0, 0, 0]; n[ax] = c[ax]; return [p, n]; };
  const tri = (a, e, f) => {
    const [u, v] = [0, 1].map((k) => [0, 1, 2].map((i) => (k ? f : e)[0][i] - a[0][i]));
    const c = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
    const m = [0, 1, 2].reduce((t, i) => t + c[i] * (a[1][i] + e[1][i] + f[1][i]), 0);
    for (const q of m < 0 ? [a, f, e] : [a, e, f]) { pos.push(...q[0]); nor.push(...q[1]); }
  };
  const quad = (a, e, f, g) => { tri(a, e, f); tri(a, f, g); };
  for (let ax = 0; ax < 3; ax++) {
    const [u, v] = [(ax + 1) % 3, (ax + 2) % 3];
    const at = (s, p, q) => { const c = [0, 0, 0]; c[ax] = s; c[u] = p; c[v] = q; return c; };
    for (const s of [-1, 1]) {
      quad(...[[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([p, q]) => vert(ax, at(s, p, q))));
      for (const p of [-1, 1]) quad(vert(ax, at(s, p, -1)), vert(ax, at(s, p, 1)), vert(u, at(s, p, 1)), vert(u, at(s, p, -1))); // arêtes
    }
  }
  for (const x of [-1, 1]) for (const y of [-1, 1]) for (const z of [-1, 1]) tri(vert(0, [x, y, z]), vert(1, [x, y, z]), vert(2, [x, y, z]));
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  return g;
}

/**
 * Donne une matière à une géométrie : aSurf (poli, métal, relief) et aGrain (coordonnées du grain, étirées dans la longueur de la pièce).
 * `m` : nom dans MATTER, ou liste de valeurs ; `off` décale le grain pour que deux planches ne se ressemblent pas.
 */
export function dressed(g, m = 'plain', off = 0) {
  const [gloss, metal, bump, size, long] = typeof m === 'string' ? MATTER[m] : m;
  const pos = g.attributes.position;
  g.computeBoundingBox();
  const d = g.boundingBox.getSize(new THREE.Vector3()).toArray();
  const axis = d.indexOf(Math.max(...d));
  const f = [0, 1, 2].map((i) => (i === axis ? size / long : size));
  const surf = new Uint8Array(pos.count * 4);
  const grain = new Float32Array(pos.count * 3);
  const o = [off * 3.71 % 8, off * 5.13 % 8, off * 2.39 % 8];
  for (let i = 0; i < pos.count; i++) {
    surf[i * 4] = gloss * 255; surf[i * 4 + 1] = metal * 255; surf[i * 4 + 2] = bump * 255;
    grain[i * 3] = pos.getX(i) * f[0] + o[0]; grain[i * 3 + 1] = pos.getY(i) * f[1] + o[1]; grain[i * 3 + 2] = pos.getZ(i) * f[2] + o[2];
  }
  g.setAttribute('aSurf', new THREE.BufferAttribute(surf, 4, true));
  g.setAttribute('aGrain', new THREE.BufferAttribute(grain, 3));
  return g;
}

/** Accumule des formes colorées et les fusionne en un seul maillage. */
export class Kit {
  /** `m` : matière par défaut ; `soft` : arêtes adoucies, en mètres (0 : vives) ; `vary` : écart de teinte d'une pièce à l'autre. */
  constructor({ m = 'plain', soft = 0, vary = 0 } = {}) { Object.assign(this, { m, soft, vary, parts: [], n: 0, base: new THREE.Matrix4() }); }

  /** Repère courant : les ajouts suivants s'y expriment. */
  at(x = 0, y = 0, z = 0, ry = 0, s = 1) {
    this.base.compose(_p.set(x, y, z), _q.setFromEuler(_e.set(0, ry, 0)), _s.setScalar(s));
    return this;
  }

  /** Matière des pièces suivantes. */
  of(m, soft = this.soft) { this.m = m; this.soft = soft; return this; }

  /**
   * p, r, s : pose ; ao : assombrit le bas ; tint : couleur du haut ; m : matière ; vary : écart de teinte ;
   * paint(couleur, x, y, z, nx, ny, nz) : retouche chaque sommet, dans le repère de la pièce ; color null : garde les couleurs de la géométrie.
   */
  add(geo, color, { p = [0, 0, 0], r = [0, 0, 0], s = 1, ao = 0, tint, m = this.m, vary = this.vary, paint } = {}) {
    const g = geo.index ? geo.toNonIndexed() : geo.clone();
    const own = color === null ? g.attributes.color : null;
    const kept = m === null; // la géométrie porte déjà sa matière
    for (const k of Object.keys(g.attributes)) if (!['position', 'normal'].includes(k) && !(kept && ['aSurf', 'aGrain'].includes(k))) g.deleteAttribute(k);
    if (g.morphAttributes) g.morphAttributes = {};
    g.computeBoundingBox();
    const { min, max } = g.boundingBox;
    const c = own ? null : new THREE.Color(color);
    const c2 = tint ? new THREE.Color(tint) : null;
    const pos = g.attributes.position;
    const nor = g.attributes.normal;
    const col = new Float32Array(pos.count * 3);
    const tmp = new THREE.Color();
    const n = ++this.n;
    const v = vary ? 1 + (((Math.sin(n * 91.7) * 4375.85) % 1 + 1) % 1 - 0.5) * 2 * vary : 1;
    for (let i = 0; i < pos.count; i++) {
      const k = max.y > min.y ? (pos.getY(i) - min.y) / (max.y - min.y) : 1;
      if (own) tmp.fromBufferAttribute(own, i); else tmp.copy(c);
      if (c2) tmp.lerp(c2, k);
      if (ao) tmp.multiplyScalar(1 - ao * (1 - k));
      if (paint) paint(tmp, pos.getX(i), pos.getY(i), pos.getZ(i), nor.getX(i), nor.getY(i), nor.getZ(i));
      if (v !== 1) tmp.multiplyScalar(v);
      tmp.toArray(col, i * 3);
    }
    g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    _s.set(...(Array.isArray(s) ? s : [s, s, s]));
    if (!kept) { // le grain se mesure à la taille réelle de la pièce
      if (_s.x !== 1 || _s.y !== 1 || _s.z !== 1) { const q = new THREE.BufferGeometry(); q.setAttribute('position', pos.clone().applyMatrix4(_m.makeScale(_s.x, _s.y, _s.z))); dressed(q, m, n); g.setAttribute('aSurf', q.attributes.aSurf); g.setAttribute('aGrain', q.attributes.aGrain); } else dressed(g, m, n);
    }
    _m.compose(_p.set(...p), _q.setFromEuler(_e.set(...r)), _s);
    g.applyMatrix4(_m).applyMatrix4(this.base);
    this.parts.push(g);
    return this;
  }

  box(w, h, d, color, x = 0, y = 0, z = 0, o = {}) { const b = o.soft ?? this.soft; return this.add(b ? softBox(w, h, d, b) : new THREE.BoxGeometry(w, h, d), color, { p: [x, y + h / 2, z], ...o }); }
  cyl(r1, r2, h, color, x = 0, y = 0, z = 0, o = {}) { return this.add(new THREE.CylinderGeometry(r1, r2, h, o.seg ?? 10), color, { p: [x, y + h / 2, z], ...o }); }
  ball(r, color, x = 0, y = 0, z = 0, o = {}) { return this.add(new THREE.SphereGeometry(r, o.seg ?? 14, o.seg2 ?? 10), color, { p: [x, y, z], ...o }); }

  geometry() {
    for (const q of this.parts) if (!q.attributes.aSurf) dressed(q, this.m); // pièces glissées à la main
    const g = mergeGeometries(this.parts);
    this.parts.forEach((q) => q.dispose());
    this.parts = [];
    return g;
  }

  build(mat = MAT.solid, { cast = true, receive = true } = {}) {
    const m = new THREE.Mesh(this.geometry(), mat);
    m.castShadow = cast;
    m.receiveShadow = receive;
    if (mat.craft?.leaf) m.customDepthMaterial = leafDepth;
    return m;
  }
}

/** Toit à deux pans, faîtage selon x. */
export function roofGeometry(w, h, d) {
  const x = w / 2;
  const z = d / 2;
  const v = [
    [-x, 0, z], [x, 0, z], [x, h, 0], [-x, 0, z], [x, h, 0], [-x, h, 0],
    [x, 0, -z], [-x, 0, -z], [-x, h, 0], [x, 0, -z], [-x, h, 0], [x, h, 0],
    [x, 0, z], [x, 0, -z], [x, h, 0], [-x, 0, -z], [-x, 0, z], [-x, h, 0],
  ].flat();
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3));
  g.computeVertexNormals();
  return g;
}

/** Touffe de feuilles sur une ellipsoïde : feuilles pliées sur leur nervure, cœur sombre, éclairage de volume. */
export function leafCluster(random, { count = 90, size = 0.5, rx = 1.6, ry = 1.1, rz = 1.6, dark = '#1f4a2c', light = '#7fae4a', slim = 0.36, pair = 2 } = {}) {
  const pos = [];
  const nor = [];
  const col = [];
  const a = new THREE.Color(dark);
  const b = new THREE.Color(light);
  const c = new THREE.Color();
  const [n, u, w, o, q, e] = Array.from({ length: 6 }, () => new THREE.Vector3());
  for (let i = 0; i < count; i++) {
    n.set(random() * 2 - 1, random() * 2 - 0.75, random() * 2 - 1).normalize();
    const k = 0.5 + Math.sqrt(random()) * 0.54;
    o.set(n.x * rx * k, n.y * ry * k, n.z * rz * k);
    const deep = smooth(0.5, 1, k);
    for (let j = 0; j < pair; j++) {
      // la feuille part vers l'extérieur et retombe un peu
      w.set(random() - 0.5, random() - 0.62, random() - 0.5).multiplyScalar(1.7).add(n).normalize();
      u.set(random() - 0.5, random() - 0.5, random() - 0.5).cross(w).normalize();
      e.crossVectors(u, w); if (e.dot(n) < 0) { e.negate(); u.negate(); }
      const s = size * (0.6 + random() * 0.75);
      const g = slim * s * (0.8 + random() * 0.5);
      const at = (x, y, z) => q.copy(o).addScaledVector(w, y * s).addScaledVector(u, x * g).addScaledVector(e, z * s);
      c.lerpColors(a, b, Math.min(1, Math.max(0, n.y * 0.42 + 0.42 + (random() - 0.5) * 0.45))).multiplyScalar(0.5 + 0.5 * deep);
      for (const side of [-1, 1]) {
        const tri = side < 0 ? [[0, -0.35, 0], [0, 1.05, -0.16], [-1, 0.3, 0.13]] : [[0, -0.35, 0], [1, 0.3, 0.13], [0, 1.05, -0.16]];
        const nx = new THREE.Vector3().copy(n).multiplyScalar(0.8).addScaledVector(e, 0.5).addScaledVector(u, -side * 0.22).normalize();
        for (const t of tri) { at(...t); pos.push(q.x, q.y, q.z); nor.push(nx.x, nx.y, nx.z); const v = side < 0 ? 0.93 : 1.05; col.push(c.r * v, c.g * v, c.b * v); }
      }
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  return dressed(g, 'leaf');
}

/** Instances posées à partir d'une liste { p, ry, s, tilt, color }. */
export function instances(geo, mat, list, { cast = false, receive = false } = {}) {
  const m = new THREE.InstancedMesh(geo, mat, list.length);
  list.forEach((it, i) => {
    _s.set(...(Array.isArray(it.s) ? it.s : [it.s ?? 1, it.s ?? 1, it.s ?? 1]));
    _m.compose(_p.set(...it.p), _q.setFromEuler(_e.set(it.tilt?.[0] ?? 0, it.ry ?? 0, it.tilt?.[1] ?? 0)), _s);
    m.setMatrixAt(i, _m);
    if (it.color) m.setColorAt(i, it.color);
  });
  m.castShadow = cast;
  m.receiveShadow = receive;
  if (mat.craft?.leaf) m.customDepthMaterial = leafDepth;
  m.computeBoundingSphere();
  return m;
}

export function smooth(a, b, x) {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
}

/** Bruit doux 2D, suffisant pour des reliefs. */
export function relief(x, z) {
  return Math.sin(x * 0.071 + 1.3) * Math.cos(z * 0.063 + 0.4) * 0.6
    + Math.sin(x * 0.17 + z * 0.13) * 0.26 + Math.sin(x * 0.41 - z * 0.33 + 2) * 0.09;
}

export function disposeTree(root) {
  root.traverse((o) => {
    o.geometry?.dispose();
    if (o.isInstancedMesh) o.dispose();
    const own = [].concat(o.material ?? []).filter((m) => !Object.values(MAT).includes(m));
    own.forEach((m) => { m.map?.dispose(); m.dispose(); });
    if (o.isLight) o.shadow?.dispose?.();
  });
  root.removeFromParent();
}
