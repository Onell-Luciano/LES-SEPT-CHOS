// Le port de Toamasina : l'enquête le jour, la caisse qui chante la nuit, et ce que le quai en a retenu.
import * as THREE from 'three';
import { Kit, MAT, instances, rng, roofGeometry, wind } from '../world/kit.js';
import { dot } from '../world/city.js';
import { Human } from '../world/human.js';
import { taxi } from '../world/vehicles.js';
import { LOOKS, bajaj, cargo, coaster, coastHouse, container, crane, crate, palms, pirogue, sea, sign, statue, terns } from '../world/coast.js';
import { cold } from '../content/chapitre2.js';
import { Take } from '../core/recorder.js';
import { waveMark } from '../ui.js';
import { V } from '../game.js';

const ground = () => 0;
const OFFICE = [-17, 21];
const HANGAR = [-38, 3];
const CRANE = [-8, -13];
const SHIP = [15, -23.4];
const TARGETS = { accuse: [41.9, -6.4], quiet: [32.4, -6.6], meet: [46.2, 1.4] };
const PILES = [[24.7, 4.4, 'crates1'], [31.7, 17.2, 'crates2'], [35.5, 7.6, 'crates3'], [42.3, 10.8, 'crates4']];

function build(G, mode) {
  const root = new THREE.Group();
  const r = rng(145);
  const { state } = G;
  const f = state.flags;
  const late = mode === 'late';
  G.sky.set(mode === 'night' ? 'evening' : 'coast');
  wind.uWind.value = 0.4;
  const solids = [];
  const k = new Kit();

  // --- le quai
  k.box(140, 4, 62, '#a9a294', -2, -4, 13).box(140, 0.35, 0.9, '#d9c14a', -2, -0.28, -17.7).box(400, 0.5, 200, '#c2ab86', -20, -0.56, 134);
  for (let x = -66; x < 66; x += 6.6) for (let z = -13; z < 42; z += 7) if (r() < 0.5) k.box(6.4, 0.012, 6.8, r.pick(['#a39c8e', '#b0a99a', '#9c9689']), x, 0, z);
  for (let x = -40; x < 54; x += 8) k.cyl(0.24, 0.32, 0.5, '#3a3f42', x, 0, -17.1).cyl(0.36, 0.36, 0.1, '#3a3f42', x, 0.5, -17.1);
  for (let i = 0; i < 2; i++) k.box(96, 0.04, 0.1, '#6f6a60', 4, 0, CRANE[1] - 2 + i * 4);
  // grille et entrée
  for (let x = -66; x < 66; x += 0.8) if (Math.abs(x) > 5) k.box(0.05, 2.2, 0.05, '#2f6f73', x, 0, 38);
  for (const s of [-1, 1]) k.box(60, 0.08, 0.08, '#2f6f73', s * 35.4, 2.1, 38).box(60, 0.4, 0.3, '#f1e6cc', s * 35.4, 0, 38).box(0.9, 4.6, 0.9, '#f1e6cc', s * 5.2, 0, 38, { ao: 0.2 });
  // bureau
  k.at(OFFICE[0], 0, OFFICE[1], 0.5);
  k.box(6, 3, 4.4, '#e9c46a', 0, 0, 0, { ao: 0.18 }).box(6.8, 0.14, 5.8, '#a5533f', 0, 3.05, 0.5, { r: [0.08, 0, 0] }).box(1, 2.1, 0.1, '#2f7f86', -1.8, 0, 2.2).box(2.2, 1.1, 0.1, '#33444a', 0.9, 1.1, 2.2).box(2.4, 0.1, 0.3, '#f7eedb', 0.9, 1, 2.3);
  for (const x of [-2.9, 2.9]) k.box(0.12, 2.8, 0.12, '#f7eedb', x, 0, 3.2);
  k.at();
  solids.push({ x: OFFICE[0], z: OFFICE[1], w: 6.1, d: 4.5, h: 3.1, ry: 0.5 });
  // hangar, ouvert vers l'est
  const [hx, hz] = HANGAR;
  k.at(hx, 0, hz);
  k.box(0.2, 6.4, 27, '#8d9a9c', -9, 0, 0, { ao: 0.2 }).box(18, 6.4, 0.2, '#8d9a9c', 0, 0, -13.4, { ao: 0.2 }).box(18, 6.4, 0.2, '#8d9a9c', 0, 0, 13.4, { ao: 0.2 });
  k.add(roofGeometry(28, 3.2, 20), '#7a8f8a', { p: [0, 6.4, 0], r: [0, Math.PI / 2, 0], ao: 0.15 });
  for (let i = 0; i < 5; i++) k.box(0.35, 6.4, 0.35, '#b5452c', 9, 0, -13.2 + i * 6.6);
  k.box(0.3, 0.9, 27, '#b5452c', 9, 5.6, 0).box(17.8, 0.03, 26.6, '#8f897d', 0, 0.005, 0);
  for (const [x, y, z] of [[2, 0, -5], [4, 0, 6], [-1, 0, 1]]) k.cyl(0.9, 0.9, 0.008, '#6d7f84', x, 0.03, z, { seg: 18 }); // là où le toit fuit
  k.at();
  solids.push({ x: hx - 9, z: hz, w: 0.4, d: 27, h: 6.4 }, { x: hx, z: hz - 13.4, w: 18, d: 0.4, h: 6.4 }, { x: hx, z: hz + 13.4, w: 18, d: 0.4, h: 6.4 }, ...Array.from({ length: 5 }, (_, i) => ({ x: hx + 9, z: hz - 13.2 + i * 6.6, r: 0.24, h: 6 })));
  const stack = (x, z, n, s = 0.85, tag = '#f4ecd8') => { for (let i = 0; i < n; i++) { const c = i % 4; const l = Math.floor(i / 4); crate(k, x + (c % 2) * s * 1.06 + r.range(-0.03, 0.03), l * s * 0.86, z + Math.floor(c / 2) * s * 1.06, s, r.range(-0.06, 0.06), r.pick(['#b98a56', '#a8794a', '#c79a62']), tag); } solids.push({ x: x + s * 0.53, z: z + s * 0.53, w: s * 2.1, d: s * 2.1, h: Math.ceil(n / 4) * s * 0.86 }); };
  const tag = late && f.crate === 'meet' ? '#8fd0e6' : '#f4ecd8';
  for (const [x, z, n] of [[-44, -7, 11], [-41, -7, 7], [-44, -2, 12], [-38, -8, 5], [-44, 6, 9], [-40.5, 7, 12], [-36, 10, 6], [-33, -7.5, 8], [-26, 6.5, 7]]) stack(x, z, n, 0.85, tag);
  // --- parc à conteneurs : six rangées, cinq travées
  const GAPS = { 0: [2], 1: [1, 3], 2: [2], 3: [3], 4: [1], 5: [] };
  for (let i = 0; i < 6; i++) for (let j = 0; j < 5; j++) {
    if (GAPS[i].includes(j)) continue;
    const x = 16 + i * 7;
    const z = -5 + j * 6.4;
    const two = r() < 0.55;
    container(k, r, x, 0, z);
    if (two) container(k, r, x, 2.58, z);
    solids.push({ x, z, w: 2.5, d: 6.1, h: two ? 5.1 : 2.55 });
  }
  for (const [x, z] of PILES) { for (const [a, b, c] of [[0, 0, 0], [0.1, 0, 0.95], [0.03, 0.74, 0.45]]) crate(k, x + a, b, z + c - 0.45, 0.85, r.range(-0.2, 0.2)); solids.push({ x, z, w: 1, d: 1.9, h: 1.5 }); }
  for (let i = 0; i < 5; i++) k.cyl(0.05, 0.05, 2.5, '#3a3f42', 19.5 + i * 7, 0, 25.4);
  // filets et matériel de pêche, côté ouest
  for (const x of [-37, -33, -29]) k.cyl(0.05, 0.07, 2.1, '#8a6a4c', x, 0, -13.4);
  k.box(8.4, 0.06, 0.06, '#8a6a4c', -33, 2, -13.4);
  for (let i = 0; i < 6; i++) k.ball(0.17, ['#c8472f', '#e9c46a', '#f1e6cc'][i % 3], -36.4 + i * 1.35, 0.17, -12.9 + (i % 2) * 0.3);
  k.add(new THREE.TorusGeometry(0.4, 0.09, 6, 16), '#d8c9a4', { p: [-27.4, 0.09, -13], r: [Math.PI / 2, 0, 0] }).add(new THREE.TorusGeometry(0.36, 0.09, 6, 16), '#d8c9a4', { p: [-27.4, 0.25, -13], r: [Math.PI / 2, 0, 0] });
  // passerelle du caboteur
  k.box(1.2, 0.08, 4.4, '#8a6a4c', 9.4, 0.72, -18.2, { r: [0.34, 0, 0] });
  for (let i = 0; i < 9; i++) k.box(1.2, 0.05, 0.06, '#5a3b28', 9.4, 0.78 + (i - 4) * -0.165, -18.2 + (i - 4) * 0.47, { r: [0.34, 0, 0] });
  // lampadaires
  const lamps = [[-24, -10], [-24, 30], [8, 30], [11, -10], [12, 12], [54, 27], [54, -10], [30, -11.5], [30, 28]];
  for (const [x, z] of lamps) { k.cyl(0.07, 0.11, 7, '#5d6a6c', x, 0, z).box(1.1, 0.1, 0.22, '#5d6a6c', x + 0.4, 7, z); solids.push({ x, z, r: 0.14, h: 3 }); }
  root.add(k.build());
  for (let i = 0; i < 5; i++) { const s = sign(String(i + 1), { w: 0.9, h: 0.9, bg: '#f0b429', fg: '#22262a', font: '700 330px "Alegreya Sans"' }); s.position.set(19.5 + i * 7, 2.4, 25.47); root.add(s); }
  for (const [t, x, y, z, ry, w] of [['BUREAU DU QUAI', OFFICE[0] + 1.8, 3.35, OFFICE[1] + 3.25, 0.5, 4], ['HANGAR 2', hx + 9.25, 6.02, hz, Math.PI / 2, 7]]) { const s = sign(t, { w, h: w / 7, font: '700 52px "Alegreya Sans"', bg: '#f4e6c4', fg: '#246a70' }); s.position.set(x, y, z); s.rotation.y = ry; root.add(s); }
  // la bâche neuve, obtenue en une heure
  if (late && (f.crate === 'meet' || f.repaired2)) { const g = new THREE.PlaneGeometry(9, 11, 6, 6); root.add(new Kit().add(g, '#2f78b0', { p: [hx + 4.4, 8.25, hz], r: [-Math.PI / 2, 0.31, 0] }).build()); }

  // --- la ville derrière la grille
  const row = new Kit();
  let x0 = -62;
  while (x0 < 60) { const w = r.range(6, 9); if (Math.abs(x0 + w / 2) > 9) { row.at(x0 + w / 2, -0.05, 55, Math.PI); coastHouse(row, r, { w, d: 7.5 }); row.at(); } x0 += w + r.range(0, 1.2); }
  root.add(row.build(MAT.solid, { cast: false }));
  const trees = [];
  for (let i = 0; i < 90; i++) trees.push({ p: [r.range(-110, 100), -0.05, i < 14 ? 42.5 + r.range(-1, 1) : r.range(63, 130)], ry: r() * 6, s: r.range(0.85, 1.4) });
  palms(root, trees.filter((t) => Math.abs(t.p[0]) > 7), r, { cast: false });
  root.add(instances(new Kit().box(1, 0.8, 1, '#fff', 0, 0, 0, { ao: 0.2 }).add(roofGeometry(1.1, 0.26, 1.1), '#9a7a68', { p: [0, 0.8, 0] }).geometry(), MAT.solid, Array.from({ length: 70 }, () => { const s = r.range(6, 9); return { p: [r.range(-130, 120), 0, r.range(66, 140)], ry: r.range(-0.2, 0.2), s, color: new THREE.Color(r.pick(['#e9c46a', '#e8a98b', '#9fc7b8', '#f1e3c4', '#a9c4d6'])) }; })));

  // --- mer, bateaux, grue
  sea(root, G, { z: -468, w: 1300, d: 900, y: -1.7, shore: 'vec2(0.,-1.)', at: 17.2, foam: 0.35 });
  const ship = coaster();
  ship.position.set(SHIP[0], -2.3, SHIP[1]);
  root.add(ship);
  const boats = [['#2f7f86', -30, -20.6, 0.1], ['#b5452c', -37, -21.6, -0.15], ['#e0b75a', -24, -22.4, 0.3], ['#4f7d55', -52, -36, 0.9], ['#d98e32', 60, -44, 2.2]].map(([c, x, z, ry]) => { const m = pirogue(c); m.position.set(x, -1.85, z); m.rotation.y = ry; root.add(m); return m; });
  const far = [[-70, -150, 0.12, '#7d2f2a'], [120, -210, -0.3, '#24566b'], [30, -330, 0.6, '#4f5a4a']].map(([x, z, ry, c]) => { const m = cargo(r, c); m.position.set(x, -5, z); m.rotation.y = ry; root.add(m); return m; });
  const cr = crane();
  cr.group.position.set(CRANE[0], 0, CRANE[1]);
  root.add(cr.group);
  for (const x of [-2.4, 2.4]) for (const z of [-2, 2]) solids.push({ x: CRANE[0] + x, z: CRANE[1] + z, r: 0.5, h: 6 });
  const gulls = terns(root, 8, r, { x: -20, z: -26, R: 26, y: 13 });
  const net = new THREE.Mesh(new THREE.PlaneGeometry(8, 1.8, 24, 8), new THREE.MeshLambertMaterial({ color: '#4f8f8a', wireframe: true, side: THREE.DoubleSide }));
  net.position.set(-33, 1.15, -13.35);
  root.add(net);

  // --- habitants
  const humans = [];
  const person = (o, x, z, yaw, want = 'stand') => { const h = new Human(o); h.position.set(x, 0, z); h.yaw = h.root.rotation.y = yaw; h.want = want; root.add(h.root); humans.push(h); return h; };
  const bako = person({ skin: '#7a4a30', hair: 'tresses', top: '#e9c46a', over: '#b5452c', bottom: '#2f3a52', shoes: '#efe7da', height: 0.95, hat: '#e6cf94', band: '#2f7f86' }, 3.4, 31.5, -2.4);
  const randria = person({ skin: '#75472f', hair: 'court', hairColor: '#5a5552', brow: '#5a5552', beard: '#6a6460', top: '#f1e6cc', over: '#2f5a7d', bottom: '#3a3f42', shoes: '#26262c', height: 1.02, build: 1.14 }, -11.4, 21.6, 1.1);
  const solo = person({ skin: '#6a4029', hair: 'court', top: '#d98e32', bottom: '#39435c', shoes: '#4a3a2a', height: 0.99, build: 1.06, collar: '#f4d9a8' }, -25.4, 3.2, 1.4);
  const vola = person({ skin: '#6f4530', hair: 'chignon', top: '#f4f1de', over: '#2f6f73', bottom: '#4a4038', shoes: '#5a3b28', height: 0.94 }, 0, 60, 0);
  Object.assign(G.actors, { Bako: bako, Randria: randria, Solo: solo, Vola: vola });
  vola.root.visible = false;
  const crew = [[-2, 8, 1], [6, -6, 3], [-14, -8, 4]].map(([x, z, i]) => person({ ...LOOKS[i], hat: null, over: ['#d98e32', '#2f7f86', '#b5452c'][i % 3], bottom: '#39435c', dress: false, height: 1 }, x, z, r() * 6));
  if (mode !== 'night') crew.slice(0, 2).forEach((h) => { const b = new Kit(); crate(b, 0, 0.1, 0.42, 0.5); h.spine.add(b.build()); h.want = 'carry'; h.solid = false; });
  const still = new Kit();
  if (mode !== 'night') { [[-20, -14.6, 2.8, 'talk'], [-18.8, -15, -1.6, 'stand'], [2, -14.8, 3, 'reach'], [22, -14.6, 3.1, 'phone'], [-31, -11.6, 3.1, 'bend'], [-34.6, -11.5, 2.9, 'sit'], [-12, 34.4, 0.5, 'talk'], [-13, 35.3, 2.2, 'talk'], [36, 30, 2, 'stand']].forEach(([x, z, ry, want], i) => { still.parts.push(statue({ ...LOOKS[(i + 1) % 6], dress: false, bottom: '#39435c' }, want, { x, z, ry })); solids.push({ x, z, r: 0.25, h: 1.6 }); }); root.add(still.build()); }
  const own = bajaj();
  own.position.set(6.6, 0, 33.6);
  own.rotation.y = -2.5;
  const car = taxi();
  car.position.set(-20, 0, 33.6);
  car.rotation.y = 1.7;
  root.add(own, car);
  solids.push({ x: 6.6, z: 33.6, r: 1.15, h: 1.7 }, { x: -20, z: 33.6, w: 3.6, d: 1.7, h: 1.5 });

  // --- la caisse V-2, qui s'ouvre
  const [tx, tz] = TARGETS[f.crate] ?? TARGETS.meet;
  const face = tx > 40 && tx < 45 ? -1 : 1; // vers le milieu de la travée
  const box = new THREE.Group();
  box.position.set(tx, 0, tz);
  box.rotation.y = (face * Math.PI) / 2;
  const bk = new Kit();
  for (const s of [-1, 1]) bk.box(0.05, 0.8, 0.95, '#8b9296', s * 0.55, 0, 0, { ao: 0.25 }).box(1.15, 0.8, 0.05, '#8b9296', 0, 0, s * 0.45, { ao: 0.25 }).box(0.07, 0.82, 0.07, '#5a6266', s * 0.55, 0, 0.45);
  bk.box(1.1, 0.05, 0.9, '#6d7478', 0, 0, 0).box(0.72, 0.4, 0.5, '#33403c', 0, 0.06, 0).box(0.76, 0.04, 0.54, '#c9b27a', 0, 0.46, 0);
  for (const s of [-1, 1]) bk.cyl(0.13, 0.13, 0.03, '#efe3c8', s * 0.19, 0.5, 0.02, { seg: 18 }).cyl(0.03, 0.03, 0.06, '#b5452c', s * 0.19, 0.5, 0.02);
  box.add(bk.build());
  const lid = new THREE.Group();
  lid.position.set(0, 0.8, -0.47);
  lid.add(new Kit().box(1.2, 0.07, 1, '#9aa1a5', 0, 0, 0.47).box(0.3, 0.05, 0.08, '#3a3f42', 0.2, 0.07, 0.8).build());
  box.add(lid);
  const no = sign('V-2', { w: 0.44, h: 0.24, font: '700 190px "Alegreya Sans"' });
  no.position.set(0.25, 0.46, 0.48);
  box.add(no);
  root.add(box);
  solids.push({ x: tx, z: tz, w: 1, d: 1.2, h: 0.85 });
  const eye = new THREE.PointLight('#ffb45a', 0, 7, 1.5);
  eye.position.set(tx + face * 0.5, 1.2, tz);
  const torch = new THREE.PointLight('#ffe2b0', 0, 11, 1.3);
  root.add(eye, torch);

  // --- lumières du soir
  const pts = [];
  for (const [x, z] of lamps) pts.push(x + 0.7, 6.95, z);
  for (let i = 0; i < 9; i++) pts.push(SHIP[0] - 15 + i * 2.8, 2.6, SHIP[1] + 3.9);
  for (let i = 0; i < 3; i++) pts.push(SHIP[0] - 12 + i * 1.4, 4.6, SHIP[1] + 2.7);
  for (let i = 0; i < 40; i++) pts.push(r.range(-60, 60), r.range(1.5, 5), 50.8 + r());
  for (const s of far) for (let i = 0; i < 12; i++) pts.push(s.position.x + r.range(-50, 50), r.range(4, 22), s.position.z);
  pts.push(OFFICE[0] + 2, 2.6, OFFICE[1] + 2.6);
  const pg = new THREE.BufferGeometry();
  pg.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));
  const lights = new THREE.Points(pg, new THREE.PointsMaterial({ color: '#ffd08a', size: 1.7, map: dot(), transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }));
  lights.visible = mode === 'night';
  root.add(lights);
  const pools = instances(new THREE.CircleGeometry(4.6, 24).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#ffb866', map: dot(), transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending }), lamps.map(([x, z], i) => ({ p: [x + 0.7, 0.025 + i * 0.001, z] })));
  pools.visible = mode === 'night';
  root.add(pools);

  // --- le gardien et sa lampe (choix discret)
  let guard = null;
  let beam = null;
  if (mode === 'night') {
    guard = person({ skin: '#75472f', hair: 'court', top: '#39435c', over: '#26303a', bottom: '#26303a', shoes: '#1c1f24', height: 1 }, 18, 27.5, 1.57);
    guard.root.visible = false;
    guard.solid = false;
    G.actors.Gardien = guard;
    const g = new THREE.CircleGeometry(8.4, 20, Math.PI / 2 - 0.46, 0.92).rotateX(-Math.PI / 2);
    beam = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: '#ffe08a', transparent: true, opacity: 0.34, depthWrite: false, side: THREE.DoubleSide }));
    beam.visible = false;
    root.add(beam);
  }

  const song = { id: 'quay', pos: V(tx, 0.8, tz), len: 9.4, name: 'La chanson du quai', sounding: false, loud: true, filter: true, take: new Take({ near: 4.6, far: 46, wide: G.opt.wide }) };
  const cyc = { t: 1.5, n: 0, next: 0 };
  const place = {
    root, humans, solids, ground, bako, randria, solo, vola, crew, own, ship, crane: cr, box, lid, eye, torch, guard, beam, lights, pools, song, lit: 0, target: [tx, tz], face, boats,
    spawn: { x: 0, z: 34.5, yaw: Math.PI }, view: 'Le port de Toamasina', shadowSpan: 20,
    keep(p) { p.x = Math.min(56, Math.max(-45, p.x)); p.z = Math.min(36.6, Math.max(-16.3, p.z)); },
    outside: (x, z) => x < -45 || x > 57 || z < -16.5 || z > 36.8,
    subjects: [
      { id: 'soavina', text: 'Le Soavina, à quai', range: 70, pos: () => (ship.position.x < 60 ? V(ship.position.x - 6, 3, SHIP[1]) : null) },
      { id: 'grue', text: 'La grue du quai', range: 50, pos: () => V(CRANE[0], 9, CRANE[1]) },
      { id: 'sterne', text: 'Une sterne au-dessus du port', range: 60, pos: () => gulls.birds.map((b) => b.g.position).sort((a, b) => a.distanceTo(G.nell.position) - b.distanceTo(G.nell.position))[0], fx: { species: 'sterne' } },
      { id: 'filets', text: 'Les filets qui sèchent', range: 16, pos: () => V(-33, 1.2, -13.4) },
    ],
    update(dt, t) {
      gulls.update(t);
      ship.position.y = -2.3 + Math.sin(t * 0.6) * 0.07;
      ship.rotation.x = Math.sin(t * 0.5) * 0.008;
      boats.forEach((b, i) => { b.position.y = -1.86 + Math.sin(t * 0.9 + i * 2) * 0.1; b.rotation.z = Math.sin(t * 0.8 + i) * 0.05; });
      far.forEach((b, i) => { b.position.x += dt * [0.35, -0.25, 0.2][i]; });
      if (!this.craneOff) { cr.head.rotation.y = 0.4 + Math.sin(t * 0.13) * 1.5; cr.set(7.6 + Math.sin(t * 0.21) * 2.6); }
      const p = net.geometry.attributes.position;
      for (let i = 0; i < p.count; i++) p.setZ(i, Math.sin(p.getX(i) * 1.6 + t * 1.4) * 0.09 * (1 - (p.getY(i) + 0.9) / 1.9));
      p.needsUpdate = true;
      this.litNow = (this.litNow ?? 0) + (this.lit - (this.litNow ?? 0)) * Math.min(1, dt * 0.7);
      lights.material.opacity = this.litNow * 0.95;
      pools.material.opacity = this.litNow * 0.42;
      torch.position.set(G.nell.position.x, 1.9, G.nell.position.z);
      torch.intensity = (this.torchOn ? 5 : 0) * this.litNow;
      if (this.open) lid.rotation.x += (-1.9 - lid.rotation.x) * Math.min(1, dt * 1.8);
      eye.intensity += ((this.open ? 7 + Math.sin(t * 6) * (G.opt.noflash ? 0 : 0.8) : 0) - eye.intensity) * Math.min(1, dt * 2);
      // la chanson : quatre phrases, un souffle, et ça recommence
      if (this.mics) {
        cyc.t -= dt;
        if (cyc.t <= 0) { song.sounding = !song.sounding; cyc.t = song.sounding ? 9.4 : 2; cyc.n = 0; cyc.next = 0; }
        if (song.sounding) { cyc.next -= dt; if (cyc.next <= 0 && cyc.n < 4) { G.audio.songPhrase(cyc.n++); cyc.next = 2.35; } }
        G.audio.songLevel(this.filter?.clear ?? 0, G.recording);
      }
      this.more?.(dt, t);
    },
  };
  return place;
}

