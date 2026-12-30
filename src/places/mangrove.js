// La mangrove : un seul décor, et l'eau qui décide de ce qu'on peut en faire.
import * as THREE from 'three';
import { Kit, MAT, instances, leafCluster, relief, rng, smooth, wind } from '../world/kit.js';
import { LOOKS, palms, sign, statue } from '../world/coast.js';
import { smoke } from '../world/city.js';
import { Human } from '../world/human.js';
import { stiltHouse } from '../world/vanilla.js';
import { Canoe, DEAD, Egrets, HIGH, LOW, MAIN, OLD, Shore, along, fallenMast, fiddlers, fireflies, fishEagle, floaters, groundMesh, laka, mangroves, mudCrab, nets, pencils, plant, relay, skippers, sparks, sunkBox, tidePole, tideWater } from '../world/mangrove.js';
import { CRABS, closed4, levelAt } from '../content/chapitre4.js';
import { clock, drawChannel, measureCrab, tideClock } from '../gestes.js';
import { Take } from '../core/recorder.js';
import { waveMark } from '../ui.js';
import { V } from '../game.js';

const POLE = [2.5, 29.4];
const TREE = [-10.5, 35];
const STATION = [79, -5.6];
const MAST = [-12.6, -57.4];
const BOX = [-11.3, -55];
const ROOST = [-9.5, -62];
const CIRCLE = [-6.4, 35.4];
const SEATS = Object.fromEntries(Object.entries({ fara: 3.1, zaina: 2.42, nirina: 3.85, tovo: 1.2, lanto: 0.15, nell: 5.05 }).map(([n, a]) => [n, [CIRCLE[0] + Math.cos(a) * 2.7, CIRCLE[1] + Math.sin(a) * 2.7]]));
const HOLES = [[-23.2, -139.8], [-19.3, -142.8], [-22.6, -143], [-18.9, -139.4]];
const HOUSES = [[8.6, 38.5, 3.3], [-3.4, 45, 3.05], [15.5, 42, 3.5], [-19, 41.5, 2.8], [5.4, 49, 3.2], [-13, 49.5, 2.95], [20.5, 50, 3.6], [-25, 50, 2.7]];

/** Le tamarinier : c'est dessous que les choses se décident. */
function tamarind(root, x, y, z, r) {
  const k = new Kit().at(x, y, z);
  const bark = { ao: 0.35, tint: '#8a7660' };
  k.cyl(0.62, 1, 2.7, '#6b5846', 0, -0.3, 0, { seg: 11, ...bark });
  const crown = [];
  for (let i = 0; i < 6; i++) {
    const a = i * 1.047 + 0.3;
    const [c, s] = [Math.cos(a), Math.sin(a)];
    k.add(new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(new THREE.Vector3(c * 0.3, 2, s * 0.3), new THREE.Vector3(c * 1.6, 3.5, s * 1.6), new THREE.Vector3(c * 3.7, 4.7 + (i % 2) * 0.5, s * 3.7)), 8, 0.2, 6), '#6b5846', bark);
    k.add(new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(new THREE.Vector3(c * 0.5, 0.75, s * 0.5), new THREE.Vector3(c * 1.5, 0.28, s * 1.5), new THREE.Vector3(c * 2.5, -0.35, s * 2.5)), 6, 0.17, 6), '#5f4e3e', bark);
    for (let j = 0; j < 4; j++) crown.push({ p: [x + c * (1.4 + j * 1.15) + r.range(-0.6, 0.6), y + 6 - j * 0.42 + r.range(-0.3, 0.4), z + s * (1.4 + j * 1.15) + r.range(-0.6, 0.6)], ry: r() * 6, s: r.range(1.1, 1.5) });
  }
  // la grosse racine : elle descend jusqu'à l'eau, et sert de montre
  k.add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([[0.3, 0.9, -0.5], [0.7, 0.35, -1.7], [0.5, 0.16, -2.8], [1, -0.2, -3.7], [0.8, -0.62, -4.6]].map((p) => new THREE.Vector3(...p))), 14, 0.24, 8), '#6b5846', { tint: '#94806a' });
  for (let i = 0; i < 4; i++) crown.push({ p: [x + r.range(-1, 1), y + 6.6, z + r.range(-1, 1)], ry: i, s: 1.5 });
  root.add(k.build());
  root.add(instances(leafCluster(r, { count: 130, size: 0.42, rx: 1.75, ry: 0.85, rz: 1.75, dark: '#2c5a30', light: '#a3bf58' }), MAT.leaf, crown, { cast: true }));
}

/** Rideau d'arbres lointains, pour que le monde ne s'arrête pas au bord du relief. */
function curtain(root, line, h, r) {
  const P = [];
  const C = [];
  const lo = new THREE.Color('#1d3526');
  const hi = new THREE.Color('#52735a');
  const c = new THREE.Color();
  const put = (x, y, z, k) => { P.push(x, y, z); c.lerpColors(lo, hi, k).toArray(C, C.length); };
  let s = r() * 50;
  const top = () => h * (1 + 0.08 * Math.sin(s * 0.21) + 0.05 * Math.sin(s * 0.63 + 1) + 0.025 * Math.sin(s * 1.9));
  for (let i = 0; i < line.length - 1; i++) {
    const [a, b] = [line[i], line[i + 1]];
    const n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 0.8);
    for (let j = 0; j < n; j++) {
      const [x0, z0, x1, z1] = [a[0] + ((b[0] - a[0]) * j) / n, a[1] + ((b[1] - a[1]) * j) / n, a[0] + ((b[0] - a[0]) * (j + 1)) / n, a[1] + ((b[1] - a[1]) * (j + 1)) / n];
      const t0 = top();
      s += 0.8;
      const t1 = top();
      put(x0, -4, z0, 0); put(x1, -4, z1, 0); put(x1, t1, z1, 0.6);
      put(x0, -4, z0, 0); put(x1, t1, z1, 0.6); put(x0, t0, z0, 0.6);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(new Float32Array(P.length).map((_, i) => (i % 3 === 1 ? 1 : 0)), 3));
  root.add(new THREE.Mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, side: THREE.DoubleSide })));
}

/** Vedette de promenade, posée ou à quai. */
function launch(k, x, y, z, ry, tilt = 0) {
  k.at(x, y, z, ry);
  k.add(new THREE.SphereGeometry(1, 18, 7, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), '#f4f1e6', { s: [1.15, 0.85, 3.3], p: [0, 0.85, 0], r: [0, 0, tilt], tint: '#ffffff' });
  k.box(2.1, 0.08, 5.2, '#e8893c', 0, 0.84, 0, { r: [0, 0, tilt] }).box(1.9, 0.06, 3, '#2f7f86', -tilt * 2.4, 2.5, -0.2, { r: [0, 0, tilt] }).box(0.5, 0.7, 0.4, '#33363a', 0, 0.7, -3.2);
  for (const s of [-1, 1]) for (const q of [-1.5, 1.1]) k.cyl(0.03, 0.03, 1.6, '#c9ccc8', s * 0.85 - tilt * 1.6, 0.9, q, { seg: 5, r: [0, 0, tilt] });
  k.at();
}

