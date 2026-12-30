// La mangrove : un seul décor, et l'eau qui décide de ce qu'on peut en faire.
import * as THREE from 'three';
import { Kit, MAT, instances, leafCluster, relief, rng, smooth, wind } from '../world/kit.js';
import { LOOKS, palms, sign, statue } from '../world/coast.js';
import { smoke } from '../world/city.js';
import { Human } from '../world/human.js';
import { stiltHouse } from '../world/vanilla.js';
import { Canoe, DEAD, Egrets, HIGH, LOW, MAIN, OLD, Shore, along, fallenMast, fiddlers, fireflies, fishEagle, floaters, groundMesh, laka, mangroves, mudCrab, nets, pencils, plant, relay, skippers, sparks, sunkBox, tidePole, tideWater } from '../world/mangrove.js';
import { CRABS, closed4, levelAt } from '../content/chapitre4.js';
import { drawChannel, measureCrab, tideClock } from '../gestes.js';
import { Take } from '../core/recorder.js';
import { waveMark } from '../ui.js';
import { V } from '../game.js';

const POLE = [2.5, 29.4];
const TREE = [-10.5, 35];
const STATION = [79, -5.6];
const MAST = [-12.6, -57.4];
const BOX = [-11.3, -55];
const ROOST = [-9.5, -62];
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
  const hi = new THREE.Color('#5c8246');
  const c = new THREE.Color();
  const put = (x, y, z, k) => { P.push(x, y, z); c.lerpColors(lo, hi, k).toArray(C, C.length); };
  let top = h;
  for (let i = 0; i < line.length - 1; i++) {
    const [a, b] = [line[i], line[i + 1]];
    const n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 1.9);
    for (let j = 0; j < n; j++) {
      const [x0, z0, x1, z1] = [a[0] + ((b[0] - a[0]) * j) / n, a[1] + ((b[1] - a[1]) * j) / n, a[0] + ((b[0] - a[0]) * (j + 1)) / n, a[1] + ((b[1] - a[1]) * (j + 1)) / n];
      const t2 = h * r.range(0.8, 1.15);
      put(x0, -4, z0, 0); put(x1, -4, z1, 0); put(x1, t2, z1, 0.9);
      put(x0, -4, z0, 0); put(x1, t2, z1, 0.9); put(x0, top, z0, 0.75);
      top = t2;
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(new Float32Array(P.length).map((_, i) => (i % 3 === 1 ? 1 : 0)), 3));
  root.add(new THREE.Mesh(g, new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide })));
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
  const list = plant(shore, r, (x, z, edge) => !reach(z, x) || (after === 'open' && edge < 3 && z > -80 && z < 4 && r() < 0.5));
  mangroves(root, list, r);
  if (!night) {
    const air = [];
    for (const t of list) if (!t.far && air.length < 190 && r() < 0.6) { const a = r() * 6; const [x, z] = [t.p[0] + Math.cos(a) * 1.7, t.p[2] + Math.sin(a) * 1.7]; if (ground(x, z) > -0.9) air.push({ p: [x, ground(x, z), z], ry: a, s: r.range(0.8, 1.3) }); }
    pencils(root, air, r);
  }
  curtain(root, [[-70, 66], [-72, -60], [-76, -192]], 7.5, r);
  curtain(root, [[100, 66], [102, -60], [103, -192]], 7.5, r);
  curtain(root, [[-72, 62], [100, 62]], 11, r);
  if (flats) curtain(root, [[-72, -110], [-30, -106.5]], 6, r);
  if (flats) curtain(root, [[33, -107], [101, -111]], 6, r);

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
    nets(root, k, -4.6, ground(-4.6, 36.8), 36.8, 0.25);
    nets(root, k, 13.4, ground(13.4, 35.4), 35.4, -0.5, 3.6);
    solids.push({ x: -4.6, z: 36.8, w: 4.8, d: 0.4, ry: 0.25 }, { x: 13.4, z: 35.4, w: 3.8, d: 0.4, ry: -0.5 });
    tamarind(root, TREE[0], ground(...TREE) - 0.05, TREE[1], r);
    solids.push({ x: TREE[0], z: TREE[1], r: 1.15, h: 5 });
    palms(root, [[11, 46, 1], [-8, 53, 1.1], [1, 53, 0.95], [24, 44, 1.05], [-24, 45, 1.1], [17, 54, 1.2], [-17, 55, 1.05], [9, 56, 1.1]].map(([x, z, s]) => ({ p: [x, ground(x, z) - 0.1, z], ry: r() * 6, s })), r);
    [['#c8472f', '#f1e3c4', 5.6, 32.6, 0.5], ['#e8b84a', '#2f7f86', -5.6, 32.2, -0.35], ['#4f7f52', '#f1e3c4', 9.4, 32.4, 0.3]].forEach(([a, b, x, z, ry]) => { const b1 = laka(a, b); b1.position.set(x, ground(x, z) - 0.05, z); b1.rotation.set(0.1, ry + Math.PI, 0.03); root.add(b1); solids.push({ x, z, w: 1.2, d: 5.4, ry, h: 0.8 }); });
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
  P.tovo = human({ skin: '#70442d', hair: 'court', top: '#3f86a0', bottom: '#6a5a45', shorts: true, shoes: '#70442d', build: 1.06 }, 14, -136.6, 0.4);
  P.lanto = human({ skin: '#8a5a3e', hair: 'court', top: '#f4f1e6', over: '#ef8a2e', bottom: '#46566a', shoes: '#e8c23c', hat: '#f3f0e8', band: '#ef8a2e', height: 1.02 }, 38, -133.4, -1.2);
  P.nirina = human({ skin: '#754a31', hair: 'tresses', top: '#7fc4aa', bottom: '#e8893c', dress: true, shoes: '#754a31', height: 0.72 }, 5, -152.2, 0);
  const away = (h) => { h.root.visible = false; h.position.set(60, 0, 80); };
  if (!flats) [P.zaina, P.tovo, P.lanto, P.nirina].forEach(away);
  if (flats) { P.fara.position.set(3.4, ground(3.4, -124.6), -124.6); P.fara.yaw = P.fara.root.rotation.y = 0.6; }

  // --- la pirogue de Fara
  const boat = laka();
  root.add(boat);
  const canoe = new Canoe(G, { mesh: boat, shore, sea, mate: P.fara });
  canoe.place(...{ ebb: [0.1, 27.4, Math.PI], mud: [8.6, -118.4, Math.PI - 0.2], flood: [0.1, 27.4, Math.PI], palaver: [0.1, 27.4, Math.PI - 0.3], spring: [0.4, 28.2, Math.PI] }[mode]);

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
    root.add(instances(new THREE.CircleGeometry(1, 14).rotateX(-Math.PI / 2), new THREE.MeshLambertMaterial({ color: '#b9d3da', transparent: true, opacity: 0.35 }), Array.from({ length: 24 }, () => { const [x, z] = [r.range(-40, 44), r.range(-168, -124)]; return { p: [x, ground(x, z) + 0.05, z], s: [r.range(0.6, 2.2), 1, r.range(0.4, 1)], ry: r() * 3 }; })));
  }

  // --- sous le tamarinier : tout le village, assis
  if (mode === 'palaver') {
    const ring = [];
    for (let i = 0; i < 11; i++) { const a = -0.35 + i * 0.36; const x = TREE[0] + Math.cos(a) * 6.1; const z = TREE[1] + 1.6 + Math.sin(a) * 4.6; ring.push(statue({ ...LOOKS[i % 6], height: i % 5 === 2 ? 0.72 : 0.97 }, 'sit', { x, y: ground(x, z) - 0.02, z, ry: Math.atan2(TREE[0] - x, TREE[1] - 1 - z) })); k.cyl(0.2, 0.22, 0.4, '#8a6a4c', x, ground(x, z), z, { seg: 7, ao: 0.3 }); }
    for (const g of ring) { const m = new THREE.Mesh(g, MAT.solid); m.castShadow = true; root.add(m); }
    const b = sign('CHENAL ET BIEN-ÊTRE\n22 m  ·  10 emplois  ·  1 bar', { w: 1.9, h: 1.1, bg: '#dff0f2', fg: '#1f6a7c', font: '700 40px "Alegreya Sans"' });
    b.position.set(-4.2, ground(-4.2, 38) + 1.35, 34.4);
    b.rotation.y = 0.35;
    root.add(b);
    for (const s of [-0.8, 0.8]) k.cyl(0.03, 0.03, 2, '#8d6a48', -4.2 + s * Math.cos(0.35), ground(-4.2, 34.4) - 0.05, 34.4 - s * Math.sin(0.35), { seg: 5 });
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
      const s = sign('À VENDRE', { w: 0.8, h: 0.26, bg: '#f4ecd8', fg: '#3a332c' }); s.position.set(3.4, ground(3.8, 34) + 0.85, 34.2); s.rotation.y = 0.6; root.add(s);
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
  }[mode] ?? ((x, z) => x > -27 && x < 24 && z < 52 && z > 24 && deep(x, z) < 0.3);
  const last = V(0, 0, 0);
  let ok = false;
  const keep = (p) => {
    if (free(p.x, p.z)) { last.copy(p); ok = true; return; }
    if (!ok) return;
    if (free(p.x, last.z)) p.z = last.z; else if (free(last.x, p.z)) p.x = last.x; else p.copy(last);
    last.copy(p);
  };

  Object.assign(P, {
    root, solids, humans, spots: [], ground: (x, z) => ground(x, z) - (place.sunk ?? 0) * (Math.hypot(x - G.nell.position.x, z - G.nell.position.z) < 0.3 ? 0.34 : 0), keep,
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
  const place = P;
  return place;
}

export const parts = { build, relief, CRABS, DEAD, HIGH, OLD, Take, closed4, drawChannel, measureCrab, tideClock, waveMark };
const stub = (mode) => ({ build: (G) => build(G, mode), async script(G) { G.audio.ambience('grove'); G.ui.fade(0, 0.5); await G.wait(9999); } });
export const ebb = stub('ebb');
export const mud = stub('mud');
export const flood = stub('flood');
export const palaver = stub('palaver');
export const spring = stub('spring');
