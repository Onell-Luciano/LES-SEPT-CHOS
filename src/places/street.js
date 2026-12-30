// La rue : le quotidien de Tana, puis sept secondes qui n'auraient pas dû exister.
import * as THREE from 'three';
import { Kit, MAT, instances, rng, leafCluster, wind } from '../world/kit.js';
import { cityBackdrop, house, smoke, dot } from '../world/city.js';
import { Human } from '../world/human.js';
import { taxi, minibus } from '../world/vehicles.js';
import { jacaranda } from './viewpoint.js';
import { waveMark } from '../ui.js';
import { V } from '../game.js';

const PROFILE = [[12, 0], [2, 0], [-10, -0.7], [-18, -3.7], [-37, -5], [-42, -6.7], [-90, -7]];
export function slope(z) {
  for (let i = 1; i < PROFILE.length; i++) {
    const [a, ya] = PROFILE[i - 1];
    const [b, yb] = PROFILE[i];
    if (z >= b) return ya + ((a - Math.min(a, z)) / (a - b)) * (yb - ya);
  }
  return -7;
}
const mid = (z) => (z > -44 ? 1.5 * Math.sin(z * 0.075) : 1.5 * Math.sin(-44 * 0.075));
const half = (z) => (z > -42 ? 3.1 : Math.min(9.5, 3.1 + (-42 - z) * 2.4));
const ground = (x, z) => slope(z);

