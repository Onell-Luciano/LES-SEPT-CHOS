// Le Menabe : une piste rouge, des géants, et la forêt qui n'y est plus. Pas de station ici, seulement un relais secondaire.
import * as THREE from 'three';
import { Kit, MAT, instances, leafCluster, rng, smooth, wind } from '../world/kit.js';
import { LOOKS, coastHouse, palms, pirogue, rainfall, sea, sign, statue } from '../world/coast.js';
import { smoke } from '../world/city.js';
import { hen, jeep } from '../world/vanilla.js';
import { Human } from '../world/human.js';
import { DuskFlower, Dust, FIELD, POND, Past, Streaks, Thread, ZebuCart, Zebu, campfire, carved, cartMesh, giants as plantGiants, groundAt, hawkmoth, hollowGiant, horizon, lilyPond, redEarth, rice, roadX, sapling, scar, scrub, trunkR } from '../world/menabe.js';
import { OLD, PLANKS, RELAY, closed5, drift } from '../content/chapitre5.js';
import { contactSheet } from '../gestes.js';
import { Take } from '../core/recorder.js';
import { waveMark } from '../ui.js';
import { V } from '../game.js';

const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
const SHOP = [16.2, 25.4];
const FIRE = [6.9, 23.2];
const VIEW = 50; // champ de vision quand on tient la vieille photo
const FRAME = 2 * Math.atan(Math.tan((VIEW / 2) * (Math.PI / 180)) * 0.58) * (180 / Math.PI); // l'image occupe 58 % de la hauteur
const HOLES = [[-13.6, -15.5], [-19.4, -17.2], [-14.4, -22.6], [-24.6, -22.4], [-19.6, -27.6], [-27, -30]];
const roadYaw = (z) => Math.atan2(roadX(z - 3) - roadX(z), -3);

/** Les géants : une allée, trois arbres marqués, et des solitaires. */
const treeList = (r) => {
  const list = OLD.map(({ tree: [x, z] }, i) => ({ x, z, s: 1.12, ry: i * 1.7, mark: i }));
  for (const z of [36, 21, 4, -12, -27, -42, -57, -75, -92, -108]) list.push({ x: -8.7 + r.range(-0.5, 0.5), z: z + r.range(-1, 1) });
  for (const z of [45, 8, -23, -37, -66, -82, -98]) list.push({ x: 8.8 + r.range(-0.4, 0.5), z: z + r.range(-1, 1) });
  for (const [x, z] of [[-50, -62], [-58, -20], [38, -62], [52, -86], [30, -98], [-44, -98], [-56, 26], [-44, 48], [42, 36], [27, 54], [-20, 60], [21, 78], [-32, 90], [58, -48]]) list.push({ x, z });
  for (const t of list) { t.s ??= r.range(0.88, 1.22); t.ry ??= r() * 6.28; }
  return list;
};
const segment = (ax, az, bx, bz, x, z) => { const [dx, dz] = [bx - ax, bz - az]; const u = Math.min(1, Math.max(0, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz))); return Math.hypot(x - ax - dx * u, z - az - dz * u); };

/** L'atelier de Ravo : un toit, un établi, des roues, et ses petits géants. */
function workshop(root, k, r, { shut = false, busy = false } = {}) {
  const [x, z] = SHOP;
  const y = groundAt(x, z);
  k.at(x, y, z, -Math.PI / 2);
  for (const [a, b, h] of [[-2.6, 1.8, 2.5], [2.6, 1.8, 2.5], [-2.6, -1.8, 3], [2.6, -1.8, 3], [0, 1.8, 2.5]]) k.cyl(0.07, 0.09, h, '#8a6844', a, -0.05, b, { seg: 7 });
  k.box(6.2, 0.1, 4.6, '#b9925c', 0, 2.68, 0, { r: [0.13, 0, 0], tint: '#d9b67c' });
  for (let i = 0; i < 15; i++) k.box(0.28, 0.07, 4.8, i % 2 ? '#c9a266' : '#a9824e', -2.9 + i * 0.415, 2.76, 0, { r: [0.13, 0, 0] });
  for (let i = 0; i < 12; i++) k.box(0.42, 2.7, 0.05, ['#9a774f', '#a9845a', '#8c6b46'][i % 3], -2.4 + i * 0.44, 0, -1.85);
  k.box(2.3, 0.09, 0.8, '#a87c50', -1.1, 0.78, -0.6).box(0.1, 0.8, 0.1, '#7d5836', -2.1, 0, -0.6).box(0.1, 0.8, 0.1, '#7d5836', -0.1, 0, -0.6);
  for (let i = 0; i < (busy ? 11 : 7); i++) carved(k, -2.05 + i * 0.19, 0.87, -0.6 + (i % 2) * 0.12, 1.3 + (i % 3) * 0.3);
  k.cyl(0.24, 0.3, 0.55, '#8d6a48', 1.1, 0, 0.2, { seg: 9 });
  for (const [a, b, q] of [[1.7, -1.62, 0.12], [2.3, -1.3, 0.2], [0.75, -1.62, 0.1]]) { k.add(new THREE.TorusGeometry(0.62, 0.055, 6, 24), '#7d5836', { p: [a, 0.66, b], r: [-q, 0, 0] }); for (let i = 0; i < 5; i++) k.box(0.05, 1.2, 0.05, '#9a7048', 0, 0, 0, { p: [a, 0.66, b], r: [-q, 0, i * 0.63] }); }
  for (let i = 0; i < 46; i++) k.box(0.09, 0.012, 0.03, r.pick(['#e6c795', '#d8b27a', '#c99a62']), r.range(-2.2, 2.2), 0.01, r.range(-0.6, 2.4), { r: [0, r() * 6, r.range(-0.3, 0.3)] });
  if (shut) for (let i = 0; i < 9; i++) k.box(0.62, 1.9, 0.05, i % 2 ? '#8f6f4c' : '#a07e56', -2.5 + i * 0.63, 0.15, 1.86);
  k.at();
  const board = (text, dz, w, h, bg, fg, size) => { const s = sign(text, { w, h, bg, fg, font: `700 ${size}px "Alegreya Sans"` }); s.rotation.y = -Math.PI / 2; s.position.set(x - 2.02, y + 2.38, z + dz); root.add(s); return s; };
  return { shut: board('FERMÉ\nVOIR MOTOS, MORONDAVA', 0, 2.3, 0.62, '#e9dcc0', '#8a2f22', 50), open: board('RAVO, ROUES ET PETITS GÉANTS\nBOIS MORT SEULEMENT\n034 XX XXX XX', 0, 3, 0.98, '#f7e7b8', '#2f5a50', 54), plain: board('RAVO, CHARRON', 0, 2, 0.4, '#e9dcc0', '#6b3a26', 62) };
}

/** Une image de la scène, prise d'ailleurs que la caméra : c'est ainsi que naissent les vieilles photos. */
function develop(G, from, look, fov = FRAME, focus = look) {
  const cam = new THREE.PerspectiveCamera(fov, 1.5, 0.12, 900);
  cam.position.copy(from);
  cam.lookAt(look);
  const R = G.renderer;
  const h = Math.min(480, innerHeight, innerWidth / 1.5);
  const w = h * 1.5;
  G.sky.dim = G.sky.wantDim = 1;
  G.sky.update(0, V(focus.x, groundAt(focus.x, focus.z), focus.z));
  R.shadowMap.needsUpdate = true;
  R.setViewport(0, 0, w, h);
  R.setScissor(0, 0, w, h);
  R.setScissorTest(true);
  R.render(G.scene, cam);
  const d = R.getPixelRatio();
  const c = document.createElement('canvas');
  c.width = 720;
  c.height = 480;
  c.getContext('2d').drawImage(R.domElement, 0, R.domElement.height - h * d, w * d, h * d, 0, 0, 720, 480);
  R.setScissorTest(false);
  R.setViewport(0, 0, innerWidth, innerHeight);
  return c.toDataURL('image/jpeg', 0.86);
}