const kitOf = (G, P) => ({
  spot: (id, pos, label, run, o = {}) => P.spots.push({ id, pos, label, run, ...o }),
  gone: (id) => { P.spots = P.spots.filter((s) => s.id !== id); },
  above: (h, y = 1.35) => h.position.clone().add(V(0, y, 0)),
  look(id, pos, label, r = 2.6) { P.spots.push({ id, pos, label, r, run: async () => { G.nell.face(pos); G.nell.lookAt = pos; await G.wait(0.2); G.think(id); P.spots = P.spots.filter((s) => s.id !== id); await G.wait(0.5); G.nell.lookAt = null; } }); },
});

export const quay = {
  build: (G) => build(G, 'day'),
  async script(G, P) {
    const { ui, audio, state, nell } = G;
    const f = state.flags;
    const { spot, gone, above, look } = kitOf(G, P);
    G.withBag = true;
    G.dress();
    audio.ambience('port');
    audio.music('calm', [26, 48]);
    look('crane', V(CRANE[0], 1.8, CRANE[1] + 1.9), 'Regarder la grue', 3);
    look('boat', V(SHIP[0], 1.6, -16.8), 'Regarder le caboteur', 3.4);
    look('nets', V(-33, 1.4, -13.2), 'Regarder les filets', 3);
    look('crates4', V(PILES[3][0], 1.2, PILES[3][1]), 'Sentir cette caisse');
    // la vie du quai
    const loop = async (h, path) => { for (;;) { await G.walk(h, path, { speed: 1.05 }); await G.wait(1.2); await G.walk(h, [...path].reverse(), { speed: 1.05 }); await G.wait(1.2); } };
    loop(P.crew[0], [[-26, 8], [-6, 8], [-2, -5], [2, -14]]).catch(() => {});
    loop(P.crew[1], [[13, -13.5], [4, -4], [-10, 3], [-26, 0.4]]).catch(() => {});

    G.cine(true);
    G.shot(V(-34, 15, 31), V(2, 1, -14), { to: V(-7, 4.4, 37), lookTo: V(3, 2.6, -14), time: 8, fov: 52 });
    ui.fade(0, 1.6);
    ui.card('<h2>Le port</h2><p>Tout le monde attend quelque chose</p>', 'place');
    await G.wait(6.6);
    ui.card('');
    G.cine(false);
    G.yaw = 0;

    const warm = f.cut !== 'cold';
    let done;
    const all = new Promise((x) => { done = x; });
    const refresh = () => {
      if (f.cut === 'wait' && !f.cutDone) G.goal('Retrouver du réseau, près de la grue', 'La grande grue orange, au bord du quai. Va dessous, le message devrait arriver.', V(CRANE[0], 2.2, CRANE[1] + 4));
      else if (f.cut === 'guess' && !f.accused) G.goal('Trouver Solo, au hangar', 'Le grand hangar gris, à gauche. Il porte un gilet orange.', above(P.solo, 2.1));
      else if (!f.tRandria) G.goal('Interroger le chef de quai', 'Randria se tient devant le petit bureau jaune, à gauche de l’entrée.', above(P.randria, 2.2));
      else if (!f.tSolo) G.goal(f.accused ? 'Reparler à Solo' : 'Interroger Solo, au hangar', 'Le grand hangar gris, à gauche. Il porte un gilet orange.', above(P.solo, 2.1));
      else done();
    };
    const cutEnd = async () => {
      f.cutDone = true;
      audio.fx('buzz');
      ui.caption('Le téléphone vibre');
      await G.wait(0.9);
      await G.say('cutEnd', { phone: true });
      if (f.accused) { G.think('J’ai accusé quelqu’un sur une moitié de prénom.'); await G.wait(3.5); }
    };
    spot('randria', above(P.randria), 'Parler au chef de quai', async () => { await G.say('randria', { stay: true }); P.randria.yaw = 1.1; refresh(); }, { r: 2.5 });
    spot('solo', above(P.solo), 'Parler à Solo', async () => { await G.say('solo', { stay: true }); P.solo.yaw = 1.4; refresh(); }, { r: 2.5 });
    refresh();
    if (f.cut === 'wait' && !f.cutDone) (async () => { await G.until(() => !G.busy && nell.position.distanceTo(V(CRANE[0], 0, CRANE[1])) < 7.5); await cutEnd(); refresh(); })().catch(() => {});
    await G.ask(all);
    await G.until(() => !G.busy);
    if (warm && !f.cutDone) await cutEnd();
    G.save();
    G.goal('Raconter ça à Bako', 'Elle est à l’entrée du port, à côté de son bajaj jaune.', above(P.bako, 2.1));
    let go;
    const told = new Promise((x) => { go = x; });
    spot('bako', above(P.bako), 'Parler à Bako', async () => { gone('bako'); await G.say('bakoCrate', { stay: true }); go(); }, { r: 2.6 });
    await G.ask(told);
    await G.fade(1, 1);
    return 'downpour';
  },
};