function build(G, mode) {
  const root = new THREE.Group();
  const r = rng(715);
  const f = G.state.flags;
  const after = mode === 'spring' ? f.channel ?? 'study' : null;
  const night = mode === 'flood';
  const flats = mode === 'mud';
  const shore = new Shore({ wide: after === 'open' });
  const sea = { value: { ebb: 0.7, mud: LOW, flood: levelAt(19.2), palaver: 0.42, spring: -3.35 }[mode] };
  G.sky.set({ ebb: 'predawn', mud: 'silver', flood: 'moonwater', palaver: 'tamarin', spring: 'silver' }[mode]);
  wind.uWind.value = 0.2;
  const ground = (x, z) => shore.read(x, z, 0);
  const land = groundMesh(root, G, shore, sea);
  const water = tideWater(root, G, shore, sea);
  const solids = [];
  const humans = [];
  const k = new Kit();
  const post = (x, z, R = 0.2) => solids.push({ x, z, r: R });

  // --- la forêt
  const reach = { ebb: () => true, mud: (z) => z < -74, flood: (z, x) => z < 12 && z > -78 && x > -12, palaver: (z) => z > -34, spring: (z) => z > -96 }[mode];
  if (night) { water.uDeep.value.set('#143a55'); water.uClear.value.set('#2f5f70'); }
  const list = plant(shore, r, (x, z, edge) => !reach(z, x) || (after === 'open' && edge < 3 && z > -80 && z < 4 && r() < 0.5));
  mangroves(root, list, r);
  if (!night) {
    const air = [];
    for (const t of list) if (!t.far && air.length < 190 && r() < 0.6) { const a = r() * 6; const [x, z] = [t.p[0] + Math.cos(a) * 1.7, t.p[2] + Math.sin(a) * 1.7]; if (ground(x, z) > -0.9) air.push({ p: [x, ground(x, z), z], ry: a, s: r.range(0.8, 1.3) }); }
    pencils(root, air, r);
  }
  curtain(root, [[-70, 66], [-72, -60], [-76, flats ? -128 : -192]], flats ? 4.4 : 7.5, r);
  curtain(root, [[100, 66], [102, -60], [103, flats ? -128 : -192]], flats ? 4.4 : 7.5, r);
  curtain(root, [[-72, 62], [100, 62]], 11, r);
  if (flats) curtain(root, [[-76, -112], [-30, -106.5]], 4.6, r);
  if (flats) curtain(root, [[33, -107], [103, -112]], 4.6, r);

  // --- le village
  const village = !flats;
  if (village) {
    HOUSES.forEach(([x, z, ry], i) => {
      const y = ground(x, z);
      k.at(x, y - 0.15, z, ry);
      stiltHouse(k, r, { w: 4.6 + (i % 3) * 0.5, d: 3.6, lift: 1.25, h: 2.2, roof: ['#b8905a', '#a88452', '#8d9a9c'][i % 3] });
      solids.push({ x, z, w: 5.4, d: 4.8, ry, h: 5 });
    });
    k.at();
    const [nx, nz] = mode === 'palaver' ? [-17.5, 35.4] : [-4.6, 36.8];
    nets(root, k, nx, ground(nx, nz), nz, 0.25);
    nets(root, k, 13.4, ground(13.4, 35.4), 35.4, -0.5, 3.6);
    solids.push({ x: nx, z: nz, w: 4.8, d: 0.4, ry: 0.25 }, { x: 13.4, z: 35.4, w: 3.8, d: 0.4, ry: -0.5 });
    tamarind(root, TREE[0], ground(...TREE) - 0.05, TREE[1], r);
    solids.push({ x: TREE[0], z: TREE[1], r: 1.15, h: 5 });
    palms(root, [[11, 46, 1], [-8, 53, 1.1], [1, 53, 0.95], [24, 44, 1.05], [-24, 45, 1.1], [17, 54, 1.2], [-17, 55, 1.05], [9, 56, 1.1]].map(([x, z, s]) => ({ p: [x, ground(x, z) - 0.1, z], ry: r() * 6, s })), r);
    [['#c8472f', '#f1e3c4', 5.6, 32.6, 0.5], ['#e8b84a', '#2f7f86', mode === 'palaver' ? -15.4 : -5.6, 32.2, -0.35], ['#4f7f52', '#f1e3c4', 9.4, 32.4, 0.3]].forEach(([a, b, x, z, ry]) => { const b1 = laka(a, b); b1.position.set(x, ground(x, z) - 0.05, z); b1.rotation.set(0.1, ry + Math.PI, 0.03); root.add(b1); solids.push({ x, z, w: 1.2, d: 5.4, ry, h: 0.8 }); });
    tidePole(k, POLE[0], -2.05, POLE[1]);
    post(...POLE, 0.12);
    // paniers, foyers, linge
    for (const [x, z] of [[4.2, 36.6], [4.9, 36.2], [-7.4, 39.6], [12.2, 37.2]]) k.cyl(0.27, 0.2, 0.34, '#c19a5b', x, ground(x, z), z, { seg: 9, ao: 0.4, tint: '#e0c088' }).cyl(0.23, 0.23, 0.03, '#5a4632', x, ground(x, z) + 0.32, z, { seg: 9 });
  }

  // --- les gens
  const human = (o, x, z, yaw = 0) => { const h = new Human(o); h.position.set(x, ground(x, z), z); h.yaw = h.root.rotation.y = yaw; root.add(h.root); humans.push(h); return h; };
  const P = {};
  P.fara = human({ skin: '#6b422c', hair: 'chignon', hairColor: '#6f6963', top: '#c8472f', bottom: '#2c4653', dress: true, shoes: '#5a3826', height: 0.97, lamba: '#e8b84a' }, 3.6, 32.2, 3.3);
  P.zaina = human({ skin: '#5f3a28', hair: 'long', hairColor: '#8f8a84', top: '#e9c46a', bottom: '#7a3b52', dress: true, hat: '#e0c88e', shoes: '#5f3a28', height: 0.94 }, -21, -140.6, 1);
  P.tovo = human({ skin: '#70442d', hair: 'court', top: '#8f3d4c', bottom: '#6a5a45', shorts: true, shoes: '#70442d', build: 1.08, beard: '#1d1512' }, 14, -136.6, 0.4);
  P.lanto = human({ skin: '#8a5a3e', hair: 'court', top: '#f4f1e6', over: '#ef8a2e', bottom: '#46566a', shoes: '#e8c23c', hat: '#f3f0e8', band: '#ef8a2e', height: 1.02 }, 38, -133.4, -1.2);
  P.nirina = human({ skin: '#754a31', hair: 'tresses', top: '#7fc4aa', bottom: '#e8893c', dress: true, shoes: '#754a31', height: 0.72 }, 5, -152.2, 0);
  const away = (h) => { h.root.visible = false; h.position.set(60, 0, 80); };
  if (!flats) [P.zaina, P.tovo, P.lanto, P.nirina].forEach(away);
  if (flats) { P.fara.position.set(3.4, ground(3.4, -124.6), -124.6); P.fara.yaw = P.fara.root.rotation.y = 0.6; }

  // --- la pirogue de Fara
  const boat = laka();
  root.add(boat);
  const canoe = new Canoe(G, { mesh: boat, shore, sea, mate: P.fara });
  canoe.place(...{ ebb: [-1.5, 28.4, Math.PI + 0.12], mud: [8.6, -118.4, Math.PI - 0.2], flood: [0.1, 27.4, Math.PI], palaver: [0.1, 27.4, Math.PI - 0.3], spring: [0.4, 28.2, Math.PI] }[mode]);

  // --- piquets du projet
  if (mode === 'ebb' || flats) {
    const s = new Kit();
    let n = 0;
    for (let i = 5; i < 8; i++) for (let u = 0; u < 1; u += 0.34) for (const q of [-1, 1]) {
      const [a, b] = [MAIN[i], MAIN[Math.min(i + 1, MAIN.length - 1)]];
      const [dx, dz] = [b[0] - a[0], b[1] - a[1]];
      const L = Math.hypot(dx, dz) || 1;
      const [x, z] = [a[0] + dx * u - (dz / L) * q * 7.4, a[1] + dz * u + (dx / L) * q * 7.4];
      if (z > -86) continue;
      s.at(x, ground(x, z), z).cyl(0.035, 0.035, 3.4, '#f0742c', 0, -0.4, 0, { seg: 6 }).box(0.34, 0.2, 0.02, '#fff3d6', 0, 2.62, 0.04, { r: [0, n, 0] });
      n++;
    }
    s.at();
    root.add(s.build());
  }

  // --- ce qui vit
  const leaves = floaters(root, shore, sea, r, night ? 130 : 100);
  let birds = null;
  if (mode === 'ebb' || mode === 'spring') {
    const near = list.filter((t) => Math.hypot(t.p[0] - ROOST[0], t.p[2] - ROOST[1]) < 15 && t.edge < 6).slice(0, 17);
    const perch = near.flatMap((t) => [0, 1].map((i) => [t.p[0] + r.range(-0.8, 0.8), t.p[1] + (5.25 + i * 0.25) * t.s, t.p[2] + r.range(-0.8, 0.8)]));
    birds = new Egrets(root, perch, r);
    if (after === 'open') birds.hide();
  }
  let eagle = null;
  if (flats || mode === 'ebb') { eagle = fishEagle(); root.add(eagle); }
  let fid = null;
  let skip = null;
  let fry = null;
  if (flats || mode === 'spring') {
    const spots = flats ? Array.from({ length: 80 }, (_, i) => { const c = [[-3, -127], [9, -129], [-13, -136], [22, -135], [-2, -143]][i % 5]; return [c[0] + r.range(-4.5, 4.5), c[1] + r.range(-3, 3)]; }) : Array.from({ length: 46 }, (_, i) => { const m = MAIN[2 + (i % 4)]; return [m[0] + r.range(-7, 7), m[1] + r.range(-7, 7)]; });
    fid = fiddlers(root, spots, r, ground);
    skip = skippers(root, spots.slice(0, 16).map(([x, z]) => [x + 1.5, z - 1]), r, ground);
  }
  if (mode === 'ebb') { // les tout petits poissons, entre les racines
    fry = new THREE.InstancedMesh(new THREE.CircleGeometry(0.035, 5).rotateX(-Math.PI / 2).scale(0.55, 1, 2.1), new THREE.MeshBasicMaterial({ color: '#26443c', transparent: true, opacity: 0.75, depthWrite: false }), 110);
    fry.renderOrder = 3;
    fry.frustumCulled = false;
    fry.all = Array.from({ length: 110 }, () => [r.range(0.3, 2.4), r() * 6.28, r.range(0.4, 1), r() * 6]);
    root.add(fry);
  }
  let flies = null;
  let spk = null;
  if (night) {
    const near = list.filter((t) => !t.far).slice(0, 400);
    flies = fireflies(root, Array.from({ length: 150 }, () => { const t = r.pick(near); return [t.p[0] + r.range(-1.6, 1.6), t.p[1] + r.range(1.4, 4.6), t.p[2] + r.range(-1.6, 1.6)]; }), r);
    spk = sparks(root);
    // la station
    relay(k, STATION[0], -1.6, STATION[1]);
    // la branche au-dessus de la marche
    k.add(new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(new THREE.Vector3(12.6, 0.1, -42), new THREE.Vector3(14.4, 2.3, -38), new THREE.Vector3(18, 0.6, -33)), 12, 0.13, 6), '#5a4a3b', { tint: '#83705a' });
  }

  // --- choses de la vase
  const crabs = [];
  if (flats) {
    for (const [x, z] of HOLES) { const y = ground(x, z); k.add(new THREE.TorusGeometry(0.2, 0.07, 6, 14), '#6f604f', { p: [x, y + 0.02, z], r: [Math.PI / 2, 0, 0] }).cyl(0.17, 0.17, 0.02, '#1d1712', x, y + 0.01, z, { seg: 12 }); const c = mudCrab(12); c.visible = false; c.position.set(x, y + 0.1, z); root.add(c); crabs.push(c); }
    // une vieille coque, des huîtres
    const w = laka('#6d6656', '#8d8674');
    w.position.set(-2.4, ground(-2.4, -138.6) - 0.22, -138.6);
    w.rotation.set(0.05, 1.1, 0.42);
    root.add(w);
    for (let i = 0; i < 26; i++) k.ball(0.06, '#cfc8b6', -2.4 + r.range(-2.2, 2.2), ground(-2.4, -138.6) + r.range(0, 0.25), -138.6 + r.range(-1.2, 1.2), { s: [1, 0.5, 1], seg: 5, seg2: 4 });
    // la caisse à glace de Tovo, ses filets, la table de Lanto
    k.box(0.8, 0.5, 0.55, '#f2f4f2', 15.2, ground(15.2, -137.2), -137.2, { ao: 0.2 }).box(0.84, 0.07, 0.59, '#3f86a0', 15.2, ground(15.2, -137.2) + 0.5, -137.2);
    nets(root, k, 17, ground(17, -138.6), -138.6, 0.5, 4);
    k.box(1.1, 0.05, 0.7, '#d8c39a', 39.4, ground(39.4, -132.2) + 0.8, -132.2).box(0.9, 0.01, 0.55, '#f5f8fa', 39.4, ground(39.4, -132.2) + 0.86, -132.2);
    for (const s of [-1, 1]) k.cyl(0.025, 0.025, 0.9, '#8d9a9c', 39.4 + s * 0.45, ground(39.4, -132.2) - 0.05, -132.2, { seg: 5 });
    // les sandales de Nirina : onze gauches
    for (let i = 0; i < 11; i++) k.box(0.1, 0.03, 0.24, ['#2f7f86', '#c8472f', '#e8b84a', '#4f7f52'][i % 4], 6.1 + (i % 4) * 0.2, ground(6.4, -152.8) + 0.02, -153 + Math.floor(i / 4) * 0.34, { r: [0, 0.1 * (i % 3), 0] });
  }

  // --- sous le tamarinier : tout le village, assis
  if (mode === 'palaver') {
    const ring = [];
    for (let i = 0; i < 10; i++) { const a = 0.32 + i * 0.27; const R = 4.7 + (i % 2) * 0.9; const x = CIRCLE[0] + Math.cos(a) * R; const z = CIRCLE[1] + Math.sin(a) * R; ring.push(statue({ ...LOOKS[i % 6], height: i % 5 === 2 ? 0.72 : 0.97 }, 'sit', { x, y: ground(x, z) - 0.02, z, ry: Math.atan2(CIRCLE[0] - x, CIRCLE[1] - z) })); k.cyl(0.2, 0.22, 0.4, '#8a6a4c', x, ground(x, z), z, { seg: 7, ao: 0.3 }); }
    for (const [x, z] of Object.values(SEATS)) k.cyl(0.21, 0.23, 0.42, '#7d5f42', x, ground(x, z), z, { seg: 8, ao: 0.3 });
    for (const g of ring) { const m = new THREE.Mesh(g, MAT.solid); m.castShadow = true; root.add(m); }
    const b = sign('CHENAL ET BIEN-ÊTRE\n22 m  ·  10 emplois  ·  1 bar', { w: 1.9, h: 1.1, bg: '#dff0f2', fg: '#1f6a7c', font: '700 40px "Alegreya Sans"' });
    b.position.set(-1.9, ground(-1.9, 34.2) + 1.45, 34.2);
    b.rotation.y = -1.25;
    root.add(b);
    for (const s of [-0.8, 0.8]) k.cyl(0.03, 0.03, 2, '#8d6a48', -1.86 + s * Math.cos(-1.25), ground(-1.9, 34.2) - 0.05, 34.2 - s * Math.sin(-1.25), { seg: 5 });
  }

  // --- un mois plus tard
  let dera = null;
  let box = null;
  if (mode === 'spring') {
    fallenMast(k, MAST[0], ground(...MAST) - 0.1, MAST[1]);
    box = sunkBox();
    box.position.set(BOX[0], ground(...BOX) - 0.3, BOX[1]);
    box.rotation.set(0.15, 0.7, 0.12);
    root.add(box);
    dera = human({ skin: '#6d4631', hair: 'chauve', hat: '#d8c08a', band: '#2f4a52', beard: '#d8d4cc', top: '#cfc6b2', over: '#46606a', bottom: '#5a5347', shoes: '#4a3a2e' }, -1.4, -77.6, -0.7);
    dera.solid = false;
    if (after === 'open') {
      launch(k, 3.4, ground(3.4, 21) - 0.1, 21, 0.2, 0.18);
      launch(k, -3.6, ground(-3.6, 8) - 0.05, 8, -0.5, -0.12);
      launch(k, 6.4, ground(6.4, -20), -20, 0.4, 0.2);
      const s = sign('MANGROVE TOURS', { w: 3, h: 0.7, bg: '#e8893c', fg: '#fff8e6' });
      s.position.set(5.2, ground(5.2, 33.6) + 2.2, 33.6); s.rotation.y = 0.25; root.add(s);
      for (const q of [-1.3, 1.3]) k.cyl(0.05, 0.05, 2.7, '#8d6a48', 5.2 + q * 0.97, ground(5.2, 33.6) - 0.1, 33.6 - q * 0.25, { seg: 6 });
      for (let i = 0; i < 7; i++) k.cyl(0.02, 0.025, 1.3, '#c9a878', -6.6 + i * 0.75, ground(-6.6 + i * 0.75, 24 + i * 0.7) - 0.1, 24 + i * 0.7, { seg: 5, r: [0, 0, (6 - i) * 0.09] });
    }
    if (after === 'block') {
      const b = laka('#3f86a0', '#f1e3c4'); b.position.set(3.8, ground(3.8, 34) + 0.02, 34.6); b.rotation.set(0, 0.6, 0); root.add(b);
      solids.push({ x: 3.8, z: 34.6, w: 1.2, d: 5.4, ry: 0.6, h: 0.8 });
      // deux faces dos à dos : la pancarte se lit des deux côtés
      for (const back of [0, 1]) {
        const s = sign('À VENDRE', { w: 0.8, h: 0.26, bg: '#f4ecd8', fg: '#3a332c' });
        s.material.side = THREE.FrontSide; s.rotation.y = 0.6 + back * Math.PI;
        s.position.set(3.4, ground(3.8, 34) + 0.85, 34.2); s.translateZ(0.01); root.add(s);
      }
    }
    if (after === 'study') {
      const bun = [];
      for (const [x, z] of [[-0.4, 15], [6.4, 7], [-2, -1], [-12.4, -12], [-3.6, -17], [9.4, -31], [2.4, -37], [-6.4, -45], [-9, -52]]) { const y = ground(x, z); k.cyl(0.03, 0.045, 4.4, '#8d7350', x, y - 0.3, z, { seg: 5, r: [0.03, 0, 0.04] }); bun.push({ p: [x - 0.12, y + 4, z], s: 0.3, ry: x }); }
      root.add(instances(leafCluster(r, { count: 60, size: 0.6 }), MAT.leaf, bun, { cast: true }));
      const s = sign('ICI ON COUPE LE MOTEUR\nELLES DORMENT', { w: 2, h: 0.8, bg: '#f4ecd8', fg: '#2f5a50', font: '700 40px "Alegreya Sans"' });
      s.position.set(-3.8, ground(-4, -46) + 2.4, -45.4); s.rotation.y = 0.5; root.add(s);
      for (const q of [-0.8, 0.8]) k.cyl(0.035, 0.035, 2.9, '#8d6a48', -3.8 + q * 0.88, ground(-3.8 + q, -45.4) - 0.2, -45.4 - q * 0.48, { seg: 5 });
    }
  }
  const puffs = village ? smoke(root, [[8.6, ground(8.6, 38.5) + 4.2, 38.5], [-13, ground(-13, 49.5) + 4.2, 49.5]]) : null;
  root.add(k.build());

  // --- où l'on peut marcher
  const deep = (x, z) => sea.value - ground(x, z);
  const free = {
    mud: (x, z) => Math.abs(x) < 47 && z < -116.5 && z > -168 && deep(x, z) < 0.75 && !(z > -120 && Math.abs(x - 8.5) < 1.4),
    spring: (x, z) => (z > 17 ? x > -27 && x < 24 && z < 52 : along(MAIN, x, z).d < (after === 'open' ? 6 : 3.4) && z > -66) && deep(x, z) < 0.8,
  }[mode] ?? ((x, z) => x > -27 && x < 24 && z < 52 && z > 24 && deep(x, z) < (z > 29.6 && Math.abs(x) < 3 ? 1.02 : 0.3)) // on peut se mouiller les genoux à l'embarcadère;
  const last = V(0, 0, 0);
  let ok = false;
  const keep = (p) => {
    if (free(p.x, p.z)) { last.copy(p); ok = true; return; }
    if (!ok) return;
    if (!free(last.x, last.z) && deep(p.x, p.z) < deep(last.x, last.z)) { last.copy(p); return; } // l'eau est montée autour : on peut toujours remonter
    if (free(p.x, last.z)) p.z = last.z; else if (free(last.x, p.z)) p.x = last.x; else p.copy(last);
    last.copy(p);
  };

  Object.assign(P, {
    root, solids, humans, spots: [], ground: (x, z) => ground(x, z) - (G.place?.sunk ?? 0) * (Math.hypot(x - G.nell.position.x, z - G.nell.position.z) < 0.3 ? 0.34 : 0), keep,
    outside: (x, z) => !free(x, z), run: true, view: 'La mangrove',
    shadowSpan: 17, sea, shore, water, canoe, boat, birds, leaves, crabs, dera, box, eagle, fid, skip, spk, seaTo: sea.value, seaRate: 0.02, flow: 0, flowTo: 0, glow: 0, glowTo: 0, ring: 99, home: ground, after, reach: 15, fryAt: [-5.2, -11.5], land,
    spawn: { ebb: { x: 1.4, z: 39.5, yaw: Math.PI }, mud: { x: 5.6, z: -124, yaw: Math.PI + 0.3 }, flood: { x: -0.4, z: 38, yaw: Math.PI }, palaver: { x: 1.6, z: 37.4, yaw: -1.6 }, spring: { x: 0.6, z: 40, yaw: Math.PI } }[mode],
    step: (p) => (deep(p.x, p.z) > 0.03 ? 'splash' : ground(p.x, p.z) < 0.7 ? 'mud' : 'step'),
    subjects: [
      ...(fid ? [{ id: 'fiddler', text: 'Un crabe violoniste', range: 7, pos: () => fid.first(G.nell.position), fx: { species: 'violoniste' } }, { id: 'skipper', text: 'Un périophtalme', range: 7, pos: () => skip.first(G.nell.position), fx: { species: 'periophtalme' } }] : []),
      ...(eagle ? [{ id: 'eagle', text: 'Un ankoay, très haut', range: 90, pos: () => eagle.position, fx: { species: 'ankoay' } }] : []),
      ...(birds && after !== 'open' ? [{ id: 'egret', text: 'Le dortoir des aigrettes', range: 60, pos: () => (birds.fly ? null : V(ROOST[0], 5, ROOST[1])), fx: { species: 'aigrette' } }] : []),
    ],
    update(dt, t) {
      const { place } = G; // la copie que le moteur donne aux scènes
      const who = G.shot_ && !canoe.on ? G.look : canoe.on ? canoe : G.nell.position;
      const d = place.seaTo - sea.value;
      sea.value += Math.sign(d) * Math.min(Math.abs(d), place.seaRate * dt);
      place.flow += (place.flowTo - place.flow) * Math.min(1, dt * 0.8);
      place.glow += (place.glowTo - place.glow) * Math.min(1, dt * 0.5);
      canoe.flow = place.flow;
      if (!canoe.on) canoe.pose();
      water.uFlow.value = place.flow;
      water.uGlow.value = place.glow;
      water.uNear.value = G.scene.fog.near;
      water.uFar.value = G.scene.fog.far;
      water.uTrees.value = flats ? 0.4 : 1;
      if (canoe.on && canoe.splash === 1) { place.ring = 0; place.stroke = [canoe.x - Math.sin(canoe.yaw) * 0.9 + Math.cos(canoe.yaw) * canoe.side * 0.6, canoe.z - Math.cos(canoe.yaw) * 0.9 - Math.sin(canoe.yaw) * canoe.side * 0.6]; if (spk && place.glow > 0.1) spk.emit(place.stroke[0], sea.value, place.stroke[1], 16, 0.35); }
      if (spk && place.glow > 0.1 && canoe.on && Math.random() < dt * 14 * Math.min(1, Math.abs(canoe.v))) spk.emit(canoe.x + Math.sin(canoe.yaw) * 2.2, sea.value, canoe.z + Math.cos(canoe.yaw) * 2.2, 2, 0.5);
      place.ring += dt * 2.6;
      water.uBoat.value.set(canoe.x, canoe.z, canoe.on ? Math.min(1, Math.abs(canoe.v) / 2 + 0.15) : 0, place.ring);
      leaves.update(dt, t, who, place.flow, place.reach);
      birds?.update(dt, t);
      eagle?.glide(t, flats ? -4 : -6, flats ? 17 : 22, flats ? -146 : -84, flats ? 26 : 20);
      fid?.update(dt, t, G.nell.position, sea.value);
      skip?.update(dt, G.nell.position);
      flies?.update(t);
      spk?.update(dt);
      puffs?.(t);
      if (fry) {
        const M = new THREE.Matrix4();
        fry.all.forEach(([R, a, v, ph], i) => { const q = a + t * 0.35 * v; const w = 1 + Math.sin(t * 0.9 + ph) * 0.12; M.makeRotationY(-q + (v > 0.7 ? 0 : Math.PI)).setPosition(place.fryAt[0] + Math.cos(q) * R * w, sea.value + 0.012, place.fryAt[1] + Math.sin(q) * R * w * 0.7); fry.setMatrixAt(i, M); });
        fry.instanceMatrix.needsUpdate = true;
      }
      if (flats && !canoe.on) { // la vase molle avale les pas
        const p = G.nell.position;
        const soft = smooth(0.35, 0.75, shore.read(p.x, p.z, 3));
        place.soft = soft;
        place.sunk = (place.sunk ?? 0) + (soft - (place.sunk ?? 0)) * Math.min(1, dt * 2.2);
        place.pace = 2.3 - place.sunk * 1.45;
        place.run = place.sunk < 0.3;
      }
    },
  });
  return P;
}