function build(G, mode) {
  const root = new THREE.Group();
  const r = rng(2217);
  const f = G.state.flags;
  const wet = mode === 'shoots';
  const fame = wet ? f.fame ?? 'shared' : null;
  const eve = mode === 'hollow';
  G.sky.set({ dust: 'dry', giants: 'gold', hollow: 'gold', sheet: 'bluenight', shoots: 'firstrain' }[mode]);
  wind.uWind.value = eve ? 0.5 : 0.3;
  const solids = [];
  const humans = [];
  const k = new Kit();
  redEarth(root, { green: wet ? 1 : 0, worn: fame === 'crowd' ? 1 : 0 });
  const far = new Kit(); // au-delà du relief, la plaine continue
  const plain = wet ? '#8f9a52' : '#c48a57';
  for (const s of [-1, 1]) far.box(150, 0.1, 420, plain, s * 167, -0.75, 40);
  far.box(480, 0.1, 80, plain, 0, -0.75, -168);
  if (mode !== 'dust') far.box(480, 0.1, 80, plain, 0, -0.75, 254);
  root.add(far.build(MAT.solid, { cast: false }));
  horizon(root, { gap: mode === 'dust', ...(wet ? { lo: '#4d5f36', hi: '#7f9159' } : {}) });
  rice(root, r);
  lilyPond(root, r);

  // --- les géants, et leur reflet dans la mare
  const trees = treeList(r);
  const mirror = ['giants', 'hollow', 'shoots'].includes(mode) ? (t) => Math.hypot(t.x - POND.x, t.z - POND.z) < 62 : null;
  const reflection = plantGiants(root, trees, r, { leaf: wet ? 1 : 0, mirror });
  for (const t of trees) solids.push({ x: t.x, z: t.z, r: trunkR(1) * t.s, h: 13 });
  const marks = OLD.map(({ tree: [x, z], from }, i) => { // l'entaille se voit du chemin, et regarde presque vers le relais
    const a = Math.atan2(from[0] - x, from[1] - z);
    const b = a + wrap(Math.atan2(RELAY[0] - x, RELAY[1] - z) - a) * 0.42;
    return scar(k, trees[i], [x + Math.sin(b), z + Math.cos(b)]);
  });
  const near = (x, z, m = 0) => trees.some((t) => Math.hypot(t.x - x, t.z - z) < 2.5 + m) || Math.hypot(x - SHOP[0], z - SHOP[1]) < 5 + m || Math.hypot(x - FIRE[0], z - FIRE[1]) < 3.4 + m || Math.hypot(x - RELAY[0], z - RELAY[1]) < 3 + m || (wet && HOLES.some((h) => Math.hypot(h[0] - x, h[1] - z) < 1.6 + m)) || OLD.some(({ tree, from }) => segment(from[0], from[1], tree[0], tree[1], x, z) < 1.1 + m * 1.4);
  scrub(root, r, { green: wet ? 1 : 0, free: (x, z, m) => !near(x, z, m), ...(mode === 'dust' ? { z0: -50, z1: 178, n: 1700 } : { z0: -112, z1: 58, n: 1500 }) });

  // --- le village
  const shops = workshop(root, k, r, { shut: fame === 'locked', busy: fame === 'shared' || fame === 'crowd' });
  shops.shut.visible = fame === 'locked';
  shops.open.visible = fame === 'shared' || fame === 'crowd';
  shops.plain.visible = !wet;
  solids.push({ x: SHOP[0] + 1.8, z: SHOP[1], w: 0.5, d: 5.6, h: 3 }, { x: SHOP[0] + 0.6, z: SHOP[1] + 1.1, w: 0.9, d: 2.4 });
  for (const q of [-2.6, 0, 2.6]) solids.push({ x: SHOP[0] - 1.8, z: SHOP[1] + q, r: 0.12 });
  if (fame === 'locked') solids.push({ x: SHOP[0] - 1.86, z: SHOP[1], w: 0.3, d: 5.6, h: 2 });
  const huts = [[-20, 33, 1.2], [-27.5, 27, 1.5], [30, 30, -1.4], [34.5, 22, -1.6], [24.5, 38, -2.4], [-15.5, 43, 1.9]];
  for (const [i, [x, z, ry]] of huts.entries()) {
    k.at(x, groundAt(x, z) - 0.1, z, ry);
    k.box(4.4, 2.3, 3.2, ['#b4784e', '#c08a5a', '#a86a45'][i % 3], 0, 0, 0, { ao: 0.25, tint: '#d8a878' }).box(0.95, 1.8, 0.06, '#4a3226', 0.5, 0.05, 1.6).box(0.7, 0.6, 0.06, '#5a3f2e', -1.2, 0.95, 1.6);
    const roof = new THREE.CylinderGeometry(0.02, 2.75, 1.9, 4, 1).rotateY(Math.PI / 4).scale(1.35, 1, 1);
    k.add(roof, '#a8854f', { p: [0, 3.15, 0], tint: '#d6b878' });
    solids.push({ x, z, w: 4.6, d: 3.4, ry, h: 4 });
  }
  k.at();
  const puffs = mode === 'dust' ? null : smoke(root, [[-20, 3.6, 33], [30, 3.6, 30]]);
  const birds = mode === 'dust' ? [] : [0, 1, 2].map((i) => { const h = hen(['#a8562c', '#3f3630', '#d8c8a8'][i]); h.at = [11.5 + i * 0.8, 20.4 - i * 0.7]; root.add(h); return h; });

  // --- les gens
  const human = (o, x, z, yaw = 0) => { const h = new Human(o); h.position.set(x, groundAt(x, z), z); h.yaw = h.root.rotation.y = yaw; root.add(h.root); humans.push(h); return h; };
  const P = {};
  P.saholy = human({ skin: '#70462f', hair: 'boucles', top: '#e9dcc0', over: '#d9722e', bottom: '#3c4650', shoes: '#5a3f2e', height: 0.98 }, 1.4, 17, 3);
  P.ravo = human({ skin: '#5c3826', hair: 'court', top: '#7f9a86', bottom: '#6a5a45', shorts: true, hat: '#d9bd84', band: '#2f5a50', shoes: '#5c3826', build: 1.06 }, 12, 24, -1.6);
  P.joela = human({ skin: '#5f3b2a', hair: 'chignon', hairColor: '#d6d1c8', brow: '#8f8a82', top: '#c9a24a', bottom: '#6b3348', dress: true, lamba: '#a63d4a', shoes: '#5f3b2a', height: 0.94 }, -5.7, 19.4, 0.9);
  P.fano = human({ skin: '#6b422c', hair: 'court', top: '#e8b832', bottom: '#4a6472', shorts: true, hat: '#e6cf94', band: '#c8472f', shoes: '#6b422c', height: 0.72 }, -19, -15, 0.6);
  const seat = (x, z, h = 0.42) => k.cyl(0.2, 0.23, h, '#7d5f42', x, groundAt(x, z), z, { seg: 9, ao: 0.3, tint: '#a9845a' });
  if (mode === 'dust') [P.joela, P.fano].forEach((h) => { h.root.visible = false; h.position.set(70, 0, 60); });
  if (mode !== 'sheet' && mode !== 'dust') seat(-5.7, 19.4);

  // --- ce qui n'existe que dans certains moments
  Object.assign(P, { root, trees, marks, shops, reflection, threads: [], past: [] });
  if (mode === 'giants') {
    const bush = [];
    for (let i = 0; i < 46; i++) { const a = r() * 6.28; const R = Math.sqrt(r()) * 4.4; const [x, z] = [RELAY[0] + Math.cos(a) * R, RELAY[1] + Math.sin(a) * R]; bush.push({ p: [x, groundAt(x, z) + r.range(0.3, 2.9) * (1 - R / 6.5), z], ry: a, s: r.range(0.9, 1.6) }); }
    root.add(instances(leafCluster(r, { count: 70, size: 0.34, rx: 1, ry: 0.8, rz: 1, dark: '#4d4c2a', light: '#a99c58' }), MAT.leaf, bush, { cast: true }));
    solids.push({ x: RELAY[0], z: RELAY[1], r: 4.6, h: 3 });
  } else if (mode !== 'dust') {
    P.boards = hollowGiant(root, RELAY[0], RELAY[1], PLANKS);
    solids.push({ x: RELAY[0], z: RELAY[1], r: 1.95, h: 3.4 });
    const bush = [];
    for (let i = 0; i < 26; i++) { const a = r.range(-2.5, 2.7) + Math.PI; const R = r.range(5.4, 8.5); const [x, z] = [RELAY[0] + Math.sin(a) * R, RELAY[1] + Math.cos(a) * R]; if (Math.abs(wrap(Math.atan2(x - RELAY[0], z - RELAY[1]) - 0.7)) < 0.75 || Math.abs(wrap(Math.atan2(x - RELAY[0], z - RELAY[1]) + Math.PI / 2)) < 0.5) continue; bush.push({ p: [x, groundAt(x, z) + 0.6, z], ry: a, s: r.range(0.8, 1.5) }); }
    root.add(instances(leafCluster(r, { count: 60, size: 0.34, rx: 1, ry: 0.8, rz: 1, ...(wet ? {} : { dark: '#4d4c2a', light: '#a99c58' }) }), MAT.leaf, bush, { cast: true }));
  }
  const clear = (from, tree) => (x, z) => Math.hypot(x - from[0], z - from[1]) < 3.2 || segment(from[0], from[1], tree[0], tree[1], x, z) < 2.7 || segment(tree[0], tree[1], tree[0] + (RELAY[0] - tree[0]) * 0.36, tree[1] + (RELAY[1] - tree[1]) * 0.36, x, z) < 1.7 || trees.some((t) => Math.hypot(t.x - x, t.z - z) < trunkR(1) * t.s + 0.9);
  if (mode === 'giants') {
    const team = [ // Dera, trois amis, et Haja quand quelqu'un d'autre tient l'appareil
      { skin: '#6d4631', hair: 'boucles', top: '#f1e6cc', bottom: '#5a5347', hat: null }, { skin: '#7d4e35', hair: 'court', top: '#b5452c', bottom: '#39435c' },
      { skin: '#5f3a28', hair: 'tresses', top: '#e9c46a', bottom: '#2f5a50', dress: true }, { skin: '#8a5a3c', hair: 'court', top: '#5f8f8a', bottom: '#4a3f36', hat: '#e0c88e' },
    ];
    const haja = { skin: '#6f452f', hair: 'boucles', top: '#d9722e', bottom: '#2f3a52', dress: true };
    OLD.forEach(({ tree, from }, i) => {
      const [dx, dz] = [from[0] - tree[0], from[1] - tree[1]];
      const L = Math.hypot(dx, dz);
      const at = (d, q) => { const x = tree[0] + (dx / L) * d - (dz / L) * q; const z = tree[1] + (dz / L) * d + (dx / L) * q; return [x, z]; };
      const put = (o, d, q, want, to) => { const [x, z] = at(d, q); return statue(o, want, { x, y: groundAt(x, z), z, ry: Math.atan2(to[0] - x, to[1] - z) }); };
      const m = [marks[i].x, marks[i].z];
      const people = [
        [put(team[0], 3.1, 1.6, 'reach', m), put(team[1], 5.4, 3, 'stand', m), put(team[2], 4.8, -3.3, 'record', from), put(team[3], 7.4, -1.9, 'crouch', from)],
        [put(team[0], 5, 1.4, 'wave', from), put(team[1], 3.2, 2.6, 'reach', m), put(team[2], 5.2, -2.3, 'talk', at(5, 1.4)), put(team[3], 9, 4.2, 'carry', tree)],
        [put(haja, 2.2, -0.9, 'sit', from), put(team[0], 3.6, 2.5, 'stand', at(2.2, -0.9)), put(team[2], 4.4, 3.4, 'talk', at(2.2, -0.9))],
      ][i];
      const block = clear(from, tree);
      const gap = [tree[0] - (dx / L) * 13 + 6, tree[1] - (dz / L) * 13 - 4]; // à la troisième, la forêt a déjà un trou
      const p = new Past(root, r, [[(tree[0] + from[0] * 1.3) / 2.3, (tree[1] + from[1] * 1.3) / 2.3]], (x, z) => block(x, z) || (i === 2 && Math.hypot(x - gap[0], z - gap[1]) < 11), people);
      const w = new Thread(p.root);
      w.set(marks[i], V(marks[i].x + (RELAY[0] - marks[i].x) * 0.8, 2.3, marks[i].z + (RELAY[1] - marks[i].z) * 0.8));
      if (i === 2) p.smoke = smoke(p.root, [[gap[0], 0.4, gap[1]], [gap[0] + 3, 0.4, gap[1] - 2], [gap[0] - 3, 0.4, gap[1] - 3]]);
      P.past.push(p);
    });
  }
  if (eve) P.past.push(new Past(root, r, [[-34, -52]], (x, z) => trees.some((t) => Math.hypot(t.x - x, t.z - z) < 2.6) || Math.hypot(x - RELAY[0], z - RELAY[1]) < 5 || segment(-14, -52, -30, -50, x, z) < 3.4));
  if (wet) P.past.push(new Past(root, r, [[-18, -21]], (x, z) => Math.abs(x) < 4 || trees.some((t) => Math.hypot(t.x - x, t.z - z) < 2.8) || HOLES.some((h) => Math.hypot(h[0] - x, h[1] - z) < 2.4), [], HOLES));

  let cart = null;
  let wave = null;
  const rides = [];
  if (mode === 'dust') { // Morondava, et tout ce qui roule
    const fine = new Kit();
    for (const [i, [s, z]] of [[-1, 200], [1, 203], [-1, 190], [1, 192.5]].entries()) {
      const x = roadX(z) + s * (9.5 + (i % 2));
      const ry = s > 0 ? -Math.PI / 2 : Math.PI / 2;
      k.at(x, groundAt(x, z) - 0.1, z, ry); fine.at(x, groundAt(x, z) - 0.1, z, ry);
      coastHouse(k, r, { fine, w: 6.4, d: 6, floors: i === 1 ? 2 : 1, shop: i % 2 === 0 });
      solids.push({ x, z, w: 6.6, d: 7.6, h: 4 });
    }
    k.at(); fine.at();
    root.add(fine.build(MAT.solid, { cast: false }));
    wave = sea(root, G, { w: 700, d: 260, x: 0, z: 342, y: -0.35, shore: 'vec2(0.,1.)', at: 212 });
    for (const [i, x] of [-13, -5, 4, 12].entries()) { const b = pirogue(['#2f7f86', '#c8472f', '#e8b84a', '#4f7f52'][i]); b.position.set(roadX(206) + x, groundAt(roadX(206) + x, 208.5) + 0.05, 208.5); b.rotation.set(0, 0.5 + i * 0.35, 0.1); root.add(b); }
    palms(root, [[-15, 206, 1.1], [15, 207, 1], [-8, 209, 0.95], [18, 197, 1.15], [-17, 196, 1.05]].map(([x, z, s]) => ({ p: [roadX(z) + x, groundAt(roadX(z) + x, z) - 0.1, z], ry: r() * 6, s })), r);
    cart = new ZebuCart(G);
    root.add(cart.mesh);
    cart.mates = [P.ravo, P.saholy];
    cart.place(roadX(181), 181, roadYaw(181));
    P.lead = new ZebuCart(G, { load: false, coats: [{ coat: '#c9a27a', light: '#efd8b8' }, { coat: '#5a3a2e', light: '#a07a62' }] });
    const driver = new THREE.Mesh(statue(LOOKS[3], 'sit', { x: 0.1, y: 0.42, z: 0.6 }), MAT.solid);
    driver.castShadow = true;
    P.lead.mesh.add(driver);
    P.lead.mesh.visible = false;
    root.add(P.lead.mesh);
    for (const c of ['#e9e5da', '#3f6f7a', '#d8d2c2']) { const j = jeep(c); j.visible = false; j.rotation.y = Math.PI; root.add(j); rides.push(j); }
    for (let i = 0; i < 6; i++) { // les traces : un pied nu, une sandale
      const [x, z] = [roadX(186) + 2.6 + (i % 2) * 0.26, 189 - i * 0.62];
      k.add(new THREE.SphereGeometry(0.1, 8, 5), '#8f4a2c', { p: [x, groundAt(x, z) + 0.004, z], s: [0.55, 0.08, 1.35] });
    }
  }
  if (mode === 'sheet') P.fire = campfire(root, ...FIRE);
  P.dust = new Dust(root, mode === 'dust' ? 240 : 90);
  if (mode !== 'dust') { // Ministre et Samedi, au repos
    P.herd = [['#4c3a34', '#8a7468', 20.6, 30.6, 2.4], ['#a8623c', '#e0b088', 19, 33, 1.7]].map(([coat, light, x, z, ry]) => { const b = new Zebu({ coat, light }); b.root.position.set(x, groundAt(x, z), z); b.root.rotation.y = ry; b.low = 0.5; root.add(b.root); solids.push({ x, z, r: 0.9 }); return b; });
    const c = cartMesh(false); c.root.position.set(12.6, groundAt(12.6, 31.6) - 0.05, 31.6); c.root.rotation.set(0.24, 2.2, 0); root.add(c.root); solids.push({ x: 12.6, z: 31.6, w: 1.9, d: 3, ry: 2.2 });
  }
  if (eve) P.wind = new Streaks(root);

  // --- cinq mois plus tard : ce que la réponse à Aina a fait du lieu
  P.crowd = new THREE.Group();
  root.add(P.crowd);
  if (fame === 'crowd') {
    const c = new Kit();
    for (let i = 0; i < 9; i++) { const j = jeep(['#e9e5da', '#3f6f7a', '#d8d2c2', '#8a3f2f', '#c9ccd0'][i % 5]); const s = i % 2 ? 1 : -1; const z = 24 - i * 7.4; j.position.set(s * 4.8, groundAt(s * 4.8, z), z); j.rotation.y = (i % 3 ? Math.PI : 0) + s * 0.12; P.crowd.add(j); }
    for (let i = 0; i < 17; i++) { const [x, z] = [r.range(-3, 3), 14 - i * 3.1 + r.range(-1, 1)]; const m = new THREE.Mesh(statue(LOOKS[i % 6], ['camera', 'phone', 'stand', 'wave', 'camera'][i % 5], { x, y: groundAt(x, z), z, ry: r() * 6.28 }), MAT.solid); m.castShadow = true; P.crowd.add(m); }
    for (const [x, z, col] of [[-6.6, 27, '#c8472f'], [6.2, 14, '#2f7f86'], [-5.6, 11.8, '#e8b84a'], [5.8, 1.4, '#c8472f']]) { const y = groundAt(x, z); c.box(2, 0.8, 0.9, '#a9845a', x, y, z).box(2.4, 0.06, 1.7, col, x, y + 2.1, z, { r: [0, 0, 0.06] }); for (const [a, b] of [[-1, -0.7], [1, -0.7], [-1, 0.7], [1, 0.7]]) c.cyl(0.03, 0.03, 2.1, '#8a6844', x + a, y, z + b, { seg: 5 }); for (let i = 0; i < 9; i++) carved(c, x - 0.8 + i * 0.2, y + 0.82, z - 0.1 + (i % 2) * 0.2, 1.4); }
    for (let i = 0; i < 34; i++) { const [x, z] = [r.range(-9, 9), r.range(-40, 28)]; c.cyl(0.035, 0.035, 0.2, r.pick(['#bfe0ea', '#e8f2f4', '#8fc0a0']), x, groundAt(x, z) + 0.03, z, { seg: 6, r: [1.5, r() * 6, 0] }); }
    c.cyl(0.05, 0.05, 2.6, '#7d5836', -3.6, groundAt(-3.6, 20), 20, { seg: 6 });
    P.crowd.add(c.build());
    const s = sign('ARRÊT PHOTO\n11 MINUTES', { w: 1.5, h: 0.8, bg: '#ffdf5a', fg: '#1f2a2a' });
    s.position.set(-3.6, groundAt(-3.6, 20) + 2.3, 20.06); P.crowd.add(s);
  }
  if (fame === 'shared') {
    const c = new Kit();
    for (const t of trees.slice(0, 20)) if (Math.abs(t.x) < 12 && t.z < 40) for (let i = 0; i < 16; i++) { const a = (i / 16) * 6.28; const [x, z] = [t.x + Math.cos(a) * 2.9 * t.s, t.z + Math.sin(a) * 2.9 * t.s]; c.ball(0.17, '#a98a72', x, groundAt(x, z) + 0.03, z, { s: [1.1, 0.7, 0.9], seg: 6, seg2: 5 }); }
    root.add(c.build());
    for (const [x, z, ry] of [[-2.4, 3, 0.1], [1.6, -36, 3.2]]) { const q = new ZebuCart(G, { load: false }); q.place(x, z, ry); for (let i = 0; i < 3; i++) { const m = new THREE.Mesh(statue(LOOKS[(i * 2 + 1) % 6], i ? 'sit' : 'drive', { x: i === 1 ? -0.35 : 0.3, y: 0.42, z: 0.6 - i * 0.55 }), MAT.solid); m.castShadow = true; q.mesh.add(m); } root.add(q.mesh); rides.push(q); solids.push({ x, z: z + Math.cos(ry), w: 2, d: 5.4, ry }); }
    [[13.6, 22.6, 'reach', 1.2], [14.4, 27.4, 'sort', 1.6]].forEach(([x, z, want, ry], i) => { const m = new THREE.Mesh(statue({ ...LOOKS[i * 3 + 1], height: 0.94 }, want, { x, y: groundAt(x, z), z, ry }), MAT.solid); m.castShadow = true; root.add(m); if (want === 'sort') seat(x, z); solids.push({ x, z, r: 0.35 }); });
  }
  if (wet) P.rain = rainfall(root, r, 800);
  if (mode === 'sheet') for (const a of [0.3, 1.35, 2.5, 3.7, 4.9]) seat(FIRE[0] + Math.cos(a) * 2.3, FIRE[1] + Math.sin(a) * 2.3);
  root.add(k.build());

  // --- où l'on peut marcher
  const free = mode === 'dust' ? (x, z) => Math.abs(x - roadX(z)) < 8 && z > 172 && z < 207.5
    : (x, z) => Math.abs(x) < 60 && z > -106 && z < 40 && Math.hypot((x - POND.x) / POND.a, (z - POND.z) / POND.b) > 1.02 && !(x > FIELD.x0 - 0.8 && z > FIELD.z0 - 1 && z < FIELD.z1 + 1);
  const last = V(0, 0, 0);
  let ok = false;
  const keep = (p) => {
    if (free(p.x, p.z)) { last.copy(p); ok = true; return; }
    if (!ok) return;
    if (free(p.x, last.z)) p.z = last.z; else if (free(last.x, p.z)) p.x = last.x; else p.copy(last);
    last.copy(p);
  };

  let tick = 0;
  Object.assign(P, {
    solids, humans, spots: [], ground: groundAt, home: groundAt, keep, outside: (x, z) => !free(x, z), run: true, cart, rides, gust: 0, veil: 0, view: 'L’allée des géants', shadowSpan: 19,
    spawn: { dust: { x: roadX(195) + 1, z: 195, yaw: Math.PI }, giants: { x: 1.4, z: 30, yaw: Math.PI }, hollow: { x: -19.6, z: -61, yaw: -2.2 }, sheet: { x: 3, z: 27, yaw: 2.4 }, shoots: { x: 0.6, z: 32, yaw: Math.PI } }[mode],
    step: () => (wet ? 'mud' : 'step'),
    subjects: mode === 'dust' ? [{ id: 'zebu', text: 'Ministre, qui supervise', range: 14, pos: () => cart.team[0].root.getWorldPosition(new THREE.Vector3()).add(V(0, 1.2, 0)), fx: { species: 'zebu' } }] : [
      { id: 'zebu', text: 'Ministre et Samedi, au repos', range: 16, pos: () => P.herd[0].root.position.clone().add(V(0, 1.2, 0)), fx: { species: 'zebu' } },
      ...trees.slice(0, 3).map((t, i) => ({ id: `giant${i}`, text: 'Un géant, sept traits', range: 26, pos: () => V(t.x, 4, t.z), fx: { species: 'baobab' } })),
      { id: 'pond', text: 'Des géants, la tête en bas', range: 24, pos: () => V(POND.x, -0.2, POND.z) },
      { id: 'joela', text: 'Une chaise vide', range: 8, pos: () => P.joela.head(), refuse: () => 'Pas sa figure. Je baisse l’appareil. Elle hoche la tête, un tout petit peu.' },
    ],
    update(dt, t) {
      const { place } = G;
      const eye = G.shot_ ? G.look : G.nell.position;
      place.dust.update(dt);
      if (mode === 'dust') {
        if (!cart.on) cart.pose(dt);
        for (const c of [cart, place.lead]) if (c.mesh.visible && Math.abs(c.v) > 0.6 && Math.random() < dt * (6 + 8 * (c.sand ?? 0))) for (const s of [-0.86, 0.86]) place.dust.emit(c.x + Math.cos(c.yaw) * s - Math.sin(c.yaw) * 0.6, 0.25, c.z - Math.sin(c.yaw) * s - Math.cos(c.yaw) * 0.6, { s: 0.8, life: 2.2, a: 0.22 });
        if (cart.on && (tick += Math.abs(cart.v) * dt) > 2.1) { tick = 0; G.audio.fx('creak'); }
        if (place.veil > 0.05) for (let i = 0; i < 2; i++) if (Math.random() < dt * 16 * place.veil) { const a = Math.random() * 6.28; const R = 4 + Math.random() * 9; place.dust.emit(cart.x + Math.cos(a) * R, 0.4 + Math.random() * 1.6, cart.z + Math.sin(a) * R, { s: 5 + Math.random() * 4, life: 5, a: 0.3 * place.veil, vz: -1.4, vx: 0.5, up: 0.2 }); }
      } else {
        place.herd.forEach((b) => b.update(dt, 0));
        birds.forEach((h, i) => { h.position.set(h.at[0] + Math.sin(t * 0.23 + i * 2) * 1.1, groundAt(h.at[0], h.at[1]), h.at[1] + Math.cos(t * 0.31 + i) * 0.8); h.rotation.y = t * 0.3 + i * 2 + Math.sin(t + i); h.rotation.x = Math.sin(t * 5 + i) > 0.55 ? 0.45 : 0; });
        puffs?.(t);
        if (mode !== 'sheet' && Math.random() < dt * (0.5 + place.gust * 6)) place.dust.emit(eye.x + (Math.random() - 0.7) * 20, 0.15, eye.z + (Math.random() - 0.5) * 18, { s: 1.6, life: 4, vx: 1.4 + place.gust * 3.2, a: wet ? 0.03 : 0.12, up: 0.1 });
      }
      place.fire?.(t);
      place.past.forEach((p) => p.k > 0.02 && p.smoke?.(t));
      place.wind?.update(dt, t, eye, place.gust, [1, 0.1]);
      if (fame === 'shared') rides.forEach((c) => c.team.forEach((b) => b.update(dt, 0)));
      if (reflection) reflection.visible = G.camera.position.y < 24 && Math.hypot(G.camera.position.x - POND.x, G.camera.position.z - POND.z) < 58;
      place.rain?.(dt, place.wetNow ?? 0, G.camera.position, eye);
    },
  });
  return P;
}

