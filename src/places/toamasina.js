// Toamasina : l'avenue des cocotiers, le front de mer, l'averse et la route devenue miroir.
import * as THREE from 'three';
import { Kit, MAT, instances, rng, roofGeometry, wind } from '../world/kit.js';
import { Human } from '../world/human.js';
import { taxi, minibus } from '../world/vehicles.js';
import { LOOKS, bajaj, banyan, cargo, coastHouse, container, cyclo, palms, pirogue, rainfall, ravinala, sea, sign, statue, terns, wetRoad } from '../world/coast.js';
import { Ride, lane } from '../world/ride.js';
import { TRAIL, TRAIL_ORDER } from '../content/chapitre2.js';
import { waveMark } from '../ui.js';
import { V } from '../game.js';

// chaussées : [x0, x1, z0, z1]
const ROADS = [[-5, 5, -250, 62], [-5, 75, -95, -85], [65, 75, -264, -80], [-5, 75, -235, -225], [-62, 5, -25, -15]];
const PLAZA = [-30, -5, -248, -203];
const inside = ([a, b, c, d], x, z, m = 0) => x > a - m && x < b + m && z > c - m && z < d + m;
const onRoad = (x, z) => ROADS.some((q) => inside(q, x, z));
const ground = (x, z) => (onRoad(x, z) ? 0 : 0.1);
/** Ramène un point dans l'union des rectangles, agrandis de `m`. Vrai s'il a bougé. */
function clamp(list, p, m) {
  let best = null;
  for (const [a, b, c, d] of list) {
    const x = Math.min(b + m, Math.max(a - m, p.x));
    const z = Math.min(d + m, Math.max(c - m, p.z));
    const e = Math.hypot(x - p.x, z - p.z);
    if (!e) return false;
    if (!best || e < best.e) best = { x, z, e };
  }
  p.x = best.x; p.z = best.z;
  return true;
}
const VOLA = [-46, -29.6];
const BANYAN = [-18, -222];
const GATE = -262;

