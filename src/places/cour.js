// La cour de la coopérative : la cuve et la table, l'odeur à suivre, le contrat, puis la pluie.
import * as THREE from 'three';
import { Kit, MAT, instances, leafCluster, relief, rng, roofGeometry, smooth, wind } from '../world/kit.js';
import { bigTrees, treeFerns } from '../world/plants.js';
import { LOOKS, crate, palms, rainfall, ravinala, sign, statue } from '../world/coast.js';
import { dot, smoke } from '../world/city.js';
import { Human } from '../world/human.js';
import { bananas, bundle, haze, hen, jeep, rackLegs, ribbon, stiltHouse, trayGeometry, vines } from '../world/vanilla.js';
import { SMELLS, closed } from '../content/chapitre3.js';
import { matchKnots, readContract, sortPods } from '../gestes.js';
import { Take } from '../core/recorder.js';
import { waveMark } from '../ui.js';
import { V } from '../game.js';

const TABLE = [2, -11];
const DRY = [-10.5, -13.2]; // le séchoir et son toit
const BOX = [-18.4, -4]; // le vieux grenier
const CHEST = [BOX[0] + 0.6, BOX[1] + 0.92]; // la malle, entre deux pilotis
const VAT = [10, -2.6];
const CLOVE = [16.8, 5.4];
const COFFEE = [-15.4, 11.4];
const RACKS = [];
for (const z of [-6, -2.4, 1.2, 4.8]) for (const x of [-15.2, -13, -10.8, -8.6, -6.4]) RACKS.push([x, z]);

export function ground(x, z) {
  const d = Math.max(0, Math.hypot(x * 0.95, z * 1.05) - 24);
  return relief(x * 1.7, z * 1.7) * 0.05 + d * 0.1 + relief(x, z) * 2.2 * smooth(6, 40, d) + smooth(20, 90, d) * 16;
}

/** Une affiche peinte : le visage de Perline, qui n'avait donné que ses mains. */
function poster() {
  const c = document.createElement('canvas');
  c.width = 640; c.height = 420;
  const x = c.getContext('2d');
  const g = x.createLinearGradient(0, 0, 0, 420);
  g.addColorStop(0, '#f6c65a'); g.addColorStop(1, '#e8893c');
  x.fillStyle = g; x.fillRect(0, 0, 640, 420);
  x.fillStyle = 'rgba(255,240,200,.5)';
  for (let i = 0; i < 16; i++) { x.save(); x.translate(200, 210); x.rotate(i * 0.3927); x.fillRect(-9, 0, 18, 520); x.restore(); }
  const ball = (cx, cy, rx, ry, col, rot = 0) => { x.fillStyle = col; x.beginPath(); x.ellipse(cx, cy, rx, ry, rot, 0, 7); x.fill(); };
  ball(200, 470, 170, 140, '#2f7f86'); ball(200, 92, 48, 40, '#3a3532'); ball(200, 185, 108, 118, '#3a3532'); ball(200, 215, 90, 108, '#7a4c33');
  for (const s of [-1, 1]) { ball(200 + s * 36, 200, 15, 9, '#fff6e6'); ball(200 + s * 36, 201, 7, 8, '#1b110c'); x.strokeStyle = '#3a3532'; x.lineWidth = 6; x.beginPath(); x.arc(200 + s * 36, 200, 26, 4.1, 5.3); x.stroke(); ball(200 + s * 95, 225, 9, 13, '#e6b84a'); }
  x.strokeStyle = '#fff6e6'; x.lineWidth = 13; x.beginPath(); x.arc(200, 238, 40, 0.35, 2.8); x.stroke();
  x.fillStyle = '#5a1f14'; x.textAlign = 'left'; x.font = '700 74px Alegreya'; x.fillText('Perline', 340, 170); x.font = '500 38px Alegreya'; x.fillText('« Ma vanille,', 340, 235); x.fillText('mon sourire. »', 340, 280);
  x.font = '700 24px "Alegreya Sans"'; x.fillText('Maison Vasseur & Fils, desserts', 340, 380);
  const map = new THREE.CanvasTexture(c);
  map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 4;
  return new THREE.Mesh(new THREE.PlaneGeometry(4.6, 3.02), new THREE.MeshLambertMaterial({ map, side: THREE.DoubleSide }));
}