function build(G) {
  const root = new THREE.Group();
  const r = rng(12);
  G.sky.set('morning');
  cityBackdrop(root, { seed: 17, from: 62, to: 330, base: -26 });

  // --- sol : pavés, terre et escaliers
  const strip = (z0, z1, n) => {
    const g = new THREE.PlaneGeometry(1, 1, 6, n).toNonIndexed();
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const z = z0 + (0.5 + p.getY(i)) * (z1 - z0);
      const w = half(z) + 1.4;
      p.setXYZ(i, mid(z) + p.getX(i) * 2 * w, slope(z), z);
    }
    g.computeVertexNormals();
    return g;
  };
  const k = new Kit();
  k.add(strip(12, -10, 16), '#b08a68'); k.add(strip(-18, -37, 14), '#a98565'); k.add(strip(-42, -90, 26), '#ab8a6c');
  for (const [a, b] of [[-10, -18], [-37, -42]]) {
    const n = Math.round((slope(a) - slope(b)) / 0.17);
    for (let i = 0; i < n; i++) { const z = a + ((b - a) * (i + 0.5)) / n; k.box(half(z) * 2 + 2.6, 0.6, (a - b) / n + 0.03, i % 2 ? '#b9a58c' : '#ad977d', mid(z), slope(z) - 0.6 + 0.02, z, { ao: 0.3 }); }
  }
  k.box(200, 0.05, 7, '#6f665f', 0, slope(-72) - 0.02, -73.5); // route
  for (let i = -20; i < 20; i++) k.box(1.6, 0.012, 0.13, '#e9dcbc', i * 4, slope(-72) + 0.03, -73.5);
  root.add(k.build(MAT.solid, { cast: false }));
  const stones = [];
  for (let i = 0; i < 2100; i++) {
    const z = r.range(-68, 10);
    if ((z < -9.8 && z > -18.2) || (z < -36.8 && z > -42.2)) continue;
    stones.push({ p: [mid(z) + r.range(-1, 1) * half(z) * 1.1, slope(z) - 0.012, z], ry: r() * 3, s: [r.range(0.6, 1.3), 1, r.range(0.6, 1.1)], color: new THREE.Color(r.pick(['#a98d72', '#b89c7e', '#a08569', '#b2957a', '#9b8570'])) });
  }
  root.add(instances(new Kit().add(new THREE.CylinderGeometry(0.17, 0.2, 0.03, 7), '#fff').geometry(), MAT.solid, stones, { receive: true }));
  // flaques de la nuit
  const puddles = [];
  for (const z of [5, -3, -6.5, -23, -29, -34, -49, -57, -63]) puddles.push({ p: [mid(z) + r.range(-1.6, 1.6), slope(z) + 0.022, z], ry: r() * 6, s: [r.range(0.5, 1.1), 1, r.range(0.35, 0.7)] });
  const wet = instances(new THREE.CircleGeometry(1, 22).rotateX(-Math.PI / 2), new THREE.MeshPhongMaterial({ color: '#8fb4c4', specular: '#fff2d8', shininess: 90, transparent: true, opacity: 0.62 }), puddles, { receive: true });
  root.add(wet);

  // --- maisons
  const solids = [];
  for (const side of [-1, 1]) {
    let z = side < 0 ? 12 : 13;
    while (z > -41) {
      const w = r.range(4.6, 6.6);
      const d = r.range(4.4, 5.6);
      const c = z - w / 2;
      const floors = r() < 0.3 ? 3 : 2;
      const x = mid(c) + side * (half(c) + 0.75 + d / 2);
      const h = new Kit().at(x, slope(c + (w / 2) * 0.6) - 0.15, c, side < 0 ? Math.PI / 2 : -Math.PI / 2);
      house(h, r, { w, d, floors, porch: r() < 0.55 });
      h.at();
      h.box(d, 9, w, '#8d7660', x, slope(c) - 9.1, c);
      root.add(h.build());
      solids.push({ x, z: c, w: d, d: w, h: 7 });
      z -= w + r.range(0.1, 0.9);
    }
  }
  for (const [x, z, a, w] of [[-12.5, -49, Math.PI / 2, 6], [-13, -57, Math.PI / 2, 7], [-13, -65.5, Math.PI / 2, 6.5], [-6, -81, 0, 7], [3, -82, 0, 8], [13, -81, 0, 7], [22, -80, -0.1, 7], [-16, -81, 0.1, 8]]) {
    const h = new Kit().at(x, slope(z) - 0.1, z, a);
    house(h, r, { w, d: 5.4, floors: r() < 0.4 ? 3 : 2 });
    root.add(h.build());
    solids.push({ x, z, w: a > 1 ? 5.4 : w, d: a > 1 ? w : 5.4, h: 7 });
  }
  // muret de la place, côté vue
  const q = new Kit();
  for (let i = 0; i < 36; i++) for (let j = 0; j < 3; j++) q.box(0.42, 0.25, 0.6, r.pick(['#b06a4c', '#a45f43', '#bd7a59']), 9.9, slope(-50) + j * 0.255, -46 - i * 0.62 - (j % 2) * 0.3);
  q.box(0.6, 0.1, 22.4, '#d8c3a0', 9.9, slope(-50) + 0.77, -57);

  // --- poteaux et fils
  const poles = [[-2.9, 6], [2.9, -7], [-2.9, -20], [2.9, -33], [-3.4, -45], [8.6, -64]].map(([x, z]) => V(mid(z) * (z > -44 ? 1 : 0) + x, slope(z), z));
  poles.forEach((p) => { q.cyl(0.07, 0.1, 6.6, '#6b5a4a', p.x, p.y, p.z).box(1.1, 0.08, 0.08, '#5a4a3c', p.x, p.y + 6.1, p.z); solids.push({ x: p.x, z: p.z, r: 0.12, h: 6 }); });
  for (let i = 1; i < poles.length; i++) for (const o of [-0.45, 0.05, 0.45]) {
    const a = poles[i - 1].clone().add(V(o, 6.2, 0));
    const b = poles[i].clone().add(V(o, 6.2, 0));
    const m = a.clone().lerp(b, 0.5).add(V(0, -0.9 + o * 0.4, 0));
    q.add(new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(a, m, b), 10, 0.014, 4), '#2b2622');
  }
  // --- étal de Mme Lalao
  const lz = -5.6;
  const lx = mid(lz) + 2.35;
  const ly = slope(lz);
  q.box(0.85, 0.72, 1.7, '#8a5a3a', lx, ly, lz, { ao: 0.35 }).box(0.95, 0.05, 1.8, '#3f8a86', lx, ly + 0.72, lz);
  for (let i = 0; i < 9; i++) q.cyl(0.045, 0.045, 0.22, '#a9d8e6', lx - 0.28 + (i % 3) * 0.13, ly + 0.77, lz - 0.7 + Math.floor(i / 3) * 0.13).cyl(0.018, 0.018, 0.04, '#2f6f8f', lx - 0.28 + (i % 3) * 0.13, ly + 0.99, lz - 0.7 + Math.floor(i / 3) * 0.13);
  for (const [z, c] of [[-0.05, '#e08a2c'], [0.5, '#d9c14a']]) { q.cyl(0.26, 0.19, 0.13, '#a8794a', lx, ly + 0.77, lz + z, { seg: 16 }); for (let i = 0; i < 12; i++) q.ball(0.062, c, lx + r.range(-0.16, 0.16), ly + 0.91 + r() * 0.07, lz + z + r.range(-0.16, 0.16), { seg: 8, seg2: 6 }); }
  q.cyl(0.025, 0.025, 2.5, '#efe3c8', lx + 0.3, ly, lz + 0.1).add(new THREE.ConeGeometry(1.5, 0.5, 8), '#c8472f', { p: [lx + 0.3, ly + 2.55, lz + 0.1], tint: '#f2c14e' });
  solids.push({ x: lx, z: lz, w: 0.9, d: 1.75, h: 0.8 });
  // --- affiche, portes, bancs
  q.box(0.04, 0.75, 0.55, '#f2dfae', mid(-28) - 3.72, slope(-28) + 1.25, -28).box(0.05, 0.2, 0.42, '#b5452c', mid(-28) - 3.72, slope(-28) + 1.72, -28).box(0.05, 0.06, 0.4, '#2f3a52', mid(-28) - 3.72, slope(-28) + 1.5, -28).box(0.05, 0.06, 0.3, '#2f3a52', mid(-28) - 3.72, slope(-28) + 1.4, -28);
  // --- échoppe de Ranaivo
  const S = V(-7.6, slope(-55), -55);
  q.at(S.x, S.y, S.z, Math.PI / 2);
  q.box(4.4, 0.12, 2.6, '#8a6a4c', 0, 0, 0).box(4.4, 2.6, 0.12, '#4f7d78', 0, 0.1, -1.25, { ao: 0.2 }).box(0.12, 2.6, 2.5, '#4f7d78', -2.15, 0.1, 0, { ao: 0.2 }).box(0.12, 2.6, 2.5, '#4f7d78', 2.15, 0.1, 0, { ao: 0.2 });
  q.box(4.9, 0.1, 3.5, '#a34a35', 0, 2.75, 0.35, { r: [0.09, 0, 0] });
  for (let i = 0; i < 24; i++) q.box(0.05, 0.05, 3.5, '#8a3b2c', -2.35 + i * 0.205, 2.83, 0.35, { r: [0.09, 0, 0] });
  q.box(3.9, 0.92, 0.55, '#8a5a3a', 0, 0.1, 0.95, { ao: 0.3 }).box(4.1, 0.06, 0.7, '#c79a62', 0, 1.02, 0.95);
  q.box(3.6, 0.42, 0.05, '#f2dfae', 0, 2.95, 1.75).box(3.4, 0.05, 0.06, '#b5452c', 0, 2.98, 1.76);
  for (const y of [1.15, 1.75]) q.box(3.9, 0.05, 0.4, '#8a5a3a', 0, y, -1);
  const dials = [];
  const RAD = [['#a9653c', -1.5, 1.2, -1], ['#c8472f', -0.75, 1.2, -1], ['#3f6b73', 0.1, 1.2, -1], ['#e0b75a', 1.05, 1.2, -1], ['#7a4a32', -1.2, 1.8, -1], ['#5f7d4c', 0.4, 1.8, -1], ['#2f3a52', 1.35, 1.08, 0.95]];
  for (const [c, x, y, z] of RAD) {
    const w = 0.5 + r() * 0.14;
    q.box(w, 0.32, 0.22, c, x, y, z, { ao: 0.2 });
    for (let i = 0; i < 5; i++) q.box(w * 0.42, 0.014, 0.01, '#2a2018', x - w * 0.2, y + 0.06 + i * 0.045, z + 0.115);
    q.cyl(0.006, 0.006, 0.5, '#c9ccca', x + w * 0.4, y + 0.3, z, { r: [0, 0, -0.35] });
    dials.push(q.base.clone().multiply(new THREE.Matrix4().makeTranslation(x + w * 0.24, y + 0.2, z + 0.12)));
  }
  q.box(0.5, 0.05, 0.36, '#4a4f52', -0.9, 1.08, 0.95).box(0.3, 0.03, 0.2, '#7a5238', -0.2, 1.08, 1.0).cyl(0.01, 0.01, 0.2, '#e0b75a', -0.05, 1.1, 0.95, { r: [0, 0, 1.4] });
  // l'armoire récupérée
  q.box(0.85, 1.9, 0.55, '#66736b', 1.55, 0.1, -0.75, { ao: 0.2 }); for (let i = 0; i < 4; i++) q.box(0.7, 0.3, 0.03, '#3a4540', 1.55, 0.25 + i * 0.42, -0.46).cyl(0.03, 0.03, 0.03, '#c9b27a', 1.3, 0.38 + i * 0.42, -0.45, { r: [Math.PI / 2, 0, 0] });
  q.at();
  solids.push({ x: S.x + 0.95, z: S.z, w: 0.75, d: 4.1, h: 1 }, { x: S.x - 0.2, z: S.z - 2.15, w: 2.5, d: 0.25, h: 2.6 }, { x: S.x - 0.2, z: S.z + 2.15, w: 2.5, d: 0.25, h: 2.6 }, { x: S.x - 1.3, z: S.z, w: 0.3, d: 4.2, h: 2.6 });
  root.add(q.build());
  const dialMat = new THREE.MeshBasicMaterial({ color: '#5a4a30' });
  const dial = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.17, 0.13), dialMat, 7);
  dials.forEach((m, i) => dial.setMatrixAt(i, m));
  root.add(dial);
  // guirlande d'ampoules de l'échoppe
  const bulbs = [];
  for (let i = 0; i < 9; i++) bulbs.push(S.x + 2.2, S.y + 2.55 - Math.sin((i / 8) * Math.PI) * 0.22, S.z - 2.2 + i * 0.55);
  const bg = new THREE.BufferGeometry();
  bg.setAttribute('position', new THREE.Float32BufferAttribute(bulbs, 3));
  const bulbMat = new THREE.PointsMaterial({ color: '#ffcf7a', size: 0.42, map: dot(), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending });
  root.add(new THREE.Points(bg, bulbMat));
  const glow = new THREE.PointLight('#ffb45a', 0, 9, 1.6);
  glow.position.set(S.x + 0.6, S.y + 2.1, S.z);
  root.add(glow);

  // --- linge qui sèche
  const cloths = new Kit();
  for (const [z, y] of [[-12.5, 3.6], [-25, 3.3], [-33.5, 3.7]]) {
    const w = half(z) + 0.8;
    const yy = slope(z) + y;
    cloths.add(new THREE.CylinderGeometry(0.012, 0.012, w * 2, 4), '#2b2622', { p: [mid(z), yy, z], r: [0, 0, Math.PI / 2] });
    for (let x = -w + 0.7; x < w - 0.6; x += r.range(0.75, 1.1)) { const h = r.range(0.6, 1.15); cloths.add(new THREE.PlaneGeometry(r.range(0.5, 0.8), h, 2, 4), r.pick(['#f6ead2', '#b5452c', '#3f6b86', '#e0b75a', '#fff', '#7a3b52', '#8fb09a']), { p: [mid(z) + x, yy - h / 2, z] }); }
  }
  root.add(cloths.build(MAT.leaf));
  // --- verdure
  jacaranda(root, 6.2, slope(-52) - 0.05, -52, r, 1.35);
  solids.push({ x: 6.2, z: -52, r: 0.35, h: 3 });
  root.add(instances(new Kit().box(0.07, 0.008, 0.05, '#a48ce0').geometry(), MAT.solid, Array.from({ length: 160 }, () => ({ p: [6.2 + r.range(-4, 3.2), slope(-52) + 0.03, -52 + r.range(-4, 4)], ry: r() * 6 }))));
  const pots = [];
  const potK = new Kit();
  for (let i = 0; i < 22; i++) { const z = r.range(-40, 9); if (z < -9 && z > -19) continue; const s = r() < 0.5 ? -1 : 1; const x = mid(z) + s * (half(z) + 0.28); potK.cyl(0.17, 0.12, 0.26, r.pick(['#b0563a', '#c9825a', '#3f6b86']), x, slope(z), z); pots.push({ p: [x, slope(z) + 0.5, z], ry: r() * 6, s: r.range(0.7, 1.2) }); }
  root.add(potK.build(), instances(leafCluster(r, { count: 34, size: 0.17, rx: 0.24, ry: 0.27, rz: 0.24 }), MAT.leaf, pots));

  // --- véhicules
  const car = taxi();
  car.position.set(7.3, slope(-63), -65);
  car.rotation.y = -1.45;
  const bus = minibus({ band: '#b5452c' });
  bus.position.set(-60, slope(-73) + 0.02, -73.5);
  bus.rotation.y = Math.PI / 2;
  root.add(car, bus);
  solids.push({ x: 7.3, z: -65, w: 3.6, d: 1.6, h: 1.5 });

  // --- habitants
  const humans = [];
  const person = (o, x, z, yaw, want = 'stand') => { const h = new Human(o); h.position.set(x, slope(z), z); h.yaw = h.root.rotation.y = yaw; h.want = want; root.add(h.root); humans.push(h); return h; };
  const lalao = person({ skin: '#6f4530', hair: 'chignon', top: '#f2c14e', bottom: '#2f6f63', shoes: '#5a3b28', dress: true, hat: '#e6cf94', height: 0.94, build: 1.14 }, lx + 0.8, lz + 0.15, -Math.PI / 2);
  const tahina = person({ skin: '#8a5a3c', hair: 'court', top: '#4d7d99', bottom: '#8a7350', shoes: '#3a2a22', shorts: true, height: 0.92 }, mid(-20.5) - 0.9, -20.5, 0.5);
  const ranaivo = person({ skin: '#7a4c34', hair: 'court', hairColor: '#8d8880', brow: '#8d8880', beard: '#9a948a', top: '#e4dcc8', over: '#59665c', bottom: '#4a4038', height: 0.97 }, S.x + 0.15, S.z + 0.2, Math.PI / 2);
  const carry = person({ skin: '#7d4e35', hair: 'chignon', top: '#b5452c', bottom: '#2f3a52', dress: true, height: 0.95 }, mid(-30) + 1.3, -30, 0);
  carry.neck.add(new Kit().cyl(0.27, 0.19, 0.17, '#b78a52', 0, 0.26, 0, { seg: 16 }).ball(0.1, '#5f7d4c', 0.08, 0.45, 0).ball(0.1, '#7fae4a', -0.08, 0.44, 0.05).ball(0.09, '#c8472f', 0, 0.45, -0.09).build());
  carry.want = 'stand';
  const reader = person({ skin: '#946245', hair: 'boucles', top: '#fff6e6', bottom: '#5b4a3a', height: 0.98 }, 8.9, -56, 1.2);
  const pal = person({ skin: '#75472f', hair: 'tresses', top: '#8fb09a', over: '#7a3b52', bottom: '#33384e', height: 0.95 }, 8.4, -57.4, 0.6);
  const extras = [carry, reader, pal];
  G.actors['Mme Lalao'] = lalao; G.actors.Tahina = tahina; G.actors.Ranaivo = ranaivo;
  // panier et oranges de Tahina
  const basket = new Kit().cyl(0.27, 0.2, 0.24, '#b78a52', tahina.position.x + 0.55, slope(-20.7), -20.9, { seg: 16 }).build();
  root.add(basket);
  const fruit = Array.from({ length: 11 }, (_, i) => { const m = new Kit().ball(0.068, '#e88a2a', 0, 0, 0, { seg: 10, seg2: 8 }).build(); m.position.set(basket.position.x + tahina.position.x + 0.55 + r.range(-0.13, 0.13), slope(-20.7) + 0.27 + r() * 0.05, -20.9 + r.range(-0.13, 0.13)); m.home = m.position.clone(); m.goal = V(mid(-26) + r.range(-2, 2), 0, -22.5 - i * 0.75 - r()); m.roll = 0; root.add(m); return m; });
  // le chien
  const dog = new Kit().at(mid(-33) - 0.4, slope(-33), -33, 0.8);
  dog.add(new THREE.CapsuleGeometry(0.15, 0.4, 6, 12), '#c08a52', { p: [0, 0.14, 0], r: [0, 0, Math.PI / 2] }).ball(0.12, '#c08a52', 0.38, 0.12, 0.1).ball(0.07, '#8a5a34', 0.48, 0.09, 0.13).ball(0.025, '#1b110c', 0.545, 0.1, 0.15);
  dog.add(new THREE.ConeGeometry(0.045, 0.1, 6), '#8a5a34', { p: [0.34, 0.24, 0.05] }).add(new THREE.CapsuleGeometry(0.028, 0.26, 4, 8), '#c08a52', { p: [-0.38, 0.06, 0.12], r: [0, 0.8, Math.PI / 2] });
  for (const x of [-0.15, 0.18]) dog.add(new THREE.CapsuleGeometry(0.035, 0.22, 4, 8), '#b07c48', { p: [x, 0.05, 0.2], r: [Math.PI / 2, 0, 0.4] });
  dog.at();
  const dogM = dog.build();
  root.add(dogM);
  solids.push({ x: mid(-33) - 0.4, z: -33, r: 0.45, h: 0.3 });

  const puff = smoke(root, [[-9, 6, -12], [10, 4, -26], [-16, 1, -56], [6, 2, -84]]);
  // onde visible du signal
  const rings = Array.from({ length: 7 }, () => {
    const m = new THREE.Mesh(new THREE.RingGeometry(0.985, 1, 90).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#ffd28a', transparent: true, opacity: 0, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending }));
    m.position.set(S.x + 0.8, S.y + 1.3, S.z);
    m.life = 9;
    root.add(m);
    return m;
  });

  let bt = 3;
  const place = {
    root, humans, solids, lalao, tahina, ranaivo, extras, fruit, dial, dialMat, bulbMat, glow, rings, stall: S, ground, frozen: false, lamp: 0.35,
    spawn: { x: mid(6) - 0.6, z: 6.5, yaw: Math.PI }, view: 'Tana, au matin', shadowSpan: 17,
    keep(p) { p.z = Math.min(8, Math.max(-67.5, p.z)); const m = mid(p.z); const w = half(p.z) - (p.z > -43 ? 0.7 : 0.2); p.x = Math.min(m + w, Math.max(m - w - (p.z < -44 ? 1 : 0), p.x)); },
    outside: (x, z) => Math.abs(x - mid(z)) > half(z) + 0.3,
    subjects: [
      { id: 'dog', text: 'Le chien qui a raison', pos: () => V(mid(-33) - 0.4, slope(-33) + 0.2, -33), range: 9 },
      { id: 'lalao', text: 'L’étal de Mme Lalao', pos: () => V(lx, ly + 1.2, lz), range: 10 },
      { id: 'jaca', text: 'Le jacaranda de la place', pos: () => V(6.2, slope(-52) + 4.5, -52), range: 26 },
      { id: 'radios', text: 'Les sept postes de Ranaivo', pos: () => V(S.x, S.y + 1.6, S.z), range: 14 },
    ],
    update(dt, t) {
      puff(t);
      if (!this.frozen) {
        bt -= dt;
        if (bt < 0) { bus.position.x += dt * 7; if (bus.position.x > 70) { bus.position.x = -70; bt = 9; } }
      }
      const f = this.flicker ? (Math.sin(t * 6) * 0.5 + 0.5) : 1;
      dialMat.color.set('#ffb648').multiplyScalar(this.lamp * f);
      bulbMat.opacity = Math.min(1, this.lamp * f);
      glow.intensity = this.lamp * f * 9;
      dogM.scale.y = 1 + Math.sin(t * 1.4) * 0.012;
      for (const m of rings) { m.life += dt; const u = m.life / 3.2; m.visible = u < 1; m.scale.setScalar(1 + u * 34); m.material.opacity = (1 - u) * 0.75 * G.opt.effects; }
      for (const o of fruit) if (o.on) {
        o.roll += dt * o.on;
        const u = Math.min(1, Math.max(0, o.roll));
        const e = 1 - (1 - u) ** 2;
        o.position.x = o.home.x + (o.goal.x - o.home.x) * e; o.position.z = o.home.z + (o.goal.z - o.home.z) * e;
        const y = slope(o.position.z) + 0.068 + Math.abs(Math.sin(u * 14)) * 0.22 * (1 - u);
        o.position.y = u < 0.02 ? o.home.y : y;
        o.rotation.x = -e * 18;
      }
    },
  };
  void wind;
  return place;
}