function build(G, wet) {
  const root = new THREE.Group();
  const city = new THREE.Group(); // tout ce qui se reflète
  root.add(city);
  const r = rng(77);
  G.sky.set('coast');
  wind.uWind.value = 0.45;
  const solids = [];

  // --- sol : on découpe le terrain autour des chaussées, pour voir le reflet au travers
  const xs = [...new Set([-150, 81, ...ROADS.flatMap((q) => [q[0], q[1]])])].filter((x) => x <= 81).sort((a, b) => a - b);
  const zs = [...new Set([-330, 130, ...ROADS.flatMap((q) => [q[2], q[3]])])].sort((a, b) => a - b);
  const land = new Kit();
  const flat = (a, b, c, d, y, col) => land.add(new THREE.PlaneGeometry(b - a, d - c).rotateX(-Math.PI / 2), col, { p: [(a + b) / 2, y, (c + d) / 2] });
  for (let i = 0; i < xs.length - 1; i++) for (let j = 0; j < zs.length - 1; j++) {
    const [a, b, c, d] = [xs[i], xs[i + 1], zs[j], zs[j + 1]];
    if (onRoad((a + b) / 2, (c + d) / 2)) continue;
    flat(a, b, c, d, 0.1, a >= 75 ? '#d8c7a4' : '#c2ab86');
    for (const [x, z, w, l] of [[a, (c + d) / 2, 0.3, d - c], [b, (c + d) / 2, 0.3, d - c], [(a + b) / 2, c, b - a, 0.3], [(a + b) / 2, d, b - a, 0.3]]) {
      const [ox, oz] = w === 0.3 ? [x === a ? -0.6 : 0.6, 0] : [0, z === c ? -0.6 : 0.6];
      if (onRoad(x + ox, z + oz)) land.box(w, 0.14, l, '#e2d8c0', x - Math.sign(ox) * 0.15, 0, z - Math.sign(oz) * 0.15);
    }
  }
  root.add(land.build(MAT.solid, { cast: false }));
  // la rue, faite de rectangles qui ne se recouvrent pas
  const road = wetRoad();
  const parts = [];
  for (let i = 0; i < xs.length - 1; i++) for (let j = 0; j < zs.length - 1; j++) {
    const [a, b, c, d] = [xs[i], xs[i + 1], zs[j], zs[j + 1]];
    if (onRoad((a + b) / 2, (c + d) / 2)) parts.push({ p: [(a + b) / 2, 0, (c + d) / 2], s: [b - a, 1, d - c] });
  }
  const street = instances(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), road.material, parts, { receive: true });
  street.renderOrder = 2;
  root.add(street);
  const dash = [];
  for (let z = -246; z < 60; z += 7) if (Math.abs(z + 90) > 7 && Math.abs(z + 230) > 7 && Math.abs(z + 20) > 7) dash.push({ p: [0, 0.012, z] });
  for (let z = -258; z < -100; z += 7) if (Math.abs(z + 230) > 7) dash.push({ p: [70, 0.012, z] });
  const paint = instances(new Kit().box(0.14, 0.006, 2.4, '#efe6cf').geometry(), MAT.solid, dash, { receive: true });
  paint.renderOrder = 3;
  root.add(paint);
  // plage et mer
  const beach = new THREE.PlaneGeometry(34, 460, 8, 40).rotateX(-Math.PI / 2);
  const bp = beach.attributes.position;
  for (let i = 0; i < bp.count; i++) { const u = (bp.getX(i) + 17) / 34; bp.setY(i, 0.1 - u * 2.4 + Math.sin(bp.getZ(i) * 0.2 + u * 5) * 0.06); }
  beach.computeVertexNormals();
  root.add(new Kit().add(beach, '#ead6a8', { p: [98, 0, -100] }).build(MAT.solid, { cast: false }));
  sea(root, G, { x: 460, z: -100, w: 740, d: 900, y: -0.62, shore: 'vec2(1.,0.)', at: 91.2 });

  // --- maisons, regroupées par paquets
  const SHOPS = ['Épicerie Ravinala', 'Hotely gasy', 'Coiffure Belle Vague', 'Quincaillerie du Port', 'Photo Soleil', 'Couture Fanja', 'Cyber Vague', 'Boulangerie de la Côte', 'Pièces de bajaj', 'Librairie des Palmes'];
  let shop = 0;
  const row = (axis, from, to, front, dir) => { // axis : direction de la rangée ; front : façade ; dir : côté de la rue
    let k = new Kit();
    let fine = new Kit();
    const flush = () => { if (!k.parts.length) return; const d = fine.build(MAT.solid, { cast: false }); d.userData.detail = true; city.add(k.build(), d); k = new Kit(); fine = new Kit(); };
    let n = 0;
    for (let q = Math.max(from, to); q > Math.min(from, to) + 4;) {
      const w = Math.min(r.range(6, 9.5), q - Math.min(from, to));
      if (w < 4) break;
      const d = r.range(6.5, 8.5);
      const c = q - w / 2;
      const f = front - dir * (d / 2);
      const [x, z] = axis === 'z' ? [f, c] : [c, f];
      const ry = axis === 'z' ? (dir * Math.PI) / 2 : dir > 0 ? 0 : Math.PI;
      const floors = r() < 0.55 ? 2 : 1;
      k.at(x, 0, z, ry); fine.at(x, 0, z, ry);
      coastHouse(k, r, { w, d, floors, fine });
      k.at();
      solids.push(axis === 'z' ? { x, z: c, w: d + 0.2, d: w, h: floors * 3 + 1.5 } : { x: c, z, w, d: d + 0.2, h: floors * 3 + 1.5 });
      if (shop < 40 && r() < 0.36) {
        const s = sign(SHOPS[shop % SHOPS.length], { w: Math.min(4.6, w - 1), h: 0.62, ...[{}, { bg: '#2f6f73', fg: '#f7ecd0' }, { bg: '#b5452c', fg: '#fff3d8' }][shop % 3] });
        const o = dir * 1.76;
        s.position.set(axis === 'z' ? front + o : c, 2.86 - (floors > 1 ? 0 : 0.28), axis === 'z' ? c : front + o);
        s.rotation.y = ry;
        city.add(s);
        shop++;
      }
      q -= w + r.range(0, 0.7);
      if (++n % 4 === 0) flush();
    }
    flush();
  };
  row('z', 55, -78, 9.6, -1); row('z', -102, -218, 9.6, -1); row('z', -242, -256, 9.6, -1);
  row('z', 55, -8, -9.6, 1); row('z', -32, -200, -9.6, 1);
  row('x', 22, 58, -99.6, 1); row('x', 22, 60, -80.4, -1);
  row('x', 22, 58, -220.4, -1); row('x', 22, 58, -239.6, 1);
  row('z', -104, -216, 60.4, 1); row('z', -243, -262, 60.4, 1);
  row('x', -10, -39, -29.6, 1); row('x', -53, -64, -29.6, 1); row('x', -12, -62, -10.4, -1);
  row('z', -6, -34, -67, 1); row('x', -32, 6, -256, 1); row('z', -205, -248, -34, 1); row('x', -28, 28, 67, -1);

  // quartiers derrière les façades
  const wk = new Kit().box(1, 0.75, 1, '#fff', 0, 0, 0, { ao: 0.2 });
  for (const x of [-0.25, 0.25]) wk.box(0.18, 0.3, 0.03, '#55606a', x, 0.24, 0.5);
  const back = { w: [], r: [] };
  const green = [];
  for (let i = 0; i < 520; i++) {
    const x = r.range(-148, 58);
    const z = r.range(-325, 126);
    const s = r.range(5.5, 9);
    if ([...ROADS, PLAZA].some((q) => inside(q, x, z, 19 + s * 0.3)) || Math.hypot(x - VOLA[0], z - VOLA[1]) < 18) continue;
    if (r() < 0.55) { const p = { p: [x, 0, z], ry: r.pick([0, 1.57, 0.2]), s: [s, s * r.range(0.6, 1), s] }; back.w.push({ ...p, color: new THREE.Color(r.pick(['#e9c46a', '#e8a98b', '#9fc7b8', '#f1e3c4', '#a9c4d6', '#dfb9b0'])) }); back.r.push({ ...p, color: new THREE.Color(r.pick(['#a5533f', '#8d9a9c', '#93705a', '#9aa5a2'])) }); } else green.push({ p: [x, 0, z], ry: r() * 6.3, s: r.range(0.8, 1.35) });
  }
  root.add(instances(wk.geometry(), MAT.solid, back.w), instances(new Kit().add(roofGeometry(1.1, 0.24, 1.12), '#fff', { p: [0, 0.75, 0] }).geometry(), MAT.solid, back.r));
  palms(root, green, r, { cast: false });

  // --- cocotiers de l'avenue et du bord de mer
  const line = [];
  const palm = (x, z) => { line.push({ p: [x, 0.08, z], ry: r() * 6.3, s: r.range(0.86, 1.16) }); solids.push({ x, z, r: 0.2, h: 1 }); };
  for (let z = 52; z > -246; z -= 9.5) for (const x of [-6.1, 6.1]) if (![-20, -90, -230].some((c) => Math.abs(z - c) < 8) && !(x < 0 && z < -205)) palm(x, z);
  for (let z = -74; z > -258; z -= 11) palm(77.4, z);
  for (let x = 16; x < 60; x += 11) { palm(x, -83.8); palm(x + 5, -236.2); }
  for (let x = -14; x > -60; x -= 12) if (Math.abs(x - VOLA[0]) > 6) palm(x, -13.8);
  palms(city, line, r);
  ravinala(city, [{ p: [-27, 0, -209], ry: 0.6, s: 1.3 }, { p: [-26, 0, -243], ry: 2.2, s: 1.15 }, { p: [79, 0, -78], ry: 1.4, s: 1.2 }, { p: [-56, 0, -27.4], ry: 0.1, s: 0.8 }, { p: [12, 0, 60], ry: 0.4, s: 1.1 }]);
  banyan(city, BANYAN[0], BANYAN[1], r);
  solids.push({ x: BANYAN[0], z: BANYAN[1], r: 1.5, h: 5 });

  // --- mobilier : étals, bancs, muret, port, atelier
  const k = new Kit();
  k.box(0.5, 0.75, 190, '#f1e6cc', 81, 0, -172).box(0.7, 0.1, 190, '#d98e6a', 81, 0.75, -172);
  for (let z = -90; z > -258; z -= 22) k.box(0.6, 0.08, 2.4, '#3f7f86', 79.4, 0.5, z).box(0.4, 0.4, 0.15, '#e2d8c0', 79.4, 0.1, z - 0.9).box(0.4, 0.4, 0.15, '#e2d8c0', 79.4, 0.1, z + 0.9);
  const goods = [];
  const covers = [];
  const folk = [];
  const stall = (x, z, ry, kind) => {
    k.at(x, 0.1, z, ry);
    k.box(2.3, 0.75, 0.95, '#9a6f45', 0, 0, 0, { ao: 0.35 }).box(2.5, 0.05, 1.1, '#c79a62', 0, 0.75, 0);
    for (const s of [-1, 1]) k.box(0.05, 2.35, 0.05, '#6b4a35', s * 1.2, 0, -0.5).box(0.05, 2.1, 0.05, '#6b4a35', s * 1.2, 0, 0.75);
    k.box(2.8, 0.05, 1.8, kind.roof, 0, 2.2, 0.1, { r: [0.16, 0, 0] }).box(2.8, 0.18, 0.03, '#f7eedb', 0, 1.98, 0.99);
    for (let i = 0; i < kind.n; i++) { const px = r.range(-1, 1); const pz = r.range(-0.36, 0.4); k.ball(kind.size * r.range(0.85, 1.1), r.pick(kind.colors), px, 0.8 + kind.size * 0.7 + (i % 3) * kind.size * 0.55, pz, { seg: 8, seg2: 6, s: kind.s ?? 1 }); }
    if (kind.top) for (let i = 0; i < 9; i++) k.add(new THREE.ConeGeometry(0.06, 0.2, 5), '#4d8c3e', { p: [-1 + i * 0.25, 1.32, r.range(-0.2, 0.2)] });
    covers.push({ p: [x, 0.92, z], ry, s: 1 });
    folk.push([x - Math.sin(ry) * 0.95, z - Math.cos(ry) * 0.95, ry, 'talk'], [x + Math.sin(ry) * 1.3 + Math.cos(ry) * 0.5, z + Math.cos(ry) * 1.3 - Math.sin(ry) * 0.5, ry + Math.PI, 'reach']);
    solids.push(Math.abs(Math.sin(ry)) > 0.7 ? { x, z, w: 1.1, d: 2.6, h: 1 } : { x, z, w: 2.6, d: 1.1, h: 1 });
    goods.push(x);
    k.at();
  };
  const PINE = { n: 14, size: 0.13, colors: ['#d98e32', '#c9762a'], roof: '#b5452c', s: [0.85, 1.35, 0.85], top: true };
  const LITCHI = { n: 60, size: 0.05, colors: ['#c43b3b', '#d9574a', '#a82f36'], roof: '#2f7f86' };
  const COCO = { n: 18, size: 0.14, colors: ['#7fa846', '#8fb24a', '#a3a04a'], roof: '#e0b75a' };
  const MANGO = { n: 34, size: 0.08, colors: ['#e0a02c', '#d9702c', '#9cb545'], roof: '#4f7d55' };
  // sur le trottoir, face à la rue
  [[7.2, 28, LITCHI], [7.2, 9, PINE], [7.2, -38, MANGO], [7.2, -57, COCO], [7.2, -120, LITCHI], [7.2, -158, MANGO], [7.2, -196, PINE]].forEach(([x, z, q]) => stall(x, z, -Math.PI / 2, q));
  [[-7.2, 14, COCO], [-7.2, -48, PINE], [-7.2, -76, LITCHI], [-7.2, -139, COCO], [-7.2, -177, MANGO]].forEach(([x, z, q]) => stall(x, z, Math.PI / 2, q));
  [[78.6, -112, COCO], [78.6, -168, LITCHI], [78.6, -205, PINE]].forEach(([x, z, q]) => stall(x, z, -Math.PI / 2, q));
  // guirlandes de fanions
  for (const z of [22, -38, -62, -128, -166, -204]) for (let i = 0; i < 15; i++) { const u = (i + 0.5) / 15; const y = 6.6 - Math.sin(u * Math.PI) * 1.1; k.add(new THREE.ConeGeometry(0.2, 0.42, 3), ['#e9c46a', '#b5452c', '#f7eedb', '#2f7f86', '#d98e6a'][i % 5], { p: [-7 + u * 14, y, z], r: [Math.PI, 0, 0], s: [1, 1, 0.15] }).box(0.95, 0.02, 0.02, '#3a3f42', -7 + u * 14, y + 0.2, z); }
  // tables sous le banian
  const T = V(-10.5, 0.1, -227.5);
  k.at(T.x, T.y, T.z, 0.2);
  k.box(1.9, 0.72, 0.7, '#8a5a3a', 0, 0, 0, { ao: 0.3 }).box(2.1, 0.05, 0.9, '#e8896b', 0, 0.72, 0);
  for (let i = 0; i < 9; i++) k.ball(0.14, r.pick(COCO.colors), -0.75 + (i % 5) * 0.27, 0.9 + (i > 4 ? 0.2 : 0), i > 4 ? 0.05 : 0.15, { seg: 9, seg2: 7 });
  for (let i = 0; i < 8; i++) k.add(new THREE.ConeGeometry(0.09, 0.05, 3), '#d9a04a', { p: [0.55 + (i % 4) * 0.11, 0.79 + Math.floor(i / 4) * 0.05, -0.1 + (i % 2) * 0.12], r: [0, i, 0] });
  k.at();
  solids.push({ x: T.x, z: T.z, w: 2.1, d: 0.9, h: 0.8 });
  for (const [x, z] of [[-13, -231.5], [-20.5, -229.5], [-23.5, -217], [-13.5, -214.5]]) { k.box(1.1, 0.06, 1.1, '#3f7f86', x, 0.72, z).cyl(0.06, 0.1, 0.72, '#f1e6cc', x, 0.1, z); for (const [a, b] of [[0.9, 0], [-0.9, 0.1]]) k.cyl(0.19, 0.16, 0.44, '#c8472f', x + a, 0.1, z + b); folk.push([x + 0.9, z, -Math.PI / 2, 'sit'], [x - 0.9, z + 0.1, Math.PI / 2, 'sit']); solids.push({ x, z, r: 0.6, h: 0.7 }); }
  // l'atelier de Vola
  k.at(VOLA[0], 0.1, VOLA[1] - 2.6, 0);
  k.box(12, 0.12, 5.2, '#8d8a80', 0, 0, 0).box(12, 3.3, 0.16, '#2f7f86', 0, 0, -2.5, { ao: 0.2 }).box(0.16, 3.3, 5.2, '#2f7f86', -5.9, 0, 0, { ao: 0.2 }).box(0.16, 3.3, 5.2, '#2f7f86', 5.9, 0, 0, { ao: 0.2 });
  k.box(12.6, 0.1, 7.6, '#a5533f', 0, 3.35, 0.9, { r: [0.07, 0, 0] });
  for (const x of [-5.9, -2, 2, 5.9]) k.box(0.14, 3.1, 0.14, '#f7eedb', x, 0, 4.2);
  k.box(4.6, 0.9, 0.9, '#8a5a3a', 1.6, 0.1, 0.6, { ao: 0.3 }).box(4.8, 0.06, 1.05, '#c79a62', 1.6, 1, 0.6);
  for (let j = 0; j < 3; j++) { k.box(11, 0.06, 0.6, '#c79a62', 0, 0.75 + j * 0.8, -2.1); for (let i = 0; i < 13; i++) { const w = r.range(0.35, 0.62); k.box(w, r.range(0.28, 0.52), 0.35, r.pick(['#b5452c', '#e0b75a', '#3a4540', '#f1e3c4', '#2f5a7d', '#8d9a9c']), -5 + i * 0.83, 0.81 + j * 0.8, -2.1, { ao: 0.2 }); } }
  for (let i = 0; i < 5; i++) { const x = -4.8 + i * 0.95; k.cyl(0.18, 0.24, 0.06, '#f1e3c4', x, 0.12, 1.4).cyl(0.03, 0.03, 0.9, '#c9ccca', x, 0.15, 1.4).add(new THREE.TorusGeometry(0.27, 0.02, 6, 20), '#c9ccca', { p: [x, 1.25, 1.45] }); for (let b = 0; b < 3; b++) k.box(0.11, 0.24, 0.02, '#2f7f86', x + Math.sin(b * 2.1) * 0.12, 1.13 + Math.cos(b * 2.1) * 0.12, 1.44, { r: [0, 0.3, -b * 2.1] }); }
  k.box(0.5, 0.3, 0.32, '#3a4540', 0.4, 1.06, 0.55).box(0.3, 0.12, 0.2, '#e0b75a', 1.4, 1.06, 0.7).cyl(0.02, 0.02, 0.4, '#c8472f', 2.2, 1.08, 0.6, { r: [0, 0, 1.3] }).box(0.42, 0.24, 0.3, '#b5452c', 3.1, 1.06, 0.5);
  k.at();
  solids.push({ x: VOLA[0] + 1.6, z: VOLA[1] - 2, w: 4.8, d: 1, h: 1 }, { x: VOLA[0], z: VOLA[1] - 5.1, w: 12, d: 0.3, h: 3 }, { x: VOLA[0] - 5.9, z: VOLA[1] - 2.6, w: 0.3, d: 5.2, h: 3 }, { x: VOLA[0] + 5.9, z: VOLA[1] - 2.6, w: 0.3, d: 5.2, h: 3 });
  // l'entrée du port
  for (const x of [63.6, 76.4]) k.box(1.3, 6, 1.3, '#f1e6cc', x, 0, GATE, { ao: 0.15 }).box(1.5, 0.3, 1.5, '#b5452c', x, 6, GATE);
  k.box(13, 1.5, 0.5, '#2f6f73', 70, 5.1, GATE);
  root.add(k.build().translateY(0));
  const mob = root.children.at(-1);
  root.remove(mob);
  city.add(mob);
  for (const [t, w, x, y, z, ry, o] of [['PORT DE TOAMASINA', 12, 70, 5.85, GATE + 0.27, 0, { bg: null, fg: '#f7ecd0', font: '700 54px "Alegreya Sans"' }], ['Chez Vola : radios, ventilos, miracles', 8, VOLA[0], 3.55, VOLA[1] + 2.1, 0, { bg: '#f4e6c4', fg: '#246a70', font: '700 34px "Alegreya Sans"' }], ['Gare routière', 7, 0, 3.4, 65, Math.PI, { bg: '#b5452c', fg: '#fff3d8' }]]) { const s = sign(t, { w, h: w / 9, ...o }); s.position.set(x, y, z); s.rotation.y = ry; city.add(s); }
  // derrière la grille : le port, au loin
  const p = new Kit();
  for (let i = 0; i < 46; i++) container(p, r, r.range(24, 78), 0.1 + Math.floor(r() * 3) * 2.58, -276 - Math.floor(r() * 5) * 3, Math.PI / 2);
  for (const [x, z] of [[40, -300], [66, -306], [88, -302]]) { p.box(1, 26, 1, '#d98e32', x - 4, 0, z).box(1, 26, 1, '#d98e32', x + 4, 0, z).box(10, 1.2, 1.4, '#d98e32', x, 22, z).box(1.2, 1.4, 44, '#d98e32', x, 26, z - 8).box(0.8, 9, 0.8, '#d98e32', x, 27, z); }
  root.add(p.build(MAT.solid, { cast: false }));
  const ships = [[260, -260, 0.4, '#7d2f2a'], [330, -60, 2.4, '#24566b']].map(([x, z, ry, c]) => { const m = cargo(r, c); m.position.set(x, -4, z); m.rotation.y = ry; root.add(m); return m; });
  const boats = [[104, -118, 0.4, '#2f7f86'], [109, -131, 1.1, '#b5452c'], [101, -152, 0.2, '#e0b75a'], [112, -176, 0.8, '#4f7d55'], [87, -140, 1.7, '#d98e32']].map(([x, z, ry, c], i) => { const m = pirogue(c); m.position.set(x, i === 4 ? -0.35 : -0.75, z); m.rotation.y = ry; root.add(m); return m; });
  const gulls = terns(root, 7, r, { x: 92, z: -150, R: 34, y: 13 });

  // --- habitants immobiles : étals, bancs, porches
  for (let i = 0; i < 26; i++) { const s = r() < 0.5 ? -1 : 1; const z = r.range(48, -198); if ([-20, -90].some((c) => Math.abs(z - c) < 8)) continue; folk.push([s * r.range(6.6, 7.6), z, r() * 6.3, r.pick(['stand', 'talk', 'phone', 'stand'])]); }
  for (const x of [-20, -31, -57, -36]) folk.push([x, -13.2, r() * 6, 'talk']);
  for (let i = 0; i < 9; i++) folk.push([r.range(76.5, 79), r.range(-100, -250), Math.PI / 2 + r.range(-0.7, 0.7), r.pick(['stand', 'talk'])]);
  const sets = [];
  const brolly = [];
  folk.forEach(([x, z, ry, want], i) => { sets.push({ g: statue({ ...LOOKS[i % LOOKS.length], height: r.range(0.88, 1.02) }, want, { x, y: 0.1, z, ry }), z }); if (want !== 'sit' && i > 16) brolly.push({ p: [x + 0.12, 0.1, z], ry: r() * 6, s: 1, color: new THREE.Color(r.pick(['#c8472f', '#2f6f8f', '#e0b75a', '#7a3b52', '#4f7d55', '#e8896b'])) }); });
  for (let a = 60; a > -270; a -= 55) { const list = sets.filter((s) => s.z <= a && s.z > a - 55); if (list.length) { const kk = new Kit(); kk.parts = list.map((s) => s.g); city.add(kk.build()); } }
  // parapluies et bâches : ils s'ouvrent quand la pluie arrive
  const um = instances(new Kit().add(new THREE.ConeGeometry(0.68, 0.32, 8, 1, true), '#fff', { p: [0, 2.12, 0], ao: 0.2 }).cyl(0.012, 0.012, 1.1, '#555', 0, 1.1, 0).geometry(), MAT.leaf, brolly, { cast: true });
  const tarp = instances(new Kit().box(2.55, 0.34, 1.15, '#2f78b0', 0, 0, 0, { ao: 0.3 }).geometry(), MAT.solid, covers, { cast: true });
  const m4 = new THREE.Matrix4();
  const q4 = new THREE.Quaternion();
  const fit = (mesh, list, v, thin) => { list.forEach((it, i) => { q4.setFromAxisAngle(new THREE.Vector3(0, 1, 0), it.ry); m4.compose(new THREE.Vector3(...it.p), q4, thin ? new THREE.Vector3(1, Math.max(0.001, v), 1) : new THREE.Vector3(Math.max(0.001, v), v > 0.02 ? 1 : 0.001, Math.max(0.001, v))); mesh.setMatrixAt(i, m4); }); mesh.instanceMatrix.needsUpdate = true; mesh.visible = v > 0.01; };
  root.add(um, tarp);

  // --- le reflet : le même décor, retourné sous la chaussée
  const mirror = city.clone(true);
  mirror.scale.y = -1;
  mirror.traverse((o) => { o.castShadow = o.receiveShadow = false; });
  mirror.visible = false;
  root.add(mirror);

  // de loin, on ne garde que l'essentiel
  const parts_ = [...city.children.map((o) => [o, false]), ...mirror.children.map((o) => [o, true])].filter(([o]) => o.isMesh && !o.isInstancedMesh).map(([o, low]) => { o.geometry.computeBoundingSphere(); const s = o.geometry.boundingSphere; return { o, x: s.center.x + o.position.x, z: s.center.z + o.position.z, r: s.radius, max: (o.userData.detail ? 48 : low ? 85 : 400) }; });
  const thin = (cam) => { for (const q of parts_) q.o.visible = Math.hypot(q.x - cam.x, q.z - cam.z) - q.r < q.max; };
  // --- circulation
  const humans = [];
  const cars = [];
  const loops = [[...lane([[0, 48], [0, -246]], 2.1, 2), ...lane([[0, -246], [0, 48]], 2.1, 2)], [...lane([[70, -84], [70, -250]], 2.1, 2), ...lane([[70, -250], [70, -84]], 2.1, 2)], [...lane([[0, 48], [0, -246]], 4, 2), ...lane([[0, -246], [0, 48]], 4, 2)]];
  const drive = (mesh, L, at, v, hl, hw = 0.75) => { root.add(mesh); cars.push({ mesh, path: loops[L], L, s: at * loops[L].length, v, now: v, hl, hw, off: 0, stuck: 0, x: 0, z: 0 }); };
  const riderOn = (mesh, o, y, z, want = 'drive') => { const g = new Kit(); g.parts = [statue(o, want, { y, z })]; mesh.add(g.build()); return mesh; };
  drive(riderOn(bajaj({ body: '#3f9a6b', band: '#f0e0b0' }), LOOKS[1], 0.2, 0.2), 0, 0.56, 5.6, 1.6);
  drive(riderOn(bajaj({ body: '#c8472f', band: '#f0e0b0' }), LOOKS[3], 0.2, 0.2), 0, 0.7, 5.6, 1.6);
  drive(taxi(), 0, 0.83, 5.6, 2.1);
  drive(minibus({ band: '#d98e32' }), 0, 0.31, 5.6, 2.7, 1);
  drive(riderOn(bajaj({ body: '#2f78b0', band: '#f7eedb' }), LOOKS[4], 0.2, 0.2), 1, 0.62, 5.2, 1.6);
  drive(riderOn(bajaj({ body: '#f0b429', band: '#b5452c' }), LOOKS[1], 0.2, 0.2), 1, 0.85, 5.2, 1.6);
  for (const [at, seat] of [[0.24, '#b5452c'], [0.44, '#2f7f86'], [0.62, '#4f7d55'], [0.9, '#e0b75a']]) { const c = riderOn(riderOn(cyclo({ seat }), LOOKS[3], 0.46, -0.62), LOOKS[(at * 10 | 0) % 2 ? 0 : 2], 0.22, 0.56, 'sit'); drive(c, 2, at, 2.3, 1.3, 0.55); }
  const person = (o, x, z, yaw, want = 'stand') => { const h = new Human(o); h.position.set(x, ground(x, z), z); h.yaw = h.root.rotation.y = yaw; h.want = want; root.add(h.root); humans.push(h); return h; };
  const walkers = [[-7, 7, -14], [7, -7, -46], [-7, 7, -70], [-7, 7, -128], [7, -7, -170], [62.5, 77.5, -122], [77.5, 62.5, -196]].map(([a, b, z], i) => { const h = person({ ...LOOKS[(i * 2 + 1) % 6], height: 0.94 }, a, z, 0); h.solid = false; return { h, a, b, z, wait: 1 + i * 1.7 }; });
  const hens = Array.from({ length: 5 }, (_, i) => { const c = ['#c8752f', '#f1e3c4', '#5a3b28'][i % 3]; const m = new Kit().ball(0.13, c, 0, 0.2, 0, { s: [0.8, 0.9, 1.25] }).ball(0.06, c, 0, 0.38, 0.15).box(0.02, 0.06, 0.07, '#c8322f', 0, 0.42, 0.15).add(new THREE.ConeGeometry(0.02, 0.06, 4), '#e0a02c', { p: [0, 0.37, 0.23], r: [Math.PI / 2, 0, 0] }).add(new THREE.ConeGeometry(0.08, 0.24, 5), c, { p: [0, 0.3, -0.18], r: [-0.8, 0, 0] }).cyl(0.01, 0.01, 0.12, '#e0a02c', -0.04, 0, 0).cyl(0.01, 0.01, 0.12, '#e0a02c', 0.04, 0, 0).build(); m.position.set(1.5 + r.range(-1.6, 1.6), 0, -64 + r.range(-1.5, 1.5)); root.add(m); return { m, v: 0, a: r() * 6, t: r() * 3 }; });
  const bako = person({ skin: '#7a4a30', hair: 'tresses', top: '#e9c46a', over: '#b5452c', bottom: '#2f3a52', shoes: '#efe7da', height: 0.95, hat: '#e6cf94', band: '#2f7f86' }, 4.4, 34.5, 0);
  bako.solid = false;
  G.actors.Bako = bako;
  const vola = person({ skin: '#6f4530', hair: 'chignon', top: '#f4f1de', over: '#2f6f73', bottom: '#4a4038', shoes: '#5a3b28', height: 0.94 }, VOLA[0] - 1.9, VOLA[1] + 0.4, 0);
  const soa = person({ skin: '#6a4029', hair: 'chignon', hairColor: '#8d8880', brow: '#8d8880', top: '#e8896b', bottom: '#2f7f86', dress: true, lamba: '#f4d9a8', height: 0.92, build: 1.12 }, T.x - 0.2, T.z - 0.95, 0.2);
  const tojo = person({ skin: '#8a5a3c', hair: 'court', top: '#8fb6d0', bottom: '#39435c', shorts: true, bag: '#b5452c', shoes: '#efe7da', height: 0.76 }, -9.5, -216, 1.6);
  G.actors.Vola = vola; G.actors['Mme Soa'] = soa; G.actors.Tojo = tojo;
  const own = bajaj();
  root.add(own);
  const ghost = own.clone();
  mirror.add(ghost);
  const spray = new THREE.Points(new THREE.BufferGeometry(), new THREE.PointsMaterial({ color: '#e6f3f4', size: 0.1, transparent: true, opacity: 0.75, depthWrite: false }));
  const S = 70;
  const sp = Array.from({ length: S }, () => ({ t: 9, p: new THREE.Vector3(0, -9, 0), v: new THREE.Vector3() }));
  spray.geometry.setAttribute('position', new THREE.BufferAttribute(new Float32Array(S * 3), 3));
  spray.frustumCulled = false;
  root.add(spray);
  const rainfallStep = rainfall(root, r, G.levelName === 'low' ? 700 : 1100);

  const ride = new Ride(G, {
    mesh: own, pillion: bako,
    keep: (o) => clamp(ROADS, o, -0.95),
    ahead: (o) => {
      let free = 99;
      const s = Math.sin(o.yaw);
      const c = Math.cos(o.yaw);
      const test = (x, z, len, half) => { const dx = x - o.x; const dz = z - o.z; const f = dx * s + dz * c; const l = Math.abs(dx * c - dz * s); if (f > 0 && l < 0.75 + half) free = Math.min(free, f - 1.4 - len); };
      for (const a of cars) test(a.x, a.z, a.hl, a.hw);
      for (const w of walkers) if (onRoad(w.h.position.x, w.h.position.z)) test(w.h.position.x, w.h.position.z, 0.3, 0.5);
      return free;
    },
  });
  const parked = { x: 0, z: 0, r: 0.95, h: 0 };
  solids.push(parked);
  ride.place(2.1, 33, Math.PI);

  const walkable = [...ROADS, PLAZA];
  let um0 = -1;
  const place = {
    root, humans, solids, ground, ride, own, bako, vola, soa, tojo, T, cars, walkers, wet: wet ? 0 : 0, rain: 0, wetNow: 0, rainNow: 0, city, mirror,
    spawn: { x: -2.6, z: 45, yaw: Math.PI }, view: 'Toamasina', shadowSpan: 21,
    outside: (x, z) => !walkable.some((q) => inside(q, x, z, 3)),
    keep(q) { const shop_ = [VOLA[0] - 5, VOLA[0] + 5, VOLA[1] - 1, -25]; clamp([...walkable, shop_], q, q === ride ? 0 : 2.5); },
    subjects: [
      { id: 'ravinala', text: 'Ravinala, l’arbre du voyageur', range: 30, pos: () => { const l = [[-27, 5, -209], [-26, 5, -243], [79, 5, -78], [12, 5, 60]].map((a) => V(...a)).sort((a, b) => a.distanceTo(G.nell.position) - b.distanceTo(G.nell.position)); return l[0]; }, fx: { species: 'ravinala' } },
      { id: 'sterne', text: 'Une sterne au-dessus des vagues', range: 60, pos: () => gulls.birds.map((b) => b.g.position).sort((a, b) => a.distanceTo(G.nell.position) - b.distanceTo(G.nell.position))[0], fx: { species: 'sterne' } },
      { id: 'banian', text: 'Le banian de la place', range: 40, pos: () => V(BANYAN[0], 4, BANYAN[1]) },
      { id: 'bajaj', text: 'Le bajaj de Bako', range: 12, pos: () => own.position.clone().add(V(0, 1, 0)) },
    ],
    update(dt, t) {
      const n = G.nell.position;
      thin(G.camera.position);
      gulls.update(t);
      boats.forEach((b, i) => { b.rotation.z = Math.sin(t * 0.9 + i) * 0.05; if (i < 4) b.position.y = -0.72 + Math.sin(t * 0.8 + i * 2) * 0.09; });
      ships.forEach((b, i) => { b.position.x += dt * (i ? -0.5 : 0.4); });
      // circulation
      for (const a of cars) {
        const N = a.path.length;
        let gap = 99;
        for (const b of cars) if (b !== a && b.L === a.L) { const d = ((b.s - a.s + N) % N) * 2 - b.hl - a.hl; if (d < gap) gap = d; }
        const dx = n.x - a.x;
        const dz = n.z - a.z;
        const f = dx * Math.sin(a.ry ?? 0) + dz * Math.cos(a.ry ?? 0);
        const l = Math.abs(dx * Math.cos(a.ry ?? 0) - dz * Math.sin(a.ry ?? 0));
        const me = f > 0 && l < 1.5 ? f - a.hl - 1.5 : 99;
        const want = a.v * (1 - 0.45 * this.rainNow) * Math.min(1, Math.max(0, (Math.min(gap, me) - 0.6) / 5));
        a.stuck = me < 4 ? a.stuck + dt : Math.max(0, a.stuck - dt * 0.6);
        a.now += ((a.stuck > 2.5 ? a.v * 0.5 : want) - a.now) * Math.min(1, dt * 2);
        a.off += ((a.stuck > 2 ? 1.9 : 0) - a.off) * Math.min(1, dt * 1.4);
        a.s = (a.s + (a.now * dt) / 2) % N;
        const i = Math.floor(a.s);
        const u = a.s - i;
        const A = a.path[i];
        const B = a.path[(i + 1) % N];
        const C = a.path[(i + 2) % N];
        const ry = Math.atan2(C[0] - A[0], C[1] - A[1]);
        a.ry = a.ry === undefined ? ry : a.ry + Math.atan2(Math.sin(ry - a.ry), Math.cos(ry - a.ry)) * Math.min(1, dt * 5);
        a.x = A[0] + (B[0] - A[0]) * u - Math.cos(a.ry) * a.off;
        a.z = A[1] + (B[1] - A[1]) * u + Math.sin(a.ry) * a.off;
        a.mesh.position.set(a.x, Math.sin(t * 9 + a.v * i) * 0.006, a.z);
        a.mesh.rotation.y = a.ry;
        a.mesh.visible = Math.hypot(a.x - G.camera.position.x, a.z - G.camera.position.z) < 150;
      }
      // passants qui traversent, quoi qu'il arrive
      for (const w of walkers) {
        const h = w.h;
        const d = Math.hypot(h.position.x - n.x, h.position.z - n.z);
        h.root.visible = d < 95;
        if (d > 95) continue;
        w.wait -= dt;
        if (w.wait > 0) { h.speed = 0; continue; }
        const quick = ride.honked > 0 && d < 16 ? 1.9 : 1;
        const v = (this.rainNow > 0.4 ? 3.6 : 1.25) * quick;
        const s = Math.sign(w.b - h.position.x);
        h.position.x += s * v * dt;
        h.position.y = ground(h.position.x, h.position.z);
        h.yaw = (s * Math.PI) / 2;
        h.speed = v;
        if (Math.abs(w.b - h.position.x) < 0.1) { [w.a, w.b] = [w.b, w.a]; w.wait = r.range(2, 6); h.speed = 0; h.yaw += Math.PI; }
      }
      for (const h of hens) {
        const dx = h.m.position.x - n.x;
        const dz = h.m.position.z - n.z;
        const d = Math.hypot(dx, dz);
        h.t -= dt;
        if (d < 7) { h.a = Math.atan2(h.m.position.x > 0 ? 1 : -1, dz * 0.15); h.v = 3.4; h.t = 1.2; } else if (h.t < 0) { h.t = r.range(0.8, 3); h.v = r() < 0.5 ? 0.35 : 0; h.a += r.range(-1.2, 1.2); }
        if (h.t < 0.4 && d > 7) h.v *= 0.9;
        h.m.position.x = Math.min(7.6, Math.max(-7.6, h.m.position.x + Math.sin(h.a) * h.v * dt));
        h.m.position.z = Math.min(-58, Math.max(-72, h.m.position.z + Math.cos(h.a) * h.v * dt));
        h.m.position.y = ground(h.m.position.x, h.m.position.z) + (h.v > 1 ? Math.abs(Math.sin(t * 16 + h.a)) * 0.14 : 0);
        h.m.rotation.set(h.v < 0.2 ? Math.max(0, Math.sin(t * 3 + h.a)) * 0.5 : 0, h.a, 0);
      }
      // la pluie, puis ce qu'elle laisse
      this.rainNow += Math.sign(this.rain - this.rainNow) * Math.min(Math.abs(this.rain - this.rainNow), dt * 0.35);
      this.wetNow += Math.sign(this.wet - this.wetNow) * Math.min(Math.abs(this.wet - this.wetNow), dt * 0.16);
      road.u.uWet.value = this.wetNow;
      mirror.visible = this.wetNow > 0.06 && G.camera.position.y < 14;
      rainfallStep(dt, this.rainNow, G.camera.position, n);
      if (Math.abs(um0 - this.rainNow) > 0.004) { um0 = this.rainNow; const v = Math.min(1, this.rainNow * 1.6); fit(um, brolly, v); fit(tarp, covers, v, true); }
      parked.x = ride.on ? -999 : ride.x; parked.z = ride.z;
      ghost.position.copy(own.position); ghost.rotation.copy(own.rotation);
      // gerbes d'eau derrière les roues
      const fast = this.wetNow > 0.3 ? Math.abs(ride.v) : 0;
      const a = spray.geometry.attributes.position;
      sp.forEach((o, i) => {
        o.t += dt;
        if (o.t > 0.55 && r() < fast * 0.05) { o.t = 0; const s = i % 2 ? 1 : -1; o.p.set(ride.x - Math.sin(ride.yaw) * 0.85 + Math.cos(ride.yaw) * s * 0.55, 0.05, ride.z - Math.cos(ride.yaw) * 0.85 - Math.sin(ride.yaw) * s * 0.55); o.v.set(Math.cos(ride.yaw) * s * r.range(0.6, 2) - Math.sin(ride.yaw) * 0.8, r.range(1.2, 2.6) * Math.min(1, fast / 7), -Math.sin(ride.yaw) * s * r.range(0.6, 2) - Math.cos(ride.yaw) * 0.8); }
        if (o.t < 0.55) { o.v.y -= dt * 9; o.p.addScaledVector(o.v, dt); } else o.p.y = -9;
        a.setXYZ(i, o.p.x, o.p.y, o.p.z);
      });
      a.needsUpdate = true;
      if (fast > 3 && (this.wash = (this.wash ?? 0) - dt) < 0) { this.wash = r.range(0.5, 1.4); G.audio.fx('wash'); }
    },
  };
  return place;
}