function build(G, mode) {
  const root = new THREE.Group();
  const r = rng(414);
  const f = G.state.flags;
  const deal = mode === 'moons' ? f.contract ?? 'collective' : null;
  const lamp = mode === 'lamps';
  G.sky.set({ yard: 'sava', trace: 'after', lamps: 'night', moons: 'sava' }[mode]);
  if (lamp) G.sky.lift = 1.15;
  wind.uWind.value = 0.28;
  const solids = [];
  const k = new Kit();

  // --- terrain rouge et collines
  const geo = new THREE.PlaneGeometry(260, 260, 96, 96).rotateX(-Math.PI / 2);
  const p = geo.attributes.position;
  const col = new Float32Array(p.count * 3);
  const c = new THREE.Color();
  for (let i = 0; i < p.count; i++) {
    const s = 0.55 + 0.45 * Math.abs(p.getX(i)) / 130; // maille plus fine au centre
    p.setX(i, p.getX(i) * s); p.setZ(i, p.getZ(i) * (0.55 + 0.45 * Math.abs(p.getZ(i)) / 130));
    const x = p.getX(i);
    const z = p.getZ(i);
    p.setY(i, ground(x, z) - 0.01);
    const d = Math.hypot(x, z);
    c.set('#b8744a').lerp(new THREE.Color('#cf9464'), 0.5 + relief(x * 4, z * 4) * 0.6).lerp(new THREE.Color('#6f8f40'), smooth(19, 27, d + relief(x * 5, z * 5) * 3)).lerp(new THREE.Color('#4d7a3c'), smooth(34, 70, d));
    c.multiplyScalar(0.94 + r() * 0.1).toArray(col, i * 3);
  }
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  geo.computeVertexNormals();
  const land = new THREE.Mesh(geo, MAT.solid);
  land.receiveShadow = true;
  root.add(land);

  // --- le hangar de tri
  const [tx, tz] = TABLE;
  k.at(tx, 0, tz);
  k.box(12.6, 0.06, 6.6, '#c99a6c', 0, 0, 0);
  for (const x of [-6, -2, 2, 6]) for (const z of [-3, 3]) { k.box(0.17, 2.9, 0.17, '#7a5638', x, 0, z); solids.push({ x: tx + x, z: tz + z, r: 0.14, h: 2.9 }); }
  k.add(roofGeometry(13.6, 1.9, 8), '#a5533f', { p: [0, 2.9, 0], ao: 0.3 });
  for (let x = -6.6; x <= 6.6; x += 0.6) for (const s of [-1, 1]) k.box(0.05, 0.03, 4.4, '#8a4232', x, 3.86, s * 2, { r: [s * 0.443, 0, 0] });
  for (const z of [-3, 3]) k.box(12.4, 0.12, 0.12, '#6b4a30', 0, 2.8, z);
  k.box(8.6, 0.09, 1.25, '#b98a56', 0, 0.76, 0, { ao: 0.2 });
  for (const x of [-4, 0, 4]) for (const z of [-0.45, 0.45]) k.box(0.09, 0.76, 0.09, '#8a6642', x, 0, z);
  k.box(8.6, 0.07, 0.36, '#94704a', 0, 0.42, -1.15);
  for (const x of [-3.9, 0, 3.9]) k.box(0.08, 0.42, 0.3, '#6b4f38', x, 0, -1.15);
  for (let i = 0; i < 9; i++) { const x = -3.8 + i * 0.95; k.box(0.62, 0.02, 0.8, ['#7a3428', '#5a4a3a', '#6b4630'][i % 3], x, 0.85, 0); for (let j = 0; j < 9; j++) k.add(new THREE.CylinderGeometry(0.012, 0.01, 0.34, 5), r.pick(['#2b1610', '#3a2117', '#6b2f1c']), { p: [x - 0.24 + j * 0.06, 0.88 + (j % 3) * 0.008, r.range(-0.15, 0.15)], r: [Math.PI / 2, 0, r.range(-0.2, 0.2)] }); }
  k.at();
  for (let i = 0; i < 7; i++) bundle(k, tx - 3.6 + i * 1.1, 0.91, tz + 0.46, 1.57, 0.9);
  solids.push({ x: tx, z: tz, w: 8.7, d: 1.3, h: 0.85 }, { x: tx, z: tz - 1.15, w: 8.6, d: 0.4, h: 0.45 });
  for (const [x, y, z] of [[7.1, 0, -12.8], [7.15, 0, -11.9], [7.1, 0.66, -12.3]]) crate(k, x, y, z, 0.78, 0.05, '#c9a26a', deal && y ? '#d8412c' : '#f4ecd8');
  solids.push({ x: 7.1, z: -12.35, w: 0.9, d: 1.8, h: 1.4 });

  // --- le séchoir : son toit raconte ce qui a été décidé
  const [dx, dz] = DRY;
  k.at(dx, 0, dz);
  for (const x of [-3.8, 0, 3.8]) for (const z of [-2, 2]) k.box(0.16, 2.5, 0.16, '#7a5638', x, 0, z);
  for (let y = 0; y < 3; y++) for (const z of [-1, 0.9]) { k.box(7.4, 0.05, 0.95, '#a07a4e', 0, 0.55 + y * 0.6, z); for (let i = 0; i < 26; i++) k.box(0.05, 0.03, 0.62, r.pick(['#2b1610', '#3a2117', '#44261a']), -3.5 + i * 0.28, 0.6 + y * 0.6, z); }
  const slope = Math.atan2(1.5, 2.7);
  for (let i = 0; i < 8; i++) for (const s of [-1, 1]) {
    const x = -3.95 + i * 1.13;
    const fresh = deal === 'exclusive' || (deal === 'refuse' && i < 4) || (deal === 'collective' && i % 2 === 0);
    const hole = !fresh && (i * 3 + (s > 0 ? 1 : 0)) % 7 === 2;
    if (hole) continue;
    k.box(1.1, 0.05, 3.15, fresh ? '#c9d3d4' : ['#8f5a3f', '#7d4a34', '#9a6a4a'][(i + (s > 0 ? 1 : 0)) % 3], x, 3.2, s * 1.35, { r: [s * slope, 0, 0] });
  }
  for (let i = 0; i < 5; i++) for (const s of [-1, 1]) k.box(0.08, 0.08, 3.1, '#6b4a30', -4 + i * 2, 3.1, s * 1.35, { r: [s * slope, 0, 0] });
  k.at();
  solids.push({ x: dx, z: dz, w: 8, d: 4.3, h: 3 });
  if (deal === 'refuse') { for (const s of [-0.22, 0.22]) k.box(0.06, 4, 0.06, '#c9a26a', dx + 1.4 + s, 0, dz + 3.2, { r: [-0.28, 0, 0] }); for (let i = 0; i < 9; i++) k.box(0.48, 0.05, 0.05, '#c9a26a', dx + 1.4, 0.3 + i * 0.4, dz + 3.72 - i * 0.115); }

  // --- la cuve
  const [vx, vz] = VAT;
  k.at(vx, 0, vz);
  for (const x of [-1.6, 1.6]) for (const z of [-1.4, 1.4]) { k.box(0.13, 2.5, 0.13, '#7a5638', x, 0, z); solids.push({ x: vx + x, z: vz + z, r: 0.12, h: 2.5 }); }
  k.add(roofGeometry(4.2, 0.95, 3.8), '#c4a26c', { p: [0, 2.5, 0], ao: 0.35, tint: '#a8855a' });
  for (let i = 0; i < 7; i++) { const a = i * 0.9; k.ball(0.24, ['#6d675e', '#7d766b', '#5c564e'][i % 3], Math.cos(a) * 0.62, 0.13, Math.sin(a) * 0.62, { s: [1, 0.8, 1], seg: 8, seg2: 6 }); }
  k.cyl(0.66, 0.6, 0.8, '#5a6266', 0, 0.24, 0, { seg: 20, ao: 0.35 }).add(new THREE.TorusGeometry(0.66, 0.03, 6, 22), '#7d8488', { p: [0, 1.04, 0], r: [Math.PI / 2, 0, 0] }).cyl(0.62, 0.62, 0.01, '#a9b08a', 0, 0.94, 0, { seg: 20 });
  for (let i = 0; i < 4; i++) k.cyl(0.045, 0.055, 0.9, '#6b4a30', 0.55 + i * 0.09, 0.05 + (i % 2) * 0.09, 0.8, { r: [1.2, 0.35 - i * 0.2, 0.2], seg: 6 });
  k.at();
  solids.push({ x: vx, z: vz, r: 0.85, h: 1 });
  // malles à couvertures
  for (const [x, z, q] of [[13.2, -1.6, 0], [13.3, 0.1, 1]]) { k.box(1.15, 0.72, 1.25, '#94704a', x, 0, z, { ao: 0.25 }).box(1.2, 0.09, 1.3, ['#7a3428', '#5a4a3a'][q], x, 0.72, z).box(1.25, 0.32, 0.5, ['#8a4a36', '#6b5846'][q], x, 0.5, z + 0.42); solids.push({ x, z, w: 1.2, d: 1.35, h: 0.85 }); }

  // --- claies au soleil
  const tray = trayGeometry(r);
  const trays = [];
  RACKS.forEach(([x, z], i) => {
    rackLegs(k, x, z);
    solids.push({ x, z, w: 1.6, d: 0.9, h: 0.85 });
    if (mode === 'moons' ? i >= 8 : !lamp) trays.push([x, z]);
  });
  const trayMat = MAT.solid;
  const trayMesh = (x, z) => { const m = new THREE.Mesh(tray, trayMat); m.castShadow = m.receiveShadow = true; m.position.set(x, 0.76, z); root.add(m); return m; };
  const loads = mode === 'moons' ? trays.map(([x, z]) => ({ mesh: trayMesh(x, z), x, z, state: 'out' })) : [];
  if (mode !== 'moons' && trays.length) root.add(instances(tray.clone(), MAT.solid, trays.map(([x, z]) => ({ p: [x, 0.76, z] })), { cast: true, receive: true }));

  // --- le vieux grenier et la malle scellée
  const [bx, bz] = BOX;
  k.at(bx - 0.4, 0, bz, 1.57); stiltHouse(k, r, { w: 4, d: 3, lift: 1.7, h: 1.7, roof: '#b8905a', wall: '#8f7350', stairs: false }); k.at();
  for (const [x, z] of [[-1.7, -1.7], [-1.7, 1.7], [0.9, -1.7], [0.9, 1.7]]) solids.push({ x: bx + x, z: bz + z, r: 0.16, h: 1.3 });
  solids.push({ x: bx - 1.6, z: bz, w: 1.4, d: 4, h: 3 });
  // les maisons autour
  for (const [x, z, ry, w] of [[16.5, -13, -0.6, 5], [21.5, -3.5, -1.5, 4.6], [22, 13, -2.2, 5.2], [-22, 15, 2.3, 4.8], [-24.5, 5, 1.6, 5], [-20, -15.5, 0.8, 4.6], [27, -14, -0.9, 5], [6, -24, 0, 5], [-7, -24.5, 0.1, 5.4]]) { k.at(x, ground(x, z), z, ry); stiltHouse(k, r, { w }); k.at(); solids.push({ x, z, w: w + 0.4, d: 5, ry, h: 3 }); }
  // girofle sur sa natte, café dans sa poêle, poulailler, puits, banc
  k.box(3, 0.03, 2.1, '#d9bd84', CLOVE[0], 0.02, CLOVE[1]).box(2.6, 0.04, 1.7, '#7a3a22', CLOVE[0], 0.03, CLOVE[1]);
  const buds = [];
  for (let i = 0; i < 260; i++) buds.push({ p: [CLOVE[0] + r.range(-1.25, 1.25), 0.085, CLOVE[1] + r.range(-0.8, 0.8)], ry: r() * 6, s: r.range(0.8, 1.3), tilt: [1.4, r() * 3] });
  root.add(instances(new Kit().cyl(0.012, 0.009, 0.075, '#6b2f1c', 0, 0, 0, { seg: 4 }).ball(0.017, '#a8562c', 0, 0.082, 0, { seg: 5, seg2: 4 }).geometry(), MAT.solid, buds));
  k.at(COFFEE[0], 0, COFFEE[1]);
  for (let i = 0; i < 3; i++) k.ball(0.17, '#6d675e', Math.cos(i * 2.1) * 0.35, 0.09, Math.sin(i * 2.1) * 0.35, { seg: 7, seg2: 5 });
  k.add(new THREE.SphereGeometry(0.52, 18, 6, 0, 6.29, Math.PI * 0.62, Math.PI * 0.38), '#2a2c2e', { p: [0, 0.68, 0] }).cyl(0.4, 0.4, 0.02, '#4a2d18', 0, 0.38, 0, { seg: 16 }).cyl(0.03, 0.03, 0.7, '#8a6642', 0.75, 0.42, 0, { r: [0, 0, 1.45], seg: 6 });
  k.at(-18.9, 0, 12.6, 1.2);
  k.box(2.2, 1.1, 1.5, '#a8855a', 0, 0.5, 0, { ao: 0.3 }).add(roofGeometry(2.7, 0.6, 2.1), '#c4a26c', { p: [0, 1.6, 0] }).box(0.6, 0.7, 0.05, '#33241a', 0, 0.55, 0.76);
  for (const x of [-0.95, 0.95]) for (const z of [-0.6, 0.6]) k.box(0.09, 0.5, 0.09, '#6b4f38', x, 0, z);
  k.at();
  solids.push({ x: COFFEE[0], z: COFFEE[1], r: 0.6, h: 0.6 }, { x: -18.9, z: 12.6, r: 1.4, h: 1.8 });
  k.cyl(0.72, 0.78, 0.75, '#9a9284', -3.4, 0, 11.6, { seg: 16, ao: 0.3 }).cyl(0.58, 0.58, 0.02, '#26343a', -3.4, 0.74, 11.6, { seg: 16 });
  for (const s of [-0.75, 0.75]) k.box(0.1, 2, 0.1, '#7a5638', -3.4 + s, 0, 11.6);
  k.box(1.8, 0.1, 0.1, '#7a5638', -3.4, 2, 11.6).cyl(0.1, 0.1, 0.8, '#94704a', -3.4, 1.35, 11.6, { r: [0, 0, 1.57], seg: 8 });
  solids.push({ x: -3.4, z: 11.6, r: 0.85, h: 0.8 });
  k.box(2.2, 0.08, 0.45, '#94704a', 9.6, 0.42, 12).box(0.1, 0.42, 0.4, '#6b4f38', 8.8, 0, 12).box(0.1, 0.42, 0.4, '#6b4f38', 10.4, 0, 12);
  solids.push({ x: 9.6, z: 12, w: 2.3, d: 0.5, h: 0.5 });
  // panneau, clôture de l'entrée
  k.box(0.13, 2.9, 0.13, '#7a5638', -3.6, 0, 22).box(0.13, 2.9, 0.13, '#7a5638', 3.6, 0, 22);
  for (const [x, z, h] of [[9.6, 11.4, 2.3], [-8.6, 3, 1.9], [0.12, 22, 2.4]]) k.box(0.07, h, 0.07, '#6b4a30', x + 0.12, 0, z); // poteaux des lampes
  for (const s of [-1, 1]) for (let i = 0; i < 9; i++) { const x = s * (3.6 + i * 1.5); const z = 22 - i * i * 0.05; k.box(0.08, 1.1, 0.08, '#8a6642', x, 0, z).box(1.55, 0.06, 0.05, '#a07a4e', x + s * 0.75, 0.8, z - 0.02 * i).box(1.55, 0.06, 0.05, '#a07a4e', x + s * 0.75, 0.4, z - 0.02 * i); }
  root.add(k.build());
  const name = sign('COOPÉRATIVE DE VANILLE', { w: 7.2, h: 0.72, font: '700 44px "Alegreya Sans"', bg: '#2f6f73', fg: '#f7eedb' });
  name.position.set(0, 2.62, 22.02);
  root.add(name);
  const nameIn = name.clone(); nameIn.rotation.y = Math.PI; nameIn.position.z = 21.98; root.add(nameIn);

  // --- verdure
  const at = (x, z, s) => ({ p: [x, ground(x, z) - 0.05, z], ry: r() * 6, s });
  const ring = (n, a, b) => Array.from({ length: n }, () => { const t = r() * 6.283; const d = r.range(a, b); return [Math.cos(t) * d, Math.sin(t) * d]; });
  palms(root, [[-12, 19], [13.5, 17.5], [-24, -8], [24, 3.5], [14, -20], [-13, -22], ...ring(16, 32, 62)].filter(([x, z]) => Math.abs(x) > 5 || z < 0).map(([x, z]) => at(x, z, r.range(0.85, 1.2))), r);
  bananas(root, [[19.5, 17], [20.8, 16], [-21.5, 9.5], [19, -8.5], [20.2, -9.6], [-15.4, -17.6], [-16.8, -18.4], [11.8, -17.5], [-2, -19.5]].map(([x, z]) => at(x, z, r.range(0.9, 1.35))), r);
  ravinala(root, [[-27, -1, 1.2], [27, 8, -1.1], [2, -29, 0.1], [-16, 24, 2.6]].map(([x, z, ry]) => ({ p: [x, ground(x, z), z], ry, s: 1.35 })));
  bigTrees(root, [[10.6, 13.6, 0.9], [18.8, 7.8, 0.6], [-23, -14, 0.9]].map(([x, z, s]) => ({ p: [x, ground(x, z), z], ry: r() * 6, s: [s, s * 0.62, s] })), r, { dark: '#24552f', light: '#7fae4a', crowns: 6 });
  solids.push({ x: 10.6, z: 13.6, r: 0.45, h: 5 }, { x: 18.8, z: 7.8, r: 0.35, h: 4 });
  bigTrees(root, ring(46, 36, 92).map(([x, z]) => ({ p: [x, ground(x, z), z], ry: r() * 6, s: [r.range(0.8, 1.2), r.range(0.6, 0.95), r.range(0.8, 1.2)] })), r, { dark: '#2f6335', light: '#86ad52', crowns: 3, simple: true, cast: false });
  const hillVines = [];
  for (let i = 0; i < 8; i++) for (let j = 0; j < 9; j++) { const x = 25 + i * 2.6; const z = 16 + j * 2.4 - i * 0.7; hillVines.push(at(x, z, 1)); }
  vines(root, hillVines, r, { cast: false });
  treeFerns(root, [[-26, -12], [25, -8], [-28, 11]].map(([x, z]) => at(x, z, 1)), r);
  const tuft = [];
  for (const [x, z] of ring(150 * G.level.density, 21, 34)) tuft.push(at(x, z, r.range(0.5, 1)));
  root.add(instances(leafCluster(r, { count: 22, size: 0.3, rx: 0.5, ry: 0.42, rz: 0.5, dark: '#4d7a35', light: '#a9c65a' }), MAT.leaf, tuft));

  // --- habitants
  const humans = [];
  const person = (o, x, z, yaw, want = 'stand') => { const h = new Human(o); h.position.set(x, ground(x, z), z); h.yaw = h.root.rotation.y = yaw; h.want = want; root.add(h.root); humans.push(h); return h; };
  const hery = person({ skin: '#6d432b', hair: 'court', hairColor: '#4a4542', brow: '#3a3532', beard: '#5d5652', top: '#e9dcc0', over: '#8a5a34', bottom: '#4a4a38', shoes: '#4a3524', hat: '#e0c480', band: '#3f6f4a', height: 0.98, build: 1.02 }, 8.6, -0.8, 0.4);
  const perline = person({ skin: '#7a4c33', hair: 'chignon', hairColor: '#8a847e', brow: '#6d6862', top: '#2f7f86', bottom: '#b5452c', dress: true, lamba: '#f2dfae', height: 0.92, build: 1.06 }, tx - 3.4, tz - 1.05, 0, 'sort');
  const rivo = person({ skin: '#704630', hair: 'boucles', top: '#f4f1de', bottom: '#39435c', shoes: '#efeae0', height: 1.01, collar: '#d98e32' }, 6.4, 8.6, 2.6);
  const aina = person({ skin: '#8a5538', hair: 'long', top: '#fff6e6', over: '#c8472f', bottom: '#2b2a33', shoes: '#26262c', height: 0.97, build: 0.94 }, 60, 60, 0);
  const vasseur = person({ skin: '#dcae90', hair: 'chignon', hairColor: '#7a4a2a', brow: '#6a4028', top: '#f1ece0', over: '#4a5d7a', bottom: '#d8cdb4', shoes: '#c9b89a', height: 0.98, build: 0.95 }, 60, 62, 0);
  const donat = person({ skin: '#6a4029', hair: 'court', top: '#a9c4d6', over: '#5a4a3a', bottom: '#2f3a42', shoes: '#26262c', height: 1.02, build: 1.12, hat: '#5a4a3a', band: '#2b2320' }, 60, 64, 0);
  Object.assign(G.actors, { Hery: hery, Perline: perline, Rivo: rivo, Aina: aina, 'Mme Vasseur': vasseur, Donat: donat });
  aina.root.visible = vasseur.root.visible = donat.root.visible = false;
  // trois trieuses vivantes, les autres figées
  const women = [[-1.8, 0], [0.1, 2], [2.4, 5]].map(([x, i]) => person({ ...LOOKS[i], low: true, height: 0.93 + (i % 3) * 0.02 }, tx + x, tz - 1.05, r.range(-0.12, 0.12), 'sort'));
  if (deal !== 'exclusive' || f.repaired3) { const s = new Kit(); s.parts.push(statue({ ...LOOKS[4], dress: true, bottom: '#6b4630' }, 'sort', { x: tx + 3.6, z: tz - 1.05 }), statue({ ...LOOKS[0], top: '#e9c46a' }, 'sort', { x: tx - 0.8, z: tz - 1.05, ry: 0.1 })); root.add(s.build()); }

  // --- poules
  const hens = ['#a8562c', '#e9dcc0', '#3a2a24', '#c98a4a'].map((q, i) => { const h = hen(q); h.position.set(-14 + i * 1.3, 0, 13.6 - (i % 2) * 1.6); h.a = r() * 6; h.t0 = r() * 5; root.add(h); return h; });

  // --- voiture, affiche, relais, tableau d'affichage
  let car = null;
  if (mode !== 'moons') { car = jeep(); car.position.set(6.6, 0, 15.6); car.rotation.y = 2.5; car.visible = mode !== 'yard'; root.add(car); if (car.visible) solids.push({ x: 6.6, z: 15.6, r: 1.5, h: 1.8 }); }
  let ad = null;
  if (deal === 'exclusive') {
    ad = new THREE.Group();
    ad.position.set(-9.6, 0, 11.2); ad.rotation.y = 0.7;
    const post = new Kit().box(0.14, 3.4, 0.14, '#5a6266', -2, 0, -0.08).box(0.14, 3.4, 0.14, '#5a6266', 2, 0, -0.08).build();
    ad.sheet = poster();
    const pivot = new THREE.Group(); pivot.position.set(0, 4.1, 0); ad.sheet.position.set(0, -1.51, 0.02); pivot.add(ad.sheet); ad.hinge = pivot;
    ad.add(post, pivot); root.add(ad);
    solids.push({ x: -9.6, z: 11.2, w: 4.6, d: 0.4, ry: 0.7, h: 4 });
  }
  if (deal === 'collective') {
    const m = new Kit();
    m.at(7.6, 0, -15.6); for (const s of [0, 2.09, 4.19]) m.box(0.05, 7.5, 0.05, '#c8472f', Math.cos(s) * 0.22, 0, Math.sin(s) * 0.22); for (let y = 0; y < 14; y++) m.box(0.42, 0.03, 0.03, '#f1e6cc', 0, 0.4 + y * 0.52, 0, { r: [0, y * 2.09, 0.5] }); m.box(1.7, 0.05, 0.05, '#e6e2d6', 0, 7.2, 0).box(1.2, 0.05, 0.05, '#e6e2d6', 0, 6.8, 0).ball(0.09, '#ffb648', 0, 7.62, 0); m.at();
    m.at(10.6, 0, -7.4, -0.45); m.box(0.09, 1.9, 0.09, '#7a5638', -0.95, 0, -0.06).box(0.09, 1.9, 0.09, '#7a5638', 0.95, 0, -0.06).box(2, 1.15, 0.05, '#c79a62', 0, 0.8, 0);
    for (let i = 0; i < 12; i++) { const x = -0.78 + (i % 6) * 0.31; const y = 0.9 + Math.floor(i / 6) * 0.52; m.box(0.25, 0.32, 0.012, '#fffdf6', x, y, 0.03, { r: [0, 0, ((i * 7) % 5 - 2) * 0.03] }).box(0.21, 0.19, 0.014, ['#8a5a3c', '#7fae4a', '#b5452c', '#3a2117'][i % 4], x, y + 0.1, 0.032); if (i % 3 === 1) m.box(0.3, 0.02, 0.016, '#c8322f', x, y + 0.15, 0.034, { r: [0, 0, 0.7] }); }
    m.at(); root.add(m.build()); solids.push({ x: 7.6, z: -15.6, r: 0.4, h: 5 }, { x: 10.6, z: -7.4, w: 2.1, d: 0.2, ry: -0.45, h: 1.9 });
  }

  // --- feu et fumée
  const fire = new THREE.PointLight('#ff9a4a', mode === 'trace' ? 0 : 3, 5, 1.6);
  fire.position.set(vx, 0.35, vz + 0.75);
  root.add(fire);
  const puff = smoke(root, [[vx, 1.4, vz], [COFFEE[0], 0.9, COFFEE[1]], [22, 5, 13], [-24, 6, 5]]);
  const basket = new THREE.Group();
  { const b = new Kit().cyl(0.44, 0.36, 0.36, '#c9a26a', 0, 0, 0, { seg: 14, ao: 0.3 }).add(new THREE.TorusGeometry(0.3, 0.018, 5, 14, Math.PI), '#a07a4e', { p: [0, 0.34, 0] }); for (let i = 0; i < 34; i++) b.add(new THREE.CapsuleGeometry(0.0105, 0.2, 2, 5), r.pick(['#6f9f45', '#86b04e', '#5f8f3a']), { p: [r.range(-0.24, 0.24), 0.36 + r() * 0.05, r.range(-0.24, 0.24)], r: [Math.PI / 2, 0, r() * 3] }); basket.add(b.build()); }
  basket.position.set(vx + 1.05, 0.06, vz - 0.85);
  root.add(basket);

  // --- lampes du soir
  const lamps = [[tx - 4, 2.5, tz + 0.2], [tx, 2.5, tz + 0.2], [tx + 4, 2.5, tz + 0.2], [vx, 2.3, vz], [-3.4, 1.9, 11.6], [dx, 2.4, dz + 2.3], [9.6, 2.2, 11.4], [-8.6, 1.85, 3], [0.12, 2.3, 21.9]];
  const L = new Kit();
  for (const [x, y, z] of lamps) L.cyl(0.055, 0.07, 0.17, '#ffd98a', x, y - 0.16, z, { seg: 8 }).cyl(0.08, 0.05, 0.05, '#5a4020', x, y + 0.01, z, { seg: 8 });
  const lampOn = L.build(lamp ? MAT.glow : MAT.solid, { cast: false });
  root.add(lampOn);
  const halo = new THREE.Points(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(lamps.flatMap(([x, y, z]) => [x, y - 0.08, z]), 3)), new THREE.PointsMaterial({ color: '#ffbe6a', size: 1.7, map: dot(), transparent: true, opacity: lamp ? 0.75 : 0, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }));
  halo.visible = lamp || mode === 'trace';
  root.add(halo);
  const pool = instances(new THREE.CircleGeometry(4.4, 24).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#ffa850', map: dot(), transparent: true, opacity: lamp ? 0.34 : 0, depthWrite: false, blending: THREE.AdditiveBlending }), lamps.map(([x,, z], i) => ({ p: [x, 0.09 + i * 0.001, z] })));
  pool.visible = halo.visible;
  root.add(pool);
  const warm = [[tx - 2.4, 2.3, tz + 0.5], [tx + 2.6, 2.3, tz + 0.5], [5, 2.4, 9]].map((q) => { const l = new THREE.PointLight('#ffb865', lamp ? 9 : 0, 13, 1.5); l.position.set(...q); root.add(l); return l; });

  // --- la malle de Dera
  const chest = new THREE.Group();
  chest.position.set(CHEST[0], 0, CHEST[1]);
  chest.rotation.y = 1.57;
  const ck = new Kit();
  for (const s of [-1, 1]) ck.box(0.05, 0.5, 0.62, '#4a5a54', s * 0.5, 0.04, 0, { ao: 0.3 }).box(1.05, 0.5, 0.05, '#4a5a54', 0, 0.04, s * 0.3, { ao: 0.3 });
  ck.box(1, 0.04, 0.6, '#3a4742', 0, 0.02, 0).box(0.7, 0.24, 0.4, '#33403c', 0, 0.06, 0).box(0.74, 0.03, 0.44, '#c9b27a', 0, 0.3, 0).cyl(0.03, 0.03, 0.06, '#b5452c', 0.24, 0.32, 0.08).box(0.24, 0.02, 0.14, '#efe3c8', -0.15, 0.33, 0);
  for (const s of [-1, 1]) ck.box(0.03, 0.44, 0.58, '#e6d3a0', s * 0.46, 0.08, 0); // papier ciré
  chest.add(ck.build());
  const lid = new THREE.Group();
  lid.position.set(0, 0.54, -0.31);
  lid.add(new Kit().box(1.1, 0.08, 0.68, '#56675f', 0, 0, 0.31).box(1.02, 0.02, 0.6, '#e6d3a0', 0, -0.02, 0.31).box(0.14, 0.12, 0.04, '#c9a24a', 0, -0.05, 0.66).build());
  chest.add(lid);
  chest.visible = mode !== 'moons';
  root.add(chest);
  if (chest.visible) solids.push({ x: CHEST[0], z: CHEST[1], w: 0.8, d: 1.2, h: 0.6 });

  // --- odeurs
  let scent = null;
  if (mode === 'trace') {
    scent = {
      clou: ribbon(root, [[CLOVE[0], 0.2, CLOVE[1]], [13.5, 1.4, 6.6], [9, 1.9, 4.6], [5, 1.3, 1.4], [2.5, 1.6, -2], [1.6, 1.3, -6.6]], '#ff7a45', 340),
      cafe: ribbon(root, [[COFFEE[0], 0.5, COFFEE[1]], [-11.5, 1.6, 9.4], [-5, 2, 8], [2, 1.4, 6.6], [8, 1.9, 5.2], [14.6, 1.3, 5.4]], '#d99a55', 380),
      vide: haze(root, { x: CHEST[0], z: CHEST[1], r: 3 }, [-19, 17, -9, 17], '#ffd27a', r, 1900),
    };
    for (const q of Object.values(scent)) q.mesh.visible = false;
  }
  const rain = mode === 'moons' ? rainfall(root, r) : null;
  const eyes = G.ui.$.eyes;
  const mic = { id: 'hands', pos: V(tx, 0.9, tz), len: 8.6, name: 'Les mains, à la table', sounding: false, take: new Take({ near: 3.1, far: 9.5, wide: G.opt.wide }) };
  let cyc = 1.4;

  const place = {
    root, humans, solids, ground, hery, perline, rivo, aina, vasseur, donat, women, hens, car, ad, fire, basket, lid, chest, warm, halo, pool, loads, scent, trayMesh, shadowSpan: 19, mic, wet: 0, eye: 0, lit: lamp ? 1 : 0,
    spawn: { x: 0, z: 14.6, yaw: Math.PI }, view: 'La cour de la coopérative', step: (q) => (Math.abs(q.x - tx) < 6.3 && Math.abs(q.z - tz) < 3.3 ? 'wood' : 'step'),
    keep(q) { q.x = Math.min(19.4, Math.max(-20, q.x)); q.z = Math.min(17.4, Math.max(-16.4, q.z)); },
    outside: (x, z) => x < -20.4 || x > 19.8 || z < -16.8 || z > 17.8,
    subjects: [
      { id: 'claies', text: 'Les claies au soleil', range: 16, pos: () => V(-10.8, 0.9, -0.6) },
      { id: 'poule', text: 'Une poule qui ne pose pas gratuitement', range: 9, pos: () => hens.map((h) => h.position).sort((a, b) => a.distanceTo(G.nell.position) - b.distanceTo(G.nell.position))[0].clone().add(V(0, 0.3, 0)) },
      { id: 'mains', text: 'Les mains de Perline', range: 6, pos: () => perline.position.clone().add(V(0, 0.95, 0.45)) },
      { id: 'grenier', text: 'Le vieux grenier', range: 18, pos: () => V(bx, 2, bz) },
    ],
    update(dt, t) {
      puff(t);
      if (mode !== 'trace') fire.intensity = (this.blaze ?? 2.6) + Math.sin(t * 13) * 0.35 + Math.sin(t * 7.3) * 0.3;
      for (const h of hens) {
        h.t0 -= dt;
        if (h.t0 < 0) { h.t0 = r.range(1.2, 4); h.go = !h.go; h.a += r.range(-1.6, 1.6); }
        const far = Math.hypot(h.position.x + 13.4, h.position.z - 12.6) > 3.4;
        if (far) h.a = Math.atan2(-13.4 - h.position.x, 12.6 - h.position.z);
        const n = G.nell.position;
        const shy = Math.hypot(n.x - h.position.x, n.z - h.position.z) < 1.5;
        if (shy) h.a = Math.atan2(h.position.x - n.x, h.position.z - n.z);
        if (h.go || shy) { const s = shy ? 2.4 : 0.55; h.position.x += Math.sin(h.a) * dt * s; h.position.z += Math.cos(h.a) * dt * s; h.position.y = Math.abs(Math.sin(t * 9)) * 0.02; h.rotation.x = 0; } else h.rotation.x = Math.max(0, Math.sin(t * 6 + h.a)) * 0.55;
        h.rotation.y += Math.atan2(Math.sin(h.a - h.rotation.y), Math.cos(h.a - h.rotation.y)) * Math.min(1, dt * 6);
      }
      if (this.open) lid.rotation.x += (-1.95 - lid.rotation.x) * Math.min(1, dt * 1.6);
      // lampes qui s'allument
      this.litNow = (this.litNow ?? this.lit) + (this.lit - (this.litNow ?? this.lit)) * Math.min(1, dt * 0.5);
      if (halo.visible) { halo.material.opacity = this.litNow * 0.75; pool.material.opacity = this.litNow * 0.34; warm.forEach((l, i) => { l.intensity = this.litNow * (9 + Math.sin(t * 5 + i * 2) * 0.5); }); if (this.litNow > 0.2) lampOn.material = MAT.glow; }
      // les yeux fermés : s'arrêter suffit
      if (scent) {
        const still = this.sniff && !G.busy && G.nell.speed < 0.1 && !G.recording && !G.shooting;
        this.calm = still ? (this.calm ?? 0) + dt : 0;
        const shut = this.calm > 0.45 ? 1 : 0;
        if (shut && !this.shut) { G.audio.fx('sniff'); }
        this.shut = shut;
        this.eye += (shut - this.eye) * Math.min(1, dt * (shut ? 2.2 : 5));
        eyes.style.opacity = (this.eye * 0.9).toFixed(3);
        G.sky.wantDim = 1 - this.eye * 0.86;
        if (this.eye > 0.3) G.sky.dim += (G.sky.wantDim - G.sky.dim) * Math.min(1, dt * 3);
        for (const [id, q] of Object.entries(scent)) { q.mesh.visible = this.sniff === id; q.mat.opacity = 0.1 + this.eye * 0.8; q.update(t); }
      }
      if (rain) { this.wetNow = (this.wetNow ?? 0) + (this.wet - (this.wetNow ?? 0)) * Math.min(1, dt * 0.8); const under = Math.abs(G.camera.position.x - tx) < 6.4 && Math.abs(G.camera.position.z - tz) < 3.4; rain(dt, this.wetNow * (under ? 0.25 : 1), G.camera.position, G.nell.position); }
      if (this.mics) { cyc -= dt; if (cyc <= 0) { mic.sounding = !mic.sounding; cyc = mic.sounding ? mic.len : 2.6; if (mic.sounding) { G.audio.hands(mic.pos, mic.len); G.ui.caption('Des gousses qu’on roule, du raphia qu’on serre'); } } }
      this.more?.(dt, t);
    },
  };
  return place;
}