export const night = {
  build: (G) => build(G, 'night'),
  async script(G, P) {
    const { ui, audio, state, nell } = G;
    const f = state.flags;
    const { spot, gone, above } = kitOf(G, P);
    G.withBag = true;
    G.dress();
    delete state.sounds.quay;
    audio.ambience('port');
    audio.music('grave', [30, 55]);
    const place = (h, x, z, yaw) => { h.position.set(x, 0, z); h.yaw = h.root.rotation.y = yaw; h.root.visible = true; };
    place(P.bako, 1.7, 31.4, -0.4);
    place(P.randria, -8.6, 20.6, 1.5);
    place(P.solo, -5.8, 17.6, -0.4);
    P.lit = 0.5;
    G.cine(true);
    G.shot(V(24, 9, 34), V(-4, 1.5, -10), { to: V(9, 3.6, 37), lookTo: V(-6, 2, 6), time: 8, fov: 50 });
    ui.fade(0, 1.6);
    ui.card('<h2>Le soir tombe sur le quai</h2><p>Le Soavina part dans la nuit</p>', 'place');
    await G.wait(5.6);
    ui.card('');
    G.cine(false);
    await G.say('decide2', { stay: true });
    G.save();
    G.cine(true);
    await G.fade(1, 0.8);

    // la caisse n'est pas au même endroit selon le choix
    const [tx, tz] = TARGETS[f.crate];
    const old = P.target;
    P.face = f.crate === 'accuse' ? -1 : 1;
    P.box.position.set(tx, 0, tz);
    P.box.rotation.y = (P.face * Math.PI) / 2;
    P.song.pos.set(tx, 0.8, tz);
    P.eye.position.set(tx + P.face * 0.5, 1.2, tz);
    Object.assign(P.solids.find((s) => s.x === old[0] && s.z === old[1]), { x: tx, z: tz });
    P.target = [tx, tz];

    if (f.crate === 'accuse') {
      nell.position.set(-6.6, 0, 20.2); nell.yaw = nell.root.rotation.y = -1.3;
      place(P.randria, -8.7, 20.4, 1.6); place(P.solo, -7.4, 18.3, 0.2);
      place(P.crew[0], -3.4, 16.6, -0.9); place(P.crew[1], -4.4, 23.4, -2);
      await G.fade(0, 0.8);
      G.cine(false);
      await G.say('accuse2', { stay: true });
      G.cine(true);
      G.shot(V(-9.6, 1.9, 24.6), V(-4, 1.2, 14), { to: V(-9, 2.2, 25.2), lookTo: V(3, 1.2, 30), time: 7, fov: 42 });
      P.crew.forEach((h) => { h.lookAt = P.solo.head(); });
      G.walk(P.solo, [[-3, 22], [0, 28], [0.5, 39]], { speed: 1.3 }).then(() => { P.solo.root.visible = false; P.crew.forEach((h) => { h.lookAt = null; }); }).catch(() => {});
      await G.wait(6.4);
      G.cine(false);
      P.lit = 0.8;
      G.sky.blend('night', 60);
      P.torchOn = true;
    } else if (f.crate === 'quiet') {
      G.sky.set('night');
      P.lit = P.litNow = 1;
      for (const h of [P.randria, P.solo, ...P.crew]) { h.root.visible = false; h.position.set(-60, 0, 60); }
      place(P.bako, 2.6, 33.4, 2.6);
      nell.position.set(0.4, 0, 33.4);
      P.torchOn = true;
      G.yaw = -0.5;
      await G.fade(0, 1);
      ui.card('<h2>Onze heures</h2><p>Le quai dort d’un œil</p>', 'place');
      G.shot(V(-3, 2.4, 37), V(18, 1.5, 24), { to: V(-2.4, 2, 36), time: 4, fov: 46 });
      await G.wait(3.4);
      ui.card('');
      G.cine(false);
      patrol(G, P).catch(() => {});
      ui.toast('Le gardien fait sa ronde', 'Reste hors du faisceau de sa lampe. S’il te voit, ce n’est pas grave.');
    } else {
      const t = new Kit();
      t.box(2.2, 0.75, 1.1, '#8a5a3a', -5.2, 0, 20.2, { ao: 0.3 }).box(2.4, 0.05, 1.3, '#c79a62', -5.2, 0.75, 20.2);
      for (let i = 0; i < 7; i++) t.add(new THREE.ConeGeometry(0.09, 0.05, 3), '#d9a04a', { p: [-5.3 + (i % 4) * 0.12, 0.83 + Math.floor(i / 4) * 0.04, 20.2 + (i % 2) * 0.1], r: [0, i, 0] });
      P.root.add(t.build());
      P.solids.push({ x: -5.2, z: 20.2, w: 2.4, d: 1.3, h: 0.8 });
      place(P.randria, -7, 20.2, 1.57); place(P.solo, -5.7, 18.9, 0.3); place(P.vola, -4.6, 18.9, -0.4); place(P.bako, -5.7, 21.6, 2.7);
      nell.position.set(-3.4, 0, 20.4); nell.yaw = nell.root.rotation.y = -1.57;
      await G.fade(0, 0.8);
      G.cine(false);
      await G.say('meet2', { stay: true });
      G.cine(true);
      await G.fade(1, 0.6);
      P.torchOn = true;
      place(P.solo, 41.2, 24, 2.6); place(P.bako, 34, 25.6, 2.6); place(P.vola, 27, 25.6, 2.6);
      nell.position.set(9, 0, 27); G.yaw = -1.2;
      P.lit = 1;
      G.sky.blend('night', 60);
      await G.fade(0, 0.6);
      G.cine(false);
    }

    // --- la fréquence
    const warm = !cold(state);
    await G.wait(0.4);
    await G.say('freq', { phone: warm });
    P.filter = { at: 0.66, target: 0.25, mark: warm, clear: 0 };
    P.mics = [P.song];
    audio.startSong(P.song.pos);
    const R = ui.key('record');
    if (f.crate === 'accuse') G.goal('Rejoindre la caisse, au bout de la travée 4', `Entre dans l’allée marquée 4 et va jusqu’au fond. Sors l’enregistreur (${R}) et tourne le filtre jusqu’à entendre le chant.`, V(P.target[0] - 1.4, 1.6, P.target[1]));
    else G.goal('Trouver la caisse à l’oreille', `Sors l’enregistreur (${R}). Tourne le filtre avec la molette ou les flèches gauche et droite, vers 220. Puis suis la flèche du son entre les conteneurs.`, () => (G.recording ? null : V(26.5 + (f.crate === 'meet' ? 14 : 0), 2, 23)));
    ui.toast('Sors l’enregistreur', `Touche ${R}, puis molette ou flèches gauche et droite pour tourner le filtre.`);
    for (const [x, z, id] of PILES) spot(id, V(x, 1.1, z), 'Regarder ces caisses', async () => { gone(id); nell.face(V(x, 0, z)); nell.want = 'reach'; await G.wait(0.4); G.think(id); await G.wait(1.2); nell.want = 'stand'; }, { r: 2 });
    spot('v2', V(P.target[0], 0.95, P.target[1]), 'Poser la main sur la caisse grise', async () => { G.think('V-2. Elle vibre un peu, comme un chat. D’abord l’enregistreur : je veux l’entendre avant de l’ouvrir.'); await G.wait(0.6); }, { r: 2.2, if: () => state.sounds.quay === undefined });
    (async () => { await G.until(() => G.recording && P.filter.clear > 0.6); ui.caption('Des voix, loin derrière les moteurs'); G.think('Là. Des hommes qui chantent. Et un choc sourd, toujours au même endroit.'); })().catch(() => {});
    await G.until(() => state.sounds.quay !== undefined);

    // --- ouvrir
    G.goal('Ouvrir la caisse V-2', 'La caisse grise, à la poignée cassée.', V(P.target[0], 1.5, P.target[1]));
    let go;
    const opened = new Promise((x) => { go = x; });
    spot('open', V(P.target[0], 0.95, P.target[1]), 'Ouvrir la caisse', async () => { gone('open'); go(); }, { r: 2.4 });
    await G.ask(opened);
    P.mics = null;
    P.off = true;
    G.ui.recorder(null);
    audio.stopSong();
    audio.music(null);
    G.goal('');
    G.cine(true);
    const [x, z] = P.target;
    const s = P.face;
    nell.position.set(x + s * 1.25, 0, z + 0.35);
    nell.face(V(x, 0, z), true);
    nell.want = 'reach';
    G.shot(V(x + s * 2.6, 1.7, z - 1.6), V(x, 0.7, z), { to: V(x + s * 1.9, 1.75, z - 1.1), time: 5, fov: 40 });
    audio.fx('lid');
    P.open = true;
    await G.wait(3);
    nell.want = 'crouch';
    P.voiceShot = [V(x + s * 1.3, 1.65, z - 0.5), V(x, 0.45, z), { to: V(x + s * 0.95, 1.5, z - 0.3), time: 16, fov: 38 }];
    const out = audio.bus?.nature;
    if (out) for (let i = 0; i < 2; i++) audio.heave(out, i, { t: i * 2.35, g: 0.1 });
    await G.wait(2.6);
    G.cine(false);
    nell.want = 'stand';
    await G.say('moduleVoice');
    G.cine(true);
    if (out) for (let i = 0; i < 5; i++) audio.heave(out, i, { t: 0.4 + i * 2.35, g: 0.15 });
    ui.caption('La chanson passe entre les conteneurs, puis sur l’eau');
    G.shot(V(x + s * 2, 3, z + 4), V(x, 1.4, z), { to: V(14, 17, 34), lookTo: V(8, 1, -34), time: 11, fov: 50 });
    await G.wait(4.5);
    G.think(f.crate === 'quiet' ? 'Sous sa lampe, le gardien s’est arrêté. Il écoute, lui aussi.' : f.crate === 'meet' ? 'Solo a posé sa lampe. Il connaît le refrain.' : 'Tout le quai pourrait l’entendre. Il manque quelqu’un.');
    await G.wait(6);
    await G.fade(1, 2);
    return 'tendays';
  },
};