// ------------------------------------------------------------ outils communs
const tools = (G, P) => ({
  above: (h, y = 1.35) => h.position.clone().add(V(0, h.want === 'sit' ? y - 0.35 : y * h.o.height, 0)),
  gone: (id) => { P.spots = P.spots.filter((s) => s.id !== id); },
  spot: (id, pos, label, run, o = {}) => P.spots.push({ id, pos, label, run, ...o }),
  look(id, pos, label, r = 2.6) { P.spots.push({ id, pos, label, r, run: async () => { G.nell.face(pos); G.nell.lookAt = pos; await G.wait(0.2); G.think(id); P.spots = P.spots.filter((s) => s.id !== id); await G.wait(0.5); G.nell.lookAt = null; } }); },
  once(id, pos, label, r = 3) { return G.ask(new Promise((x) => { P.spots.push({ id, pos, label, r, run: async () => { P.spots = P.spots.filter((s) => s.id !== id); x(); } }); })); },
  place(h, x, z, yaw, want = 'stand') { h.position.set(x, P.home(x, z), z); h.yaw = h.root.rotation.y = yaw; h.want = want; h.root.visible = true; },
  /** Parler dans la pirogue : Fara se retourne, puis reprend sa place. */
  async aboard(id, o = {}) { P.canoe.hold = true; P.fara.turnBack = Math.PI; await G.say(id, { stay: true, ...o }); P.fara.turnBack = 0; P.canoe.hold = false; G.yaw = P.canoe.yaw + Math.PI; },
  tide(to, rate) { P.seaTo = to; P.seaRate = rate; },
});
const card = async (G, title, text, sec = 6) => { G.ui.card(`<h2>${title}</h2><p>${text}</p>`, 'place'); await G.wait(sec); G.ui.card(''); };
const panel = async (G, run) => { G.cine(true); G.unlock(); const v = await G.ask(run(G.ui)); G.lock(); G.cine(false); return v; };
const start = (G, P, amb) => { G.withBag = true; G.dress(); G.audio.ambience(amb); Object.assign(G.actors, { Fara: P.fara, 'Zaïna': P.zaina, Tovo: P.tovo, Lanto: P.lanto, Nirina: P.nirina }); };
/** Un appui franc sur la touche d'action. */
const tap = (G) => { let held = G.act('use') || G.keys.has('Space'); return () => { const now = G.act('use') || G.keys.has('Space'); const hit = now && !held; held = now; return hit; }; };
const step = (line, c) => { const a = along(line, c.x, c.z); return a.i + a.u; };