/** Outils de mise en scène partagés par les deux traversées de la ville. */
function helpers(G, P) {
  const { ui, audio } = G;
  const R = P.ride;
  const spot = (id, pos, label, run, o = {}) => P.spots.push({ id, pos, label, run, ...o });
  const gone = (id) => { P.spots = P.spots.filter((s) => s.id !== id); };
  const next = () => { const q = R.route[Math.min(R.route.length - 1, R.i + 3)]; return q ? V(q[0], 1.6, q[1]) : null; };
  const chat = (text) => G.think(`Bako : « ${text} »`);
  /** Roule jusqu'au bout du trajet. `lines` : [distance parcourue, réplique]. */
  const roll = async (route, goal, hint, lines = [], pos = next) => {
    R.start(route);
    R.auto = P.auto ?? false;
    const from = R.dist;
    G.goal(goal, hint, pos);
    let i = 0;
    let help = 0;
    await G.until((dt) => {
      if (!G.busy && !ui.endLine && i < lines.length && R.dist - from > lines[i][0]) { const l = lines[i++][1]; if (typeof l === 'function') l(); else chat(l); }
      help += R.v < 0.4 && !G.busy ? dt : -help;
      if (help > 14) { help = -30; ui.toast('Bloqué ?', 'Recule un peu, ou appuie sur Espace : le bajaj suivra la rue tout seul.'); }
      return R.done;
    });
    P.auto = R.auto;
    R.hold = true;
    await G.until(() => Math.abs(R.v) < 0.25);
    R.hold = false;
  };
  const mount = async (route) => { await G.fade(1, 0.35); R.start(route); G.placeCamera(1, true); audio.fx('keys'); await G.fade(0, 0.5); };
  return { spot, gone, chat, roll, mount, R };
}