/** La ronde : tranquille, lisible, et sans punition. */
async function patrol(G, P) {
  const g = P.guard;
  g.root.visible = true;
  P.beam.visible = true;
  const path = [[16, 27.4], [51, 27.4], [54.2, 24], [54.2, -9.6], [40, -11.8], [13.4, -11.8], [12.8, 10], [13.4, 25]];
  g.position.set(...[24, 0, 27.4]);
  let i = 1;
  let calm = 0;
  await G.until((dt) => {
    if (P.off) { g.speed = 0; return true; }
    P.beam.position.set(g.position.x, 0.06, g.position.z);
    P.beam.rotation.y = g.root.rotation.y + Math.PI;
    if (G.busy) { g.speed = 0; return false; }
    const [x, z] = path[i];
    const dx = x - g.position.x;
    const dz = z - g.position.z;
    const d = Math.hypot(dx, dz);
    if (d < 0.4) { i = (i + 1) % path.length; return false; }
    g.speed = 1.5;
    g.position.x += (dx / d) * dt * 1.5;
    g.position.z += (dz / d) * dt * 1.5;
    g.yaw = Math.atan2(dx, dz);
    calm -= dt;
    const n = G.nell;
    const ax = n.position.x - g.position.x;
    const az = n.position.z - g.position.z;
    const a = Math.atan2(ax, az) - g.root.rotation.y;
    if (calm <= 0 && Math.hypot(ax, az) < 8 && Math.abs(Math.atan2(Math.sin(a), Math.cos(a))) < 0.46 && G.clear(g.head(), n.head())) {
      calm = 8;
      (async () => {
        await G.say('guard', { stay: true });
        G.state.flags.guarded = true;
        G.cine(true);
        await G.fade(1, 0.6);
        n.position.set(0.4, 0, 33.4);
        G.yaw = -0.5;
        await G.fade(0, 0.6);
        G.cine(false);
      })().catch(() => {});
    }
    return false;
  });
}