// ------------------------------------------------------------ quatre heures : lire l'eau, puis descendre avec elle
async function readLeaf(G, P) {
  const { ui, audio, state } = G;
  G.cine(true);
  const m = new THREE.Mesh(new THREE.CircleGeometry(0.17, 7).rotateX(-Math.PI / 2).scale(1.7, 1, 0.75), new THREE.MeshStandardMaterial({ color: '#f0c04a', emissive: '#5a4210', side: THREE.DoubleSide }));
  m.renderOrder = 4;
  const halo = new THREE.Mesh(new THREE.RingGeometry(0.4, 0.45, 28).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#fff3d6', transparent: true, opacity: 0.6, depthWrite: false }));
  halo.renderOrder = 4;
  m.add(halo);
  P.root.add(m);
  P.leaves.visible = false; // une seule feuille à suivre
  let z = 25.2;
  P.canoe.place(-1.5, 28.4, Math.PI + 0.12);
  let t = 0;
  let done = null;
  const at = tap(G);
  const speed = () => Math.cos(Math.min(1, t / 21) * Math.PI) * 0.34; // elle monte, hésite, repart
  G.nell.face(V(0.4, 0, 26)); P.fara.face(V(0.4, 0, 26));
  G.shot(V(1.9, 1.85, 31.4), V(0.9, 0.62, 26.4), { to: V(1.7, 1.75, 31), lookTo: V(0.9, 0.62, 26.9), time: 20, fov: 34 });
  ui.caption('L’eau pousse vers le village');
  await G.until((dt) => {
    t += dt;
    const v = speed();
    z += v * dt;
    P.flow = P.flowTo = -v * 1.6;
    m.position.set(1 + Math.sin(t * 0.6) * 0.1, P.sea.value + 0.03, z);
    m.rotation.y = t * 0.25;
    const k = 1 - Math.abs(v) / 0.34;
    const zone = k > 0.8;
    ui.ring({ v: k * 1.02, lo: 0.8, hi: 1.02, state: zone ? 'go' : '', text: zone ? 'Elle hésite !' : v > 0 ? 'Elle monte encore' : 'Elle repart' });
    if (at()) {
      if (zone) done = 'sharp';
      else if (v > 0) { audio.fx('bad'); ui.caption('Pas encore : elle avance toujours'); } else done = 'late';
    }
    if (v < -0.26) done = 'late';
    return done;
  });
  ui.ring({ v: 1, state: 'done', text: done === 'sharp' ? 'L’étale' : 'Elle est partie' });
  audio.fx(done === 'sharp' ? 'good' : 'tick');
  state.flags.slack4 = done;
  P.flowTo = 0.35;
  await G.wait(1.3);
  ui.ring(null);
  m.removeFromParent();
  P.leaves.visible = true;
  G.cine(false);
}

export const ebb = {
  build: (G) => build(G, 'ebb'),
  async script(G, P) {
    const { ui, audio, state, nell } = G;
    const f = state.flags;
    const { canoe, birds } = P;
    const { above, once, look, aboard, gone, tide } = tools(G, P);
    start(G, P, 'mangrove');
    audio.crackle(0.25);
    P.flow = P.flowTo = -0.5;
    look('pole', V(POLE[0], 1.2, POLE[1]), 'Regarder le pieu', 2.6);
    look('netsT', V(-4.6, 2.3, 36.8), 'Regarder les filets', 2.4);
    look('houses', V(8.6, 2.6, 36), 'Regarder les maisons', 3.2);

    G.cine(true);
    G.shot(V(-0.5, 1.5, 2), V(1, 2, 30), { to: V(0.5, 2.4, 13), lookTo: V(0.6, 2, 34), time: 10, fov: 48 });
    ui.fade(0, 2.4);
    audio.music('wonder', [4, 16]);
    await card(G, 'Quelque part dans l’ouest', 'Un village dont Fara préfère taire le nom. Quatre heures du matin.', 7);
    G.cine(false);
    G.goal('Rejoindre la femme au bord de l’eau', 'Elle est devant toi, à côté d’un pieu sculpté.', above(P.fara, 2.1));
    await once('fara', above(P.fara), 'Dire bonjour, tout bas');
    await G.say('faraMeet');
    gone('pole');
    ui.toast('Lire la mer', `Appuie sur ${ui.key('use')} quand la feuille ne monte plus, et ne descend pas encore.`);
    await readLeaf(G, P);
    await G.say('tideRead', { stay: true });
    G.save();
    G.goal('Monter dans la pirogue', 'Elle est posée au bord de l’eau, juste devant.', V(-1.4, 1.7, 29.4));
    await once('boat', V(-1.3, 1, 30), 'Prendre la pagaie', 3.4);
    G.goal('');
    P.spots = [];
    G.cine(true);
    await G.fade(1, 0.6);
    canoe.place(0.3, 25.4, Math.PI - 0.1);
    canoe.start([[1, 22], [2.6, 14], [-1, 4], [-8, -7], [-6.5, -14], [1, -26], [5, -34], [-1, -43], [-10, -53], [-13.4, -59], [-10, -69], [-4, -84], [2, -94], [9, -105], [9.4, -113], [8.6, -119]]);
    P.flowTo = 0.9;
    let line = 0;
    G.until(() => { if (canoe.on) { line = step(MAIN, canoe); tide(0.62 - smooth(1.4, 7, line) * 2.25, 0.09); } return line > 7.2; }).catch(() => {});
    await G.fade(0, 0.8);
    G.cine(false);
    G.sky.blend('ebb', 75);

    // --- la pépinière
    ui.toast('Pagayer', `${ui.key('forward')} pour avancer, la souris ou ${ui.key('left')} ${ui.key('right')} pour tourner. Le courant t’aide. Espace : pagaie facile.`);
    G.goal('Descendre avec la mer', 'Suis le chenal. Le courant va dans ton sens, donne juste quelques coups de pagaie.', V(-7, 1.4, -8));
    await G.until(() => line > 2.35);
    G.goal('Planter la pagaie, près des racines', `Appuie sur ${ui.key('use')} : la pirogue s’arrête.`, null);
    await G.until(() => (canoe.brake > 0 || canoe.auto ? line > 2.55 : line > 3.05));
    canoe.hold = true;
    P.fryAt = [canoe.x + Math.cos(canoe.yaw) * -2.2 + Math.sin(canoe.yaw) * 0.6, canoe.z + Math.sin(canoe.yaw) * 2.2 + Math.cos(canoe.yaw) * 0.6];
    await G.wait(1);
    G.cine(true);
    const [fx, fz] = P.fryAt;
    G.shot(V(fx + (canoe.x - fx) * 0.9, P.sea.value + 1.9, fz + (canoe.z - fz) * 0.9 + 0.8), V(fx, P.sea.value, fz), { time: 6, fov: 40 });
    ui.caption('Des dizaines de petits dos, sous la surface');
    await G.wait(3.4);
    G.cine(false);
    await aboard('nursery');

    // --- le dortoir : glisser sans pagayer
    G.goal('Continuer avec le courant', 'Le chenal tourne à droite, puis à gauche.', V(5, 1.4, -33));
    await G.until(() => line > 3.72);
    await aboard('roostBefore');
    if (canoe.v < 2.2) canoe.v = 2.2;
    P.flowTo = 1.35;
    canoe.quiet = true;
    canoe.tilt = 0.1; // les oiseaux sont en haut
    G.goal('Glisser devant le dortoir, sans pagayer', `Ne touche plus à ${ui.key('forward')}. Tu peux encore tourner : c’est silencieux.`, null);
    let fear = 0;
    let zone = false;
    await G.until((dt) => {
      if (line > 4.15 && !zone) { zone = true; ui.caption('Elles dorment, juste au-dessus'); }
      if (zone) {
        fear = Math.min(1, Math.max(0, fear + dt * (canoe.noise > 0.35 ? canoe.noise * 0.4 : -0.12)));
        ui.ring({ v: fear, state: fear > 0.55 ? 'bad' : 'go', text: fear > 0.55 ? 'Elles lèvent la tête…' : fear > 0.15 ? 'Doucement' : 'Elles dorment' });
      }
      return fear >= 1 || line > 5.3;
    });
    ui.ring(null);
    canoe.quiet = false;
    canoe.tilt = undefined;
    f.birds = fear >= 1 ? 'fled' : 'calm';
    P.flowTo = 0.9;
    if (f.birds === 'fled') { birds.scare(); audio.fx('flock'); ui.caption('Tout le dortoir s’envole'); canoe.hold = true; G.cine(true); const e = [canoe.x, canoe.z]; G.shot(V(e[0] + 2, P.sea.value + 1.3, e[1] + 5), V(ROOST[0], 7, ROOST[1]), { lookTo: V(ROOST[0] - 9, 15, ROOST[1] - 4), time: 5, fov: 56 }); await G.wait(4.2); G.cine(false); }
    await aboard('roostAfter');
    G.save();

    // --- les piquets
    G.goal('Suivre le chenal jusqu’à la baie', 'Le chenal s’élargit. La mer est au bout.', V(9, 1, -110));
    await G.until(() => line > 5.95);
    await aboard('stakes');
    await G.until(() => line > 7.12 || canoe.done);
    canoe.hold = true;
    P.flowTo = 0;
    G.goal('');
    await aboard('aground');
    canoe.hold = true;
    G.cine(true);
    tide(LOW, 0.4);
    G.shot(V(canoe.x - 3.6, 1.6, canoe.z + 5.4), V(canoe.x, -1.6, canoe.z - 1), { to: V(canoe.x - 5, 5, canoe.z + 7), lookTo: V(canoe.x - 2, -2, canoe.z - 16), time: 7, fov: 52 });
    ui.caption('La mer se retire');
    await G.wait(4.4);
    await G.fade(1, 1.2);
    canoe.stop();
    return 'mud';
  },
};

// ------------------------------------------------------------ basse mer : marcher là où l'on pagayait
/** Le crochet : attendre que le crabe tire, et pas seulement qu'il tremble. */
async function hookCrab(G, P, i) {
  const { ui, audio, nell, state } = G;
  const [x, z] = HOLES[i];
  const y = P.home(x, z);
  G.cine(true);
  const d = V(nell.position.x - x, 0, nell.position.z - z).normalize();
  nell.position.set(x + d.x * 0.85, 0, z + d.z * 0.85);
  nell.position.y = P.home(nell.position.x, nell.position.z);
  nell.face(V(x, 0, z), true);
  nell.want = 'hook'; nell.hold('hook');
  P.zaina.lookAt = V(x, y, z);
  G.shot(V(x + d.z * 1.9 + d.x * 0.5, y + 1.15, z - d.x * 1.9 + d.z * 0.5), V(x + d.x * 0.3, y + 0.35, z + d.z * 0.3), { time: 9, fov: 42 });
  await G.wait(0.7);
  const win = G.opt.wide ? 1.8 : 1.2;
  for (;;) {
    const at = tap(G);
    const tug = 2.2 + Math.random() * 2.4;
    const shy = tug * (0.35 + Math.random() * 0.25);
    let t = 0;
    let res = null;
    await G.until((dt) => {
      t += dt;
      const pulling = t > tug && t < tug + win;
      const bump = Math.exp(-(((t - shy) / 0.35) ** 2));
      if (pulling && t - dt <= tug) audio.fx('tug');
      if (bump > 0.9 && !P.shy) { P.shy = true; audio.fx('snap'); } else if (bump < 0.5) P.shy = false;
      ui.ring({ v: pulling ? 1.06 : 0.1 + bump * 0.5 + Math.random() * 0.03, lo: 0.88, hi: 1.14, state: pulling ? 'go' : '', text: pulling ? 'Il tire !' : bump > 0.35 ? 'Il tremble…' : 'Attends' });
      nell.arms[0].arm.rotation.z += pulling ? (Math.random() - 0.5) * 0.2 : 0;
      if (at()) res = pulling ? 'ok' : 'early';
      else if (t > tug + win) res = 'late';
      return res;
    });
    if (res === 'ok') break;
    audio.fx('bad');
    ui.ring({ v: 0.1, state: 'bad', text: res === 'early' ? 'Trop tôt : il se vexe. On recommence.' : 'Il a lâché. Il va revenir.' });
    await G.wait(1.3);
  }
  ui.ring(null);
  audio.fx('splash');
  const c = P.crabs[i];
  c.visible = true;
  c.scale.setScalar(CRABS[i].cm / 58);
  c.position.set(x, y + 0.16, z);
  await G.wait(1);
  const miss = await panel(G, (u) => measureCrab(u, CRABS[i], i, CRABS.length));
  state.flags.crabMiss = (state.flags.crabMiss ?? 0) + miss;
  let t = 0;
  if (!CRABS[i].keep) await G.until((dt) => { t += dt; c.position.y = y + 0.16 - t * 0.3; return t > 0.9; });
  c.visible = false;
  nell.want = 'stand'; nell.hold(null);
  P.zaina.lookAt = null;
  G.cine(false);
}

export const mud = {
  build: (G) => build(G, 'mud'),
  async script(G, P) {
    const { ui, audio, state, nell } = G;
    const f = state.flags;
    const { canoe } = P;
    const { above, once, look, spot, gone, place, tide } = tools(G, P);
    start(G, P, 'mud');
    f.crabMiss = 0;
    place(P.nirina, 5, -151.4, 0, 'stand');
    P.zaina.want = 'hook'; P.zaina.hold('hook');
    P.lanto.want = 'read'; P.lanto.hold('book');
    look('fiddlers', V(-3, -1.3, -127.5), 'Regarder les petits crabes', 3.4);
    look('wreck', V(-2.4, -1.1, -138.6), 'Regarder la vieille coque', 3.2);
    look('roots', V(-1, 0.3, -113.5), 'Regarder les racines', 5.5);

    G.cine(true);
    G.shot(V(-3, 0.6, -118), V(3, -0.9, -134), { to: V(-6, 6.5, -112), lookTo: V(4, -2, -140), time: 10, fov: 54 });
    ui.fade(0, 1.8);
    audio.music('bright', [6, 20]);
    await card(G, 'Le fond de la mer', 'Pour cinq heures, à peu près', 6.4);
    G.cine(false);
    await G.say('mudRule', { stay: true });
    G.goal('Rejoindre Zaïna, par la vase claire', 'Marche sur la vase claire et ridée. La vase sombre et lisse avale les pieds.', above(P.zaina, 2.1));

    // la vase et la sandale
    let deep = 0;
    let told = false;
    G.until((dt) => {
      if (G.busy) return false;
      if ((P.sunk ?? 0) > 0.6 && nell.speed > 0.2) deep += dt;
      if (deep > 0.7 && !f.sandal) { f.sandal = true; audio.fx('mud'); G.think('sandal'); } else if (deep > 5 && !told) { told = true; G.think('sink'); return true; }
      return false;
    }).catch(() => {});

    await once('zaina', above(P.zaina), 'Parler à Zaïna', 3.2);
    P.zaina.want = 'stand'; P.zaina.hold(null);
    await G.say('zaina');
    P.zaina.want = 'stand';
    ui.toast('Le crochet', `Mets-toi devant un trou. Quand le crabe tire pour de bon, appuie sur ${ui.key('use')}.`);
    let n = 0;
    const left = [0, 1, 2, 3];
    const near = () => { const o = left.map((i) => HOLES[i]).sort((a, b) => Math.hypot(a[0] - nell.position.x, a[1] - nell.position.z) - Math.hypot(b[0] - nell.position.x, b[1] - nell.position.z))[0]; return o ? V(o[0], P.home(...o) + 0.9, o[1]) : null; };
    const text = () => `Prendre les crabes au crochet (${n} sur 4)`;
    G.goal(text(), 'Les trous sont tout autour de Zaïna. Attends que le crabe tire : trembler, ce n’est pas tirer.', near);
    await G.ask(new Promise((done) => {
      HOLES.forEach(([x, z], i) => spot(`hole${i}`, V(x, P.home(x, z) + 0.25, z), 'Glisser le crochet dans le trou', async () => {
        gone(`hole${i}`);
        await hookCrab(G, P, n); // l'ordre des crabes ne dépend pas du trou choisi
        left.splice(left.indexOf(i), 1);
        n++;
        if (G.goal_) { G.goal_.text = text(); ui.goal(text()); }
        if (n >= 4) done();
      }, { r: 2 }));
    }));
    await G.say('crabsDone');
    G.save();

    // les autres, tant que c'est sec
    const folk = [['tovo', P.tovo, 'Parler au pêcheur'], ['lanto', P.lanto, 'Parler à l’homme aux bottes'], ['nirina', P.nirina, 'Parler à la petite']];
    const todo = new Set(folk.map(([k]) => k));
    const ask = () => `Écouter les autres (${3 - todo.size} sur 3)`;
    const next = () => { const [, h] = folk.filter(([k]) => todo.has(k)).sort((a, b) => a[1].position.distanceTo(nell.position) - b[1].position.distanceTo(nell.position))[0] ?? []; return h ? above(h, 2.1) : null; };
    G.goal(ask(), 'Tovo a une caisse à glace. Lanto porte des bottes jaunes, tout à droite. Nirina aligne des sandales, au fond.', next);
    await G.ask(new Promise((done) => {
      for (const [k, h, label] of folk) spot(k, above(h), label, async () => {
        gone(k);
        h.hold(null); h.want = 'stand';
        await G.say(k);
        todo.delete(k);
        G.goal_.text = ask(); ui.goal(ask());
        if (!todo.size) done();
      }, { r: 3 });
    }));
    G.save();

    // --- elle revient, et pas par devant
    G.goal('');
    await G.wait(1.2);
    G.cine(true);
    await G.fade(1, 0.5);
    const p = nell.position;
    place(P.fara, p.x + 1.5, p.z + 1, 0); P.fara.face(p, true);
    await G.fade(0, 0.6);
    G.cine(false);
    audio.crackle(0.5);
    await G.say('turning', { stay: true });
    tide(-1.35, 0.021);
    P.flowTo = -0.6;
    audio.music('grave', [3, 14]);
    ui.caption('L’eau arrive derrière vous');
    G.goal('Revenir à la pirogue', 'Elle est restée au bord du chenal, à l’entrée des arbres. Suis les rides claires.', V(8.6, 0.2, -119));
    G.walk(P.fara, [[4, -127], [6.4, -121.6]], { speed: 2.4 }).then(() => { P.fara.face(P.nell_ ?? nell.position); }).catch(() => {});
    P.fara.solid = false;
    let safe = false;
    await Promise.race([
      once('back', V(8.4, -1, -119.4), 'Remonter dans la pirogue', 5.4),
      // rattrapé par l'eau : Fara n'attend pas qu'on nage
      G.until(() => safe || P.sea.value - P.ground(nell.position.x, nell.position.z) > 0.72).then(() => { if (safe) return; gone('back'); audio.fx('water'); ui.caption('Fara te tire par la main jusqu’à la pirogue'); }),
    ]);
    safe = true;
    G.goal('');
    if (!f.sandal) { f.sandal = true; audio.fx('mud'); await G.think('sandal'); }
    G.cine(true);
    await G.fade(1, 0.7);
    canoe.place(8.6, -116.5, 0.1);
    canoe.start([]);
    canoe.hold = true;
    P.sea.value = -1.2; tide(0, 0.05);
    G.shot(V(6, 1.6, -124), V(8.6, 0, -115), { to: V(4, 5, -128), lookTo: V(8, 0.4, -106), time: 9, fov: 50 });
    await G.fade(0, 0.8);
    ui.caption('Derrière la pirogue, le fond de la mer n’existe plus');
    G.think('Il y a une heure, j’étais debout là-dessous. J’y ai laissé des amis, un crochet, et une opinion.');
    await G.wait(6);
    await G.fade(1, 1.4);
    canoe.stop();
    return 'flood';
  },
};

// ------------------------------------------------------------ la nuit : remonter avec le flot, et suivre les feuilles
export const flood = {
  build: (G) => build(G, 'flood'),
  async script(G, P) {
    const { ui, audio, state, nell } = G;
    const f = state.flags;
    const { canoe } = P;
    const { above, once, aboard, tide } = tools(G, P);
    start(G, P, 'tidenight');
    audio.crackle(0.35);
    G.sky.lift = 0.72;
    P.leaves.glow(0.42);
    G.cine(true);
    G.shot(V(-2, 2.4, 20), V(2, 1.8, 33), { to: V(0.4, 2.2, 23), lookTo: V(3, 2, 34), time: 9, fov: 48 });
    ui.fade(0, 2);
    audio.music('wonder', [5, 18]);
    await card(G, 'Le soir même', 'La mer remonte. Fara a quelque chose pour toi.', 6);
    G.cine(false);
    G.goal('Retrouver Fara au bord de l’eau', 'Elle est près du pieu sculpté.', above(P.fara, 2.1));
    await once('fara', above(P.fara), 'Parler à Fara');
    await G.say('page4');
    f.hour4 = clock(await panel(G, (u) => tideClock(u)));
    await G.say('hourOk', { stay: true });
    G.save();
    G.cine(true);
    await G.fade(1, 0.9);
    ui.card(`<h2>${f.hour4}</h2>`);
    await G.wait(2);
    ui.card('');
    canoe.place(4.4, -31.5, 2.0);
    canoe.start([[9, -34], [17, -38], [24, -40.6], [32, -35.6], [40, -30.2], [49, -34.4], [58, -37.8], [66, -31], [72.4, -24], [75.6, -16.5], [77.4, -11.6]]);
    P.flow = P.flowTo = -0.85;
    let line = 0;
    G.until(() => { line = step(OLD, canoe); tide(levelAt(19.33) + smooth(0.25, 4.4, line) * (HIGH - levelAt(19.33)), 0.07); return P.docked; }).catch(() => {});
    await G.fade(0, 1);
    G.cine(false);
    await aboard('oldMouth');
    const hint = 'À chaque fourche, arrête-toi et regarde : les feuilles filent vers le chenal ouvert, et tournent en rond dans l’impasse.';
    G.goal('Suivre les feuilles jusqu’à la station', hint, () => (P.lost > 1 && !P.docked ? V(...[[24, 1, -41], [40, 1, -30], [58, 1, -38], [72, 1, -24], [78, 1.6, -9]][Math.min(4, Math.floor(line + 0.3))]) : null));
    let stuck = null;
    P.lost = 0;
    await G.until(() => {
      if (line > 1.5 && !P.lit) return true;
      const c = DEAD.map((d) => along(d, canoe.x, canoe.z)).findIndex((a) => a.i + a.u > 0.5 && a.d < 4);
      const lost = c >= 0 && along(OLD, canoe.x, canoe.z).d > 6.5;
      if (lost && stuck !== c) { stuck = c; P.lost++; G.think(P.lost % 2 ? 'dead0' : 'dead1'); G.hinted = 12; ui.goal(G.goal_.text, 'C’est une impasse. Fais demi-tour, puis suis les feuilles.'); }
      if (!lost && along(OLD, canoe.x, canoe.z).d < 3) stuck = null;
      return false;
    });
    P.lit = true;
    P.glowTo = 1;
    ui.caption('Chaque coup de pagaie allume l’eau');
    await G.wait(2.2);
    await aboard('glow');
    await G.until(() => {
      const c = DEAD.map((d) => along(d, canoe.x, canoe.z)).findIndex((a) => a.i + a.u > 0.5 && a.d < 4);
      const lost = c >= 0 && along(OLD, canoe.x, canoe.z).d > 6.5;
      if (lost && stuck !== c) { stuck = c; P.lost++; G.think(P.lost % 2 ? 'dead0' : 'dead1'); G.hinted = 12; ui.goal(G.goal_.text, 'C’est une impasse. Fais demi-tour, puis suis les feuilles.'); }
      if (!lost && along(OLD, canoe.x, canoe.z).d < 3) stuck = null;
      return line > 4.72;
    });

    // --- la quatrième station
    P.docked = true;
    canoe.hold = true;
    tide(HIGH, 0.12);
    G.goal('');
    G.cine(true);
    G.shot(V(canoe.x - 3.4, 2.2, canoe.z - 4.6), V(STATION[0], 2.7, STATION[1]), { to: V(76, 2.5, -11.6), lookTo: V(STATION[0], 2.9, STATION[1]), time: 7, fov: 44 });
    audio.music('wonder', [3, 40]);
    await G.wait(4.6);
    audio.fx('crackle');
    G.cine(false);
    P.voiceShot = [V(76.4, 2.4, -10.6), V(STATION[0], 2.95, STATION[1]), { to: V(77, 2.5, -9.9), time: 12, fov: 34 }];
    canoe.hold = true;
    P.fara.turnBack = Math.PI;
    await G.say('station4', { stay: true });
    P.fara.turnBack = 0;
    P.voiceShot = null;
    G.save();

    // --- enregistrer un arrêt
    audio.music(null);
    P.flowTo = -0.3;
    const mic = { id: 'slack', name: 'L’étale', pos: V(canoe.x, 0, canoe.z), take: new Take({ near: 8, far: 20, wide: G.opt.wide }), sounding: false, loud: true, len: 6.5 };
    P.mics = [mic];
    canoe.keysHud = () => [['record', G.recording ? 'ranger l’enregistreur' : 'enregistreur'], ['hint', 'indice']];
    G.goal('Enregistrer l’étale', `Sors l’enregistreur avec ${ui.key('record')}, puis ne bouge plus, pas même la tête. Attends que tout se taise.`);
    ui.toast('Un arrêt, pas un bruit', `${ui.key('record')} : enregistreur. Les crevettes claquent, puis l’eau s’arrête. C’est ça qu’on garde.`);
    let c = 0;
    await G.until((dt) => {
      const was = c;
      c = (c + dt) % 15;
      const v = c < 5 ? 1 : c < 7 ? 1 - (c - 5) / 2 : c < 14 ? 0 : c - 14;
      audio.crackle(v);
      mic.sounding = c > 7 && c < 13.8;
      P.flowTo = mic.sounding ? 0 : -0.3;
      P.glowTo = mic.sounding ? 0.35 : 1;
      if (was < 1 && c >= 1) ui.caption('Des milliers de crevettes claquent');
      if (was < 7 && c >= 7) ui.caption('Plus rien. L’eau ne va nulle part');
      if (state.sounds.slack !== undefined) return true;
      return false;
    });
    P.mics = null;
    G.goal('');
    nell.want = 'paddle';
    P.glowTo = 1;
    audio.crackle(0.6);
    await G.wait(0.8);
    P.fara.turnBack = Math.PI;
    await G.say('slackDone', { stay: true });
    audio.fx('buzz');
    ui.caption('Le téléphone vibre');
    await G.wait(0.8);
    await G.say('coords', { phone: true, stay: true });
    P.fara.turnBack = 0;
    G.save();
    G.cine(true);
    P.flowTo = 0.8;
    G.shot(V(73, 1.5, -18), V(78, 1.4, -8), { to: V(70, 5.4, -25), lookTo: V(79, 1.6, -6), time: 9, fov: 48 });
    audio.music('wonder', [1, 30]);
    G.think({ exact: 'Un point sur une carte, au mètre près. Ça m’a pris une seconde.', vague: '« Quelque part. » C’est la réponse la plus honnête que j’aie, et elle ne répare rien.', asked: 'Le quartier, pas la porte. Je vais garder cette phrase pour les autres stations.' }[f.place4]);
    await G.wait(6.6);
    await G.fade(1, 1.6);
    canoe.stop();
    return 'palaver';
  },
};

// ------------------------------------------------------------ sous le tamarinier : trois tours de parole, quatre personnes
export const palaver = {
  build: (G) => build(G, 'palaver'),
  async script(G, P) {
    const { ui, audio, state, nell } = G;
    const f = state.flags;
    const { above, once, look, place, tide } = tools(G, P);
    start(G, P, 'tree');
    for (const k of SEATED) delete f[`h_${k}`];
    const seat = (h, k) => { const [x, z] = SEATS[k]; place(h, x, z, Math.atan2(CIRCLE[0] - x, CIRCLE[1] - z), 'sit'); h.solid = false; };
    for (const k of ['fara', ...SEATED]) seat(P[k], k);
    P.flow = P.flowTo = -0.35;
    look('tamarind', V(TREE[0], 2.6, TREE[1] - 1), 'Regarder le tamarinier', 3.4);
    look('model', V(-1.9, 2.4, 34.2), 'Regarder le dessin du projet', 2.8);
    look('houses', V(8.6, 2.6, 36), 'Regarder les maisons', 3.2);

    G.cine(true);
    G.shot(V(-3, 1.9, 24.5), V(-9, 2.6, 35), { to: V(-6, 3.2, 27.4), lookTo: V(-8.4, 2.2, 35), time: 9, fov: 50 });
    ui.fade(0, 2);
    audio.fx('conch');
    audio.music('calm', [5, 18]);
    await card(G, 'Sous le tamarinier', 'Le lendemain, à la marée du soir', 6.4);
    G.cine(false);
    G.goal('Prendre place dans le cercle', 'Il reste un tabouret, du côté de l’eau.', V(SEATS.nell[0], 3, SEATS.nell[1]));
    await once('sit', V(SEATS.nell[0], 2, SEATS.nell[1]), 'S’asseoir avec les autres', 2.6);
    G.goal('');
    P.spots = [];
    G.cine(true);
    await G.fade(1, 0.5);
    seat(nell, 'nell');
    nell.scripted = true;
    await G.fade(0, 0.6);
    G.cine(false);

    let turns = 0;
    const root = async (sec) => {
      ui.hush();
      G.shot(V(-6.2, 2.5, 32.4), V(-9.9, 0.55, 30.1), { to: V(-6.6, 2.35, 32.2), time: 5, fov: 44 });
      await G.wait(sec);
    };
    await G.say('palaver', {
      stay: true,
      async on(id) {
        if (SEATED.includes(id)) { nell.hold(null); SEATED.forEach((k) => P[k].hold(k === id ? 'shell' : null)); nell.face(P[id].position); for (const k of ['fara', ...SEATED]) P[k].lookAt = k === id ? nell.head() : P[id].head(); turns++; return; }
        if (id === 'shell') { SEATED.forEach((k) => P[k].hold(null)); nell.hold('shell'); if (turns) { tide(0.42 + turns * 0.17, 0.12); audio.fx('water'); ui.caption('L’eau gagne une main de sable'); await root(2.6); } }
        if (id === 'water') { SEATED.forEach((k) => P[k].hold(null)); tide(0.98, 0.14); audio.fx('water'); ui.caption('L’eau touche la racine'); await root(3.4); }
        if (['ask', 'a', 'b', 'c'].includes(id)) nell.face(P.fara.position);
      },
    });
    for (const k of ['fara', ...SEATED]) P[k].lookAt = null;
    G.save();
    if (f.channel === 'study') { await panel(G, (u) => drawChannel(u)); await G.say('drawn', { stay: true }); }
    G.cine(true);
    audio.music(f.channel === 'study' ? 'wonder' : 'grave', [2, 12]);
    G.shot(V(-3.4, 2.6, 29), V(-7.4, 1.8, 35), { to: V(0, 7.4, 21), lookTo: V(-7, 1.6, 35), time: 12, fov: 50 });
    if (f.channel === 'open') G.walk(P.zaina, [[-12, 39.6], [-20, 38]], { speed: 0.9 }).catch(() => {});
    if (f.channel === 'block') { P.tovo.want = 'stand'; G.walk(P.tovo, [[-3, 39], [3, 40], [8, 43]], { speed: 1.2 }).catch(() => {}); }
    P[f.channel === 'open' ? 'zaina' : 'fara'].want = f.channel === 'open' ? 'stand' : 'sit';
    G.think({ open: 'Lundi. Le mot est resté sous l’arbre, avec nous. Il prenait beaucoup de place.', block: 'Tout le monde s’est levé sans faire de bruit. J’avais raison, je crois. Personne n’est venu me le dire.', study: 'Le dessin est plein de doigts sales. C’est comme ça qu’on voit que tout le monde y a touché.' }[f.channel]);
    await G.wait(7);
    await G.fade(1, 1.8);
    nell.scripted = false;
    return 'spring';
  },
};
const SEATED = ['tovo', 'zaina', 'lanto', 'nirina'];

// ------------------------------------------------------------ vingt-neuf jours plus tard : la plus basse mer de l'année
async function pullBox(G, P, crew) {
  const { ui, audio, state, nell } = G;
  const need = { 5: 4, 3: 6, 2: 7 }[crew.length + 1];
  const B = V(BOX[0], P.box.position.y, BOX[1]);
  const dir = V(0.72, 0, 0.7).normalize();
  const men = [nell, ...crew];
  men.forEach((h, i) => { const q = 1.9 + i * 0.95; const x = B.x + dir.x * q + dir.z * (i % 2 ? 0.2 : -0.2); const z = B.z + dir.z * q - dir.x * (i % 2 ? 0.2 : -0.2); h.position.set(x, P.home(x, z), z); h.yaw = h.root.rotation.y = Math.atan2(-dir.x, -dir.z); h.want = 'pull'; h.solid = false; });
  const rope = new Kit().cyl(0.018, 0.018, 1, '#d8c08a', 0, -0.5, 0, { seg: 5 }).build();
  P.root.add(rope);
  const y0 = P.box.position.y;
  let lift = 0;
  let up = 0;
  const tie = () => { const a = P.box.position.clone().add(V(0, 0.6, 0)); const b = men.at(-1).position.clone().add(V(0, 0.95, 0)); rope.position.lerpVectors(a, b, 0.5); rope.scale.y = a.distanceTo(b); rope.quaternion.setFromUnitVectors(V(0, 1, 0), b.sub(a).normalize()); };
  const over = (dx, dz, h) => V(B.x + dx, Math.max(B.y + h, P.home(B.x + dx, B.z + dz) + 1.1), B.z + dz); // jamais sous la vase
  G.shot(over(-1.6, 5, 1.7), B.clone().add(V(1.1, 0.5, 0.6)), { to: over(-0.8, 5.5, 1.8), time: 26, fov: 48 });
  ui.toast('Tirer ensemble', `Appuie sur ${ui.key('use')} quand l’anneau se referme.`);
  const wet = P.home(BOX[0], BOX[1]) + 0.42; // au-dessus, la boîte est noyée
  P.seaTo = wet + 0.25;
  P.seaRate = (wet + 0.12 - P.sea.value) / 26;
  P.flowTo = -0.8;
  await G.wait(1.2);
  const win = G.opt.wide ? 0.46 : 0.3;
  let hits = 0;
  let late = false;
  for (let n = 0; n < 30 && hits < need; n++) {
    let t = 0;
    let hit = null;
    const at = tap(G);
    await G.until((dt) => {
      t += dt;
      if (at() && hit === null) { hit = Math.abs(t - 1.5) < win; if (hit) { hits++; audio.fx('thud'); audio.fx('mud'); up = hits / need; } }
      const effort = t > 1.35 && t < 1.85;
      for (const h of men) h.spine.position.z = effort ? -0.12 : 0;
      if (effort && t - dt <= 1.35) audio.fx('cloth');
      lift += (up - lift) * Math.min(1, dt * 4);
      P.box.position.set(BOX[0] + dir.x * lift * 0.7, y0 + lift * 0.52, BOX[1] + dir.z * lift * 0.7);
      P.box.rotation.x = 0.15 + Math.sin(t * 9) * 0.03 * (effort ? 1 : 0);
      tie();
      if (P.sea.value > wet && !late) { late = true; ui.caption('L’eau entre dans la boîte'); audio.fx('water'); }
      ui.pull(hit !== null || t > 1.9 ? (hit ? 1 : 2.4) : Math.max(1, 1 + (1.5 - t) * 1.2), hit ? 'Ensemble !' : hit === false ? 'Pas tous ensemble. Encore.' : 'Au signal', hit);
      return t >= 2.1;
    });
  }
  ui.pull(null);
  state.flags.frag4 = late ? 'half' : 'whole';
  audio.fx('good');
  P.seaTo = P.sea.value;
  ui.caption(late ? 'La boîte sort, pleine d’eau' : 'La boîte sort, à moitié sèche');
  await G.wait(2);
  rope.removeFromParent();
  men.forEach((h) => { h.want = 'stand'; h.spine.position.z = 0; });
}

export const spring = {
  build: (G) => build(G, 'spring'),
  async script(G, P) {
    const { ui, audio, state, nell } = G;
    const f = state.flags;
    f.channel ??= 'study';
    const { above, once, look, place, tide } = tools(G, P);
    start(G, P, 'mud');
    audio.music(f.channel === 'study' ? 'bright' : 'grave', [16, 34]);
    if (f.channel === 'open') { look('tours', V(5.2, 3, 33.6), 'Lire la pancarte', 3.6); place(P.fara, 1.6, 33.4, 0.2); } else place(P.fara, 1.4, 33, 0.1);
    if (f.channel === 'block') look('sale', V(3.6, 2, 34.4), 'Lire la petite pancarte', 3);
    if (f.channel === 'study') { look('perches', V(6.4, 0.4, 7), 'Regarder les perches', 5); look('quiet4', V(-3.8, 0.6, -45.4), 'Lire la pancarte', 5.4); }
    look('bed4', V(-3, -1, 0), 'Regarder les racines, d’en bas', 4.6);

    G.cine(true);
    if (f.channel === 'open') { G.shot(V(-2.4, 2.6, 30.5), V(3, -0.4, 19), { to: V(-2.6, 2.9, 31.4), lookTo: V(5, 2, 32), time: 9, fov: 54 }); } else if (f.channel === 'block') G.shot(V(1, 2.2, 29.6), V(4, 1.5, 35), { to: V(-1.4, 2.8, 27), lookTo: V(3.4, 1.5, 35), time: 9, fov: 50 }); else G.shot(V(1.2, 0.6, 20), V(3.4, 0.2, 6), { to: V(1.4, 1.9, 24), lookTo: V(2, -0.2, 4), time: 9, fov: 50 });
    ui.fade(0, 2);
    await card(G, 'Vingt-neuf jours plus tard', 'La plus basse mer de l’année', 6.4);
    G.cine(false);
    G.goal('Retrouver Fara', 'Elle t’attend en haut du chenal, face à l’eau qui n’y est plus.', above(P.fara, 2.1));
    await once('fara', above(P.fara), 'Parler à Fara');
    await G.say('spring');
    G.save();

    // --- marcher au fond du chenal
    P.fara.solid = false;
    const way = [[0.4, 29], [1, 24], [2.4, 14], [-1, 3], [-7.6, -8], [-6, -16], [0.6, -26], [4.8, -34], [-1.4, -43], [-7.4, -50.6]];
    G.goal('Suivre Fara au fond du chenal', 'Elle marche devant toi, et elle t’attend. Tu peux courir.', () => above(P.fara, 2.1));
    (async () => { for (const q of way) { await G.until(() => nell.position.distanceTo(P.fara.position) < 7.5 || nell.position.z < q[1] - 1); await G.walk(P.fara, [q], { speed: 2.3, stop: 0.4 }); } P.fara.face(nell.position); })().catch(() => {});
    const crew = f.channel === 'study' ? [P.zaina, P.tovo, P.lanto, P.nirina] : f.repaired4 ? [P[f.channel === 'open' ? 'zaina' : 'tovo'], P.fara] : [P.nirina];
    [[-9.4, -54.6, 2.6], [-10.6, -52.8, 2.9], [-8.2, -56, 2], [-12.4, -52.9, 3]].forEach(([x, z, yaw], i) => { const h = crew.filter((q) => q !== P.fara)[i]; if (h) place(h, x, z, yaw); });
    if (crew.includes(P.nirina) && f.channel === 'study') P.lanto.wear({ shoes: '#6d5a45' });
    await G.until(() => Math.hypot(nell.position.x - BOX[0], nell.position.z - BOX[1]) < 9);
    G.goal('Dégager la boîte de Dera', 'Elle est prise dans la vase, sous le mât couché.', V(BOX[0], P.box.position.y + 1.3, BOX[1]));
    await once('box', P.box.position.clone().add(V(0, 0.5, 0)), 'Attacher la corde', 3);
    G.goal('');
    P.spots = [];
    G.cine(true);
    await G.fade(1, 0.5);
    if (!crew.includes(P.fara)) place(P.fara, -4.6, -50.4, -2.4);
    nell.position.set(-9.8, 0, -53.4); nell.position.y = P.home(-9.8, -53.4); nell.face(crew[0].position, true);
    await G.fade(0, 0.5);
    G.cine(false);
    P.sea.value = Math.max(P.sea.value, P.home(...BOX) - 0.12);
    await G.say('crew', { stay: true });
    G.cine(true);
    await pullBox(G, P, crew);
    G.save();

    // --- ce que la boîte disait
    await G.fade(1, 0.7);
    const rest = crew.filter((h) => h !== P.fara);
    rest.forEach((h, i) => place(h, -8 + i * 0.95, -54.6 + (i % 2) * 0.7, -1.4));
    P.box.position.set(-10.6, P.home(-10.6, -54.2) + 0.32, -54.2);
    P.box.rotation.set(0, 0.6, 0);
    place(P.fara, -9.7, -52.9, -2.4); nell.position.set(-11.5, P.home(-11.5, -52.9), -52.9); nell.face(P.fara.position, true);
    P.voiceShot = [V(-12.9, P.box.position.y + 1.25, -56), P.box.position.clone().add(V(0, 0.35, 0)), { to: V(-12.6, P.box.position.y + 1.1, -55.7), time: 10, fov: 40 }];
    await G.fade(0, 0.8);
    G.cine(false);
    audio.fx('radio');
    audio.music(null);
    await G.say('tape4', { stay: true });
    P.voiceShot = null;
    G.save();
    await G.say('bye4', { stay: true });

    // --- de l'autre côté de l'eau
    const shut = closed4(state);
    G.cine(true);
    nell.scripted = true;
    const D = P.dera.position;
    nell.face(D); P.fara.face(D);
    audio.music('wonder', [0.5, 30]);
    P.dera.face(nell.position, true);
    P.dera.want = 'stand';
    G.shot(V(-12.6, P.home(-11.5, -52.9) + 2.1, -50.2), V(-6, -0.2, -68), { to: V(-11.8, P.home(-11.5, -52.9) + 2, -51), lookTo: V(-4, 0.4, -72), time: 5, fov: 42 });
    await G.wait(4);
    ui.caption('Quelqu’un, de l’autre côté de l’eau');
    G.shot(V(-6.4, 1.1, -69), D.clone().add(V(0, 1.15, 0)), { to: V(-5.4, 1.2, -70.4), time: 8, fov: 34 });
    await G.wait(1.6);
    if (shut) { G.walk(P.dera, [[2, -82], [8, -90]], { speed: 0.9 }).catch(() => {}); G.think('Il m’a regardé, longtemps. Puis il a tourné le dos. Je n’ai pas crié son nom. Je crois que je n’en avais pas le droit.'); } else { P.dera.want = 'wave'; G.think('Il a levé la main. Pas « viens ». Pas « adieu ». Quelque chose comme : « Continue, tu poses les bonnes questions. »'); }
    await G.wait(7);
    await G.fade(1, 1.2);

    // --- le soir, au village
    G.sky.set('after');
    audio.ambience('mangrove');
    P.sea.value = 0.2; tide(0.66, 0.02);
    P.dera.root.visible = false;
    nell.position.set(-0.6, P.home(-0.6, 34.4), 34.4); nell.yaw = nell.root.rotation.y = Math.PI;
    place(P.fara, 1.3, 35.4, Math.PI - 0.5);
    [P.nirina, ...(shut ? [] : [P.tovo, P.zaina])].forEach((h, i) => place(h, 2.6 + i * 1.1, 36 + (i % 2) * 0.6, Math.PI - 0.6, 'wave'));
    G.shot(V(-3, 2, 29.4), V(0.4, 2.2, 35.4), { to: V(-1.6, 2.2, 28.6), time: 10, fov: 46 });
    await G.fade(0, 1.4);
    await G.wait(1.6);
    ui.caption('Le téléphone vibre');
    audio.fx('buzz');
    await G.wait(0.8);
    G.cine(false);
    await G.say('ripple4', { phone: true, stay: true });
    G.save();
    G.cine(true);
    nell.want = 'stand';
    G.shot(V(1.6, 3.1, 40), V(0, 1.5, 27), { to: V(1.2, 7.6, 46.5), lookTo: V(0.6, 0.6, 14), time: 15, fov: 48 });
    await G.wait(4.5);
    audio.fx('title');
    ui.card(`${waveMark()}<h1>À suivre</h1><h2>Chapitre 5, Menabe : les géants n’ont pas besoin de parler</h2>`);
    await G.wait(7);
    nell.scripted = false;
    state.scene = 'end4';
    G.save();
    ui.recap(state.decisions, 'L’eau remonte.');
    G.unlock();
    await G.wait(1);
    const i = await G.ask(ui.choose([{ text: 'Partir pour le Menabe (chapitre 5)' }, { text: 'Relire mon carnet' }, { text: 'Revenir au menu' }]));
    if (i === 0) { await G.fade(1, 1.4); return 'dust'; }
    if (i === 1) { ui.card(''); await G.ask(ui.notebook(state, 'choix')); }
    await G.fade(1, 1.4);
    return null;
  },
};