// ------------------------------------------------------------ outils communs
const tools = (G, P) => ({
  above: (h, y = 1.35) => h.position.clone().add(V(0, h.want === 'sort' ? y - 0.35 : y, 0)),
  gone: (id) => { P.spots = P.spots.filter((s) => s.id !== id); },
  spot: (id, pos, label, run, o = {}) => P.spots.push({ id, pos, label, run, ...o }),
  look(id, pos, label, r = 2.6) { P.spots.push({ id, pos, label, r, run: async () => { G.nell.face(pos); G.nell.lookAt = pos; await G.wait(0.2); G.think(id); P.spots = P.spots.filter((s) => s.id !== id); await G.wait(0.5); G.nell.lookAt = null; } }); },
  once(id, pos, label, r = 3) { return G.ask(new Promise((x) => { P.spots.push({ id, pos, label, r, run: async () => { P.spots = P.spots.filter((s) => s.id !== id); x(); } }); })); },
  place(h, x, z, yaw, want = 'stand') { h.position.set(x, ground(x, z), z); h.yaw = h.root.rotation.y = yaw; h.want = want; h.root.visible = true; },
});
const card = async (G, title, text, sec = 6) => { G.ui.card(`<h2>${title}</h2><p>${text}</p>`, 'place'); await G.wait(sec); G.ui.card(''); };
const panel = async (G, run) => { G.cine(true); G.unlock(); const v = await G.ask(run(G.ui)); G.lock(); G.cine(false); return v; };