export const tendays = {
  build: (G) => build(G, 'late'),
  async script(G, P) {
    const { ui, audio, state, nell } = G;
    const f = state.flags;
    f.crate ??= 'meet';
    const { spot, gone, above, look } = kitOf(G, P);
    G.withBag = true;
    G.dress();
    audio.ambience('port');
    audio.music(f.crate === 'accuse' ? 'grave' : 'bright', [18, 34]);
    const place = (h, x, z, yaw) => { h.position.set(x, 0, z); h.yaw = h.root.rotation.y = yaw; h.root.visible = true; };
    P.box.visible = false;
    look('boat', V(SHIP[0] + 4, 1.6, -16.8), 'Regarder le caboteur', 3);
    look('nets', V(-33, 1.4, -13.2), 'Regarder les filets', 3);
    const walkers = async (h, path) => { for (;;) { await G.walk(h, path, { speed: 1.05 }); await G.wait(1.2); await G.walk(h, [...path].reverse(), { speed: 1.05 }); await G.wait(1.2); } };
    walkers(P.crew[0], [[-26, 8], [-8, 9], [-2, -4]]).catch(() => {});
    const who = f.crate === 'quiet' ? P.bako : P.solo;
    const k = new Kit();
    if (f.crate === 'accuse') { // la table de poisson, près de l'entrée
      place(P.solo, 8.6, 22.6, -1.2);
      k.box(1, 0.75, 2.2, '#9a6f45', 7.4, 0, 22.3, { ao: 0.3 }).box(1.15, 0.05, 2.4, '#8fb6d0', 7.4, 0.75, 22.3).cyl(0.04, 0.04, 2.4, '#f1e6cc', 8.3, 0, 21).add(new THREE.ConeGeometry(1.7, 0.5, 8), '#b5452c', { p: [8.1, 2.5, 21.6], tint: '#e9c46a' });
      for (let i = 0; i < 12; i++) k.ball(0.1, ['#a9b8bd', '#c98a7a', '#8d9aa0'][i % 3], 7.15 + (i % 2) * 0.42, 0.85, 21.4 + Math.floor(i / 2) * 0.33, { s: [2, 0.55, 0.8], seg: 8, seg2: 6 });
      P.solids.push({ x: 7.4, z: 22.3, w: 1.1, d: 2.3, h: 0.8 });
      P.solo.wear({ top: '#8fb6d0', collar: null });
    } else if (f.crate === 'quiet') {
      place(P.bako, -4.6, 20.8, 0.4);
      for (const [x, y, z] of [[-6, 0, 20], [-6.1, 0, 21.1], [-6.05, 0.75, 20.5]]) crate(k, x, y, z, 0.88, 0.1, '#e9e2d0', '#c8322f');
      P.solids.push({ x: -6, z: 20.5, w: 1, d: 2.1, h: 1.5 });
    } else place(P.solo, -24.6, 5, 1.2);
    if (k.parts.length) P.root.add(k.build());
    if (f.crate !== 'quiet') place(P.bako, 7.6, 31.2, -2.2);

    G.cine(true);
    G.shot(V(34, 13, 33), V(6, 1, -18), { to: V(12, 4.6, 37), lookTo: V(-4, 1.6, 0), time: 8, fov: 50 });
    ui.fade(0, 1.8);
    ui.card('<h2>Dix jours plus tard</h2><p>Port de Toamasina</p>', 'place');
    await G.wait(6.4);
    ui.card('');
    G.cine(false);
    G.yaw = 0;
    const name = f.crate === 'quiet' ? 'Bako' : 'Solo';
    G.goal(`Voir ${name}`, { accuse: 'Il tient une table de poisson, tout près de l’entrée, sous un parasol rouge.', quiet: 'Elle est devant le bureau jaune, à côté d’une pile de caisses.', meet: 'Il est devant le hangar, à gauche. Le toit a une bâche bleue.' }[f.crate], above(who, 2.1));
    let go;
    const talked = new Promise((x) => { go = x; });
    spot('week', above(who), `Parler à ${name}`, async () => { gone('week'); await G.say('week', { stay: true }); go(); }, { r: 3.7 });
    await G.ask(talked);
    G.save();
    if (f.crate !== 'meet' && f.repaired2) { // Nell va parler au chef
      G.cine(true);
      await G.fade(1, 0.6);
      nell.position.set(-9.6, 0, 22.3); nell.face(P.randria.position, true);
      P.randria.face(nell.position, true);
      nell.talking = 6; nell.want = 'talk';
      if (f.crate === 'accuse') { place(P.solo, -8, 24.6, -2.6); }
      G.shot(V(-7.4, 1.8, 25.6), V(-10.8, 1.35, 21.8), { to: V(-8, 1.7, 25.2), time: 7, fov: 40 });
      await G.fade(0, 0.6);
      G.think(f.crate === 'accuse' ? 'Je l’ai dit au chef, devant tout le monde : la pluie, le toit, le bureau fermé. C’est plus long à réparer qu’à casser.' : 'Je lui ai parlé du toit et des étiquettes. Il a regardé le plafond longtemps. Puis il a appelé quelqu’un.');
      await G.wait(6.6);
      nell.want = 'stand';
      G.cine(false);
    }
    if (f.crate === 'meet' || (f.crate === 'quiet' && f.repaired2)) await haul(G, P, spot, gone);

    // --- le départ
    await G.fade(1, 0.5);
    place(P.bako, 11.8, -14.3, 0.2);
    if (nell.position.distanceTo(P.bako.position) < 4) nell.position.set(4, 0, -9);
    await G.fade(0, 0.5);
    G.goal('Rejoindre Bako à la passerelle du Soavina', 'Le bateau est au bord du quai, tout droit depuis l’entrée. La passerelle est à côté d’elle.', above(P.bako, 2.1));
    let bye;
    const left = new Promise((x) => { bye = x; });
    spot('jetty', above(P.bako), 'Dire au revoir à Bako', async () => { gone('jetty'); await G.say('jetty', { stay: true }); bye(); }, { r: 3.2 });
    await G.ask(left);
    G.goal('');
    G.cine(true);
    await G.fade(1, 0.8);
    nell.position.set(9.4, 1.35, -20.6); nell.yaw = nell.root.rotation.y = 0;
    nell.want = 'wave';
    P.bako.want = 'wave'; P.bako.yaw = Math.PI;
    if (!(f.crate === 'accuse' && !f.repaired2)) { place(P.solo, 13.2, -14.4, Math.PI); P.solo.want = 'wave'; }
    const x0 = P.ship.position.x;
    let v = 0;
    P.more = (dt) => { v = Math.min(3.2, v + dt * 0.34); P.ship.position.x += v * dt; P.ship.position.z -= v * dt * 0.42; nell.position.set(P.ship.position.x - x0 + 9.4, 1.35 + Math.sin(G.t * 0.6) * 0.07, P.ship.position.z + 2.8); };
    G.nell.scripted = true;
    G.shot(V(-2.6, 2.3, -10.5), V(9.4, 1.9, -19.4), { to: V(-3, 6.8, -5), lookTo: V(34, 1.5, -34), time: 17, fov: 46 });
    audio.music('wonder', [6, 10]);
    await G.fade(0, 1.2);
    ui.caption('La sirène du Soavina');
    const out = audio.bus?.nature;
    if (out && f.crate !== 'accuse') for (let i = 0; i < 4; i++) audio.heave(out, i, { t: 2 + i * 2.35, g: 0.06 });
    await G.wait(6.5);
    audio.fx('title');
    ui.card(`${waveMark()}<h1>À suivre</h1><h2>Chapitre 3, SAVA : le parfum des jours patients</h2>`);
    await G.wait(7);
    G.nell.scripted = false;
    state.scene = 'end2';
    G.save();
    const lines = state.decisions.map((d) => `<li>${d.text}${d.after ? `<small>${d.after}</small>` : ''}</li>`).join('');
    ui.card(`<h2>Ce que l’île a retenu</h2><ul>${lines}</ul><p>Le quai aussi a de la mémoire. D’autres choix auraient laissé d’autres traces.</p>`, 'end');
    G.unlock();
    await G.wait(1);
    const i = await G.ask(ui.choose([{ text: 'Partir pour la SAVA (chapitre 3)' }, { text: 'Relire mon carnet' }, { text: 'Revenir au menu' }]));
    if (i === 1) { ui.card(''); await G.ask(ui.notebook(state, 'choix')); }
    const on = i === 0 || (i === 1 && (await G.ask(ui.choose([{ text: 'Partir pour la SAVA (chapitre 3)' }, { text: 'Revenir au menu' }]))) === 0);
    await G.fade(1, 1.4);
    return on ? 'grove' : null;
  },
};