// ------------------------------------------------------------ outils communs
const tools = (G, P) => ({
  above: (h, y = 1.35) => h.position.clone().add(V(0, h.want === 'sit' ? y - 0.35 : y * h.o.height, 0)),
  gone: (id) => { P.spots = P.spots.filter((s) => s.id !== id); },
  look(id, pos, label, r = 2.6) { P.spots.push({ id, pos, label, r, run: async () => { G.nell.face(pos); G.nell.lookAt = pos; await G.wait(0.2); G.think(id); P.spots = P.spots.filter((s) => s.id !== id); await G.wait(0.5); G.nell.lookAt = null; } }); },
  once(id, pos, label, r = 3) { return G.ask(new Promise((x) => { P.spots.push({ id, pos, label, r, run: async () => { P.spots = P.spots.filter((s) => s.id !== id); x(); } }); })); },
  place(h, x, z, yaw, want = 'stand') { h.position.set(x, groundAt(x, z), z); h.yaw = h.root.rotation.y = yaw; h.want = want; h.root.visible = true; h.speed = 0; },
});
const card = async (G, title, text, sec = 6) => { G.ui.card(`<h2>${title}</h2><p>${text}</p>`, 'place'); await G.wait(sec); G.ui.card(''); };
const panel = async (G, run) => { G.cine(true); G.unlock(); const v = await G.ask(run(G.ui)); G.lock(); G.cine(false); return v; };
const start = (G, P, amb) => { G.withBag = true; G.dress(); G.audio.ambience(amb); Object.assign(G.actors, { Saholy: P.saholy, Ravo: P.ravo, Joela: P.joela, Fano: P.fano }); };
const tap = (G) => { let held = G.act('use') || G.keys.has('Space'); return () => { const now = G.act('use') || G.keys.has('Space'); const hit = now && !held; held = now; return hit; }; };
const ease = (G, sec, fn) => { let t = 0; return G.until((dt) => { t = Math.min(1, t + dt / sec); fn(smooth(0, 1, t)); return t >= 1; }); };

