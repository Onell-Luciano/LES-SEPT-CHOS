import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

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

export const wind = { uTime: { value: 0 }, uWind: { value: 0.35 } };
export const MAT = {
  solid: new THREE.MeshLambertMaterial({ vertexColors: true }),
  inside: new THREE.MeshLambertMaterial({ vertexColors: true }),
  glow: new THREE.MeshBasicMaterial({ vertexColors: true }),
  leaf: new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }),
};
MAT.leaf.onBeforeCompile = (sh) => {
  Object.assign(sh.uniforms, wind);
  sh.vertexShader = sh.vertexShader
    .replace('#include <common>', '#include <common>\nuniform float uTime,uWind;')
    .replace('#include <begin_vertex>', `#include <begin_vertex>
      vec3 wp=(modelMatrix*vec4(position,1.)).xyz;
      #ifdef USE_INSTANCING
        wp=(modelMatrix*instanceMatrix*vec4(position,1.)).xyz;
      #endif
      float sway=clamp(position.y*.16,0.,1.2)*uWind;
      transformed.x+=(sin(uTime*1.7+wp.x*.35+wp.z*.27)+.4*sin(uTime*4.1+wp.y*1.9+wp.x))*sway*.32;
      transformed.z+=cos(uTime*1.4+wp.z*.4)*sway*.22;`)
    // le feuillage garde la lumière du ciel des deux côtés
    .replace('#include <beginnormal_vertex>', 'vec3 objectNormal=vec3(normal);');
  sh.fragmentShader = sh.fragmentShader.replace('#include <normal_fragment_begin>', 'vec3 normal=normalize(vNormal); vec3 nonPerturbedNormal=normal;');
};

const _m = new THREE.Matrix4();
const _q = new THREE.Quaternion();
const _e = new THREE.Euler();
const _p = new THREE.Vector3();
const _s = new THREE.Vector3();

/** Accumule des formes colorées et les fusionne en un seul maillage. */
export class Kit {
  constructor() { this.parts = []; this.base = new THREE.Matrix4(); }

  /** Repère courant : les ajouts suivants s'y expriment. */
  at(x = 0, y = 0, z = 0, ry = 0, s = 1) {
    this.base.compose(_p.set(x, y, z), _q.setFromEuler(_e.set(0, ry, 0)), _s.setScalar(s));
    return this;
  }

  add(geo, color, { p = [0, 0, 0], r = [0, 0, 0], s = 1, ao = 0, tint } = {}) {
    let g = geo.index ? geo.toNonIndexed() : geo.clone();
    for (const k of Object.keys(g.attributes)) if (k !== 'position' && k !== 'normal') g.deleteAttribute(k);
    g.computeBoundingBox();
    const { min, max } = g.boundingBox;
    const c = new THREE.Color(color);
    const c2 = tint ? new THREE.Color(tint) : null;
    const pos = g.attributes.position;
    const col = new Float32Array(pos.count * 3);
    const tmp = new THREE.Color();
    for (let i = 0; i < pos.count; i++) {
      const k = max.y > min.y ? (pos.getY(i) - min.y) / (max.y - min.y) : 1;
      tmp.copy(c);
      if (c2) tmp.lerp(c2, k);
      if (ao) tmp.multiplyScalar(1 - ao * (1 - k));
      tmp.toArray(col, i * 3);
    }
    g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    _s.set(...(Array.isArray(s) ? s : [s, s, s]));
    _m.compose(_p.set(...p), _q.setFromEuler(_e.set(...r)), _s);
    g.applyMatrix4(_m).applyMatrix4(this.base);
    this.parts.push(g);
    return this;
  }

  box(w, h, d, color, x = 0, y = 0, z = 0, o = {}) { return this.add(new THREE.BoxGeometry(w, h, d), color, { p: [x, y + h / 2, z], ...o }); }
  cyl(r1, r2, h, color, x = 0, y = 0, z = 0, o = {}) { return this.add(new THREE.CylinderGeometry(r1, r2, h, o.seg ?? 10), color, { p: [x, y + h / 2, z], ...o }); }
  ball(r, color, x = 0, y = 0, z = 0, o = {}) { return this.add(new THREE.SphereGeometry(r, o.seg ?? 14, o.seg2 ?? 10), color, { p: [x, y, z], ...o }); }

  geometry() {
    const g = mergeGeometries(this.parts);
    this.parts = [];
    return g;
  }

  build(mat = MAT.solid, { cast = true, receive = true } = {}) {
    const m = new THREE.Mesh(this.geometry(), mat);
    m.castShadow = cast;
    m.receiveShadow = receive;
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

/** Touffe de feuilles sur une ellipsoïde : silhouette douce, éclairage de volume. */
export function leafCluster(random, { count = 90, size = 0.5, rx = 1.6, ry = 1.1, rz = 1.6, dark = '#1f4a2c', light = '#7fae4a' } = {}) {
  const pos = [];
  const nor = [];
  const col = [];
  const a = new THREE.Color(dark);
  const b = new THREE.Color(light);
  const c = new THREE.Color();
  const n = new THREE.Vector3();
  const u = new THREE.Vector3();
  const w = new THREE.Vector3();
  const o = new THREE.Vector3();
  for (let i = 0; i < count; i++) {
    n.set(random() * 2 - 1, random() * 2 - 0.75, random() * 2 - 1).normalize();
    const k = 0.72 + random() * 0.3;
    o.set(n.x * rx * k, n.y * ry * k, n.z * rz * k);
    u.set(random() - 0.5, random() - 0.5, random() - 0.5).cross(n).normalize();
    w.crossVectors(n, u).addScaledVector(n, (random() - 0.5) * 0.9).normalize();
    const s = size * (0.65 + random() * 0.7);
    const quad = [[0, -1], [0.55, 0], [0, 1], [0, -1], [0, 1], [-0.55, 0]];
    c.lerpColors(a, b, Math.min(1, Math.max(0, n.y * 0.5 + 0.5 + (random() - 0.5) * 0.35)));
    for (const [x, y] of quad) {
      pos.push(o.x + u.x * x * s + w.x * y * s, o.y + u.y * x * s + w.y * y * s, o.z + u.z * x * s + w.z * y * s);
      nor.push(n.x, n.y, n.z);
      col.push(c.r, c.g, c.b);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  return g;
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