// ------------------------------------------------------------ le temps long
/** Tenir l'eau entre 63 et 65 degrés pendant trois minutes (elles passent plus vite qu'en vrai). */
async function scald(G, P) {
  const { ui, audio, nell } = G;
  const [vx, vz] = VAT;
  G.cine(true);
  nell.position.set(vx + 0.2, 0, vz + 1.75); nell.face(V(vx, 0, vz), true); nell.want = 'crouch';
  P.hery.position.set(vx - 1.15, 0, vz - 0.35); P.hery.face(V(vx, 0, vz), true); P.hery.want = 'reach';
  G.shot(V(vx - 2.5, 1.9, vz + 2.9), V(vx + 0.35, 0.9, vz), { to: V(vx - 1.9, 2.05, vz + 2.6), time: 40, fov: 44 });
  const K = ui.key('use');
  const lo = G.opt.wide ? 62 : 62.7;
  const hi = G.opt.wide ? 67 : 65.8;
  let T = 52;
  let heat = 0.2;
  let good = 0;
  let puffT = 0;
  let hot = 0;
  await G.until((dt) => {
    const on = G.act('use') || G.keys.has('Space');
    heat += ((on ? 1 : 0) - heat) * Math.min(1, dt * 1.7);
    T += (heat * 3.6 - 0.95 - (T - 55) * 0.035) * dt;
    P.blaze = 2 + heat * 9;
    puffT -= dt;
    if (puffT <= 0) { puffT = on ? 0.55 : 1; audio.fx(on ? 'blow' : T > 60 ? 'bubble' : 'tick'); }
    if (T > hi + 2.6) { T -= 4.4; hot++; audio.fx('water'); ui.toast('Une louche d’eau froide', 'Hery n’a rien dit. Il a versé, et il t’a regardé.', 'bad'); }
    const ok = T >= lo && T <= hi;
    if (ok) good += dt;
    P.basket.position.lerp(ok || good > 0.5 ? V(vx, T > hi || T < lo ? 1.15 : 0.62, vz) : V(vx + 0.1, 1.5, vz - 0.1), Math.min(1, dt * 3));
    const left = Math.max(0, 180 - Math.round((good / 13) * 180));
    ui.thermo({ t: T, lo, hi, k: good / 13, text: ok ? `C’est bon. Encore ${Math.floor(left / 60)} min ${String(left % 60).padStart(2, '0')}` : T < lo ? `Trop froid. Maintiens ${K} pour souffler sur le feu` : `Trop chaud. Lâche ${K}` });
    return good >= 13;
  });
  audio.fx('good');
  ui.thermo(null);
  P.blaze = null;
  P.basket.position.set(vx + 1.05, 0.06, vz - 0.85);
  G.think(hot ? 'Elles ont bruni d’un coup. Hery a arrondi mes trois minutes à « à peu près trois minutes ».' : 'Elles sont passées du vert au brun, comme si quelqu’un avait tourné la page.');
  await G.wait(3.6);
  nell.want = P.hery.want = 'stand';
  G.cine(false);
}