// ------------------------------------------------------------ la piste rouge : conduire avec les yeux, puis avec les oreilles
export const dust = {
  build: (G) => build(G, 'dust'),
  async script(G, P) {
    const { ui, audio, nell } = G;
    const { above, once, look, gone } = tools(G, P);
    const { cart, lead } = P;
    start(G, P, 'menabe');
    const X = roadX(190);
    P.saholy.position.set(X + 1.6, 0, 189); P.saholy.face(nell.position, true);
    P.ravo.position.set(roadX(182) + 2.4, 0, 182.6); P.ravo.yaw = P.ravo.root.rotation.y = -1.3;
    for (const h of [P.saholy, P.ravo]) h.position.y = groundAt(h.position.x, h.position.z);
    look('harbor', V(roadX(206) + 2, 1.4, 206.5), 'Regarder le bord de mer', 5);
    look('wheels', V(cart.x - 0.4, 1.5, cart.z + 1.6), 'Regarder les roues', 2.6);
    look('prints', V(roadX(186) + 2.8, 0.4, 187), 'Regarder par terre', 2.2);

    G.cine(true);
    G.shot(V(X - 6, 6.5, 176), V(X + 1, 1, 200), { to: V(X - 3, 3.2, 180), lookTo: V(X + 1.4, 1.4, 192), time: 9, fov: 50 });
    ui.fade(0, 2.2);
    audio.music('bright', [6, 20]);
    await card(G, 'Morondava', 'Menabe, saison sèche. Seize heures.', 6.6);
    G.cine(false);
    G.goal('Parler à la photographe', 'Saholy t’attend au milieu de la rue, avec son gilet orange.', above(P.saholy, 2.1));
    await once('saholy', above(P.saholy), 'Dire bonjour à Saholy');
    await G.say('saholyMeet');
    G.save();
    G.goal('Rejoindre Ravo et ses zébus', 'Il est à côté de la charrette chargée de roues.', above(P.ravo, 2.1));
    await once('ravo', above(P.ravo), 'Saluer Ravo');
    await G.say('ravoMeet');
    ['harbor', 'wheels', 'prints'].forEach(gone);
    G.cine(true);
    await G.fade(1, 0.6);
    const route = [];
    for (let z = 176; z >= 54; z -= 5) route.push([roadX(z), z]);
    cart.start(route);
    await G.fade(0, 0.8);
    G.cine(false);
    const ahead = () => { const q = route[Math.min(route.length - 1, cart.i + 2)]; return V(q[0], 1.6, q[1]); };
    G.goal('Conduire la charrette vers les géants', 'Reste sur le dur, au milieu. Le sable, sur les bords, freine tout.', ahead);
    ui.toast('Deux zébus, deux caractères', `${ui.key('forward')} avance, ${ui.key('left')} et ${ui.key('right')} tournent, ${ui.key('use')} les appelle. Espace : ils se débrouillent.`);
    let sandy = false;
    const drive = (z) => G.until(() => { if (cart.sand > 0.75 && !sandy) { sandy = true; G.think('sand5'); } return cart.z < z; });
    await drive(152);
    cart.hold = true;
    await G.until(() => cart.v < 0.25);
    P.saholy.turnBack = -0.9;
    await G.say('empty', { stay: true });
    P.saholy.turnBack = 0;
    cart.hold = false;
    await drive(134);

    // ils s'arrêtent, parce qu'ils en ont envie
    if (!cart.auto) {
      cart.spirit = 0;
      cart.called = 0;
      ui.caption('Ministre s’arrête. Samedi attend de voir');
      G.goal('Appeler les zébus', `Appuie sur ${ui.key('use')}. Gentiment.`);
      await G.until(() => { if (!cart.called) cart.spirit = 0; return cart.called || cart.auto; });
      ui.caption('Ministre repart, comme si c’était son idée');
    }
    cart.spirit = 1.2;
    G.goal('Conduire la charrette vers les géants', 'Reste sur le dur, au milieu.', ahead);
    await drive(116);

    // --- les voitures de dix-sept heures
    audio.music(null);
    audio.fx('pass');
    ui.caption('Des moteurs, derrière');
    const side = cart.x - roadX(cart.z) > 0 ? -1 : 1;
    P.rides.forEach((j, i) => { j.z = cart.z + 34 + i * 15; j.end = 46 - i * 7; j.visible = true; });
    lead.place(roadX(cart.z - 13), cart.z - 13, roadYaw(cart.z - 13));
    lead.mesh.visible = true;
    G.until((dt) => {
      for (const j of P.rides) {
        const v = Math.min(13, Math.max(0, (j.z - j.end) * 1.1));
        const was = j.z;
        j.z -= v * dt;
        const s = side * 3.7 + (5.6 - side * 3.7) * smooth(62, 48, j.z) * (side > 0 ? 1 : smooth(60, 52, j.z));
        const x = roadX(j.z) + s;
        j.rotation.y = roadYaw(j.z);
        j.position.set(x, groundAt(x, j.z), j.z);
        if (v > 1 && Math.random() < dt * 26) P.dust.emit(x, 0.5, j.z + 2, { s: 3.4, life: 5.5, a: 0.42, vz: 1.2, up: 0.5 });
        if (was > cart.z && j.z <= cart.z) audio.fx('pass');
      }
      return P.done;
    }).catch(() => {});
    await G.wait(1.4);
    G.sky.blend('dustcloud', 2.6);
    P.veil = 1;
    G.think('Je ne vois plus la route. Je ne vois plus mes mains non plus.');
    G.goal('Suivre la clochette de la charrette, devant', 'La flèche montre d’où vient le son. Garde-la droit devant toi, et avance.');
    let ring = 0;
    const heard = V(0, 1.4, 0);
    await G.until((dt) => {
      const gap = lead.z - cart.z; // négatif : elle est devant
      const v = Math.min(4.6, Math.max(0, (14 + gap) * 1.2));
      lead.v = v;
      lead.dist += v * dt;
      lead.z -= v * dt;
      lead.x = roadX(lead.z) + Math.sin(lead.z * 0.11) * 1.1;
      lead.yaw = roadYaw(lead.z);
      lead.pose(dt);
      ring -= dt;
      if (ring < 0) { ring = 1.15; heard.set(lead.x, 1.4, lead.z); audio.bell(heard, 0.42); }
      const a = Math.atan2(lead.x - cart.x, lead.z - cart.z);
      ui.direction({ angle: cart.yaw - a, text: 'La clochette' });
      if (cart.spirit < 0.35) cart.spirit = 0.9;
      return cart.z < 66;
    });
    ui.direction(null);
    G.goal('');
    cart.hold = true;
    P.veil = 0;
    await G.until(() => cart.v < 0.3);

    // --- la poussière retombe
    G.cine(true);
    G.sky.blend('gold', 6);
    audio.fx('develop');
    lead.mesh.visible = false;
    P.done = true;
    G.shot(V(cart.x + 2.6, 2.5, cart.z + 3.4), V(-1, 6, 10), { to: V(cart.x + 1.2, 3.4, cart.z - 3), lookTo: V(0, 7.5, -10), time: 10, fov: 46 });
    await G.wait(4.6);
    audio.music('wonder', [0.2, 20]);
    await card(G, 'L’allée des géants', 'Ils étaient là depuis le début', 5);
    await G.wait(0.9);
    cart.stop();
    const [x, z] = [cart.x, cart.z];
    [[nell, 2.6, 1.2], [P.ravo, 4.3, 0.6], [P.saholy, 3.2, 2.9]].forEach(([h, a, b]) => { h.position.set(x + a, groundAt(x + a, z + b), z + b); h.want = 'stand'; });
    nell.face(P.ravo.position, true);
    G.cine(false);
    await G.say('dustEnd');
    G.save();
    G.cine(true);
    await G.fade(1, 1.2);
    return 'giants';
  },
};