const WORDS = ['le cri d’un indri', 'des gouttes, dans une forêt humide', 'une pagaie dans la mangrove', 'le vent sec du Sud', 'les vagues sur le récif', 'un marché animé', 'un souffle sur les hautes terres'];

async function script(G, P) {
  const { ui, audio, state, nell } = G;
  const f = state.flags;
  G.withBag = true;
  G.dress();
  audio.ambience('street');
  audio.music('bright', [18, 34]);
  const spot = (id, pos, label, run, o = {}) => P.spots.push({ id, pos, label, run, ...o });
  const gone = (id) => { P.spots = P.spots.filter((s) => s.id !== id); };
  const look = (id, pos, label, o) => spot(id, pos, label, async () => { nell.face(pos); nell.lookAt = pos; await G.wait(0.2); G.think(id); await G.wait(0.5); nell.lookAt = null; }, o);
  const above = (h, y = 1.35) => h.position.clone().add(V(0, y, 0));

  spot('lalao', above(P.lalao), 'Saluer Mme Lalao', async () => { await G.say('vendor', { stay: true }); P.lalao.yaw = -Math.PI / 2; }, { r: 2.6 });
  look('poster', V(mid(-28) - 3.6, slope(-28) + 1.6, -28), 'Lire l’affiche', { r: 2 });
  look('dog', V(mid(-33) - 0.4, slope(-33) + 0.4, -33), 'Regarder le chien', { r: 1.8 });
  look('view', V(9.6, slope(-60) + 1.2, -60), 'Regarder la ville', { r: 2 });

  // la vie de la rue
  const loop = async (h, path, speed) => { for (;;) { await G.until(() => !P.frozen); await G.walk(h, path, { speed }); await G.wait(1.5); await G.walk(h, [...path].reverse(), { speed }); await G.wait(1.5); } };
  loop(P.extras[0], [[mid(-34) + 1.6, -34], [mid(-26) + 1.9, -26], [mid(-19.5) + 1.8, -19.5]], 0.95).catch(() => {});
  G.until(() => { if (P.frozen) return true; P.extras[1].talking = 1; P.extras[2].talking = 1; P.extras[1].lookAt = P.extras[2].head(); P.extras[2].lookAt = P.extras[1].head(); return false; }).catch(() => {});

  G.shot(V(0.9, 7.6, 11), V(0, -2.4, -20), { to: V(0.3, 3.2, 10.2), lookTo: V(0, 0.6, -6), time: 6, fov: 52 });
  G.cine(true);
  ui.fade(0, 1.4);
  ui.card('<h2>Le quartier</h2><p>Le taxi-be est en bas, sur la place</p>', 'place');
  await G.wait(5.4);
  ui.card('');
  G.cine(false);
  G.yaw = 0;
  G.pitch = -0.12;
  G.goal('Descendre jusqu’à la place', 'Suis la rue et les escaliers vers le bas. Tu peux parler aux gens en chemin.', V(0, slope(-50) + 1.3, -50));

  // les oranges
  (async () => {
    await G.until(() => (nell.position.z < -12.5 && !G.busy) || P.past);
    if (P.past) return;
    P.fruit.forEach((o, i) => { o.roll = -i * 0.05; o.on = 0.42; });
    ui.caption('Des oranges dévalent la rue');
    P.tahina.want = 'wave';
    await G.until(() => (nell.position.z < -17.6 && !G.busy) || P.past);
    if (P.past) return;
    P.tahina.want = 'stand';
    await G.say('oranges', { stay: true });
    if (!f.helped) { P.tahina.want = 'bend'; await G.wait(2); P.tahina.want = 'stand'; return; }
    let left = 5;
    G.goal('Ramasser les oranges', 'Elles ont roulé un peu plus bas. Approche-toi et appuie sur la touche affichée.', () => P.fruit.find((o) => !o.got && o.pick)?.position ?? null);
    P.fruit.slice(0, 5).forEach((o, i) => {
      o.pick = true;
      o.roll = Math.max(o.roll, 1);
      spot(`o${i}`, o.position, 'Ramasser', async () => { nell.face(o.position); nell.want = 'bend'; await G.wait(0.35); o.visible = false; o.got = true; audio.fx('leaf'); gone(`o${i}`); left--; nell.want = 'stand'; }, { r: 1.5 });
    });
    await G.until(() => left <= 0 || P.past);
    if (P.past) { P.spots = P.spots.filter((x) => !/^o\d$/.test(x.id)); return; }
    G.goal('Rendre les oranges à Tahina', 'Il t’attend au bas du grand escalier.', above(P.tahina, 1.9));
    let back;
    const done = new Promise((res) => { back = res; });
    spot('tahina', above(P.tahina), 'Rendre les oranges', async () => { gone('tahina'); G.think('« Celle-ci est pour toi, du coup. » Je ne refuse jamais une orange cabossée.'); P.tahina.want = 'wave'; audio.fx('ok'); P.fruit.forEach((o) => { o.on = 0; o.visible = true; o.position.copy(o.home); }); await G.wait(1); P.tahina.want = 'stand'; back(); }, { r: 2 });
    await G.ask(done);
    if (P.past) return;
    G.goal('Descendre jusqu’à la place', 'Suis la rue et les escaliers vers le bas.', V(0, slope(-50) + 1.3, -50));
  })().catch(() => {});

  // --- SEPT SECONDES
  await G.until(() => nell.position.z < -47 && !G.busy);
  P.past = true;
  G.goal('');
  G.cine(true);
  const S = P.stall;
  nell.want = 'stand';
  nell.yaw = -1.9;
  audio.music(null);
  const n = nell.position.clone();
  G.shot(n.clone().add(V(2.6, 1.9, -3.2)), n.clone().add(V(-0.4, 1.35, 0)), { to: n.clone().add(V(1.5, 1.6, -2.4)), time: 5, fov: 44 });
  await G.wait(1.4);
  audio.duck(true, 1);
  G.sky.wantDim = G.opt.noflash ? 0.75 : 0.5;
  P.frozen = true;
  P.extras.forEach((h) => { h.speed = 0; h.talking = 0; h.lookAt = above(P.ranaivo, 1.5); });
  ui.caption('Les bruits de la ville s’éteignent');
  await G.wait(1.7);
  nell.hold('phone'); nell.want = 'record';
  audio.fx('buzz'); audio.fx('crackle');
  P.lamp = 1;
  P.flicker = !G.opt.noflash;
  ui.caption('Fréquence inconnue');
  nell.lookAt = S.clone().add(V(0.6, 1.4, 0));
  await G.wait(1.2);
  G.shot(n.clone().add(V(1.9, 1.75, 1.7)), S.clone().add(V(0, 1.3, 0)), { to: n.clone().add(V(0.9, 1.62, 1.0)), time: 9, fov: 42 });
  for (let i = 0; i < 7; i++) {
    audio.echo(i);
    P.rings[i].life = 0;
    ui.echoWord(i, WORDS[i]);
    await G.wait(1.12);
  }
  await G.wait(0.9);
  P.flicker = false;
  ui.clearEchoes();
  await G.ask(ui.line({ who: 'Voix enregistrée', text: 'Ce que l’île garde ne se trouve pas sur une carte. Écoute avant de choisir.' }));
  ui.hush();
  state.sounds.signal = 0;
  audio.fx('crackle');
  P.lamp = 0.12;
  await G.wait(0.8);
  G.sky.wantDim = 1;
  audio.duck(false, 2.4);
  P.frozen = false;
  P.extras.forEach((h) => { h.lookAt = null; });
  nell.lookAt = null; nell.want = 'stand'; nell.hold(null);
  G.shot(n.clone().add(V(-1.4, 1.62, 1.1)), nell.head(), { time: 4, fov: 38 });
  G.think('Et la rue continue. Comme si de rien n’était.');
  await G.wait(3.1);
  audio.fx('buzz');
  ui.caption('Le téléphone vibre');
  await G.wait(1.3);
  G.cine(false);
  await G.say('call', { phone: true });

  // --- Ranaivo
  G.goal('Voir Ranaivo à son échoppe de radios', 'C’est l’abri bleu-vert avec une guirlande, sur la place.', V(S.x + 0.9, S.y + 1.9, S.z));
  let met;
  const seen = new Promise((r) => { met = r; });
  spot('ranaivo', V(S.x + 0.9, S.y + 1.3, S.z + 0.2), 'Parler à Ranaivo', async () => { gone('ranaivo'); await G.say('ranaivo', { stay: true }); met(); }, { r: 2.4 });
  await G.ask(seen);
  audio.fx('paper');
  ui.toast('Le carnet VATO', 'Ouvre ton carnet pour voir la carte et les indices.');
  G.cine(true);
  nell.want = 'read';
  nell.hold('book');
  const h = nell.head();
  const y = nell.root.rotation.y;
  G.shot(h.clone().add(V(Math.sin(y + 0.7) * 1.5, 0.25, Math.cos(y + 0.7) * 1.5)), h.clone().add(V(0, -0.25, 0)), { time: 5, fov: 36 });
  await G.wait(3.2);
  nell.want = 'stand'; nell.hold(null);
  G.cine(false);
  await G.say('decide', { phone: true });

  // --- carton de titre
  G.cine(true);
  audio.music(null);
  nell.yaw = 1.6;
  const m = nell.position.clone();
  nell.lookAt = V(60, 6, -90);
  G.shot(m.clone().add(V(-2.6, 1.7, 1.4)), m.clone().add(V(4, 1.8, -3)), { to: V(-3, 9, -44), lookTo: V(40, 6, -90), time: 11, fov: 50 });
  await G.wait(1.2);
  audio.fx('title');
  ui.card(`${waveMark()}<h1>Les Sept Échos</h1><h2>Chapitre 1 : le chant qui manque</h2>`);
  await G.wait(7);
  await G.fade(1, 1.8);
  ui.card('');
  return 'road';
}

export default { build, script };