export const yard = {
  build: (G) => build(G, 'yard'),
  async script(G, P) {
    const { ui, audio, state, nell } = G;
    const { above, look, once, place } = tools(G, P);
    const f = state.flags;
    G.withBag = true;
    G.dress();
    audio.ambience('yard');
    audio.music('bright', [18, 34]);
    place(P.rivo, -12, 6.9, 3.1, 'reach');
    look('racks', V(-6.4, 1, 4.8), 'Regarder les claies', 2.4);
    look('blankets', V(13.3, 1, 0.1), 'Toucher les couvertures', 2.6);
    look('store', V(7.1, 1.2, -12.3), 'Regarder les caisses', 2.4);
    look('hens', V(-14, 0.4, 12.6), 'Observer les poules', 3.2);
    G.cine(true);
    G.shot(V(-21, 12, 21), V(0, 0, -6), { to: V(-8, 5, 20), lookTo: V(0, 1.4, -6), time: 9, fov: 52 });
    ui.fade(0, 1.6);
    await card(G, 'La cour', 'Ici, on ne fabrique pas la vanille. On l’attend, à plusieurs', 6.8);
    G.cine(false);
    G.yaw = 0;
    G.goal('Retrouver Hery près de la cuve', 'Un petit toit de feuilles avec un feu dessous, à droite de la cour.', above(P.hery, 2.1));
    await once('hery', above(P.hery), 'Aider Hery à la cuve');
    await G.say('scald', { stay: true });
    await scald(G, P);
    await G.say('sweat');
    G.save();
    G.goal('S’asseoir à la table de Perline', 'La grande table, sous le toit rouge. Perline porte un haut bleu, à gauche.', above(P.perline, 2));
    await once('perline', above(P.perline), 'Saluer Perline', 3.2);
    await G.say('perline', { stay: true });
    f.sortMiss = await panel(G, (u) => sortPods(u));
    await G.say('sorted', { stay: true });
    G.save();

    // --- un 4x4 trop propre
    const horn = V(6.6, 1, 15);
    G.goal('Voir qui arrive', 'Un 4x4 vient de s’arrêter à l’entrée de la cour.', () => above(P.aina, 2.1));
    P.car.visible = true;
    P.car.position.set(3, 0, 34);
    P.car.rotation.y = Math.PI;
    audio.fx('honk');
    G.cine(true);
    G.shot(V(-5.4, 2.2, 7.4), V(3, 1, 20), { to: V(-3, 2, 7), lookTo: V(4.6, 1, 14.5), time: 6, fov: 46 });
    let u = 0;
    await G.until((dt) => { u = Math.min(1, u + dt / 4); const e = 1 - (1 - u) ** 2; P.car.position.set(3 + e * 3.6, ground(3, 34 - e * 18.4), 34 - e * 18.4); P.car.rotation.y = Math.PI - e * 0.64; audio.motor(0.3 + (1 - u) * 0.6); return u >= 1; });
    audio.motor(0);
    P.solids.push({ x: 6.6, z: 15.6, r: 1.5, h: 1.8 });
    place(P.aina, 3.4, 12.6, 3.3); place(P.vasseur, 4.9, 12.9, 3.5);
    if (nell.position.distanceTo(horn) < 5) nell.position.set(1, 0, 8);
    place(P.hery, 2.2, 10.9, 0.6);
    await G.wait(1.8);
    G.cine(false);
    await once('aina', above(P.aina), 'Accueillir les visiteuses', 3.4);
    await G.say('arrival', { stay: true });
    await G.fade(1, 1.2);
    return 'trace';
  },
};