// ------------------------------------------------------------ trois photos, trois fils
/** Tenir la vieille photo devant soi, et bouger jusqu'à ce que l'image et le pays se touchent. */
async function matchPhoto(G, P, i, src) {
  const { ui, audio, nell } = G;
  const { from: [fx, fz], look } = OLD[i];
  const L = V(look[0], look[1] + groundAt(look[0], look[2]), look[2]);
  const E = V(fx, groundAt(fx, fz) + 1.52, fz);
  const goal = { yaw: Math.atan2(-(L.x - E.x), -(L.z - E.z)), pitch: Math.atan2(L.y - E.y, Math.hypot(L.x - E.x, L.z - E.z)) };
  const wide = G.opt.wide ? 1.5 : 1;
  const p = nell.position;
  G.busy++;
  nell.root.visible = false;
  G.yaw = goal.yaw + (G.yaw - goal.yaw > 0 ? 0.2 : -0.2);
  G.pitch = goal.pitch * 0.4;
  P.match = { x: fx, z: fz, ...goal };
  audio.fx('paper');
  let hold = 0;
  let help = G.opt.puzzle ? 1e9 : 0;
  let t = 0;
  let still = 0;
  let seen = [G.yaw, G.pitch];
  await G.until((dt) => {
    t += dt;
    const K = G.keys;
    const go = (G.act('forward') || K.has('ArrowUp') ? 1 : 0) - (G.act('back') || K.has('ArrowDown') ? 1 : 0);
    const st = (G.act('right') ? 1 : 0) - (G.act('left') ? 1 : 0);
    const tn = (K.has('ArrowLeft') ? 1 : 0) - (K.has('ArrowRight') ? 1 : 0);
    if (K.has(G.opt.keys.hint)) help = 14;
    help -= dt;
    G.yaw += tn * dt * 0.7;
    const [s, c] = [Math.sin(G.yaw), Math.cos(G.yaw)];
    const v = (G.act('run') ? 3 : 1.6) * dt / (go && st ? 1.41 : 1);
    p.x += (-s * go + c * st) * v;
    p.z += (-c * go - s * st) * v;
    G.push(p);
    const [dx, dz] = [fx - p.x, fz - p.z];
    const dist = Math.hypot(dx, dz);
    let ya = wrap(goal.yaw - G.yaw);
    let pi = goal.pitch - G.pitch;
    // tout près du compte, la main trouve toute seule
    still = Math.abs(G.yaw - seen[0]) + Math.abs(G.pitch - seen[1]) < 1e-4 ? still + dt : 0;
    if (!go && !st && dist < 1.5 * wide) { p.x += dx * dt * 1.7; p.z += dz * dt * 1.7; }
    if (still > 0.12 && Math.hypot(ya, pi) < 0.16 * wide) { G.yaw += ya * dt * 2; G.pitch += pi * dt * 2; }
    seen = [G.yaw, G.pitch];
    ya = wrap(goal.yaw - G.yaw); pi = goal.pitch - G.pitch;
    p.y = groundAt(p.x, p.z);
    const eye = V(p.x, p.y + 1.52, p.z);
    const cp = Math.cos(G.pitch);
    G.shot(eye, eye.clone().add(V(-Math.sin(G.yaw) * cp, Math.sin(G.pitch), -Math.cos(G.yaw) * cp).multiplyScalar(12)), { time: 0.001, fov: VIEW });
    const off = Math.hypot(ya, pi);
    const fits = dist < 0.55 * wide && off < 0.045 * wide;
    hold = fits ? hold + dt : Math.max(0, hold - dt * 2);
    const near = (1 - Math.min(1, Math.max(0, dist - 0.3) / 5)) * 0.6 + (1 - Math.min(1, off / 0.5)) * 0.4;
    const f = -s * dx - c * dz;
    const r = c * dx - s * dz;
    let text = 'Là. Ne bouge plus.';
    if (!fits) {
      if (help <= 0) text = near > 0.82 ? 'Presque.' : 'Pas encore.';
      else if (Math.abs(ya) > 0.4) text = ya > 0 ? 'Tourne-toi vers la gauche' : 'Tourne-toi vers la droite';
      else if (dist > 0.55 * wide) text = Math.abs(f) > Math.abs(r) ? (f > 0 ? (f > 3 ? 'Avance encore' : 'Avance un peu') : 'Recule') : r > 0 ? 'Un pas à droite' : 'Un pas à gauche';
      else if (Math.abs(ya) > Math.abs(pi)) text = ya > 0 ? 'Regarde un peu plus à gauche' : 'Regarde un peu plus à droite';
      else text = pi > 0 ? 'Lève un peu les yeux' : 'Baisse un peu les yeux';
    }
    ui.oldPhoto({ src, near: fits ? 1 : near * 0.92, hold: Math.min(1, hold / 0.9), fits, text, tip: `${dist.toFixed(2)} ${off.toFixed(3)}`, keys: `<kbd>${ui.key('forward')}</kbd><kbd>${ui.key('left')}</kbd><kbd>${ui.key('back')}</kbd><kbd>${ui.key('right')}</kbd> se placer &nbsp; souris ou <kbd>←</kbd><kbd>→</kbd> regarder` });
    return hold > 0.9;
  });
  P.match = null;
  audio.fx('shutter');
  p.set(fx, groundAt(fx, fz), fz);
  nell.yaw = nell.root.rotation.y = goal.yaw + Math.PI;
  G.yaw = goal.yaw;
  G.shot(E, L, { time: 0.001, fov: VIEW });
  return { E, L };
}

/** La forêt revient, dix secondes. */
async function remember(G, P, i, { E, L }) {
  const { ui, audio } = G;
  const past = P.past[i];
  const [tx, tz] = OLD[i].tree;
  const now = [P.saholy, P.joela, P.fano].map((h) => h.root);
  G.cine(true);
  G.busy--; // la photo rend la main à la mise en scène
  audio.music(null);
  audio.fx('develop');
  G.sky.blend('past', 2.4);
  G.shot(E, L, { to: E.clone().lerp(L, 0.24).setY(E.y + 0.1), time: 6.5, fov: VIEW });
  let gone = false;
  await ease(G, 2.4, (k) => { past.show(k); if (k > 0.45 && !gone) { gone = true; ui.oldPhoto(null); audio.ambience('forest'); now.forEach((o) => { o.visible = false; }); P.threads.forEach((t) => { t.m.visible = false; }); } });
  ui.caption('Des voix, des feuilles, et quelqu’un qui rit');
  for (let n = 0; n < 6; n++) setTimeout(() => audio.murmur(['Dera', 'Tsiory', 'Vola'][n % 3]), n * 210);
  await G.wait(3.8);
  // le fil : il part de l'entaille, et s'enfonce entre les arbres
  const m = P.marks[i];
  const d = V(RELAY[0] - tx, 0, RELAY[1] - tz).normalize();
  const q = V(d.z, 0, -d.x);
  const side = Math.sign(q.dot(V(m.x - tx, 0, m.z - tz))) || 1;
  const cam = m.clone().addScaledVector(d, -2.6).addScaledVector(q, side * 1.5).setY(m.y + 0.45);
  G.shot(cam, m.clone().addScaledVector(d, 9).setY(m.y - 0.1), { to: cam.clone().addScaledVector(d, 1.6), lookTo: m.clone().addScaledVector(d, 14).setY(m.y - 0.1), time: 6, fov: 48 });
  ui.caption('Le fil rouge file entre les arbres');
  await G.wait(5.2);
  G.sky.blend('gold', 2.2);
  await ease(G, 2.2, (k) => { past.show(1 - k); if (k > 0.5 && gone) { gone = false; G.nell.root.visible = true; audio.ambience('menabe'); now.forEach((o) => { o.visible = true; }); P.threads.forEach((t) => { t.m.visible = true; }); } });
  past.show(0);
  G.nell.root.visible = true;
  G.cine(false);
}

/** Attacher le fil, marcher dans la bonne direction, planter le piquet. */
async function pullThread(G, P, i, { once }) {
  const { ui, audio, nell } = G;
  const m = P.marks[i];
  const [tx, tz] = OLD[i].tree;
  G.goal('Attacher le fil rouge à la cicatrice', 'Les sept traits sont dans l’écorce, du côté du chemin.', m);
  await once('scar', m, 'Attacher le fil rouge', 3.2);
  nell.face(m);
  nell.want = 'reach';
  audio.fx('cloth');
  await G.wait(0.7);
  nell.want = 'stand';
  const th = new Thread(P.root);
  P.threads.push(th);
  const d = V(RELAY[0] - tx, 0, RELAY[1] - tz).normalize();
  const a0 = Math.atan2(d.x, d.z);
  G.goal('Tirer le fil dans la même direction que sur la photo', `Marche quinze pas, puis plante le piquet avec ${ui.key('use')}.`);
  if (!i) ui.toast('Dans la même direction', `Éloigne-toi de l’arbre. L’anneau te dit quand planter avec ${ui.key('use')}.`);
  const at = tap(G);
  let t = 0;
  let said = 0;
  const wide = G.opt.wide ? 11 : 8;
  let marked = false;
  await G.until((dt) => {
    t += dt;
    const p = nell.position;
    th.set(m, V(p.x + Math.sin(nell.yaw) * 0.25, p.y + 1, p.z + Math.cos(nell.yaw) * 0.25));
    const far = Math.hypot(p.x - tx, p.z - tz);
    const e = wrap(Math.atan2(p.x - tx, p.z - tz) - a0) * (180 / Math.PI);
    const ok = drift([tx, tz], p.x, p.z) < wide;
    const long = far >= 13;
    let text = ok ? `Oui, par là. Encore ${Math.ceil(13 - far)} m` : 'Pas dans cette direction';
    if (long && ok) text = 'Plante le piquet ici';
    else if (far < 4) text = 'Éloigne-toi de l’arbre';
    else if (!ok && (G.opt.puzzle || G.hinted > 0) && far > 3.5) text = Math.abs(e) > 100 ? 'De l’autre côté de l’arbre' : e > 0 ? 'Plus à droite' : 'Plus à gauche';
    ui.ring({ v: Math.min(1, far / 13), lo: 0.98, hi: 1.02, state: long && ok ? 'go' : '', text });
    if (t > 16 && !marked && G.opt.puzzle) { marked = true; G.goal_.pos = V(tx + d.x * 15, 1.8, tz + d.z * 15); }
    if (at()) {
      if (long && ok) return true;
      if (t > said) { said = t + 2; audio.fx('tick'); }
    }
    return false;
  });
  G.goal('');
  G.cine(true);
  const p = nell.position.clone();
  const [x, z] = [p.x + d.x * 0.6, p.z + d.z * 0.6];
  const y = groundAt(x, z);
  const stake = new Kit().cyl(0.03, 0.045, 1.3, '#a9845a', 0, -0.2, 0, { seg: 6 }).box(0.12, 0.09, 0.12, '#c8472f', 0, 0.9, 0).build();
  stake.position.set(x, y + 0.5, z);
  P.root.add(stake);
  th.set(m, V(x, y + 0.95, z));
  nell.face(stake.position);
  nell.want = 'crouch';
  G.shot(V(x + d.z * 3 - d.x * 2, y + 1.5, z - d.x * 3 - d.z * 2), V(x, y + 0.7, z), { to: V(x + d.z * 3.4 - d.x * 2.4, y + 1.7, z - d.x * 3.4 - d.z * 2.4), time: 4, fov: 44 });
  for (let n = 0; n < 3; n++) { await G.wait(0.42); audio.fx('peg'); stake.position.y -= 0.16; th.set(m, V(x, stake.position.y + 0.95, z)); }
  await G.wait(0.6);
  ui.ring({ v: 1, state: 'done', text: i < 2 ? `${i + 1} fil sur 3`.replace(/^2 fil/, '2 fils') : 'Trois fils' });
  await G.wait(0.9);
  ui.ring(null);
  nell.want = 'stand';
  G.cine(false);
  P.pegs.push(V(x, stake.position.y + 0.95, z));
}