/** Tirer ensemble : on appuie sur l'effort, au moment du choc. Aucun échec possible. */
async function haul(G, P, spot, gone) {
  const { ui, audio, nell } = G;
  const B = V(6.4, 0, -13.6);
  const k = new Kit();
  for (const s of [-1, 1]) k.box(0.22, 5.6, 0.22, '#8a6a4c', B.x, 0, B.z + s * 1.1, { r: [s * 0.06, 0, 0] });
  k.box(0.3, 0.3, 2.6, '#8a6a4c', B.x, 5.4, B.z).cyl(0.22, 0.22, 0.14, '#3a3f42', B.x, 5.1, B.z, { r: [0, 0, Math.PI / 2] });
  P.root.add(k.build());
  P.solids.push({ x: B.x, z: B.z, w: 1.4, d: 2.6, h: 1 });
  const lk = new Kit();
  crate(lk, 0, 0, 0, 1.25);
  const load = lk.build();
  load.position.copy(B);
  const ropeK = () => { const m = new Kit().cyl(0.03, 0.03, 1, '#d8c9a4', 0, 0, 0, { seg: 5 }).build(); P.root.add(m); return m; };
  const ropes = [ropeK(), ropeK()];
  P.root.add(load);
  const men = [P.crew[1], P.crew[2]];
  if (P.solo.root.visible) men.push(P.solo);
  const seat = (i) => [B.x - 3 - i * 1.35, B.z + (i % 2 ? 0.22 : -0.22)];
  men.forEach((h, i) => { const [x, z] = seat(i + 1); h.spine.children.filter((c) => c.isMesh).slice(1).forEach((c) => h.spine.remove(c)); h.position.set(x, 0, z); h.yaw = h.root.rotation.y = Math.PI / 2; h.want = 'pull'; });
  let lift = 0;
  let goal = 0;
  const A = V(0, 0, 0);
  const C = V(0, 0, 0);
  const span = (m, a, b) => { m.position.copy(a); m.scale.y = a.distanceTo(b); m.quaternion.setFromUnitVectors(V(0, 1, 0), b.clone().sub(a).normalize()); };
  P.more = (dt) => {
    lift += (goal - lift) * Math.min(1, dt * 4);
    load.position.y = lift;
    load.rotation.y = Math.sin(G.t * 0.7) * 0.12 * Math.min(1, lift);
    span(ropes[0], A.copy(load.position).add(V(0, 1.1, 0)), C.set(B.x, 5.1, B.z));
    span(ropes[1], A.set(B.x - 0.15, 5.1, B.z), C.set(B.x - 9, 0.95, B.z));
  };
  let song = 0;
  const work = audio.bus ? audio.at(B, 'nature', { ref: 8, wet: 0.4 }) : null;
  let alone = true;
  G.until((dt) => { song -= dt; if (alone && song <= 0) { song = 2.6; if (work) audio.heave(work, Math.floor(G.t / 2.6), { g: 0.13 }); ui.caption('On chante, au bord du quai'); } return !alone; }).catch(() => {});
  G.goal('Rejoindre les chanteurs, au bord du quai', 'Des hommes tirent une corde, près du bateau. La chanson vient de là.', V(B.x - 3, 1.9, B.z + 0.6));
  let go;
  const join = new Promise((x) => { go = x; });
  spot('rope', V(B.x - 3, 1.1, B.z), 'Tirer avec eux', async () => { gone('rope'); go(); }, { r: 3.7 });
  await G.ask(join);
  alone = false;
  G.goal('');
  G.cine(true);
  nell.position.set(seat(0)[0], 0, seat(0)[1]);
  nell.yaw = nell.root.rotation.y = Math.PI / 2;
  nell.want = 'pull';
  G.shot(V(B.x - 1.2, 2.1, B.z + 6), V(B.x - 3, 1.5, B.z), { to: V(B.x + 0.4, 2.6, B.z + 7.4), lookTo: V(B.x - 2, 1.9, B.z), time: 24, fov: 48 });
  ui.toast('Tirer ensemble', `Appuie sur ${ui.key('use')} quand l’anneau se referme, au moment du choc.`);
  await G.wait(1.6);
  const win = G.opt.wide ? 0.46 : 0.3;
  let hits = 0;
  for (let n = 0; n < 9 && hits < 5; n++) {
    if (work) audio.heave(work, n, { g: 0.17 });
    let t = 0;
    let hit = null;
    let held = G.act('use');
    await G.until((dt) => {
      t += dt;
      const now = G.act('use');
      if (now && !held && hit === null) { hit = Math.abs(t - 1.66) < win; if (hit) { hits++; audio.fx('thud'); } }
      held = now;
      const effort = t > 1.5 && t < 2.05;
      for (const h of [nell, ...men]) h.spine.position.z = effort ? -0.12 : 0;
      ui.pull(hit !== null || t > 2 ? (hit ? 1 : 2.4) : Math.max(1, 1 + (1.66 - t) * 1.15), hit ? 'Ensemble !' : hit === false ? 'La corde attend. Écoute le choc.' : 'Tire sur le choc', hit);
      if (effort && t - dt <= 1.5) goal = Math.min(3.6, goal + (hit === false ? 0.25 : 0.42));
      if (hit && !P.paid) { P.paid = true; goal = Math.min(3.6, goal + 0.35); }
      return t >= 2.4;
    });
    P.paid = false;
  }
  ui.pull(null);
  goal = 3.6;
  audio.fx('good');
  G.think(hits >= 3 ? 'Si un seul la chante, la charge ne bouge pas. Maintenant, je sais ce que ça veut dire dans les bras.' : 'J’étais à côté du rythme du début à la fin. Ils ont chanté plus fort, c’est tout.');
  await G.wait(5);
  for (const h of [nell, ...men]) { h.want = 'stand'; h.spine.position.z = 0; }
  G.state.flags.hauled = true;
  P.more = null;
  G.cine(false);
}