// ------------------------------------------------------------ une odeur dans le carnet
async function smell(G, s) {
  const { ui, audio, nell } = G;
  audio.fx('sniff');
  ui.fade(0.9, 0.9, s.color);
  nell.want = 'stand';
  await G.wait(0.9);
  for (const [i, w] of s.words.entries()) { ui.echoWord([0, 1, 4, 3][i], w); await G.wait(0.8); }
  for (;;) {
    const i = await G.ask(ui.choose(s.list.map((text) => ({ text })), { quote: s.ask }));
    if (i === s.ok) break;
    audio.fx('bad');
    G.think(s.no);
    await G.wait(2.4);
  }
  audio.fx('ok');
  ui.clearEchoes();
  ui.fade(0, 0.9, s.color);
  G.think(s.yes);
  await G.wait(3.4);
}

export const trace = {
  build: (G) => build(G, 'trace'),
  async script(G, P) {
    const { ui, audio, state, nell } = G;
    const { above, look, once, place, spot, gone } = tools(G, P);
    G.withBag = true;
    G.dress();
    delete state.sounds.hands;
    audio.ambience('yard');
    audio.music('calm', [22, 40]);
    place(P.hery, 10.1, 12, 3.4, 'sit'); place(P.vasseur, 9.2, 12, 3.1, 'sit'); place(P.aina, 7.2, 10.2, 1.2, 'phone'); P.aina.hold('phone');
    place(P.perline, 0.6, -7.2, 0.2);
    nell.position.set(0.8, 0, 2);
    look('hens', V(-14, 0.4, 12.6), 'Observer les poules', 3);
    G.cine(true);
    G.shot(V(17, 5, 15), V(-4, 0.5, -4), { to: V(12, 3, 12), lookTo: V(-2, 1.2, -5), time: 8, fov: 50 });
    ui.fade(0, 1.8);
    await card(G, 'Fin d’après-midi', 'Mme Vasseur regarde une fleur depuis une heure', 6);
    G.cine(false);
    G.yaw = 0;
    G.goal('Rejoindre Perline', 'Elle t’attend debout devant la grande table, avec un papier plié.', above(P.perline, 2.1));
    await once('page', above(P.perline), 'Voir ce que tient Perline');
    await G.say('page', { stay: true });
    // trois pots
    G.cine(true);
    G.shot(V(0.2, 1.75, -4.4), nell.head(), { to: V(0, 1.7, -4.7), time: 30, fov: 34 });
    for (const s of SMELLS) await smell(G, s);
    G.cine(false);
    await G.say('nose', { stay: true });
    G.save();

    // --- suivre : d'abord le girofle, puis le café, puis rien
    const [bx, bz] = [CHEST[0] - 0.5, CHEST[1]];
    const tip = 'Arrête-toi une seconde : Nell ferme les yeux et le parfum se dessine. Suis-le jusqu’au bout, puis arrête-toi encore si tu le perds.';
    const follow = async (id, goal, to, label, thought) => {
      P.sniff = id;
      G.goal(goal, tip, () => (G.hinted > 0 || G.opt.guide === 'none' ? to : null));
      await once(id, to, label, 2.6);
      P.sniff = null;
      nell.face(to);
      nell.want = 'bend';
      audio.fx('sniff');
      G.think(thought);
      await G.wait(2.8);
      nell.want = 'stand';
    };
    ui.toast('Ferme les yeux', 'Arrête-toi : le parfum apparaît. Marche : il s’efface.');
    await follow('clou', 'Suivre le girofle. Arrête-toi pour fermer les yeux', V(CLOVE[0] - 1.2, 0.5, CLOVE[1]), 'Prendre une poignée de girofle', 'Le girofle. Mes doigts vont sentir le dentiste jusqu’à demain. Ensuite, le café.');
    await follow('cafe', 'Suivre le café. Il part d’ici, et il traverse la cour', V(COFFEE[0] + 0.6, 0.7, COFFEE[1]), 'Se pencher sur la poêle', 'Le café. « Ensuite, plus rien du tout. » Il faut chercher un trou, maintenant.');
    P.sniff = 'vide';
    G.goal('Trouver l’endroit qui ne sent rien', 'Arrête-toi et regarde l’or flotter partout. Quelque part, au bord de la cour, il y a un vide tout rond, sous un vieux grenier.', () => (G.hinted > 0 || G.opt.guide === 'none' ? V(bx + 0.5, 1.2, bz) : null));
    (async () => { await G.wait(28); if (P.sniff === 'vide') { ui.toast('Un vide, à l’ouest', 'Vers les claies, sous le vieux grenier. Suis le repère.'); G.hinted = 45; } })().catch(() => {});
    await once('malle', V(bx + 0.5, 0.6, bz), 'Ouvrir la malle sans odeur', 2.6);
    P.sniff = null;

    // --- la malle
    G.goal('');
    G.cine(true);
    nell.position.set(bx + 1.75, 0, bz + 0.25); nell.face(V(bx + 0.5, 0, bz), true); nell.want = 'crouch';
    G.shot(V(bx + 3.1, 1.8, bz - 1.9), V(bx + 0.5, 0.45, bz), { to: V(bx + 2.3, 1.45, bz - 1.1), time: 6, fov: 40 });
    audio.fx('lid');
    P.open = true;
    G.think('Du papier ciré, plié avec un soin maniaque. Pas une odeur ne sort. Pas une n’est entrée.');
    await G.wait(4.6);
    audio.music(null);
    P.voiceShot = [V(bx + 1.7, 1.3, bz - 0.6), V(bx + 0.45, 0.3, bz), { to: V(bx + 1.4, 1.15, bz - 0.4), time: 18, fov: 36 }];
    G.cine(false);
    G.sky.blend('evening', 26);
    await G.say('station3');
    nell.want = 'stand';
    G.save();

    // --- la table, si elle veut bien
    P.halo.visible = P.pool.visible = true;
    P.lit = 1;
    audio.ambience('lamps');
    place(P.perline, TABLE[0] - 3.4, TABLE[1] - 1.05, 0, 'sort');
    for (const h of [P.hery, P.vasseur, P.aina]) { h.root.visible = false; h.position.set(60, 0, 60); }
    G.goal('Demander à Perline la permission d’enregistrer', 'Elle s’est rassise à la grande table. Les lampes s’allument.', above(P.perline, 2));
    await once('ask', above(P.perline), 'Demander d’abord', 3.2);
    await G.say('askTable', { stay: true });
    P.mics = [P.mic];
    const R = ui.key('record');
    G.goal('Enregistrer les mains, sans bouger', `Mets-toi devant la table, au milieu. Sors l’enregistreur (${R}) et reste immobile jusqu’à la fin du bruit.`, () => (G.recording ? null : V(TABLE[0], 1.8, TABLE[1] + 1.4)));
    await G.until(() => state.sounds.hands !== undefined);
    P.mics = null;
    await G.wait(1.6);
    G.goal('');

    // --- l'histoire commence
    for (const h of P.women) { h.lookAt = P.perline.head(); h.want = 'sit'; }
    P.perline.want = 'sit';
    nell.position.set(TABLE[0] - 2.2, 0, TABLE[1] + 1.25); nell.face(P.perline.position, true);
    await G.say('tale', { stay: true, on: (id) => { if (id === 'red') { nell.want = 'record'; nell.hold('recorder'); } if (id === 'kept') { nell.want = 'stand'; nell.hold(null); } } });
    nell.want = 'stand'; nell.hold(null);
    G.cine(true);
    G.shot(V(TABLE[0] + 3.6, 1.7, TABLE[1] + 3.6), V(TABLE[0] - 1.4, 1, TABLE[1] - 0.6), { to: V(TABLE[0] + 7, 3.4, TABLE[1] + 10), lookTo: V(TABLE[0] - 1, 1.4, TABLE[1]), time: 9, fov: 46 });
    if (state.flags.tale === 'kept') for (let i = 0; i < 9; i++) setTimeout(() => audio.murmur(['Perline', 'Zaly', 'Noro'][i % 3]), 900 + i * 140);
    await G.wait(5.5);
    await G.fade(1, 1.4);
    return 'lamps';
  },
};