export const giants = {
  build: (G) => build(G, 'giants'),
  async script(G, P) {
    const { ui, audio, state, nell } = G;
    const f = state.flags;
    const T = tools(G, P);
    const { above, once, look, place } = T;
    start(G, P, 'menabe');
    P.pegs = [];
    const from = Math.min(2, f.old5 ?? 0);

    // --- les trois vieilles photos : la même scène, il y a vingt-cinq ans
    const hide = [nell, ...P.humans].map((h) => h.root).filter((o) => o.visible);
    hide.forEach((o) => { o.visible = false; });
    G.sky.set('past');
    const old = OLD.map(({ from: [x, z], look: l, tree }, i) => { P.past[i].show(1); const src = develop(G, V(x, groundAt(x, z) + 1.52, z), V(l[0], l[1] + groundAt(l[0], l[2]), l[2]), FRAME, V(tree[0], 0, tree[1])); P.past[i].show(0); return src; });
    hide.forEach((o) => { o.visible = true; });
    G.sky.set('gold');
    P.old = old;

    place(P.joela, -5.7, 19.4, 0.9, 'sit');
    place(P.saholy, 1.2, 18.4, 0.3);
    place(P.ravo, 13.2, 25.2, -1.57, 'sort');
    P.ravo.solid = false;
    place(P.fano, -18.4, -14.4, 1);
    for (let i = 0; i < from; i++) { // repris en route : les fils déjà tirés sont là
      const [tx, tz] = OLD[i].tree;
      const d = V(RELAY[0] - tx, 0, RELAY[1] - tz).normalize();
      const q = V(tx + d.x * 14, groundAt(tx + d.x * 14, tz + d.z * 14) + 0.95, tz + d.z * 14);
      const th = new Thread(P.root); th.set(P.marks[i], q); P.threads.push(th); P.pegs.push(q);
    }
    look('workshop', V(SHOP[0] - 1.2, 1.7, SHOP[1] + 1.5), 'Regarder l’atelier', 3.4);
    look('carved', V(SHOP[0] - 0.4, 1.3, SHOP[1] - 1.6), 'Regarder les petits géants', 3);
    look('rice', V(FIELD.x0 + 0.6, 1, -4), 'Regarder la rizière', 4);
    look('lilies', V(POND.x + 9.6, 0.5, POND.z - 2), 'Regarder la mare', 4.6);
    { const t = P.trees[3]; look('roots5', V(t.x + 1.7 * t.s, 1.4, t.z), 'Toucher l’écorce', 2.4); }
    { const t = P.trees.find((q) => q.x > 0 && q.z < 12 && q.z > 4); look('pegs', V(t.x - 1.7 * t.s, 1.9, t.z), 'Regarder les chevilles', 2.6); }

    G.cine(true);
    if (!from) {
      G.shot(V(-0.6, 1.2, 38), V(0, 6, 4), { to: V(0.8, 1.7, 30), lookTo: V(0, 7, -8), time: 9, fov: 52 });
      ui.fade(0, 2);
      audio.music('wonder', [4, 22]);
      await card(G, 'Renala', 'La mère de la forêt', 6);
    } else { nell.position.set(OLD[from].from[0] + 3, 0, OLD[from].from[1] + 4); nell.position.y = groundAt(nell.position.x, nell.position.z); G.yaw = 0; ui.fade(0, 1.4); }
    G.cine(false);
    if (!from) {
      G.goal('Saluer la dame assise au pied de l’arbre', 'Elle est à gauche de la piste, à l’ombre.', above(P.joela, 2.1));
      await once('joela', above(P.joela), 'Dire bonjour');
      await G.say('joela', { stay: true });
      G.save();
      G.goal('Retrouver Saholy', 'Elle a sorti une enveloppe.', above(P.saholy, 2.1));
      await once('saholy', above(P.saholy), 'Regarder la photo avec Saholy');
      await G.say('scars');
      ui.toast('La vieille photo', 'Va là où Haja se tenait, lève la photo devant toi, et bouge jusqu’à ce que les deux paysages se touchent.');
    }

    for (let i = from; i < 3; i++) {
      const { from: [x, z], tree } = OLD[i];
      const [dx, dz] = [x - tree[0], z - tree[1]];
      const L = Math.hypot(dx, dz);
      const near = V(x + (dx / L) * 1.8 + 1, groundAt(x, z) + 1.7, z + (dz / L) * 1.8);
      G.goal(`Retrouver l’endroit de la ${['première', 'deuxième', 'troisième'][i]} photo`, ['Un peu plus loin sur la piste, à gauche.', 'De l’autre côté de la mare, à gauche de la piste.', 'Plus au nord, sur la piste.'][i], near);
      await once('old', near, 'Lever la vieille photo', 4.4);
      G.goal('Superposer la photo et le paysage', 'Le tronc de la photo doit tomber exactement sur le vrai tronc.');
      const shot = await matchPhoto(G, P, i, old[i]);
      const [px, pz] = [-dz / L, dx / L];
      const w = i === 1 ? P.fano : P.saholy;
      if (i === 1) place(P.saholy, x + px * 3 + (dx / L), z + pz * 3 + (dz / L), 0);
      place(w, x + px * 1.6 + (dx / L) * 0.4, z + pz * 1.6 + (dz / L) * 0.4, 0);
      w.face(nell.position, true);
      if (i === 1) P.saholy.face(nell.position, true);
      await remember(G, P, i, shot);
      await G.say(`then${i + 1}`);
      await pullThread(G, P, i, T);
      f.old5 = i + 1;
      G.save();
      if (i < 2) { // Saholy prend de l'avance
        const [nx, nz] = OLD[i + 1].from;
        const way = i ? [[-9.5, -20], [-4, -30], [nx - 2.4, nz + 3]] : [[-3.4, 0], [-4, -8], [nx + 4, nz + 1.4]];
        P.saholy.solid = false;
        G.walk(P.saholy, way, { speed: 3 }).then(() => { P.saholy.solid = true; P.saholy.face(nell.position); }).catch(() => {});
      }
    }

    // --- vu d'en haut, les trois fils se croisent
    G.cine(true);
    P.spots = [];
    await G.fade(1, 0.6);
    G.sky.set('gold');
    const end = V(RELAY[0], 3.2, RELAY[1]);
    G.shot(V(16, 27, -10), V(-8, 0, -46), { to: V(-2, 34, -36), lookTo: V(-24, 0, -64), time: 10, fov: 50 });
    audio.music('wonder', [0.4, 24]);
    await G.fade(0, 0.8);
    await G.wait(0.8);
    audio.fx('develop');
    await ease(G, 5.4, (k) => P.threads.forEach((t, i) => { t.set(P.marks[i], P.pegs[i].clone().lerp(end, k)); t.m.scale.x = t.m.scale.z = 1.6 + k * 6; }));
    ui.caption('Trois fils, un seul point');
    await G.wait(3);
    await G.fade(1, 0.6);
    P.threads.forEach((t) => { t.m.scale.x = t.m.scale.z = 1; });
    place(P.saholy, -17.4, -57.4, 0); nell.position.set(-15.8, groundAt(-15.8, -58.6), -58.6); nell.face(P.saholy.position, true); P.saholy.face(nell.position, true);
    G.cine(false);
    ui.fade(0, 0.7);
    await G.say('crossed');
    delete f.old5;
    G.save();
    await G.fade(1, 1);
    return 'hollow';
  },
};

// ------------------------------------------------------------ le géant creux : laisser entrer celui qui vient
export const hollow = {
  build: (G) => build(G, 'hollow'),
  async script(G, P) {
    const { ui, audio, state, nell } = G;
    const { above, once, place } = tools(G, P);
    start(G, P, 'ember');
    delete state.sounds.giants;
    P.joela.root.visible = P.fano.root.visible = P.ravo.root.visible = false;
    for (const h of [P.joela, P.fano, P.ravo]) h.position.set(-50, 0, 36);
    place(P.saholy, -23.2, -65.2, -2.4);
    const [rx, rz] = RELAY;
    const y = groundAt(rx, rz);
    P.gust = 0.75;
    G.cine(true);
    G.sky.blend('ember', 100);
    G.shot(V(-17.6, 1.5, -60), V(rx, 1.7, rz), { to: V(-20.4, 1.9, -62.6), time: 8, fov: 46 });
    ui.fade(0, 1.8);
    audio.trunk(0.12);
    audio.music('grave', [4, 26]);
    await card(G, 'Là où il n’y a rien', 'Dix-sept heures cinquante', 5.6);
    G.cine(false);
    G.goal('S’approcher du tronc creux avec Saholy', 'Elle est déjà devant.', above(P.saholy, 2.1));
    await once('saholy', above(P.saholy), 'Rejoindre Saholy');
    await G.say('windRule');
    G.save();

    // --- trois planches, un seul vent
    ui.toast('Laisser entrer celui qui vient', 'Regarde la poussière et l’herbe : elles montrent d’où vient le vent. Enlève la planche qui lui fait face.');
    G.goal('Enlever la planche qui est face au vent', 'La poussière arrive du soleil couchant. Cherche la planche de ce côté-là.', V(rx, y + 3.6, rz));
    let open = null;
    const wrong = ['Rien. La poussière passe à côté.', 'Rien non plus. Le tronc retient son souffle.'];
    PLANKS.forEach(({ a, wind: good }, i) => {
      const b = P.boards[i];
      const pos = V(rx + Math.sin(a) * 2.15, y + 1.3, rz + Math.cos(a) * 2.15);
      P.spots.push({ id: good ? 'windboard' : `board${i}`, pos, label: 'Enlever cette planche', r: 1.9, run: async (s) => {
        nell.face(b.position);
        nell.want = 'reach';
        audio.fx('plank');
        const side = b.home.clone().add(V(Math.cos(a) * 1.05, -0.32, -Math.sin(a) * 1.05));
        await ease(G, 0.8, (k) => { b.position.lerpVectors(b.home, side, k); b.rotation.z = k * 0.22; });
        nell.want = 'stand';
        if (good) { open = b; P.spots = []; return; }
        await G.wait(0.7);
        G.think(wrong[Math.min(1, P.tries ?? 0)]);
        P.tries = (P.tries ?? 0) + 1;
        await G.wait(1.2);
        audio.fx('plank');
        await ease(G, 0.6, (k) => { b.position.lerpVectors(side, b.home, k); b.rotation.z = (1 - k) * 0.22; });
        s.done = true;
        P.spots = P.spots.filter((q) => q !== s);
      } });
    });
    await G.until(() => open);
    G.goal('');
    G.cine(true);
    P.gust = 1;
    audio.trunk(0.75);
    audio.fx('good');
    ui.caption('Le vent entre, et le tronc se met à chanter');
    G.shot(V(rx - 5.4, y + 1.1, rz + 1.6), V(rx, y + 1.5, rz), { to: V(rx - 3.8, y + 1.5, rz + 2.6), lookTo: V(rx, y + 2.6, rz), time: 6, fov: 44 });
    G.until((dt) => { if (Math.random() < dt * 9) P.dust.emit(rx - 4.4, y + 0.9 + Math.random() * 0.5, rz + (Math.random() - 0.5) * 0.7, { s: 0.7, life: 1.1, vx: 2.6, a: 0.3, up: 0 }); return P.calm; }).catch(() => {});
    await G.wait(5);
    audio.trunk(0.28);
    P.gust = 0.4;
    audio.fx('crackle');
    G.cine(false);
    const horn = V(rx - 0.75, y + 3.3, rz + 0.55);
    P.voiceShot = [V(rx - 3.4, y + 2.5, rz + 4.2), horn, { to: V(rx - 2.6, y + 2.8, rz + 3.9), time: 14, fov: 36 }];
    place(P.saholy, rx - 2.4, rz + 3.4, -2.6); P.saholy.face(horn, true);
    await G.say('relayVoice', { stay: true });
    P.voiceShot = null;
    G.save();

    // --- prendre le vent, sans rien garder d'autre
    audio.music(null);
    nell.position.set(rx - 3.4, groundAt(rx - 3.4, rz + 1.8), rz + 1.8); nell.yaw = nell.root.rotation.y = 2; G.yaw = 2 + Math.PI;
    const mic = { id: 'giants', name: 'Le vent dans le géant creux', pos: V(rx, y + 1.4, rz), take: new Take({ near: 5, far: 13, wide: G.opt.wide }), sounding: false, loud: true, len: 6 };
    P.mics = [mic];
    G.goal('Enregistrer le géant creux', `Sors l’enregistreur avec ${ui.key('record')}, reste près du tronc, et attends la prochaine rafale sans bouger.`);
    let c = 1.5;
    await G.until((dt) => {
      const was = c;
      c = (c + dt) % 13;
      const v = c < 3.2 ? 0.12 : c < 4.4 ? 0.12 + (c - 3.2) * 0.7 : c < 11 ? 0.96 : 0.96 - (c - 11) * 0.42;
      P.gust = v;
      wind.uWind.value = 0.2 + v * 0.7;
      if (Math.floor(was * 4) !== Math.floor(c * 4)) audio.trunk(0.08 + v * 0.85);
      mic.sounding = c > 4.2 && c < 11;
      if (was < 3.2 && c >= 3.2) ui.caption('Une rafale arrive de la mer');
      return state.sounds.giants !== undefined;
    });
    P.mics = null;
    G.goal('');
    G.save();

    // --- le coucher du soleil, sans une parole
    G.cine(true);
    await G.fade(1, 1);
    P.gust = 0.3;
    audio.trunk(0.22);
    G.sky.set('ember');
    nell.scripted = true;
    place(P.saholy, -15.2, -50.6, -1.6); nell.position.set(-15.4, groundAt(-15.4, -52.2), -52.2); nell.yaw = nell.root.rotation.y = -1.6;
    G.shot(V(-9.4, 1.5, -51), V(-34, 4.6, -45), { to: V(-11.6, 1.9, -51.2), lookTo: V(-34, 5.6, -45), time: 13, fov: 48 });
    await G.fade(0, 1.6);
    audio.music('wonder', [1, 40]);
    await G.wait(2.2);
    ui.caption('Le vent porte des feuilles qui ne sont plus là');
    const ghost = P.past[0];
    await ease(G, 5, (k) => ghost.show(k * 0.34));
    await G.wait(4.4);
    G.shot(V(-3.2, 1.1, -31), V(-20, 5.4, -40), { to: V(-2.4, 5.4, -27), lookTo: V(-24, 7, -42), time: 9, fov: 50 });
    await G.wait(4.6);
    ease(G, 3.4, (k) => ghost.show(0.34 * (1 - k))).catch(() => {});
    await G.wait(3.6);
    G.sky.blend('dusk', 5);
    nell.scripted = false;
    await G.fade(1, 0.8);
    ghost.show(0);
    G.cine(false);
    nell.face(P.saholy.position, true);
    ui.fade(0, 0.8);
    await G.say('duskEnd');
    G.save();

    // --- trente mètres plus haut, une fleur
    G.cine(true);
    await G.fade(1, 0.8);
    P.calm = true;
    G.sky.set('bluenight');
    audio.trunk(0);
    audio.ambience('ember');
    const t = P.trees.find((q) => q.x < 0 && q.z < -38 && q.z > -46);
    const leafy = t.tips.filter((a) => !t.bare.includes(a));
    const room = (a) => Math.min(...leafy.map((b) => a.distanceTo(b)), 2.6) + (a.x - t.x) * 0.16; // une branche nue, côté allée
    const tip = t.bare.reduce((a, b) => (room(b) > room(a) ? b : a));
    P.gust = 0;
    const fl = new DuskFlower();
    fl.root.position.copy(tip).add(V(0.06, 0.12, 0));
    fl.root.rotation.set(0.5, 0.4, -0.55);
    P.root.add(fl.root);
    const moon = new THREE.PointLight('#ffeed6', 7, 5, 1.6);
    moon.position.copy(tip).add(V(1.1, 0.9, 1.2));
    P.root.add(moon);
    const bug = hawkmoth();
    bug.scale.setScalar(1.15);
    bug.visible = false;
    P.root.add(bug);
    const C = fl.root.position.clone();
    P.shadowOnShot = false;
    G.shot(C.clone().add(V(1.5, 0.24, 1.3)), C.clone().add(V(0.12, 0.1, 0)), { to: C.clone().add(V(1.2, 0.36, 1.02)), time: 15, fov: 36 });
    ui.fade(0, 1.4);
    G.think('Trente mètres au-dessus de nous, sans prévenir personne, elle s’ouvre.');
    let q = 0;
    await G.until((dt) => {
      q += dt;
      fl.open(smooth(1.4, 7.5, q));
      if (q > 7) {
        bug.visible = true;
        const u = smooth(7, 9.4, q);
        const out = smooth(12.6, 14.4, q);
        bug.position.copy(C).add(V(0.52 + (1 - u) * 1.6 + out * 1.5, 0.34 + (1 - u) * 0.7 + Math.sin(q * 3) * 0.02 + out * 0.8, 0.12 - (1 - u) * 1.1 - out));
        bug.rotation.set(0.25, -1.75 + out * 1.6, 0);
        bug.beat(q);
      }
      return q > 14.4;
    });
    G.apply({ species: 'sphinx' });
    ui.toast('Sphinx', 'Il boit sans se poser. Noté dans l’atlas vivant.');
    await G.wait(0.8);
    await G.fade(1, 1.2);
    return 'sheet';
  },
};