const FIRST = [[0, 33], [0, -90], [70, -90], [70, -146]];
const TO_GATE = [[70, -146], [70, -254]];

export const arrive = {
  build: (G) => build(G, false),
  async script(G, P) {
    const { ui, audio, nell, state } = G;
    const f = state.flags;
    const { spot, gone, roll, mount, R } = helpers(G, P);
    G.withBag = true;
    G.dress();
    audio.ambience('coast');
    audio.music('bright', [16, 30]);
    f.c2 = 'start';
    G.cine(true);
    nell.lookAt = V(0, 2, -60);
    G.shot(V(30, 34, 74), V(28, 0, -40), { to: V(-6, 5.2, 56), lookTo: V(0, 2.4, -30), time: 10, fov: 52 });
    ui.fade(0, 2);
    audio.fx('title');
    await G.wait(1.4);
    ui.card(`${waveMark()}<h1>La chanson du quai</h1><h2>Chapitre 2 : Toamasina</h2>`);
    await G.wait(6);
    ui.card('');
    await G.wait(2.4);
    G.shot(V(-0.6, 1.75, 41.4), nell.head(), { to: V(-1.2, 1.7, 41.8), time: 5, fov: 38 });
    G.think('Une nuit de taxi-brousse. L’air est tiède, il sent le sel et le beignet.');
    await G.wait(4.6);
    nell.lookAt = null;
    G.cine(false);
    G.yaw = 0;
    G.goal('Trouver un bajaj pour aller au port', 'Le bajaj jaune est garé juste devant toi, sur l’avenue. Sa conductrice te fait signe.', V(4.4, 2.1, 34.5));
    P.bako.want = 'wave';
    let go;
    const talked = new Promise((x) => { go = x; });
    spot('bako', V(4.4, 1.4, 34.5), 'Parler à la conductrice', async () => { gone('bako'); P.bako.want = 'stand'; await G.say('bakoMeet'); go(); }, { r: 3.3 });
    await G.ask(talked);
    await mount(lane(FIRST));
    ui.toast('Conduire le bajaj', `${ui.key('forward')} pour avancer, ${ui.key('left')} et ${ui.key('right')} pour tourner. ${ui.key('use')} pour klaxonner.`);
    await G.wait(0.5);
    ui.toast('Tu préfères regarder ?', 'Appuie sur Espace : le bajaj suit la rue tout seul.');
    await roll(lane(FIRST), 'Conduire jusqu’au bord de mer', 'Descends l’avenue des cocotiers, puis tourne à droite, vers la mer. Suis la flèche dorée.', [
      [16, 'Le frein, c’est la pédale. Et si ça ne marche pas, c’est la prière.'],
      [62, 'Doucement avec les poules. Elles sont à la dame de la pharmacie.'],
      [105, 'Après les fanions, à droite. La mer est au bout. Elle est toujours au bout.'],
      [165, () => G.think('Et d’un coup, entre deux maisons, une ligne bleue.')],
    ]);
    // face à la mer
    R.stop();
    nell.position.set(78.4, 0.1, -148.4); nell.yaw = nell.root.rotation.y = Math.PI / 2;
    P.bako.position.set(77.2, 0.1, -146.2); P.bako.yaw = P.bako.root.rotation.y = 1.8;
    G.cine(true);
    G.goal('');
    G.shot(V(74.2, 2.7, -152.5), V(92, 0.9, -142), { to: V(75.2, 2.2, -151.4), lookTo: V(95, 0.9, -140), time: 8, fov: 50 });
    await G.wait(1);
    G.think('sea');
    await G.wait(5.4);
    audio.fx('buzz');
    ui.caption('Le téléphone vibre');
    await G.wait(1);
    G.cine(false);
    await G.say('cutMessage', { phone: true });
    await mount(lane(TO_GATE));
    await roll(lane(TO_GATE), 'Rejoindre l’entrée du port', 'Longe la mer. Le grand portique bleu-vert est tout au bout.', [[12, 'Les bateaux que tu vois au large attendent leur place. Comme tout le monde.'], [66, 'Voilà le portique. Je t’attends à l’entrée. Je surveille la sieste.']]);
    await G.fade(1, 1);
    return 'quay';
  },
};