// ------------------------------------------------------------ le contrat, à la lampe
export const lamps = {
  build: (G) => build(G, 'lamps'),
  async script(G, P) {
    const { ui, audio, state, nell } = G;
    const { above, once, place, spot, gone, look } = tools(G, P);
    const f = state.flags;
    G.withBag = false;
    G.dress();
    audio.ambience('lamps');
    audio.music('grave', [24, 44]);
    const k = new Kit().box(2.4, 0.08, 1.2, '#b98a56', 5, 0.74, 7.6, { ao: 0.2 }).box(0.3, 0.004, 0.42, '#fffdf6', 4.8, 0.82, 7.6).box(0.3, 0.004, 0.42, '#fffdf6', 5.15, 0.822, 7.65, { r: [0, 0.2, 0] }).cyl(0.06, 0.08, 0.2, '#ffd98a', 5.7, 0.82, 7.35, { seg: 8 });
    for (const [x, z] of [[-1, -0.45], [1, -0.45], [-1, 0.45], [1, 0.45]]) k.box(0.08, 0.74, 0.08, '#8a6642', 5 + x, 0, 7.6 + z);
    P.root.add(k.build());
    P.solids.push({ x: 5, z: 7.6, w: 2.5, d: 1.3, h: 0.85 });
    place(P.hery, -7.4, -9.6, 0.5); place(P.rivo, 8.8, -0.2, 0.2); place(P.aina, 3.3, 6.2, 0.8); place(P.vasseur, 9.6, 11.2, 3.3);
    look('store', V(7.1, 1.2, -12.3), 'Regarder les caisses', 2.4);
    G.cine(true);
    G.shot(V(-14, 7, 15), V(2, 1, -4), { to: V(-6, 3.6, 13), lookTo: V(3, 1.3, 1), time: 8, fov: 50 });
    ui.fade(0, 1.8);
    await card(G, 'Le soir du contrat', 'Tout le monde a une chaise. Personne n’est assis', 6);
    G.cine(false);
    G.yaw = -0.6;
    G.goal('Lire le contrat', 'Il est posé sur la petite table, sous une lampe, au milieu de la cour.', V(5, 1.4, 7.6));
    await once('paper', V(4.9, 0.95, 7.6), 'Lire le contrat, deux fois', 2.7);
    await panel(G, (u) => readContract(u));
    f.read3 = true;
    G.think('La première fois, c’était un beau papier. La deuxième fois, c’était un papier.');
    G.save();

    // --- écouter chacun
    const talk = [['perlineOp', 'opPerline', P.perline, 'Demander son avis à Perline'], ['heryOp', 'opHery', P.hery, 'Demander son avis à Hery'], ['rivo', 'opRivo', P.rivo, 'Parler au jeune homme'], ['vasseurOp', 'opVasseur', P.vasseur, 'Parler à Mme Vasseur'], ['ainaOp', 'opAina', P.aina, 'Montrer l’article cinq à Aina']];
    talk.forEach(([, k2]) => { f[k2] = false; });
    let n = 0;
    let done;
    const all = new Promise((x) => { done = x; });
    const refresh = () => {
      if (n >= talk.length) { done(); return; }
      G.goal(`Écouter chacun avant de conseiller (${n} sur ${talk.length})`, 'Perline est à la grande table, Hery devant le séchoir, Rivo près de la cuve, Aina et Mme Vasseur au milieu de la cour.', () => talk.filter(([, k2]) => !f[k2]).map(([,, h]) => above(h, 2.1)).sort((a, b) => a.distanceTo(nell.position) - b.distanceTo(nell.position))[0]);
    };
    for (const [id, , h, label] of talk) { const yaw = h.yaw; spot(id, above(h), label, async () => { gone(id); await G.say(id, { stay: true }); h.yaw = yaw; n++; refresh(); }, { r: 3.7 }); }
    refresh();
    await G.ask(all);
    await G.until(() => !G.busy);
    G.goal('Retourner à la petite table', 'La coopérative se rassemble autour de la lampe.', V(5, 1.6, 7.6));
    // tout le monde approche pendant que Nell revient
    G.cine(true);
    await G.fade(1, 0.7);
    place(P.hery, 5, 6.2, 0); place(P.perline, 3.5, 6.5, 0.6); place(P.rivo, 6.6, 6.3, -0.6); place(P.aina, 7.3, 8.3, -1.7); place(P.vasseur, 7, 9.4, -2.2);
    nell.position.set(4.4, 0, 9.3); nell.face(P.hery.position, true);
    const crowd = new Kit();
    [[2.2, 5.2, 0.7, 1], [3.1, 4.6, 0.5, 4], [4.2, 4.5, 0.2, 3], [5.6, 4.4, -0.1, 0], [6.9, 4.6, -0.4, 2], [8.1, 5.4, -0.7, 5], [1.8, 7.4, 1.4, 5], [2.1, 8.6, 1.8, 1]].forEach(([x, z, ry, i]) => { crowd.parts.push(statue({ ...LOOKS[i] }, i % 2 ? 'stand' : 'talk', { x, z, ry })); P.solids.push({ x, z, r: 0.25, h: 0.5 }); });
    P.root.add(crowd.build());
    await G.fade(0, 0.9);
    G.cine(false);
    G.goal('');
    await G.say('vote', { stay: true });
    G.save();
    G.cine(true);
    if (f.contract === 'exclusive') G.walk(P.perline, [[1.6, 5.2], [-2, 0], [-4, -6]], { speed: 0.9 }).catch(() => {});
    if (f.contract === 'refuse') G.walk(P.vasseur, [[7.2, 11.6], [6.2, 13.4]], { speed: 1.1 }).catch(() => {});
    G.shot(V(1.4, 2, 11.4), V(5, 1.1, 6.6), { to: V(-3, 5.4, 16), lookTo: V(4, 1.2, 5), time: 11, fov: 46 });
    audio.music(f.contract === 'collective' ? 'wonder' : 'grave', [4, 9]);
    G.think({ exclusive: 'Tout le monde a applaudi un peu. Une lampe s’est éteinte, au fond.', refuse: 'Le 4x4 a mis longtemps à disparaître. Personne n’a parlé du toit.', collective: 'Trois cafés plus tard, on en est à l’article quatre. Perline réclame un crayon rouge.' }[f.contract]);
    await G.wait(7.4);
    await G.fade(1, 1.8);
    return 'moons';
  },
};

// ------------------------------------------------------------ cinq semaines plus tard
/** Rentrer les claies avant le grain. Le nombre de bras et le temps dépendent de ce qui a été décidé. */
async function bringIn(G, P) {
  const { ui, audio, state, nell } = G;
  const f = state.flags;
  const [bras, time] = { exclusive: f.repaired3 ? [3, 58] : [0, 52], refuse: [6, 58], collective: [4, 80] }[f.contract] ?? [4, 80];
  const door = () => Math.abs(nell.position.x - TABLE[0]) < 6.2 && nell.position.z < TABLE[1] + 4.4;
  let slot = 0;
  let saved = 0;
  const total = P.loads.length;
  const stack = (q) => { const i = slot++; P.root.attach(q.mesh); q.mesh.position.set(TABLE[0] - 4.4 + (i % 3) * 1.8, 0.08 + Math.floor(i / 3) * 0.17, TABLE[1] + 2.3); q.mesh.rotation.set(0, 0, 0); q.state = 'in'; saved++; audio.fx('wood'); };
  const lift = (h, q) => { q.state = 'hand'; h.spine.add(q.mesh); q.mesh.position.set(0, 0.12, 0.56); q.mesh.rotation.set(0, 0, 0); h.want = 'carry'; };
  let t = time;
  let over = false;
  // les voisins
  const crew = [P.hery];
  const aside = P.spots; // plus rien d'autre à regarder tant que le ciel menace
  P.spots = [];
  if (f.contract === 'collective' || f.repaired3 || f.contract === 'refuse') crew.push(P.rivo);
  for (let i = 0; crew.length < bras + 1; i++) { const h = new Human({ ...LOOKS[(i * 2 + 1) % 6], low: true, height: 0.95 + (i % 3) * 0.03 }); h.position.set(-3 + i * 1.6, 0, 16.5); h.solid = false; P.root.add(h.root); P.humans.push(h); crew.push(h); }
  crew.forEach((h) => { h.solid = false; });
  const work = async (h, i) => {
    await G.wait(0.6 + i * 0.7);
    for (;;) {
      const q = P.loads.filter((x) => x.state === 'out').sort((a, b) => h.position.distanceTo(a.mesh.position) - h.position.distanceTo(b.mesh.position))[Math.min(i % 3, Math.max(0, P.loads.filter((x) => x.state === 'out').length - 1))];
      if (!q || over) return;
      q.state = 'kept';
      const lane = q.z + 1.15;
      await G.walk(h, [[-4.2, lane], [q.x, lane]], { speed: 2.5 });
      if (over) return;
      lift(h, q);
      await G.walk(h, [[-4.2, lane], [-3.2, -7], [TABLE[0] - 3 + (i % 3) * 1.5, TABLE[1] + 3.1]], { speed: 2.1 });
      h.want = 'stand';
      stack(q);
    }
  };
  crew.forEach((h, i) => work(h, i).catch(() => {}));
  let mine = null;
  for (const q of P.loads) P.spots.push({ id: `c${P.loads.indexOf(q)}`, pos: V(q.x, 0.95, q.z), label: 'Porter cette claie', r: 1.9, if: () => q.state === 'out' && !mine, run: async () => { if (q.state !== 'out') return; mine = q; nell.face(V(q.x, 0, q.z)); lift(nell, q); audio.fx('cloth'); } });
  const nearest = () => P.loads.filter((q) => q.state === 'out').sort((a, b) => Math.hypot(a.x - nell.position.x, a.z - nell.position.z) - Math.hypot(b.x - nell.position.x, b.z - nell.position.z))[0];
  const text = () => `Rentrer les claies (${saved} sur ${total}). ${over ? 'Il pleut !' : t > 25 ? 'Le grain approche' : 'Il arrive !'}`;
  G.goal(text(), `Prends une claie avec ${ui.key('use')}, puis porte-la sous le toit rouge. Tu peux courir avec ${ui.key('run')}.`, () => (mine ? V(TABLE[0] - 2, 1.6, TABLE[1] + 3) : nearest() ? V(nearest().x, 1.5, nearest().z) : null));
  G.sky.blend('storm', time * 0.95);
  audio.fx('thunder');
  let last = '';
  let rumble = 14;
  await G.until((dt) => {
    t -= dt;
    rumble -= dt;
    wind.uWind.value = 0.28 + (1 - Math.max(0, t) / time) * 0.75;
    if (rumble <= 0) { rumble = 13; audio.fx('thunder'); }
    if (mine) { nell.want = 'carry'; if (door()) { stack(mine); mine = null; nell.want = 'stand'; } }
    if (t <= 0 && !over) { over = true; P.wet = 1; audio.loopRain(1); audio.fx('thunder'); for (const q of P.loads) if (q.state === 'out' || q.state === 'kept') { q.state = 'lost'; q.mesh.material = P.soaked ??= new THREE.MeshLambertMaterial({ vertexColors: true, color: '#7d8a94' }); } }
    const s = text();
    if (s !== last) { last = s; G.goal_.text = s; ui.goal(s, G.hinted > 0 ? G.goal_.hint : ''); }
    if (over) return !mine && !P.loads.some((q) => q.state === 'hand');
    return saved >= total;
  });
  f.lost = total - saved;
  if (!over) { await G.wait(1.2); P.wet = 1; audio.loopRain(1); audio.fx('thunder'); }
  P.spots = aside;
  audio.fx('good');
  G.goal('');
  over = true;
  return crew;
}