// ------------------------------------------------------------ la veillée : demander, puis trier
export const sheet = {
  build: (G) => build(G, 'sheet'),
  async script(G, P) {
    const { ui, audio, state, nell } = G;
    const f = state.flags;
    const { above, place } = tools(G, P);
    start(G, P, 'veillee');
    const seatAt = (a) => [FIRE[0] + Math.cos(a) * 2.3, FIRE[1] + Math.sin(a) * 2.3];
    const sit = (h, a) => { const [x, z] = seatAt(a); place(h, x, z, Math.atan2(FIRE[0] - x, FIRE[1] - z), 'sit'); h.solid = false; };

    // --- les six photos de Saholy sont de vraies images du jeu, prises maintenant
    const settle = () => { for (let i = 0; i < 24; i++) for (const h of P.humans) h.update(0.1); };
    nell.root.visible = false;
    const away = () => P.humans.forEach((h) => { h.root.visible = false; });
    G.sky.set('gold');
    const pics = [];
    const S = (h) => h.position;
    away(); place(P.ravo, SHOP[0] - 2.9, SHOP[1] + 0.4, -1.57, 'wave'); settle();
    pics.push(develop(G, S(P.ravo).clone().add(V(-4.2, 1.7, 1.5)), S(P.ravo).clone().add(V(1.2, 1.25, 0)), 40));
    away();
    pics.push(develop(G, V(RELAY[0] + 5.2, 2.2, RELAY[1] + 5.6), V(RELAY[0], 1.9, RELAY[1]), 44));
    place(P.joela, -5.7, 19.4, 0.9); settle();
    pics.push(develop(G, V(-4.6, 1.55, 20.6), P.joela.head().add(V(0, 0.02, 0)), 26));
    away(); place(P.fano, -5.2, 11.4, 0.5); settle();
    pics.push(develop(G, P.fano.head().add(V(0.75, 0.05, 1.35)), P.fano.head().add(V(0, -0.02, 0)), 30));
    P.fano.yaw = P.fano.root.rotation.y = 2.7; settle();
    pics.push(develop(G, V(-7.4, 1.35, 15), V(-2.2, 3.4, 0), 50));
    place(P.fano, 1.2, 4, 2.9); place(P.ravo, -1.6, -8, 0.1); settle();
    pics.push(develop(G, V(0.6, 1.5, 26), V(0, 6, -10), 52));
    for (const h of P.humans) h.root.visible = true;
    nell.root.visible = true;
    G.sky.set('bluenight');

    sit(P.joela, 2.5); sit(P.ravo, 3.7); sit(P.fano, 1.35); sit(P.saholy, 4.9);
    for (const k of ['okRavo', 'okJoela', 'okFano']) delete f[k];
    G.cine(true);
    G.shot(V(-2.6, 3.6, 31), V(FIRE[0], 1.2, FIRE[1]), { to: V(1.4, 2, 27.4), lookTo: V(FIRE[0], 0.9, FIRE[1]), time: 9, fov: 48 });
    ui.fade(0, 2);
    audio.music('calm', [5, 18]);
    await card(G, 'La veillée', 'Chez Ravo, à l’heure où les voitures sont parties', 6.4);
    G.cine(false);
    const who = [['ravo', 'Demander à Ravo', 'fireRavo', 'okRavo'], ['joela', 'Demander à Joela', 'fireJoela', 'okJoela'], ['fano', 'Demander à Fano', 'fireFano', 'okFano']];
    ui.toast('Demander d’abord', 'Chacun a quelque chose à dire sur ses images. Dans l’ordre que tu veux.');
    const left = () => who.filter((q) => !f[q[3]]);
    const goal = () => { const n = left().length; if (n) G.goal(`Demander à chacun ce qu’il accepte (${3 - n} sur 3)`, 'Ravo, Joela et Fano sont assis autour du feu.', () => { const q = left().map(([k]) => P[k]).sort((a, b) => a.position.distanceTo(nell.position) - b.position.distanceTo(nell.position))[0]; return q ? above(q, 2.1) : null; }); };
    goal();
    for (const [k, label, talk, flag] of who) P.spots.push({ id: k, pos: above(P[k], 1.5), label, r: 2.4, run: async () => { P.spots = P.spots.filter((s) => s.id !== k); await G.say(talk, { stay: true }); f[flag] = true; G.save(); goal(); } });
    await G.until(() => !left().length && !G.busy);
    G.goal('');
    G.cine(true);
    await G.fade(1, 0.5);
    sit(nell, 0.3);
    nell.scripted = true;
    G.shot(V(FIRE[0] + 0.4, 2.1, FIRE[1] + 4.4), V(FIRE[0], 0.9, FIRE[1]), { to: V(FIRE[0] - 0.6, 1.9, FIRE[1] + 4), time: 8, fov: 46 });
    await G.fade(0, 0.6);
    audio.fx('buzz');
    ui.caption('Le téléphone vibre');
    await G.wait(1.2);
    G.cine(false);
    await G.say('ainaCall', { phone: true, stay: true });
    nell.want = 'sit';
    G.save();
    f.sheetMiss = await panel(G, (u) => contactSheet(u, pics));
    G.save();
    await G.say('fame', { stay: true });
    nell.want = 'sit';
    G.save();
    G.cine(true);
    audio.music(f.fame === 'shared' ? 'wonder' : 'grave', [1, 14]);
    G.shot(V(FIRE[0] - 3.4, 1.7, FIRE[1] + 4.2), V(FIRE[0], 0.8, FIRE[1]), { to: V(FIRE[0] - 7, 8.5, FIRE[1] + 11), lookTo: V(FIRE[0] - 3, 4, FIRE[1] - 8), time: 12, fov: 48 });
    G.think({ crowd: 'Dix millions. J’essaie d’imaginer dix millions de personnes. Je n’arrive pas à en voir une seule.', locked: 'J’ai tout gardé. C’est lourd, une boîte, quand quelqu’un voulait en sortir.', shared: '« L’arbre n’est pas seul. » Joela a répété la phrase tout bas, pour voir si elle tenait debout.' }[f.fame]);
    await G.wait(7.6);
    await G.fade(1, 1.8);
    nell.scripted = false;
    return 'shoots';
  },
};