const TO_TREE = [[70, -250], [70, -230], [5, -230]];
const TO_VOLA = [[5, -230], [0, -230], [0, -20], [VOLA[0], -20]];
const BACK = [[VOLA[0], -20], [0, -20], [0, -90], [70, -90], [70, -254]];

export const downpour = {
  build: (G) => build(G, true),
  async script(G, P) {
    const { ui, audio, nell, state } = G;
    const f = state.flags;
    const { spot, gone, roll, mount, R, chat } = helpers(G, P);
    G.withBag = true;
    G.dress();
    audio.ambience('coast');
    audio.music('bright', [20, 36]);
    G.sky.blend('storm', 90); // le ciel se charge lentement
    R.place(67.9, -251, 0);
    G.busy++;
    R.start(lane(TO_TREE));
    G.placeCamera(1, true);
    ui.fade(0, 1.2);
    ui.card('<h2>Chez Vola</h2><p>Par le grand banian, puisque la rue du bas est bouchée</p>', 'place');
    await G.wait(2.6);
    ui.card('');
    G.busy--;
    await roll(lane(TO_TREE), 'Aller jusqu’au grand banian', 'Remonte la rue du port, puis tourne à droite. L’arbre est au bout, impossible de le rater.', [[14, 'Mardi, j’ai fait ce trajet dans l’autre sens. Avec ta caisse sur les genoux du siège.']]);
    R.stop();
    nell.position.set(1.5, 0, -227.2); P.bako.position.set(3.4, 0, -228.4);
    P.bako.yaw = -1.2;
    G.yaw = Math.PI / 2;
    G.save();
    chat('Cinq minutes. Le moteur a chaud. Moi aussi.');
    G.goal('Souffler sous le banian, puis repartir', 'Tu peux parler à la dame des tables et à l’écolier. Quand tu es prêt, reviens au bajaj.', () => (f.coco || P.sat ? V(R.x, 2, R.z) : V(P.T.x, 1.9, P.T.z)));
    spot('soa', V(P.T.x, 1.25, P.T.z + 0.1), 'S’arrêter à la table', async () => {
      P.sat = true;
      await G.say('soa', { stay: true });
      P.soa.yaw = 0.2;
      if (f.coco && !P.drank) { P.drank = true; nell.hold('cup'); nell.want = 'rub'; audio.fx('cup'); G.think('Froide, un peu salée. Je crois que je n’ai jamais rien bu d’aussi bon.'); await G.wait(2.4); nell.hold(null); nell.want = 'stand'; }
    }, { r: 2.7 });
    spot('tojo', V(-9.5, 1.1, -216), 'Parler à l’écolier', async () => { gone('tojo'); await G.say('tojo'); P.tojo.yaw = 1.6; }, { r: 2.4 });
    spot('banyan', V(BANYAN[0], 1.6, BANYAN[1]), 'Toucher le grand arbre', async () => { gone('banyan'); nell.face(V(BANYAN[0], 0, BANYAN[1])); nell.want = 'tree'; await G.wait(0.4); G.think('banyan'); await G.wait(1.8); nell.want = 'stand'; }, { r: 4.2 });
    let go;
    const ready = new Promise((x) => { go = x; });
    spot('bajaj', V(R.x, 1.3, R.z), 'Repartir chez Vola', async () => { gone('bajaj'); go(); }, { r: 2.8 });
    await G.ask(ready);

    // --- l'averse
    const way = lane(TO_VOLA);
    await mount(way);
    G.sky.blend('storm', 9);
    audio.music(null);
    const pour = () => {
      P.rain = 1; P.wet = 0.72; R.slow = 0.66;
      audio.fx('thunder'); audio.loopRain(2.2);
      ui.caption('Le ciel s’ouvre d’un coup');
      wind.uWind.value = 1.25;
      chat('Ah. La voilà. Remonte tes pieds, et prie pour ma bâche !');
    };
    await roll(way, 'Descendre l’avenue jusque chez Vola', 'Tout droit sous les cocotiers, puis à droite après les fanions. L’atelier a un grand auvent.', [
      [22, pour],
      [70, () => ui.caption('Les marchands tirent leurs bâches, les parapluies s’ouvrent')],
      [82, () => G.think('Tout le monde court. Personne ne s’énerve. La pluie a l’air d’avoir ses habitudes.')],
      [140, () => { audio.fx('thunder'); chat('Mardi, c’était pire. Mardi, il pleuvait de bas en haut.'); }],
    ]);
    R.stop();
    nell.position.set(VOLA[0] + 0.3, 0.1, VOLA[1] + 3.2); P.bako.position.set(VOLA[0] + 1.9, 0.1, VOLA[1] + 2.4); P.bako.yaw = -2.4;
    G.yaw = 0.2;
    G.save();
    audio.loopRain(1.4);
    G.goal('Parler à Vola', 'Elle est dans son atelier, juste sous l’auvent.', V(VOLA[0] - 1.9, 2.1, VOLA[1] + 0.4));
    let met;
    const seen = new Promise((x) => { met = x; });
    spot('vola', V(VOLA[0] - 1.9, 1.4, VOLA[1] + 0.5), 'Parler à Vola', async () => { gone('vola'); await G.say('vola'); met(); }, { r: 2.8 });
    await G.ask(seen);
    ui.toast('Le filtre de Vola', 'Il se branche sur l’enregistreur. Tu en auras besoin au port.');
    // le trajet de la caisse
    G.busy++;
    G.unlock();
    nell.want = 'read'; nell.hold('book');
    await G.ask(ui.puzzle(TRAIL, TRAIL_ORDER, { cls: 'trail', head: 'Le voyage de la caisse V-2', sub: (c) => `d’après ${c[1]}`, tip: 'Remets les étapes dans l’ordre, d’après ce que chacun t’a raconté.', bad: 'Ça ne colle pas. Où la caisse a-t-elle commencé ?', near: 'Ça ne colle pas encore. Les étapes bien placées sont en vert.' }));
    G.lock();
    nell.want = 'stand'; nell.hold(null);
    G.busy--;
    f.trail = true;
    G.think('Personne ne l’a volée. Elle a juste pris la pluie, et chacun a fait un petit bout de l’erreur.');
    await G.wait(4.5);

    // --- le soleil revient
    G.cine(true);
    G.goal('');
    P.rain = 0; P.wet = 1; R.slow = 1;
    audio.loopRain(0);
    G.sky.blend('after', 6);
    wind.uWind.value = 0.4;
    ui.caption('La pluie s’arrête aussi vite qu’elle est venue');
    R.place(VOLA[0] + 3, -17.9, Math.PI / 2);
    P.bako.position.set(VOLA[0] + 4.6, 0, -19.6); P.bako.yaw = -2.2;
    G.shot(V(-0.4, 6.4, -4), V(0.4, 1, -44), { to: V(-0.8, 1.15, -14), lookTo: V(0.6, 2.6, -60), time: 10, fov: 50 });
    await G.wait(3.6);
    audio.music('wonder', [7, 12]);
    await G.wait(5.4);
    G.cine(false);
    chat('Viens. Regarde ça. Ça ne dure jamais longtemps.');
    await mount(lane(BACK));
    await roll(lane(BACK), 'Retourner au port par l’avenue', 'Reprends l’avenue des cocotiers, puis à droite vers la mer, et tout droit jusqu’au portique.', [
      [52, () => G.think('La rue a disparu. On roule sur le ciel.')],
      [120, 'Quand j’étais petite, je croyais qu’il y avait une deuxième ville dessous. Avec un deuxième moi, qui conduisait mieux.'],
      [225, 'Bon. Le port. Tu sais ce que tu vas dire, là-bas ?'],
    ]);
    await G.fade(1, 1.2);
    return 'night';
  },
};