export const moons = {
  build: (G) => build(G, 'moons'),
  async script(G, P) {
    const { ui, audio, state, nell } = G;
    const f = state.flags;
    f.contract ??= 'collective';
    const { above, once, place, look } = tools(G, P);
    G.withBag = true;
    G.dress();
    audio.ambience('yard');
    audio.music(f.contract === 'exclusive' ? 'grave' : 'bright', [18, 34]);
    look('hens', V(-14, 0.4, 12.6), 'Observer les poules', 3);
    if (f.contract === 'exclusive') { look('poster', V(-8.8, 1.6, 12.2), 'Regarder l’affiche', 3.6); P.perline.root.visible = false; P.perline.position.set(60, 0, 60); place(P.hery, -4.6, 8.4, -0.6); P.women.slice(1).forEach((h) => { if (!f.repaired3) { h.root.visible = false; h.position.set(60, 0, 62); } }); place(P.rivo, 6.2, -7.2, 0.3); }
    if (f.contract === 'refuse') { look('ladder', V(DRY[0] + 1.4, 1.4, DRY[1] + 3.6), 'Regarder le toit', 3); place(P.hery, -6.4, -8.4, 0.7); place(P.rivo, DRY[0] + 1.4, DRY[1] + 3.9, 3.14, 'reach'); }
    if (f.contract === 'collective') { look('board', V(10.4, 1.4, -7), 'Regarder les photos', 2.8); place(P.hery, 0.4, -6.4, 0.3); place(P.rivo, 6.4, -7.2, 0.2, 'phone'); P.rivo.hold('phone'); }

    G.cine(true);
    const from = { exclusive: [V(-3, 3.4, 19), V(-9.6, 2.4, 11), V(-1.5, 2.4, 16.8), V(-7, 1.8, 9)], refuse: [V(-1, 5, -2), V(DRY[0], 2.4, DRY[1]), V(-3, 3.2, -5), V(DRY[0] + 1, 2, DRY[1])], collective: [V(-6, 4, -2), V(6, 6, -15), V(-7, 2.4, 0), V(0, 1.6, -8)] }[f.contract];
    G.shot(from[0], from[1], { to: from[2], lookTo: from[3], time: 8, fov: 50 });
    ui.fade(0, 1.8);
    await card(G, 'Cinq semaines plus tard', 'La saison des fleurs se termine', 6.4);
    G.cine(false);
    G.yaw = 0;
    G.goal('Retrouver Hery', { exclusive: 'Il est à gauche de l’entrée, devant une grande affiche.', refuse: 'Il est près du séchoir, au fond à gauche. Il y a une échelle.', collective: 'Il est devant la grande table, sous l’antenne.' }[f.contract], above(P.hery, 2.1));
    await once('moon', above(P.hery), 'Parler à Hery');
    await G.say('moon', { stay: true });
    G.save();
    if (f.contract === 'exclusive' && f.repaired3) { // l'affiche descend, devant tout le monde
      G.cine(true);
      await G.fade(1, 0.5);
      nell.position.set(-6.4, 0, 14.2); nell.face(V(-9.6, 0, 11.2), true); nell.want = 'phone'; nell.hold('phone');
      place(P.hery, -7.6, 13.4, -2.4);
      G.shot(V(-3.6, 2, 17), V(-9.4, 2.3, 11.4), { to: V(-4.4, 2.2, 16.4), time: 8, fov: 46 });
      await G.fade(0, 0.6);
      let a = 0;
      G.think('J’ai dit « j’ai eu tort » trois fois, à trois personnes. La troisième, c’était Perline.');
      await G.until((dt) => { a += dt; P.ad.hinge.rotation.z = a > 2 ? Math.min(1.5, (a - 2) ** 2 * 0.5) * (1 + Math.sin(a * 6) * 0.03) : 0; P.ad.hinge.position.y = 4.1 - Math.max(0, a - 3.4) ** 2 * 1.4; if (a - dt < 3.9 && a >= 3.9) audio.fx('paper'); if (a > 5) P.ad.hinge.visible = false; return a >= 6.4; });
      nell.want = 'stand'; nell.hold(null);
      G.cine(false);
    }

    // --- le grain
    const caller = f.contract === 'collective' ? 'Rivo' : 'Hery';
    const who = f.contract === 'collective' ? P.rivo : P.hery;
    who.hold(null);
    G.cine(true);
    await G.fade(1, 0.5);
    place(who, -4.4, -4.2, 0.5); if (who !== P.hery) place(P.hery, -5.6, -5, 0.6);
    nell.position.set(-3.4, 0, -2.6); nell.face(who.position, true);
    G.actors[caller] = who;
    await G.fade(0, 0.6);
    G.cine(false);
    await G.say('cloud', { stay: true });
    await bringIn(G, P);
    G.save();

    // --- sous le toit, pendant qu'il pleut
    G.cine(true);
    await G.fade(1, 0.8);
    audio.ambience('lamps');
    audio.loopRain(0.8);
    P.humans.filter((h) => h.solid === false && h !== P.hery && h !== P.rivo).forEach((h, i) => { place(h, DRY[0] - 2 + i * 1.05, DRY[1] + 0.9 + (i % 2) * 0.5, 0.9 - i * 0.1); });
    P.halo.visible = P.pool.visible = true;
    P.lit = P.litNow = 0.8;
    place(P.perline, 4.8, -9.6, 0.4); place(P.hery, 0.6, -8.9, 0.6); place(P.rivo, 5.8, -8.6, -0.3);
    nell.position.set(1.8, 0, -7.95); nell.face(P.hery.position, true);
    await G.fade(0, 0.9);
    G.cine(false);
    await G.say('rainEnd', { stay: true });
    G.goal('Voir ce que Perline a trouvé', 'Elle est sous le même toit, près des caisses, à droite.', above(P.perline, 2.1));
    place(P.donat, 7.4, -9, -1);
    await once('crate3', above(P.perline), 'Regarder la caisse avec Perline', 3);
    await G.say('crate3', { stay: true });
    if (f.crate3 === 'trace') { await panel(G, (u) => matchKnots(u)); await G.say('traced', { stay: true }); }
    G.save();
    if (f.crate3 === 'accuse') G.walk(P.donat, [[7.6, -7], [8.4, 4], [6, 16]], { speed: 1.5 }).then(() => { P.donat.root.visible = false; }).catch(() => {});
    await G.wait(1);
    await G.say('bye3', { stay: true });
    G.goal('Dire au revoir à Hery', 'Il regarde la pluie, au bord du toit.', above(P.hery, 2.1));
    await once('heryBye', above(P.hery), 'Parler de Dera', 3);
    await G.say('heryBye', { stay: true });
    G.save();

    // --- le départ, après la pluie
    G.goal('');
    G.cine(true);
    await G.fade(1, 1.2);
    P.wet = 0; P.wetNow = 0;
    P.lit = P.litNow = 0;
    audio.loopRain(0);
    audio.ambience('yard');
    audio.music('wonder', [5, 9]);
    G.sky.set('after');
    wind.uWind.value = 0.25;
    nell.position.set(0.4, 0, 14.6); nell.yaw = nell.root.rotation.y = 0;
    place(P.hery, -1.6, 13.4, 0.4, closed(state) ? 'stand' : 'wave'); place(P.perline, -2.7, 12.8, 0.4, closed(state) ? 'stand' : 'wave'); place(P.rivo, 1.9, 13, -0.2, 'wave');
    nell.scripted = true;
    G.shot(V(3.4, 1.8, 19.6), V(0.2, 1.3, 14.4), { to: V(1.6, 1.7, 20.6), lookTo: V(0.2, 1.3, 15), time: 12, fov: 44 });
    await G.fade(0, 1.6);
    await G.wait(1);
    ui.caption('Le téléphone vibre');
    audio.fx('buzz');
    G.cine(false);
    await G.say('ripple', { phone: true });
    G.cine(true);
    G.walk(nell, [[0.2, 19], [0, 27]], { speed: 1.3 }).catch(() => {});
    G.shot(V(-5.4, 3.4, 9.6), V(0, 0.6, 18), { to: V(-9, 9, 3), lookTo: V(3, -4.5, 32), time: 15, fov: 48 });
    await G.wait(4.5);
    audio.fx('title');
    ui.card(`${waveMark()}<h1>À suivre</h1><h2>Chapitre 4, la mangrove : là où la terre et la mer négocient</h2>`);
    await G.wait(7);
    nell.scripted = false;
    state.scene = 'end3';
    G.save();
    const lines = state.decisions.map((d) => `<li>${d.text}${d.after ? `<small>${d.after}</small>` : ''}</li>`).join('');
    ui.card(`<h2>Ce que l’île a retenu</h2><ul>${lines}</ul><p>Dans huit mois, une gousse. D’autres choix auraient laissé d’autres traces.</p>`, 'end');
    G.unlock();
    await G.wait(1);
    const i = await G.ask(ui.choose([{ text: 'Partir pour la mangrove (chapitre 4)' }, { text: 'Relire mon carnet' }, { text: 'Revenir au menu' }]));
    if (i === 0) { await G.fade(1, 1.4); return 'ebb'; }
    if (i === 1) { ui.card(''); await G.ask(ui.notebook(state, 'choix')); }
    await G.fade(1, 1.4);
    return null;
  },
};