// ------------------------------------------------------------ cinq mois plus tard : planter ce qu'on ne verra pas grandir
export const shoots = {
  build: (G) => build(G, 'shoots'),
  async script(G, P) {
    const { ui, audio, state, nell } = G;
    const f = state.flags;
    f.fame ??= 'shared';
    const { above, once, look, gone, place } = tools(G, P);
    start(G, P, 'rains');
    const [crowd, locked, shared] = ['crowd', 'locked', 'shared'].map((q) => f.fame === q);
    const [ghost] = P.past;
    place(P.saholy, 1.8, 24.6, 0.3);
    P.saholy.hold('camera');
    place(P.joela, -5.7, 19.4, 0.9, 'sit');
    if (crowd) { P.joela.root.visible = false; P.joela.position.set(-50, 0, 36); }
    place(P.ravo, 13.2, 25.2, -1.57, crowd ? 'sort' : 'stand');
    if (locked) { P.ravo.root.visible = false; P.ravo.position.set(-52, 0, 36); }
    place(P.fano, crowd ? -2.6 : -11.6, crowd ? 17.4 : -9.6, 0.4, crowd ? 'wave' : 'stand');
    if (crowd) { look('crowd5', V(-3.6, 2.2, 20.2), 'Lire le panneau jaune', 3); look('bottle5', V(P.trees[4].x + 2, 0.6, P.trees[4].z), 'Regarder au pied de l’arbre', 3); }
    look(locked ? 'shut5' : 'open5', V(SHOP[0] - 2.2, 2, SHOP[1]), 'Lire la pancarte', 3.6);

    G.cine(true);
    P.wetNow = 1;
    audio.loopRain(0.9);
    G.shot(V(-1.2, 1.6, 37), V(0, 5, 6), { to: V(0.4, 2.2, 31), lookTo: V(0, 6.4, -6), time: 10, fov: 52 });
    ui.fade(0, 2.2);
    audio.fx('thunder');
    await card(G, 'Cinq mois plus tard', 'Les premières pluies', 5.4);
    ease(G, 5, (k) => { P.wetNow = 1 - k; audio.loopRain(0.9 * (1 - k)); }).catch(() => {});
    audio.music(shared ? 'bright' : 'grave', [3, 24]);
    if (crowd) { ui.caption('Des portières, des moteurs, un minuteur qui sonne'); audio.fx('honk'); } else if (locked) ui.caption('Personne. Même pas un marteau'); else ui.caption('Des marteaux, des rires, une clochette');
    await G.wait(4);
    G.cine(false);
    G.goal('Retrouver Saholy', 'Elle est au bord de la piste, avec deux bêches.', above(P.saholy, 2.1));
    await once('saholy', above(P.saholy), 'Parler à Saholy');
    await G.say('rains');
    G.save();

    // --- ce que la réparation change, tout de suite
    ['crowd5', 'bottle5'].forEach(gone);
    G.cine(true);
    await G.fade(1, 0.7);
    if (crowd && f.repaired5) { P.crowd.visible = false; place(P.joela, -5.7, 19.4, 0.9, 'sit'); }
    if (locked && f.repaired5) { P.shops.shut.visible = false; P.shops.open.visible = true; }
    G.sky.set('after');
    const team = shared ? [P.ravo, P.fano] : f.repaired5 ? [P.ravo] : [P.fano];
    const kids = [];
    if (shared) for (let i = 0; i < 3; i++) { const h = new Human({ ...LOOKS[[0, 2, 4][i]], height: 0.66 + i * 0.03 }); P.root.add(h.root); P.humans.push(h); kids.push(h); }
    if (!shared && !team.includes(P.fano) && !crowd) place(P.fano, -12.4, -11, 0.6);
    const mates = [...team, ...kids];
    mates.forEach((h, i) => { place(h, -11.4 - (i % 3) * 1.3, -10.6 - Math.floor(i / 3) * 1.5, 0.5); });
    const lead = team.includes(P.fano) ? P.fano : P.ravo;
    place(lead, -9.8, -8.6, 0.6);
    place(P.saholy, -12.2, -6.6, 0.9);
    nell.position.set(-8.4, groundAt(-8.4, -6.4), -6.4); nell.face(lead.position, true);
    G.yaw = nell.root.rotation.y + Math.PI;
    G.cine(false);
    ui.fade(0, 0.8);
    const cast = { ...G.actors }; // on ne parle qu'à celui qui répond
    G.actors = { [lead === P.ravo ? 'Ravo' : 'Fano']: lead };
    await G.say('helpers');
    G.actors = cast;

    // --- la forêt ne revient que si on ne bouge plus
    const mine = shared ? 2 : 3;
    const total = shared ? 6 : f.repaired5 ? 5 : 4;
    const halo = HOLES.map(([x, z]) => { const m = new THREE.Mesh(new THREE.RingGeometry(0.62, 0.74, 34).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#ffe39a', transparent: true, opacity: 0, depthWrite: false })); m.position.set(x, groundAt(x, z) + 0.05, z); P.root.add(m); return m; });
    const planted = [];
    let seen = false;
    let still = 0;
    let k = 0;
    let planting = false;
    G.until((dt) => {
      still = nell.speed < 0.15 && !planting && !G.busy ? still + dt : 0;
      const want = still > 0.9 ? 0.5 : 0;
      k += (want - k) * Math.min(1, dt * (want ? 1.1 : 2.4));
      ghost.show(P.over ? ghost.k : k);
      if (k > 0.34 && !seen) { seen = true; audio.fx('develop'); }
      halo.forEach((m, i) => { m.material.opacity = planted.includes(i) || !seen || P.over ? 0 : 0.45 + Math.sin(G.t * 3 + i) * 0.25; });
      return P.over;
    }).catch(() => {});
    G.goal('Retrouver où étaient les arbres', 'Ne touche à rien. Reste immobile, et regarde.');
    ui.toast('La forêt d’avant', 'Quand tu ne bouges plus, elle revient. C’est elle qui dit où planter.');
    await G.until(() => seen);
    ui.caption('Là où il y avait un arbre, un cercle reste au sol');
    const plantAt = (i) => { const [x, z] = HOLES[i]; const q = new Kit(); sapling(q, rng(90 + i), x, z, !(crowd && !f.repaired5)); const m = q.build(MAT.leaf); P.root.add(m); planted.push(i); return ease(G, 1.1, (u) => { const s = 0.2 + 0.8 * u; m.scale.setScalar(s); m.position.set(x * (1 - s), groundAt(x, z) * (1 - s), z * (1 - s)); }); };
    const open = () => HOLES.map((_, i) => i).filter((i) => !planted.includes(i) && !P.taken?.includes(i));
    P.taken = [];
    // les autres plantent en même temps
    const theirs = [5, 3, 4, 1].slice(0, total - mine);
    P.taken.push(...theirs);
    mates.forEach((h, n) => {
      h.solid = false;
      (async () => {
        for (const i of theirs.filter((_, j) => j % mates.length === n)) {
          const [x, z] = HOLES[i];
          await G.walk(h, [[x + 0.85, z + 0.6]], { speed: 1.5 });
          h.face(halo[i].position);
          h.want = 'crouch';
          await G.wait(5 + n * 2.6);
          audio.fx('dig');
          await plantAt(i);
          h.want = 'stand';
          h.face(nell.position);
        }
      })().catch(() => {});
    });
    for (let n = 0; n < mine; n++) {
      G.goal(`Planter un jeune renala (${n + 1} sur ${mine})`, 'Va vers un cercle au sol, puis tasse la terre sans l’écraser.', () => { const i = open().sort((a, b) => halo[a].position.distanceTo(nell.position) - halo[b].position.distanceTo(nell.position))[0]; return i === undefined ? null : halo[i].position.clone().setY(halo[i].position.y + 1.3); });
      const i = await G.ask(new Promise((x) => { P.spots = P.spots.filter((s) => s.id !== 'hole'); for (const j of open()) P.spots.push({ id: 'hole', pos: halo[j].position.clone().setY(halo[j].position.y + 0.5), label: 'Planter ici', r: 2, run: async () => { x(j); } }); }));
      P.spots = P.spots.filter((s) => s.id !== 'hole');
      P.taken.push(i);
      planting = true;
      G.busy++;
      const [hx, hz] = HOLES[i];
      nell.face(halo[i].position);
      nell.want = 'crouch';
      const from = V(hx + (nell.position.z - hz) * 0.9 + 1.1, groundAt(hx, hz) + 1.5, hz - (nell.position.x - hx) * 0.9 + 1.9);
      G.shot(from, V(hx, groundAt(hx, hz) + 0.45, hz), { time: 1, fov: 46 });
      for (let d = 0; d < 3; d++) { audio.fx('dig'); await G.wait(0.45); }
      await plantAt(i);
      let v = 0;
      let done = false;
      let wasHeld = false;
      let last = 0;
      let note = `Maintiens ${ui.key('use')} pour tasser la terre`;
      await G.until((dt) => { // la terre se tasse doucement : ni trop, ni trop peu
        const held = G.act('use') || G.keys.has('Space');
        if (held) { v += dt * 0.5; if (v - last > 0.2) { last = v; audio.fx('mud'); } }
        if (v > 1.12) { v = 0; last = 0; note = 'Trop tassé, il étouffe. Aère, et recommence'; audio.fx('bad'); G.keys.delete(G.opt.keys.use); G.keys.delete('Space'); }
        if (wasHeld && !held && v > 0) { if (v >= 0.76) done = true; else { note = 'Pas assez, il bouge encore'; audio.fx('tick'); } }
        wasHeld = held && v > 0;
        ui.ring({ v, lo: 0.76, hi: 1.06, state: v >= 0.76 ? 'go' : '', text: v >= 0.76 ? 'Relâche' : v > 0.05 ? 'Doucement…' : note });
        return done;
      });
      audio.fx('good');
      ui.ring({ v: 1, state: 'done', text: ['Un.', 'Deux.', 'Trois.'][n] });
      await G.wait(0.9);
      ui.ring(null);
      nell.want = 'stand';
      G.shot_ = null;
      G.busy--;
      planting = false;
      still = 0;
    }
    G.goal('');
    await G.until(() => planted.length >= total);
    f.trees5 = total;
    G.save();

    // --- une forêt devant
    P.over = true;
    G.cine(true);
    await G.fade(1, 0.8);
    ghost.show(0);
    P.spots = [];
    gone('open5');
    place(P.joela, -12.4, -11.4, 2.6); P.joela.solid = false;
    if (P.crowd.visible && crowd) P.crowd.visible = false; // l'heure des voitures est passée
    nell.position.set(-11, groundAt(-11, -12.6), -12.6); nell.face(P.joela.position, true); P.joela.face(nell.position, true);
    place(P.saholy, -9, -9.4, -2.6);
    const back = [...(crowd || !locked || f.repaired5 ? [P.ravo] : []), P.fano, ...kids];
    back.forEach((h, i) => { const [x, z] = [[-14.8, -12.8], [-10.2, -14.6], [-15.4, -14.6], [-9.2, -13.4], [-16, -11.6]][i]; place(h, x, z, 0.4); h.solid = false; });
    G.cine(false);
    ui.fade(0, 0.9);
    await G.say('planted');
    G.cine(true);
    if (!closed5(state)) { // Saholy ne demande plus à personne de se pousser
      nell.scripted = true;
      [nell, P.joela, ...back].forEach((h, i) => { place(h, -12.4 + ((i % 4) - 1.5) * 0.86, -13.4 - Math.floor(i / 4) * 0.9, 0.35, i === 0 ? 'stand' : ['stand', 'wave', 'stand'][i % 3]); });
      place(P.saholy, -12.2, -9.2, -3, 'camera');
      G.shot(V(-9.3, 1.75, -6.6), V(-12, 1.5, -13), { to: V(-9.6, 1.7, -7.1), time: 5, fov: 46 });
      await G.wait(2.6);
      audio.fx('shutter');
      ui.flash();
      const src = develop(G, V(-10.7, 1.5, -8.6), V(-12.6, 1.8, -14.4), 44);
      if (state.photos.length >= 9) state.photos.splice(state.photos.findIndex((q) => q.id !== 'indri'), 1);
      state.photos.push({ src, text: 'Personne ne s’est poussé', id: 'together' });
      ui.toast('Photo gardée', 'Personne ne s’est poussé');
      await G.wait(1.8);
    } else {
      P.saholy.hold(null);
      G.walk(P.saholy, [[-6, -4], [0, 4], [2, 14]], { speed: 1.2 }).catch(() => {});
      G.shot(V(-14.6, 1.9, -16.6), V(-6, 1.4, -4), { to: V(-14.8, 2.1, -17), time: 7, fov: 44 });
      await G.wait(4.6);
    }
    nell.scripted = true;
    place(nell, -6.4, -9, 2.6);
    ui.caption('Le téléphone vibre');
    audio.fx('buzz');
    G.cine(false);
    await G.say('ripple5', { phone: true, stay: true });
    G.save();
    G.cine(true);
    nell.want = 'stand';
    audio.music('wonder', [0.5, 30]);
    G.shot(V(-3, 2.2, -4), V(-17, 2, -22), { to: V(5, 13, 9), lookTo: V(-16, 4, -26), time: 15, fov: 50 });
    ease(G, 6, (u) => ghost.show(u * 0.42)).catch(() => {});
    await G.wait(5);
    audio.fx('title');
    ui.card(`${waveMark()}<h1>À suivre</h1><h2>Chapitre 6, les Tsingy : le passage étroit</h2>`);
    await G.wait(7);
    nell.scripted = false;
    state.scene = 'end5';
    G.save();
    ui.recap(state.decisions, 'Dans mille ans, un peu d’ombre.');
    G.unlock();
    await G.wait(1);
    const i = await G.ask(ui.choose([{ text: 'Partir pour les Tsingy (chapitre 6)' }, { text: 'Relire mon carnet' }, { text: 'Revenir au menu' }]));
    if (i === 1) { ui.card(''); await G.ask(ui.notebook(state, 'choix')); }
    await G.fade(1, 1.4);
    return i === 0 ? 'gate' : null;
  },
};
