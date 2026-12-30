import * as THREE from 'three';
import { Kit, MAT, instances, leafCluster, rng, roofGeometry } from './kit.js';

const WALLS = ['#d9a066', '#c9825a', '#e4c089', '#b5674a', '#ead7b0', '#cfa98a', '#9fb0a4', '#d8b8a0', '#c46f50', '#e7cfa5'];
const ROOFS = ['#9c4630', '#8a3b2c', '#b0563a', '#7d4433', '#a65a42'];

/** Maison haute des Hautes Terres : brique ou enduit, varangue, toit raide. Façade vers +z. */
export function house(k, r, { w = 5, d = 5, floors = 2, wall = r.pick(WALLS), roof = r.pick(ROOFS), porch = true, door = true } = {}) {
  const h = 2.75;
  const H = floors * h;
  const wood = r.pick(['#5a7d78', '#6b4a35', '#3f6b86', '#7c3f30', '#e8dfca']);
  k.box(w + 0.16, 0.5, d + 0.16, '#8d7660', 0, -0.1, 0);
  k.box(w, H, d, wall, 0, 0.2, 0, { ao: 0.16 });
  k.box(w + 0.1, 0.12, d + 0.1, '#efe3c8', 0, h + 0.1, 0);
  for (const s of [-1, 1]) for (const f of [-1, 1]) k.box(0.32, H, 0.32, '#b06a4c', s * (w / 2 - 0.13), 0.2, f * (d / 2 - 0.13));
  const n = Math.max(2, Math.round(w / 1.9));
  for (let f = 0; f < floors; f++) for (let i = 0; i < n; i++) {
    const x = -w / 2 + (w / n) * (i + 0.5);
    const y = 0.2 + f * h;
    if (f === 0 && i === 0 && door) {
      k.box(1.12, 2.2, 0.12, '#efe3c8', x, y - 0.1, d / 2);
      k.box(0.92, 2.05, 0.1, wood, x, y - 0.1, d / 2 + 0.05, { ao: 0.25 });
      continue;
    }
    k.box(1.02, 1.42, 0.1, '#efe3c8', x, y + 0.75, d / 2 + 0.01);
    k.box(0.8, 1.2, 0.1, '#27323c', x, y + 0.86, d / 2 + 0.04);
    k.box(0.05, 1.2, 0.05, '#efe3c8', x, y + 0.86, d / 2 + 0.09);
    if (r() < 0.75) for (const s of [-1, 1]) k.box(0.42, 1.24, 0.05, wood, x + s * 0.64, y + 0.84, d / 2 + 0.1, { r: [0, s * -0.25, 0] });
  }
  for (const s of [-1, 1]) for (let f = 0; f < floors; f++) k.box(0.1, 1.15, 0.75, '#2c3640', s * (w / 2 + 0.01), 1.1 + f * h, 0);
  if (porch && floors > 1) { // varangue
    const pz = d / 2 + 0.62;
    k.box(w + 0.05, 0.13, 1.35, '#8a5a40', 0, h + 0.12, pz);
    const m = Math.round(w / 1.25);
    for (let i = 0; i <= m; i++) {
      const x = -w / 2 + (w / m) * i;
      k.box(0.13, h * 0.94, 0.13, '#efe3c8', x, h + 0.25, pz + 0.58);
      if (i % 2 === 0) k.box(0.2, h - 0.1, 0.2, '#b06a4c', x, 0.2, pz + 0.55);
    }
    k.box(w, 0.08, 0.09, wood, 0, h + 1.05, pz + 0.58);
    for (let x = -w / 2 + 0.2; x < w / 2; x += 0.26) k.box(0.05, 0.8, 0.05, wood, x, h + 0.25, pz + 0.58);
    k.add(roofGeometry(w + 0.5, 0.5, 1.9), roof, { p: [0, H + 0.12, pz - 0.05], ao: 0.2 });
  }
  const rh = d * 0.62;
  k.add(roofGeometry(w + 0.7, rh, d + 0.8), roof, { p: [0, H + 0.2, 0], ao: 0.25 });
  for (let i = 1; i < 6; i++) for (const s of [-1, 1]) {
    const t = i / 6;
    k.box(w + 0.74, 0.035, 0.05, '#6e3226', 0, H + 0.2 + rh * t, s * ((d + 0.8) / 2) * (1 - t) + s * 0.02);
  }
  k.box(0.42, 1.5, 0.42, '#a8644a', w * 0.28, H + rh * 0.45, -d * 0.12);
  return H + rh;
}

/** Collines de Tana couvertes de maisons, avec le palais au sommet. */
export function cityBackdrop(root, { seed = 3, from = 60, to = 330, lights = 0, arc = [0, Math.PI * 2], base = -14 } = {}) {
  const r = rng(seed);
  const hill = (x, z) => {
    const d = Math.hypot(x, z);
    const a = Math.atan2(z, x);
    const rise = Math.min(1, Math.max(0, (d - from) / 110));
    const crest = Math.exp(-(((x - 120) / 70) ** 2) - ((z + 210) / 60) ** 2) * 52;
    return base + rise * (15 + Math.sin(a * 3 + 1) * 9 + Math.sin(a * 7.3) * 5 + Math.sin(d * 0.045 + a * 4) * 7) + crest;
  };
  const geo = new THREE.PlaneGeometry(900, 900, 90, 90).rotateX(-Math.PI / 2);
  const p = geo.attributes.position;
  const col = new Float32Array(p.count * 3);
  const c = new THREE.Color();
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i);
    const z = p.getZ(i);
    p.setY(i, Math.hypot(x, z) < from * 0.8 ? base - 3 : hill(x, z) - 0.6);
    c.set(Math.sin(x * 0.05) + Math.cos(z * 0.043) > 0.3 ? '#7d8a4e' : '#a87850').offsetHSL(0, 0, (r() - 0.5) * 0.05).toArray(col, i * 3);
  }
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  geo.computeVertexNormals();
  root.add(new THREE.Mesh(geo, MAT.solid));

  const k = new Kit();
  k.box(1, 1.5, 1, '#fff', 0, 0, 0, { ao: 0.2 });
  for (const x of [-0.27, 0.27]) for (const y of [0.25, 0.9]) k.box(0.2, 0.32, 0.04, '#54534f', x, y, 0.5);
  const wallGeo = k.geometry();
  const roofGeo = new Kit().add(roofGeometry(1.14, 0.72, 1.2), '#fff', { p: [0, 1.5, 0] }).geometry();
  const walls = [];
  const roofs = [];
  const lamps = [];
  for (let i = 0; i < 1500; i++) {
    const a = r.range(...arc);
    const d = from + 12 + r() ** 0.8 * (to - from);
    const x = Math.cos(a) * d;
    const z = Math.sin(a) * d;
    const y = hill(x, z);
    const s = r.range(4.2, 7.5);
    const ry = r.pick([0, 0.3, -0.35, 1.5, 1.2]) + Math.atan2(-x, -z);
    const tall = r.range(0.8, 1.35);
    walls.push({ p: [x, y - 1.2, z], ry, s: [s, s * tall, s * 0.9], color: new THREE.Color(r.pick(WALLS)) });
    roofs.push({ p: [x, y - 1.2, z], ry, s: [s, s * tall, s * 0.9], color: new THREE.Color(r.pick(ROOFS)) });
    if (r() < 0.6) lamps.push(x * 0.985, y + s * r.range(0.3, 0.8), z * 0.985);
  }
  root.add(instances(wallGeo, MAT.solid, walls), instances(roofGeo, MAT.solid, roofs));
  const trees = [];
  for (let i = 0; i < 260; i++) {
    const a = r.range(...arc);
    const d = from + r() * (to - from);
    const x = Math.cos(a) * d;
    const z = Math.sin(a) * d;
    trees.push({ p: [x, hill(x, z) + 1.6, z], ry: r() * 6, s: r.range(1.6, 3.4), color: new THREE.Color(r() < 0.08 ? '#c79cff' : '#fff') });
  }
  root.add(instances(leafCluster(r, { count: 46, size: 0.8, dark: '#2f5232', light: '#8aa858' }), MAT.leaf, trees));

  // silhouette du palais de Manjakamiadana, sur la plus haute colline
  k.at(120, hill(120, -210) - 1, -210, -0.5, 1.7);
  k.box(16, 11, 12, '#b9aa90', 0, 0, 0, { ao: 0.2 });
  for (const x of [-8, 8]) for (const z of [-6, 6]) k.box(3.4, 14, 3.4, '#c8baa0', x, 0, z).add(new THREE.ConeGeometry(2.7, 3, 4), '#6f5a50', { p: [x, 15.4, z], r: [0, Math.PI / 4, 0] });
  for (const x of [-4.5, -1.5, 1.5, 4.5]) for (const y of [1.2, 5]) k.box(1.5, 3, 0.4, '#5b5148', x, y, 6);
  k.add(roofGeometry(16, 8, 12), '#5f4a44', { p: [0, 11, 0] });
  root.add(k.build(MAT.solid, { cast: false, receive: false }));

  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(lamps, 3));
  const m = new THREE.PointsMaterial({ color: '#ffcf7a', size: 2.6, map: dot(), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false });
  const pts = new THREE.Points(g, m);
  const total = lamps.length / 3;
  g.setDrawRange(0, Math.round(total * lights));
  root.add(pts);
  return { hill, setLights: (v) => g.setDrawRange(0, Math.round(total * v)) };
}

let _dot;
export function dot() {
  if (_dot) return _dot;
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const x = c.getContext('2d');
  const g = x.createRadialGradient(32, 32, 0, 32, 32, 32);
  g.addColorStop(0, 'rgba(255,255,255,1)');
  g.addColorStop(0.35, 'rgba(255,255,255,.55)');
  g.addColorStop(1, 'rgba(255,255,255,0)');
  x.fillStyle = g;
  x.fillRect(0, 0, 64, 64);
  _dot = new THREE.CanvasTexture(c);
  _dot.dispose = () => {}; // partagé par toutes les scènes
  return _dot;
}

/** Fumées de cuisine qui montent des toits. */
export function smoke(root, spots) {
  const n = 9;
  const pos = new Float32Array(spots.length * n * 3);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const pts = new THREE.Points(g, new THREE.PointsMaterial({ color: '#efe6dc', size: 2.4, map: dot(), transparent: true, opacity: 0.16, depthWrite: false }));
  pts.frustumCulled = false;
  root.add(pts);
  return (t) => {
    spots.forEach(([x, y, z], s) => {
      for (let i = 0; i < n; i++) {
        const k = (i / n + t * 0.05 + s * 0.37) % 1;
        pos.set([x + k * k * 3.2 + Math.sin(t * 0.6 + i) * 0.15 * k, y + k * 7, z + Math.sin(i * 2 + t * 0.4) * 0.4 * k], (s * n + i) * 3);
      }
    });
    g.attributes.position.needsUpdate = true;
  };
}
