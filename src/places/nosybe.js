// Nosy Be : une baie qu'on lit par la couleur, un récif qui grésille, et un rond où il n'y a plus rien.
import * as THREE from 'three';
import { Kit, MAT, rng, smooth } from '../world/kit.js';
import { LOOKS, coastHouse, palms, sign, statue, terns } from '../world/coast.js';
import { Human } from '../world/human.js';
import { laka } from '../world/mangrove.js';
import { BLUE, Bubbles, Cable, Clicks, Diver, ISLET, Lagoon, Plankton, Pulses, SCAR, Shoal, Swim, Turtle, Whale, alive, aqua, beams, bottom, chain, clowns, hydrophone, plantReef, surface } from '../world/reef.js';
import { DECK, DECK_SOLIDS, Helm, SIZE, beam, buoy, hill, hull, neighbour, sailCanoe, silenceYacht } from '../world/boats.js';
import { MOORS, SWING, buoyed } from '../content/chapitre7.js';
import { closed4 } from '../content/chapitre4.js';
import { learnSigns } from '../gestes.js';
import { after, bg, card, chooser, ease, tapper, tools } from './tsingy.js';
import { waveMark } from '../ui.js';
import { V } from '../game.js';

const MAMY = { skin: '#6b4129', hair: 'court', hairColor: '#8f8a82', beard: '#a9a49a', top: '#2f7f86', bottom: '#4b4136', shorts: true, hat: '#e6cf94', band: '#d8412c' };
const ZALIHA = { skin: '#7b4a31', hair: 'chignon', top: '#d8412c', bottom: '#e9a62f', dress: true, lamba: '#f2d27a' };
const TIANA = { skin: '#744630', hair: 'tresses', top: '#1f6f8f', bottom: '#1f3f52', shorts: true };
const RADO = { skin: '#8a5a3c', hair: 'court', hairColor: '#d6d0c4', top: '#f7f3e6', over: '#23405f', bottom: '#dccfae', shoes: '#8a5c38' };
const POSE = { ok: 'sOk', look: 'sLook', slow: 'sSlow', up: 'sUp' };
const far = (a, x, z) => Math.hypot(a.x - x, a.z - z);
const rand = (a, b) => a + Math.random() * (b - a);

/** Les voisins de mouillage. Avec le « Silence », ils sont neuf. */
const NEIGH = [['sail', -60, 28, 0.5, { L: 9, band: '#8fb7c4' }], ['cata', -78, 22, 0.6, { L: 11, band: '#d8a227' }], ['sail', 58, 22, 0.4, { L: 11, color: '#3f7a56', band: '#f4e3ae' }], ['motor', 74, -4, 0.7, { L: 10 }], ['sail', 86, 22, 0.5, { L: 12, band: '#a63d2a' }], ['cata', -60, -10, 0.45, { L: 12, band: '#2f7f86' }], ['sail', -84, -2, 0.6, { L: 10, band: '#2b4a6b' }], ['sail', 60, -14, 0.5, { L: 12, color: '#e8d9b0', band: '#7a2f2a' }]];
const HOME = { x: 48, z: -42 }; // la place du « Silence »

// ------------------------------------------------------------ ce que toutes les scènes partagent
/** La baie. `air` : le ciel, `wet` : le même endroit, vu d'en dessous. */
function bay(G, { air, wet = 'under', box, step = 1.6, reef, night = false, hills = true, fleet = NEIGH }) {
  const root = new THREE.Group();
  G.sky.set(air);
  aqua.uCa.value = night ? 0.12 : 1;
  aqua.uSwell.value = 1;
  const lagoon = new Lagoon();
  const water = surface(root, G, lagoon);
  water.uDay.value = night ? 0.3 : 1;
  water.uGlow.value = night ? 1 : 0;
  water.uAir.value.set(night ? '#143248' : '#bfe9f2');
  if (box) bottom(root, lagoon, { ...box, step });
  const garden = reef ? plantReef(root, lagoon, reef) : null;
  if (hills) {
    for (const [x, z, R, H, seed, c, d] of [[-150, -330, 74, 34, 1, '#5d8a63', '#3f6b52'], [90, -430, 110, 46, 2, '#6f98a0', '#5d8794'], [290, -240, 90, 30, 3, '#5f8d78', '#477562'], [-330, -120, 100, 40, 4, '#6b949c', '#597f8c'], [ISLET.x - 6, ISLET.z - 24, 17, 9, 5, '#5a8a4a', '#3a6a3c'], [0, 268, 230, 58, 6, '#5f8a4c', '#36603a'], [-260, 170, 150, 44, 7, '#5d8a58', '#3c6844'], [270, 180, 160, 52, 8, '#5a8750', '#3a6440']]) {
      const h = hill({ R, H, seed, color: c, dark: d });
      h.position.set(x, 0, z);
      root.add(h);
    }
  }
  const boats = [];
  for (const [kind, x, z, ry, o] of fleet) { const b = neighbour(kind, o); b.position.set(x, 0, z); b.rotation.y = ry; b.castShadow = b.receiveShadow = false; root.add(b); boats.push({ b, p: x * 0.7 + z }); }
  if (night && fleet.length) { // un feu en tête de mât, et son reflet
    const g = new THREE.BufferGeometry().setFromPoints(fleet.flatMap(([kind, x, z, , o]) => [V(x, kind === 'motor' ? 3.4 : o.L * 1.15, z), V(x + 0.8, 1.7, z - 0.6)]));
    root.add(new THREE.Points(g, new THREE.PointsMaterial({ color: '#ffe2a8', size: 5, sizeAttenuation: false, transparent: true, fog: false })));
  }
  const pts = [];
  const rs = rng(31);
  for (let i = 0; i < 620; i++) { const a = rs() * 6.3; const y = 0.04 + rs() ** 1.5 * 0.96; const q = Math.sqrt(1 - y * y); pts.push(V(Math.cos(a) * q, y, Math.sin(a) * q).multiplyScalar(640)); }
  const stars = new THREE.Points(new THREE.BufferGeometry().setFromPoints(pts), new THREE.PointsMaterial({ color: '#dfe9ff', size: 2, sizeAttenuation: false, transparent: true, opacity: night ? 0.85 : 0, fog: false, depthWrite: false }));
  stars.frustumCulled = false;
  root.add(stars);
  const pulses = new Pulses();
  const sit = [];
  const moored = [];
  const S = { root, lagoon, water, garden, pulses, k: new Kit(), r: rng(77), boats, sit, moored, air, wet, stars };
  S.human = (o) => { const m = new Human(o); m.solid = false; root.add(m.root); m.root.visible = false; return m; };
  S.base = {
    root, lagoon, water, garden, pulses, later: [], solids: [], spots: [], humans: [], subjects: [], air, night, sit,
    ground: (x, z) => lagoon.read(x, z), spawn: { x: 0, z: 98, yaw: Math.PI }, step: () => 'step', run: true, seeThrough: true, view: 'La baie de Nosy Be', bias: 0.06,
    /** On change de monde quand la caméra passe la surface. */
    eyes(cam) {
      const u = cam.position.y < -0.02;
      const was = this.sub;
      if (was !== u) {
        this.sub = u;
        const { fx } = this;
        if (u || was !== undefined) G.sky.set(u ? wet : this.air); // au premier instant, le ciel est déjà posé
        water.uUnder.value = u ? 1 : 0;
        G.audio.dive(u ? 1 : 0);
        stars.visible = !u;
        if (fx) for (const m of fx) m.visible = u;
        if (garden) garden.far = u ? (night ? 24 : G.levelName === 'low' ? 34 : 38) : 26;
      }
      garden?.update(cam.position);
    },
  };
  S.tick = (P, dt, t) => {
    aqua.uSeaT.value = t;
    pulses.update(dt);
    for (const l of [...P.later]) if ((l.t -= dt) <= 0) { P.later.splice(P.later.indexOf(l), 1); l.fn(); }
    for (const { b, p } of boats) { b.position.y = Math.sin(t * 0.8 + p) * 0.06; b.rotation.z = Math.sin(t * 0.7 + p) * 0.02; }
    for (const m of moored) m.tick(dt, t);
    for (const s of sit) s.boat.seat(s);
  };
  return S;
}

/** Une pirogue arrêtée, qui respire avec l'eau, et des gens assis dedans. */
class Rest {
  constructor(S, mesh) { this.S = S; this.mesh = mesh; this.at(0, 0, 0); S.moored.push(this); mesh.userData.sail.up = 0.12; mesh.userData.sail.full = 0.2; }
  at(x, z, yaw) { Object.assign(this, { x, z, yaw }); this.mesh.position.set(x, 0, z); this.mesh.rotation.set(0, yaw, 0); return this; }
  /** `list` : [personnage, place, tourné vers l'arrière, pose, écart]. */
  board(list) { this.S.sit.splice(0, 99, ...list.map(([h, q, back, want = 'sit', side = 0]) => { h.root.visible = true; h.want = want; h.speed = 0; h.kick = undefined; h.body.rotation.set(0, 0, 0); h.body.position.set(0, 0, 0); const s = { boat: this, h, q, back, side }; this.seat(s); return s; })); }
  seat({ h, q, back, side }) {
    const { x, z, yaw, mesh } = this;
    h.position.set(x + Math.sin(yaw) * q + Math.cos(yaw) * side, mesh.position.y + 0.1, z + Math.cos(yaw) * q - Math.sin(yaw) * side);
    h.yaw = h.root.rotation.y = yaw + (back ? Math.PI : 0);
    h.speed = 0;
  }
  local(x, y, z) { return V(this.x + Math.cos(this.yaw) * x + Math.sin(this.yaw) * z, y, this.z - Math.sin(this.yaw) * x + Math.cos(this.yaw) * z); }
  tick(dt, t) { this.mesh.position.y = Math.sin(t * 1.05) * 0.05; this.mesh.rotation.z = Math.sin(t * 0.9) * 0.025; this.mesh.userData.tick(dt); }
}

const enter = (G, P, amb, { bag = false, fins = false } = {}) => { G.withBag = bag; G.withFins = fins; G.dress(); G.audio.ambience(amb); Object.assign(G.actors, { Mamy: P.mamy, Zaliha: P.zaliha, Tiana: P.tiana, ...(P.rado ? { Rado: P.rado } : {}) }); };
const person = (P, h, x, y, z, yaw, want = 'stand') => { void P; h.position.set(x, y, z); h.yaw = h.root.rotation.y = yaw; h.want = want; h.speed = 0; h.root.visible = true; };
const title = async (G, a, b, sec) => { await card(G, a, b, sec); await G.wait(0.8); };
/** Une action guidée : la caméra est posée, mais l'objectif et les touches restent à l'écran. */
const guided = (G, on) => { G.busy += on ? 1 : -1; if (!on) G.shot_ = null; };
/** Attendre une touche en regardant autour : la caméra tourne, le corps reste. */
const perch = (G, { eye = 1.5, dist = 5, hud = [] } = {}) => { G.ride = { free: true, camera: true, eye, dist, step() {}, keysHud: () => [['Souris', 'regarder autour'], ['photo', 'photo'], ...hud] }; };
/** Des vies sous l'eau : bancs, plancton, rais, bulles. Seulement vus d'en dessous. */
function life(S, G, P, { night = false } = {}) {
  const { root, lagoon } = S;
  const floor = (x, z) => lagoon.read(x, z);
  P.floor = floor;
  P.shoals = night ? [] : [
    new Shoal(root, 'sergent', 34, { at: V(22, -1.6, -61), R: 3.2, size: 0.26, seed: 1 }), new Shoal(root, 'fusilier', 60, { at: V(12, -2.6, -68), R: 5, size: 0.34, speed: 1.6, flat: 0.25, seed: 2 }),
    new Shoal(root, 'papillon', 14, { at: V(31, -1.9, -68), R: 3.4, size: 0.28, speed: 0.7, seed: 3 }), new Shoal(root, 'chirurgien', 22, { at: V(37, -2.2, -61), R: 3.6, size: 0.33, seed: 4 }), new Shoal(root, 'sergent', 22, { at: V(44, -3.4, -72), R: 3, size: 0.26, seed: 5 }), new Shoal(root, 'fusilier', 34, { at: V(46, -2.4, -58), R: 4.5, size: 0.34, speed: 1.5, flat: 0.3, seed: 6 }),
  ];
  P.dust = new Plankton(root, { n: night ? 900 : 420, R: night ? 6.5 : 7, night });
  P.bubbles = new Bubbles(root);
  const spots = [...S.garden.lists.horn, ...S.garden.lists.brain, ...S.garden.lists.table].map((i) => i.p);
  P.clicks = new Clicks(root, spots, 70);
  P.beams = night ? null : beams(root, Array.from({ length: 26 }, () => [S.r.range(-14, 62), S.r.range(-92, -48), S.r.range(0.5, 1.5), S.r.range(3.5, 6)]));
  P.fx = [P.dust.m, P.clicks.m];
  P.fx.forEach((m) => { m.visible = false; });
  P.live = (dt, t, at, o = {}) => {
    for (const s of P.shoals) { s.m.visible = s.c.distanceTo(G.camera.position) < 40; s.update(dt, t, { scare: o.scare, floor, eye: G.camera.position }); }
    P.dust.update(dt, t, G.camera.position, o.stir);
    P.bubbles.update(dt, t);
    P.clicks.update(dt, at);
  };
}

// ------------------------------------------------------------ 1. la plage
function shoreProps(S, { later = false } = {}) {
  const { root, k, r, lagoon } = S;
  const y = (x, z) => lagoon.read(x, z);
  const fine = new Kit();
  const solids = [];
  const box = (x, z, w, d, ry = 0, h = 1.6) => solids.push({ x, z, w, d, ry, h });
  // le village, dans les palmes
  [[-27, 108, 3.05], [-17.5, 109.5, 3.2], [22, 109, 3.05], [31.5, 107, 2.95]].forEach(([x, z, ry], i) => { const o = { fine, w: 6.6, d: 6, floors: 1, shop: i === 2 }; k.at(x, y(x, z) - 0.12, z, ry); fine.at(x, y(x, z) - 0.12, z, ry); coastHouse(k, r, o); k.at(); fine.at(); box(x, z, 7, 6.6, ry, 3.4); });
  // le local de l'association : un toit, un tableau, des chaises comptées
  k.at(-8, y(-8, 95.5) - 0.05, 95.5, 0.12);
  for (const [x, z] of [[-2.2, -1.5], [2.2, -1.5], [-2.2, 1.5], [2.2, 1.5]]) k.cyl(0.07, 0.08, 2.5, '#a5825a', x, 0, z, { seg: 7 });
  k.box(5.2, 0.08, 3.9, '#c9a862', 0, 2.5, 0, { r: [0.07, 0, 0] }).box(5.4, 0.12, 0.3, '#b08c4c', 0, 2.36, 1.95).box(4.4, 0.06, 0.9, '#8f6f4e', 0, 0.78, -1.05).box(4.4, 0.7, 0.05, '#2f7f86', 0, 0.06, -1.46);
  for (const x of [-1.9, 1.9]) k.box(0.08, 0.78, 0.7, '#8a6a4c', x, 0, -1.05);
  [[-1.4, 0.7, 0.4], [-0.5, 0.9, 0.1], [0.4, 0.8, -0.2], [1.3, 0.6, -0.5]].forEach(([x, z, ry], i) => plasticChair(fine, -8 + x, y(-8, 95.5), 95.5 + z, ry + 3.1, ['#f4f1e8', '#d8412c', '#f4f1e8', '#2f7f86'][i]));
  k.at();
  box(-8, 94.45, 4.5, 1.1, 0.12, 0.9);
  // les poissons, rangés comme pour une photo de classe
  for (let i = 0; i < 9; i++) { const s = 0.1 + i * 0.022; fine.at(-9.7 + i * 0.4, y(-8, 95.5) + 0.83, 94.55 - i * 0.045, 0.1); fine.ball(s, r.pick(['#d8604a', '#8fb0bc', '#e0b44a', '#7a9ac8']), 0, 0.03, 0, { s: [0.42, 0.34, 1.25], seg: 8, seg2: 6 }).box(0.02, 0.02, s, '#c9cfcc', 0, 0.02, -s * 1.5, { s: [6, 1, 0.7] }); fine.at(); }
  const board = sign('RÉCIF : ON REGARDE, ON NE MARCHE PAS', { w: 2.9, h: 0.5, bg: '#2f7f86', fg: '#fff4dc', font: '700 40px "Alegreya Sans"' });
  board.position.set(2.7, y(2.7, 92) + 1.62, 92); board.rotation.y = 0.12; root.add(board);
  const small = sign('Les chaises de l’association sont comptées.', { w: 2.9, h: 0.32, bg: '#f4e6c4', fg: '#7a3b2a', font: '500 34px "Alegreya Sans"' });
  small.position.set(2.7, y(2.7, 92) + 1.18, 92); small.rotation.y = 0.12; root.add(small);
  k.at(2.7, y(2.7, 92) - 0.1, 91.93, 0.12).cyl(0.05, 0.06, 2.1, '#8a6a4c', -1.2, 0, 0, { seg: 7 }).cyl(0.05, 0.06, 2.1, '#8a6a4c', 1.2, 0, 0, { seg: 7 }).at();
  // Tiana et ses masques, sous un grand arbre penché
  k.at(16.4, y(16.4, 91.6) - 0.05, 91.6, -0.35);
  for (const x of [-1.4, 1.4]) k.cyl(0.05, 0.06, 1.7, '#a5825a', x, 0, 0, { seg: 7 });
  k.cyl(0.035, 0.035, 3, '#c79a62', 0, 0, 0, { p: [0, 1.6, 0], r: [0, 0, Math.PI / 2], seg: 6 });
  for (let i = 0; i < 6; i++) { const c = ['#f2c230', '#d8412c', '#2f7f86'][i % 3]; k.box(0.24, 0.12, 0.07, c, -1.1 + i * 0.44, 1.32, 0.04).box(0.19, 0.08, 0.03, '#bfe6ee', -1.1 + i * 0.44, 1.34, 0.08).box(0.15, 0.5, 0.03, c, -1 + i * 0.4, 0.42, -0.05, { r: [0.14, 0, 0.1] }); }
  k.at();
  box(16.4, 91.6, 3, 0.5, -0.35, 1.2);
  // la barque de surveillance, sans moteur
  const [bx, bz] = later ? [-16.5, 86.8] : [-15.5, 86.5];
  k.at(bx, y(bx, bz) + 0.42, bz, 1.1); k.parts.push(hull({ L: 5.6, W: 1.9, H: 0.62, draft: 0.4, stern: 0.86, rise: 0.25, color: '#f4f1e8', band: '#2f7f86', under: '#2f7f86' }).rotateZ(0.12).rotateY(1.1).translate(bx, y(bx, bz) + 0.42, bz)); k.box(1.5, 0.05, 0.4, '#b98a56', 0, 0.38, -0.6).box(1.4, 0.05, 0.4, '#b98a56', 0, 0.4, 0.8); k.at();
  const eye = sign('ON VOUS VOIT', { w: 1.7, h: 0.3, bg: null, fg: '#a63d2a', font: '700 66px "Alegreya Sans"' });
  eye.position.set(bx + Math.sin(1.1 + Math.PI / 2) * -0.99, y(bx, bz) + 0.7, bz + Math.cos(1.1 + Math.PI / 2) * -0.99); eye.rotation.y = 1.1 - Math.PI / 2; root.add(eye);
  box(bx, bz, 2, 5.6, 1.1, 1);
  // la pirogue retournée, le chat, les deux sandales
  const d = laka('#d8412c', '#f1e3c4');
  d.rotation.set(0, 0.7, Math.PI - 0.25, 'YXZ'); d.position.set(25, y(25, 88.5) + 0.66, 88.5); root.add(d);
  box(25, 88.5, 1.3, 5.6, 0.7, 0.8);
  fine.at(23.6, y(23.6, 87) + 0.02, 87, 2.2).ball(0.15, '#c9783a', 0, 0.12, 0, { s: [0.8, 0.8, 1.5], seg: 8, seg2: 6 }).ball(0.09, '#c9783a', 0, 0.2, 0.24, { seg: 8, seg2: 6 }).box(0.03, 0.06, 0.02, '#8a4a22', 0.05, 0.27, 0.24).box(0.03, 0.06, 0.02, '#8a4a22', -0.05, 0.27, 0.24).add(new THREE.TorusGeometry(0.16, 0.025, 5, 8, 2.6), '#c9783a', { p: [0.1, 0.06, -0.2], r: [Math.PI / 2, 0, 0] }).box(0.1, 0.03, 0.25, '#2f7f86', 0.55, 0, 0.1, { r: [0, 0.5, 0] }).box(0.09, 0.03, 0.22, '#e76f51', 0.75, 0, -0.2, { r: [0, -0.9, 0] }).at();
  // des palmes, de l'ombre, des gens
  palms(root, [[-32, 100], [-22, 101], [-13, 103.5], [-1, 105], [8, 103.5], [14, 104.5], [26.5, 101.5], [34, 99.5], [-5, 111], [12, 112], [40, 104], [-39, 105], [-24, 96.4], [20.5, 97]].map(([x, z]) => ({ p: [x, y(x, z) - 0.1, z], ry: r() * 6.3, s: r.range(0.85, 1.2), tilt: [r.range(-0.08, 0.02), r.range(-0.08, 0.08)] })), r);
  for (const [x, z] of [[-32, 100], [-22, 101], [-13, 103.5], [-1, 105], [8, 103.5], [14, 104.5], [26.5, 101.5], [-24, 96.4], [20.5, 97]]) solids.push({ x, z, r: 0.22, h: 6 });
  [[-19, 98, 0.6, 0, 'sit'], [-20.2, 98.4, 1.2, 3, 'sit'], [28, 95.5, 3.4, 5, 'stand'], [29.1, 94.9, 4.2, 1, 'talk'], [-28, 90, 2.6, 2, 'stand']].forEach(([x, z, ry, i, want]) => { const g = statue(LOOKS[i], want, { x, y: y(x, z) - (want === 'sit' ? 0.02 : 0), z, ry }); root.add(new THREE.Mesh(g, MAT.solid)); solids.push({ x, z, r: 0.35, h: 1.6 }); });
  // un filet qui sèche, des paniers
  for (let i = 0; i < 5; i++) { const [x, z] = [r.range(-24, -20), r.range(88, 91)]; k.cyl(0.2, 0.14, 0.26, '#b98a4c', x, y(x, z), z, { seg: 9, ao: 0.3 }); }
  const small2 = laka('#2f7f86', '#f4e3ae'); small2.position.set(-3.5, 0.03, 77.6); small2.rotation.y = 0.5; root.add(small2);
  const small3 = laka('#f2c230', '#a63d2a'); small3.position.set(20, 0.03, 76.4); small3.rotation.y = -0.4; root.add(small3);
  root.add(k.build(), fine.build(MAT.solid, { cast: false }));
  return solids;
}
function plasticChair(k, x, y, z, ry, c) {
  k.at(x, y, z, ry).box(0.44, 0.04, 0.42, c, 0, 0.42, 0).box(0.44, 0.44, 0.04, c, 0, 0.46, -0.21, { r: [-0.14, 0, 0] });
  for (const a of [-0.19, 0.19]) for (const b of [-0.18, 0.18]) k.box(0.04, 0.42, 0.04, c, a, 0, b);
  for (const a of [-0.23, 0.23]) k.box(0.04, 0.04, 0.4, c, a, 0.64, 0).box(0.04, 0.2, 0.04, c, a, 0.44, 0.17);
  k.at();
}
function beach(G, { air, later = false, fleet }) {
  const S = bay(G, { air, box: { x0: -70, x1: 70, z0: later ? -40 : 34, z1: 118 }, step: later ? 2 : 1.5, fleet });
  const { root, lagoon } = S;
  const land = new THREE.Mesh(new THREE.PlaneGeometry(900, 260).rotateX(-Math.PI / 2).translate(0, 2.35, 244), new THREE.MeshStandardMaterial({ color: '#7f9450' }));
  root.add(land);
  const solids = shoreProps(S, { later });
  const birds = terns(root, 7, S.r, { x: 4, z: 66, y: 11, R: 24 });
  const canoe = sailCanoe();
  root.add(canoe);
  const boat = new Rest(S, canoe).at(8, 76.6, Math.PI - 0.25);
  solids.push({ x: 8, z: 76.6, w: 1.6, d: 8, ry: -0.25, h: 1 });
  const [mamy, zaliha, tiana] = [MAMY, ZALIHA, TIANA].map(S.human);
  [mamy, zaliha, tiana].forEach((h) => { h.solid = true; });
  const P = {
    ...S.base, mamy, zaliha, tiana, humans: [mamy, zaliha, tiana], boat, solids, birds, fleet: S.boats, spawn: { x: -1, z: 100, yaw: Math.PI },
    outside: (x, z) => z > 104.5 || Math.abs(x) > 33,
    keep(p) { p.x = Math.max(-33, Math.min(33, p.x)); p.z = Math.min(104, p.z); for (let i = 0; i < 30 && lagoon.read(p.x, p.z) < -0.26; i++) p.z += 0.06; },
    step: (p) => (lagoon.read(p.x, p.z) < 0.03 ? 'splash' : G.withFins ? 'slapfoot' : 'sand'),
    shadowSpan: 20,
    subjects: [{ id: 'baie', text: 'La baie, avant de savoir la lire', pos: () => V(0, 0, 30), range: 120 }],
    update(dt, t) { S.tick(this, dt, t); birds.update(t); },
  };
  return P;
}

export const cove = {
  build: (G) => beach(G, { air: 'lagoon' }),
  async script(G, P) {
    const { ui, audio, nell, state } = G;
    const f = state.flags;
    const { above, once, look, place, gone } = tools(G, P);
    const { mamy, zaliha, tiana } = P;
    enter(G, P, 'lagoon', { bag: true });
    place(mamy, 6.2, 83.6, 0.3);
    place(zaliha, -8.6, 93.1, Math.PI);
    place(tiana, 15.9, 90.2, Math.PI);
    look('bay7', V(-4, 0.4, 78.5), 'Regarder la baie', 3.6);
    look('fish7', V(-7, 1.4, 94.4), 'Regarder les poissons', 1.7);
    look('board7', V(2.7, 1.9, 91.6), 'Lire le panneau', 2.6);
    look('boat7', V(-15, 1.2, 86), 'Regarder la barque', 3.4);
    look('dugout7', V(23.7, 0.8, 87), 'Regarder sous la pirogue', 2.4);

    G.cine(true);
    G.shot(V(-18, 19, 99), V(6, 0, 30), { to: V(-4, 9.5, 97), lookTo: V(5, 0, 50), time: 11, fov: 56 });
    ui.fade(0, 2.2);
    audio.music('wonder', [1, 30]);
    await title(G, 'Nosy Be', 'Août, dans le nord-ouest. La mer est de toutes les couleurs, et chacune veut dire quelque chose.', 7);
    G.cine(false);
    G.goal('Parler à Mamy', 'Il est au bord de l’eau, près de la pirogue jaune à voile.', () => above(mamy, 2.1));
    await once('mamy', above(mamy), 'Parler à Mamy');
    await G.say('mamyMeet');
    G.save();

    // --- Zaliha et Tiana, dans l'ordre qu'on veut
    let left = 2;
    let zDone = false; // et pas les marques de la partie : on peut rejouer la plage
    let tDone = false;
    const next = () => { if (!zDone && !tDone) return far(nell.position, -8.6, 93) < far(nell.position, 16, 90) ? zaliha : tiana; return zDone ? tiana : zaliha; };
    const tell = () => G.goal(zDone ? 'Apprendre les signes avec Tiana' : tDone ? 'Demander à Zaliha si tu peux plonger' : 'Voir Zaliha et Tiana', zDone ? 'Elle est à droite, près des masques.' : tDone ? 'Elle est à gauche, à la table aux poissons.' : 'Zaliha est à la table aux poissons, sous le toit. Tiana est près des masques. Dans l’ordre que tu veux.', () => above(next(), 2.1));
    tell();
    const zal = once('zaliha', V(-8.6, 1.35, 92.4), 'Parler à Zaliha').then(async () => { await G.say('zalihaMeet'); G.save(); zDone = true; left--; if (left) tell(); });
    const tia = once('tiana', above(tiana), 'Parler à Tiana').then(async () => {
      await G.say('tianaMeet');
      G.cine(true);
      G.unlock();
      const first = await G.ask(learnSigns(ui));
      G.lock();
      f.thumb7 = first === 'up';
      f.miss7 = Boolean(first);
      G.cine(false);
      await G.say('signsDone', { on: async (id) => { if (id !== 'gear') return; ui.hush(); G.withFins = true; G.dress(); audio.fx('cloth'); G.shot(nell.position.clone().add(V(2.1, 0.5, -2.4)), nell.position.clone().add(V(0, 0.8, 0)), { time: 6, fov: 46 }); await G.wait(1.3); } });
      G.save();
      tDone = true;
      left--;
      if (left) tell();
    });
    bg(zal); bg(tia);
    await G.until(() => left === 0 && !G.busy);
    gone('fish7', 'board7');
    G.goal('Rejoindre Mamy, en palmes', 'La pirogue jaune, au bord de l’eau. Marche en arrière, si tu veux garder ta dignité.', () => V(8, 1.4, 80));
    bg(G.walk(tiana, [[13, 85], [11.2, 81.6]], { speed: 1.5 }).then(() => tiana.face(mamy.position)));
    await once('go', V(7.6, 0.9, 80.6), 'Monter dans la pirogue', 2.8);
    await G.say('depart7');
    G.cine(true);
    audio.fx('water');
    await G.fade(1, 1.2);
    return 'blues';
  },
};

// ------------------------------------------------------------ 2. la route bleue
export const blues = {
  build(G) {
    const S = bay(G, { air: 'lagoon', box: { x0: -110, x1: 110, z0: -92, z1: 118 }, step: 2.3 });
    const { root, lagoon } = S;
    const land = new THREE.Mesh(new THREE.PlaneGeometry(900, 260).rotateX(-Math.PI / 2).translate(0, 2.35, 244), new THREE.MeshStandardMaterial({ color: '#7f9450' }));
    root.add(land);
    palms(root, Array.from({ length: 22 }, (_, i) => { const x = -46 + i * 4.5 + S.r.range(-1.5, 1.5); const z = 98 + S.r.range(0, 9); return { p: [x, lagoon.read(x, z), z], ry: S.r() * 6.3, s: S.r.range(0.85, 1.2) }; }), S.r, { cast: false });
    const yacht = silenceYacht();
    yacht.position.set(HOME.x, 0, HOME.z); yacht.rotation.y = 0.5;
    root.add(yacht);
    const canoe = sailCanoe();
    root.add(canoe);
    const [mamy, zaliha, tiana] = [MAMY, ZALIHA, TIANA].map(S.human);
    [mamy, tiana].forEach((h) => { h.root.visible = true; h.want = 'sit'; });
    const helm = new Helm(G, { mesh: canoe, lagoon, mates: [[mamy, 0.15], [tiana, 2.15]] });
    mamy.want = 'drive';
    const birds = terns(root, 9, S.r, { x: 0, z: 10, y: 12, R: 40 });
    const [x, z] = BLUE[0];
    helm.place(x, z, Math.atan2(BLUE[1][0] - x, BLUE[1][1] - z));
    return {
      ...S.base, mamy, zaliha, tiana, helm, yacht, canoe, humans: [mamy, tiana], shadowSpan: 12, spawn: { x, z, yaw: helm.yaw }, ground: () => -40,
      subjects: [{ id: 'silence', text: 'Le « Silence », qui ronfle', pos: () => V(HOME.x, 4, HOME.z), range: 90 }, { id: 'baie', text: 'La baie, lue de gauche à droite', pos: () => V(helm.x - 8, 0, helm.z - 16), range: 60 }],
      lineShot(id, n) {
        const { x: a, z: b } = helm;
        if (id === 'colors7') return { start: [V(a + 7, 9, b + 9), V(-6, 0, 46), { time: 9, fov: 50 }], sand: [V(a + 9, 6.5, b - 1), V(24, -0.5, 52), { time: 9, fov: 46 }], brown: [V(a + 5, 8, b + 2), V(20, -0.4, 40), { time: 9, fov: 44 }] }[n];
        if (id === 'yachts7' && n !== 'start') return n === 'count' ? [V(a - 6, 4, b + 9), V(60, 3, -8), { time: 9, fov: 46 }] : [V(a - 5, 3.4, b + 8), V(HOME.x, 6, HOME.z), { time: 9, fov: 30 }];
        if (id === 'readDeep' && n === 'start') return [V(a - 3, 8, b + 10), V(a + 8, 0, b - 12), { time: 9, fov: 52 }];
        return null;
      },
      update(dt, t) {
        S.tick(this, dt, t); birds.update(t);
        helm.x = Math.max(-96, Math.min(96, helm.x)); helm.z = Math.max(-84, Math.min(70, helm.z));
        S.water.uWake.value.set(helm.x - Math.sin(helm.yaw) * 4, helm.z - Math.cos(helm.yaw) * 4, Math.min(1, helm.v / 3), 0);
        yacht.position.y = Math.sin(t * 0.7) * 0.05;
        const d = Math.hypot(helm.x - HOME.x, helm.z - HOME.z);
        G.audio.motor(d < 62 ? 0.12 + 0.5 * (1 - d / 62) : 0);
        const front = G.camera.position;
        const turn = G.busy && helm.on && t > 0 ? 2.5 : 0; // pour parler, on se retourne
        for (const h of [mamy, tiana]) h.turnBack = (h.turnBack ?? 0) + (turn - (h.turnBack ?? 0)) * Math.min(1, dt * 4);
        for (const h of [mamy, tiana]) h.root.visible = Boolean(G.shot_) || h.position.distanceTo(front) > 1.4;
        if (helm.dry > 0.5 && t - (this.told ?? -20) > 9 && !G.busy) { this.told = t; G.ui.toast('Brun !', 'Mamy a relevé la barre : rien de cassé. Cherche le bleu, et fais le tour.'); G.audio.fx('wood'); }
      },
    };
  },
  async script(G, P) {
    const { ui, audio, nell } = G;
    const { helm } = P;
    enter(G, P, 'boat');
    nell.want = 'paddle';
    helm.start(BLUE);
    helm.hold = true;
    G.cine(true);
    G.shot(V(26, 7, 74), V(2, 0.5, 54), { to: V(17, 4.5, 71), lookTo: V(4, 1, 58), time: 8, fov: 50 });
    ui.fade(0, 1.6);
    audio.music('wonder', [0.5, 34]);
    await G.wait(4.6);
    G.cine(false);
    await G.say('colors7', { stay: true });
    helm.hold = false;
    const next = () => { const q = BLUE[Math.min(helm.i, BLUE.length - 1)]; return V(q[0], 0.9, q[1]); };
    const steer = () => G.goal('Suivre l’eau bleue', `${ui.key('left')} et ${ui.key('right')} pour tourner, ${ui.key('forward')} pour aller plus vite. Le bleu, on passe. Le brun, on contourne. Espace : Mamy tient le cap à ta place.`, next);
    steer();
    G.hint();
    await G.until(() => helm.i >= 2);
    await G.say('readCoral', { stay: true });
    G.goal('Trouver la passe dans le corail', 'Un trou bleu dans la barre brune, un peu à gauche.', next);
    await G.until(() => helm.i >= 3);
    ui.toast('La première passe', 'Mamy n’a rien dit. Chez lui, c’est un compliment.');
    steer();
    await G.until(() => helm.i >= 5);
    await G.say('readDeep', { stay: true });
    steer();
    await G.until(() => helm.i >= 7);
    await G.say('yachts7', { stay: true });
    G.goal('Suivre le bleu jusqu’au récif', 'Encore une passe, et on s’arrête là où il n’y a rien.', next);
    await G.until(() => helm.done);
    G.goal('');
    await G.until(() => helm.v < 0.5);
    await G.say('near7', { stay: true });
    G.cine(true);
    await G.fade(1, 1.3);
    helm.stop();
    return 'reef';
  },
};

// ------------------------------------------------------------ 3. le récif
/** Tiana, sous l'eau : elle nage devant, elle attend, elle parle avec les mains. */
function guide(G, P) {
  const { diver: D, swim } = P;
  const L = {
    to: null, gap: 6.5,
    /** Va à `q` et attend que Nell y soit. */
    lead(q, r = 3.6) { L.to = q; return G.until(() => L.near && swim.p.distanceTo(D.p) < r); },
    update(dt) {
      const d = swim.p.distanceTo(D.p);
      if (D.sign || !L.to) { D.v *= Math.exp(-dt * 4); D.face(swim.p, dt); } else if (d > L.gap && !L.near) { D.v *= Math.exp(-dt * 3); D.face(swim.p, dt); } else L.near = D.go(L.to, dt, d < 2.6 ? 2 : 1.35);
      if (L.near && !D.sign) D.face(L.eye ?? swim.p, dt);
      D.update(dt);
    },
    async sign(id, sec = 2.2) { D.sign = POSE[id]; G.ui.sign(id, 'Tiana'); G.audio.fx('tick'); await G.wait(sec); G.ui.sign(null); D.sign = null; },
    go(q) { L.near = false; L.to = q; },
  };
  return L;
}
/** Répondre avec les mains. On voit sa propre main, puis celle de Tiana. */
async function answer(G, P, title) {
  const { swim, diver: D, nell = G.nell } = P;
  G.cine(true);
  const d = D.p.clone().sub(swim.p).setY(0).normalize();
  swim.yaw = Math.atan2(d.x, d.z);
  D.yaw = swim.yaw + Math.PI;
  D.sign = 'float'; swim.sign = 'float';
  const side = V(d.z, 0, -d.x);
  const low = (v) => { v.y = swim.under ? Math.min(-0.35, v.y) : 0.5; return v; };
  const face = (q) => V(q.x, swim.under ? q.y + 0.02 : 0.12, q.z);
  G.shot(low(D.p.clone().addScaledVector(d, -2.5).addScaledVector(side, 0.9).add(V(0, 0.4, 0))), face(D.p), { time: 20, fov: 46 });
  const id = await G.ask(G.ui.hands(title));
  swim.sign = POSE[id];
  G.shot(low(swim.p.clone().addScaledVector(d, 2).addScaledVector(side, -0.7).add(V(0, 0.35, 0))), face(swim.p), { time: 6, fov: 44 });
  G.ui.sign(id, 'Toi');
  await G.wait(1.7);
  G.ui.sign(null);
  swim.sign = null; D.sign = null;
  return id;
}
/** Le pouce levé : elle te remonte. Content ou pas. */
async function lifted(G, P) {
  const { swim, diver: D, ui = G.ui } = P;
  ui.caption('Tiana te prend par le bras, et te remonte. Content ou pas');
  const from = swim.p.clone();
  const d2 = D.p.clone();
  swim.hold = true;
  G.shot(from.clone().add(V(2.6, 0.2, 2.6)), from.clone(), { to: V(from.x + 2.6, -0.8, from.z + 2.6), lookTo: V(from.x, -0.5, from.z), time: 3, fov: 52 });
  await ease(G, 2.8, (u) => { swim.p.y = from.y + (-0.25 - from.y) * u; D.p.lerpVectors(d2, V(from.x + 0.7, -0.3, from.z), u); });
  G.audio.fx('breathe');
  await G.wait(1);
  swim.hold = false;
}
const air = (G, P) => { const { swim } = P; if (!swim.under || G.busy) { if (P.lung) { P.lung = false; G.ui.ring(null); } return; } P.lung = true; const v = swim.air; G.ui.ring({ v, lung: true, state: v < 0.3 ? 'stop' : '', text: v <= 0.02 ? 'Tes poumons te remontent' : v < 0.3 ? `Remonte respirer : ${swim.riseName}` : 'Ton souffle' }); };

function reefPlace(G, { air: sky, wet, night }) {
  const S = bay(G, { air: sky, wet, night, box: { x0: -26, x1: 100, z0: -112, z1: -30 }, step: 1.4, reef: { x0: -14, x1: 94, z0: -102, z1: -44, density: G.levelName === 'low' ? 0.8 : 1 } });
  const { root, lagoon } = S;
  const P = { ...S.base, floorAt: (x, z) => lagoon.read(x, z), shadowSpan: 9, spawn: { x: 16, z: -58, yaw: 2.4 }, view: 'Un récif, quelque part' };
  life(S, G, P, { night });
  const canoe = sailCanoe();
  root.add(canoe);
  P.boat = new Rest(S, canoe).at(16, -58, 2.2);
  const yacht = silenceYacht({ lit: night });
  yacht.position.set(HOME.x, 0, HOME.z); root.add(yacht);
  Object.assign(P, { mamy: S.human(MAMY), zaliha: S.human(ZALIHA), tiana: S.human(TIANA), dive: S.human({ ...TIANA, mask: '#d8412c', fins: '#d8412c' }), canoe, yacht });
  P.humans = [P.mamy, P.zaliha, P.tiana, P.dive];
  // le micro, au milieu du rond, et le petit fil jusqu'à la bouée de Mamy
  const k = new Kit();
  const y = lagoon.read(SCAR.x, SCAR.z);
  hydrophone(k, SCAR.x, y, SCAR.z);
  root.add(k.build());
  const float = buoy(0.8);
  float.position.set(SCAR.x + 2.4, 0, SCAR.z + 2);
  root.add(float);
  const line = new Cable(root, 14, '#e9d9a8');
  for (let i = 0; i <= 8; i++) { const u = i / 8; line.add(V(SCAR.x + 2.4 * u, y + 0.5 + (0.1 - y - 0.5) * u ** 1.3, SCAR.z + 2 * u)); }
  const lamp = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex(), color: '#ffb648', transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }));
  lamp.position.set(SCAR.x, y + 0.62, SCAR.z); lamp.scale.setScalar(0.7); root.add(lamp);
  P.fx.push(lamp);
  P.mic = V(SCAR.x, y + 0.62, SCAR.z);
  P.swim = new Swim(G, { lagoon, floor: (a, b) => lagoon.read(a, b) + lagoon.read(a, b, 1) * 0.45, keep(p, v) { for (const [c, lo, hi] of [['x', -16, 92], ['z', -101, -46]]) { if (p[c] < lo) { p[c] = lo; v[c] = Math.max(0, v[c]); } if (p[c] > hi) { p[c] = hi; v[c] = Math.min(0, v[c]); } } } });
  P.swim.boat = P.boat;
  P.swim.bubbles = (q) => P.bubbles.emit(q, 4);
  P.swim.flip = (under) => { if (!under && P.swim.rising && !P.hinted) { P.hinted = true; G.ui.toast('Tes poumons ont décidé pour toi', 'Ils ont raison. On remonte avant d’en avoir envie.'); } };
  P.diver = new Diver(G, P.dive, (a, b) => lagoon.read(a, b));
  P.guide = guide(G, P);
  P.tick = (dt, t) => {
    S.tick(P, dt, t);
    line.update(null, G.camera.position, 0.014);
    lamp.material.opacity = 0.35 + 0.35 * Math.max(0, Math.sin(t * 2.2));
    float.position.y = Math.sin(t * 1.1) * 0.05;
    if (P.swim.on) { P.guide.update(dt); air(G, P); S.water.uWake.value.set(P.swim.p.x, P.swim.p.z, P.swim.under ? 0 : Math.min(0.7, (P.swim.speed ?? 0) / 2), 0); }
  };
  P.S = S;
  return P;
}
let glowMap;
function glowTex() {
  const c = document.createElement('canvas'); c.width = c.height = 64;
  const x = c.getContext('2d'); const g = x.createRadialGradient(32, 32, 0, 32, 32, 32);
  g.addColorStop(0, '#fff'); g.addColorStop(0.3, 'rgba(255,255,255,.4)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64);
  glowMap = new THREE.CanvasTexture(c);
  return glowMap;
}

export const reef = {
  build(G) {
    const P = reefPlace(G, { air: 'lagoon', wet: 'under', night: false });
    const { S } = P;
    const { root, lagoon } = S;
    const on = (x, z, h = 0) => V(x, lagoon.read(x, z) + h, z);
    P.turtle = new Turtle(1.05);
    P.meadow = on(4, -77, 0.32);
    P.turtle.position.copy(P.meadow); P.turtle.root.rotation.y = 0.8;
    root.add(P.turtle.root);
    // la maison des clowns : l'anémone la plus proche du passage
    const near = S.garden.lists.anem.map((i) => i.p).sort((a, b) => far({ x: a[0], z: a[2] }, 25, -72) - far({ x: b[0], z: b[2] }, 25, -72));
    P.anem = V(...near[0]);
    P.clowns = clowns(root, near.slice(0, 5));
    P.parrots = new Shoal(root, 'perroquet', 5, { at: on(39, -67, 0.9), R: 1.8, size: 0.62, speed: 0.6, flat: 0.2, seed: 9 });
    P.sand = new Bubbles(root, 60);
    P.sand.fall = true;
    P.sand.m.material.map.dispose(); P.sand.m.material.map = glowTex(); P.sand.m.material.color.set('#fff3d2'); P.sand.m.material.size = 0.09;
    // le bout du fil coupé
    const cut = new Cable(root, 20, '#8f3f2a');
    for (let i = 0; i < 9; i++) cut.add(on(SCAR.x + 0.6 + i * 0.75, SCAR.z - 0.7 - i * 0.55 - Math.sin(i * 0.9) * 0.4, 0.05));
    // pour expliquer : une chaîne qui tourne autour de son ancre
    P.sweep = new THREE.Group();
    const c = chain([[0, 0, 0], [5, 0.02, 0], [10, 0, 0], [SCAR.r - 0.4, 0.1, 0]], 0.5);
    c.material.color?.set('#ffffff');
    P.sweep.add(c);
    P.sweep.position.copy(on(SCAR.x, SCAR.z, 0.25)); P.sweep.visible = false;
    root.add(P.sweep);
    let bite = 3;
    let v = 0;
    P.subjects = [
      { id: 'tortue', text: 'Une tortue verte. Elle n’a pas demandé la photo, elle a continué à manger', pos: () => (G.place?.sub ? P.turtle.position : null), range: 13, fx: { species: 'tortue' } },
      { id: 'clowns', text: 'Deux poissons-clowns de Madagascar, très en colère', pos: () => (G.place?.sub ? P.anem : null), range: 9, fx: { species: 'clown' } },
      { id: 'perroquets', text: 'Des poissons-perroquets, en train de faire du sable', pos: () => (G.place?.sub ? P.parrots.c : null), range: 13, fx: { species: 'perroquet' } },
      { id: 'recif', text: 'Le récif. Je ne note pas où', pos: () => (G.place?.sub ? V(31, -3, -68) : null), range: 26 },
      { id: 'rond', text: 'Le rond', pos: () => (G.place?.sub ? V(SCAR.x, -5.5, SCAR.z) : null), range: 22 },
    ];
    P.lineShot = (id, n) => {
      const top = [V(SCAR.x - 6, 26, SCAR.z + 27), V(SCAR.x, -4, SCAR.z + 1), { to: V(SCAR.x - 3, 27, SCAR.z + 25), time: 12, fov: 50 }];
      if (id === 'circle7' && ['round', 'rope', 'chain', 'wire'].includes(n)) return top;
      if (id === 'circle7' && n === 'invite') return [P.boat.local(-3, 2.6, -5), V(HOME.x, 4.5, HOME.z), { time: 10, fov: 40 }];
      if (id === 'brief7' && n === 'glad') return [P.boat.local(-2.6, 1.5, 3.4), P.mamy.head(), { time: 8, fov: 38 }];
      return null;
    };
    P.update = function update(dt, t) {
      const P = this; // la copie que le moteur donne au script : c'est elle qui change
      const at = P.swim.on ? P.swim.p : G.camera.position;
      P.tick(dt, t);
      const rush = P.swim.on && P.swim.speed > 1.2 ? 2.2 : 1.3;
      const loud = P.swim.on || P.sub ? alive(at.x, at.z) : 0.7;
      v += (loud - v) * Math.min(1, dt * 1.4);
      P.life = v;
      P.clicks.life = v;
      G.audio.crackle(P.hush ? 0 : (P.sub ? 1 : 0.12) * v);
      P.live(dt, t, at, { scare: at, range: rush });
      P.clowns.update(dt, t, { scare: P.charge ? null : at, near: at });
      P.parrots.m.visible = P.parrots.c.distanceTo(at) < 34;
      P.parrots.update(dt, t, { scare: at, floor: P.floor });
      P.sand.update(dt, t);
      if ((bite -= dt) < 0) { bite = rand(1.2, 3); const q = P.parrots.f[Math.floor(Math.random() * 5)]; if (P.sub && q.p.distanceTo(at) < 14) { G.audio.fx('crunch'); P.sand.emit(q.p, 9); } }
      if (P.beams) P.beams.uK.value = P.sub ? 1 : 0;
      P.turtle.update(dt);
      if (P.sweep.visible) P.sweep.rotation.y += dt * 0.55;
    };
    return P;
  },
  async script(G, P) {
    const { ui, audio, nell, state } = G;
    const { swim, diver: D, guide: L, turtle, boat, mamy, tiana, dive } = P;
    const say = ui.key('use');
    enter(G, P, 'boat');
    boat.board([[nell, -2.5, false, 'sit'], [mamy, 0.1, true, 'sit'], [tiana, 2.1, true, 'sit']]);
    G.cine(true);
    G.shot(boat.local(9, 4.5, 8), boat.local(0, 0.6, 0), { to: boat.local(6, 2.6, 7), time: 8, fov: 46 });
    ui.fade(0, 1.4);
    await G.wait(3);
    await G.say('brief7', { stay: true });
    await G.fade(1, 0.7);
    // --- à l'eau
    P.sit.splice(0, 99, ...P.sit.filter((s) => s.h === mamy));
    tiana.root.visible = false;
    dive.root.visible = true;
    G.actors.Tiana = dive;
    G.withFins = true;
    G.dress();
    const a = boat.local(-2.4, -0.2, -0.6);
    D.place(a.x - 2.6, -0.4, a.z - 2.2, 0);
    swim.place(a.x, -0.2, a.z, Math.atan2(-2.6, -2.2));
    swim.start();
    audio.fx('plunge');
    ui.fade(0, 0.9);
    G.cine(false);
    G.goal('Plonger', `Maintiens ${say} pour descendre. ${ui.key('forward')} pour nager vers où tu regardes. ${swim.riseName} pour remonter.`);
    G.hint();
    let deep = 0;
    await G.until((dt) => { deep = swim.p.y < -1.2 ? deep + dt : 0; return deep > 0.7; });
    G.apply({ species: 'crevette' });
    audio.music('wonder', [0.2, 40]);
    bg(G.think('crackle7'));
    G.goal('Regarder autour de toi', 'La souris, pour regarder. Chaque étincelle, c’est une crevette qui claque.');
    await G.wait(6.5);
    G.goal('Remonter prendre de l’air', `Maintiens ${swim.riseName}. L’anneau, en bas à gauche, c’est ton souffle : on remonte avant qu’il soit vide.`);
    await G.until(() => !swim.under);
    await G.wait(0.8);
    // Loin de la coque : entre deux bordés, on ne voit pas les mains.
    const off = V(swim.p.x - boat.x, 0, swim.p.z - boat.z);
    if (off.length() < 9) {
      L.go(V(16, -0.35, -58).add(V(8.4 - 16, 0, -73.6 + 58).setLength(11)));
      G.goal('Rejoindre Tiana', `Elle t’attend à la surface, un peu plus loin. ${ui.key('forward')} pour nager.`, () => D.p.clone().add(V(0, 0.9, 0)));
      await L.lead(L.to, 3);
    } else { // trop loin pour l'attendre : c'est elle qui vient
      L.gap = Infinity;
      G.goal('Rejoindre Tiana', 'Elle vient vers toi, à la surface.', () => D.p.clone().add(V(0, 0.9, 0)));
      await G.until(() => { const met = swim.p.distanceTo(D.p) < 3; L.go(met ? D.p.clone() : V(swim.p.x + 1.6, -0.35, swim.p.z - 1.6)); return met; });
      L.gap = 6.5;
    }
    G.goal('');
    await L.sign('ok', 1.6);
    const id0 = await answer(G, P, 'Tiana te demande si ça va. Tout va bien : dis-le.');
    G.cine(false);
    ui.caption({ ok: 'Tiana sourit. Avec un tuba, c’est un exploit', up: 'Vous êtes déjà en haut. Tiana regarde le ciel, longtemps', slow: 'Tiana ralentit. Vous ne bougiez pas', look: 'Tiana regarde. C’est toi' }[id0]);

    // --- la tortue
    L.go(V(8.4, -2.7, -73.6));
    G.goal('Suivre Tiana', `Elle t’attend quand tu es loin. ${say} pour plonger, ${swim.riseName} pour respirer. Prends ton temps.`, () => D.p.clone().add(V(0, 0.7, 0)));
    await L.lead(L.to, 4.4);
    L.eye = turtle.position;
    await L.sign('look', 2);
    turtle.graze = true;
    let seen = await answer(G, P, 'Une tortue ! Tiana te la montre. Réponds-lui : tout va bien.');
    while (seen === 'up') { await lifted(G, P); G.cine(false); G.goal('Redescendre voir la tortue', 'Le rond veut dire « tout va bien ». Le pouce, « on remonte ».', () => turtle.position.clone().add(V(0, 0.8, 0))); L.go(V(8.4, -2.7, -73.6)); await L.lead(L.to, 4.6); seen = await answer(G, P, 'Tiana te remontre la tortue. Et cette fois, avec le bon doigt.'); }
    G.cine(false);
    if (seen === 'slow') ui.caption('Doucement, oui. Tiana est d’accord. La tortue aussi');
    if (seen === 'look') ui.caption('« Regarde », dit ta main. Tiana regardait déjà');
    G.goal('Regarder la tortue, sans la gêner', `Reste sur le côté, et jamais au-dessus. ${ui.key('photo')} pour une photo.`, () => turtle.position.clone().add(V(0, 0.9, 0)));
    let close = 0;
    let flee = 0;
    const away = V(0, 0, 0);
    bg(G.until((dt) => { if (P.after7) return true; if (flee > 0 && turtle.graze) { flee -= dt; turtle.go(away, dt, 0.9); if (flee <= 0) turtle.v = 0; } const d = far(swim.p, turtle.position.x, turtle.position.z); close = d < 1.7 ? close + dt : 0; if (close > 0.4 && !D.sign && !G.busy) { close = -6; bg(L.sign('slow', 1.8)); ui.caption('Trop près. La tortue s’écarte, sans un mot'); flee = 2; away.set(turtle.position.x - swim.p.x, 0, turtle.position.z - swim.p.z).setLength(1.6).add(turtle.position); away.y = P.floor(away.x, away.z) + 0.32; } return false; }));
    G.apply({ species: 'tortue' });
    await G.think('turtle7');
    await G.wait(2.5);
    // elle monte prendre une bouffée, une seule
    turtle.graze = false;
    const top = V(P.meadow.x - 2.4, -0.16, P.meadow.z - 2);
    await G.until((dt) => turtle.go(top, dt, 0.85));
    audio.fx('breathe');
    P.bubbles.emit(turtle.position, 5);
    await G.wait(1);
    bg(G.until((dt) => turtle.go(V(P.meadow.x - 5, P.meadow.y, P.meadow.z - 5), dt, 0.8)).then(() => { turtle.graze = true; turtle.v = 0; }));
    await G.think('breath7');
    P.after7 = true;

    // --- les clowns
    const A = P.anem;
    const side = V(A.x - 17, 0, A.z + 74).normalize();
    L.eye = A;
    L.go(V(A.x - side.x * 2.3, Math.min(-0.9, A.y + 0.9), A.z - side.z * 2.3));
    G.goal('Suivre Tiana', 'Vers le récif, à droite. Elle avance quand tu avances.', () => D.p.clone().add(V(0, 0.7, 0)));
    await L.lead(L.to, 4);
    await L.sign('slow', 2);
    G.goal('S’approcher de l’anémone, doucement', 'Elle est ronde, avec plein de doigts clairs. Quelqu’un habite dedans.', () => A.clone().add(V(0, 0.8, 0)));
    await G.until(() => swim.p.distanceTo(A) < 2.5);
    P.charge = true;
    const [c0] = P.clowns.all;
    const home = c0.c.clone();
    G.apply({ species: 'clown' });
    bg(G.think('clown7'));
    audio.fx('bubble');
    let t0 = 0;
    await G.until((dt) => { t0 += dt; const u = Math.max(0, Math.sin(t0 * 2.3)) * 0.72; c0.speed = 2.6; c0.c.lerpVectors(home, swim.p, u); return t0 > 4; });
    c0.c.copy(home); c0.speed = 0.75;
    P.charge = false;

    // --- celui qui fait le sable
    L.eye = P.parrots.c;
    L.go(V(35.4, -1.7, -64.6));
    G.goal('Suivre Tiana', 'Plus loin sur le récif. Écoute : quelqu’un croque.', () => D.p.clone().add(V(0, 0.7, 0)));
    await L.lead(L.to, 4.2);
    await L.sign('look', 1.8);
    G.apply({ species: 'perroquet' });
    await G.think('parrot7');
    await G.wait(1.5);

    // --- là où les étincelles s'arrêtent
    L.eye = null;
    await L.sign('look', 1.6);
    ui.caption('Tiana montre les étincelles, puis ses oreilles, puis le large');
    let lost = 0;
    let help = false;
    const mid = V(SCAR.x, -4.6, SCAR.z);
    G.goal('Aller là où les étincelles s’arrêtent', 'Écoute, et regarde les petits éclairs sur le corail. Il y en a de moins en moins dans une direction.', () => (help ? mid : null));
    let fade = false;
    await G.until((dt) => {
      const d = far(swim.p, SCAR.x, SCAR.z);
      lost += dt;
      if (!help && lost > 17 && d > 24) { help = true; bg(L.sign('look', 1.8)); ui.caption('Tiana montre une direction, avec toute la main'); }
      if (help || d < 27) { if (!L.on2) { L.on2 = true; L.gap = 8; L.go(V(SCAR.x - 12, -3.6, SCAR.z + 6)); } } else if (swim.p.distanceTo(D.p) > 5 && !D.sign) L.go(swim.p.clone().add(V(-1.5, 0.3, 1.8)));
      if (!fade && P.life < 0.5 && d < 29) { fade = true; audio.music(null); bg(G.think('fade7')); }
      return d < 11.5 && swim.under;
    });
    G.goal('');
    await G.until(() => !ui.endLine);
    await G.think('empty7');
    // --- il n'y a plus que soi
    G.goal('Écouter, sous l’eau', 'Ne fais rien. Laisse-toi flotter. Si tu es remonté, replonge.');
    let calm = 0;
    let beat = 0;
    await G.until((dt) => { if (!swim.under) return false; calm += dt; if ((beat -= dt) < 0) { beat = 1.72; audio.heart(2, 0.34); P.pulses.send(swim.p, { a: 0.28, speed: 3.4, far: 7 }); } return calm > 6; });
    await G.think({ name: 'heartName7', kept: 'heartKept7' }[state.flags.heart] ?? 'heartNum7');

    // --- le micro
    G.goal('Regarder la boule de cuivre', 'Au milieu du rond, au fond. Une petite lampe clignote.', P.mic.clone().add(V(0, 0.7, 0)));
    P.spots.push({ id: 'mic', pos: P.mic, label: 'Toucher le micro', r: 2.4, dy: 2.4, if: () => swim.under, run: async () => { P.spots = []; P.got = true; } });
    await G.until(() => P.got);
    G.cine(true);
    swim.hold = true;
    const m = P.mic;
    const dir = swim.p.clone().sub(m).setY(0).normalize();
    swim.place(m.x + dir.x * 1.15, m.y + 0.5, m.z + dir.z * 1.15, Math.atan2(-dir.x, -dir.z));
    swim.sign = 'float';
    const near = () => G.shot(m.clone().add(V(dir.z * 3.1 + dir.x * 0.6, 0.75, -dir.x * 3.1 + dir.z * 0.6)), m.clone().add(V(dir.x * 0.6, 0.45, dir.z * 0.6)), { to: m.clone().add(V(dir.z * 2.5 + dir.x * 0.6, 0.6, -dir.x * 2.5 + dir.z * 0.6)), time: 14, fov: 50 });
    near();
    await G.think('mic7');
    G.cine(false);
    guided(G, true);
    near();
    const tap = tapper(G);
    let n = 0;
    G.goal('Toquer sur le micro', `Appuie sur ${say}, deux fois. Quelqu’un écoute peut-être, là-haut.`);
    ui.ring({ v: 0, lo: 0.01, hi: 0.01, state: 'go', text: 'Toque' });
    await G.until(() => { if (tap()) { n++; audio.fx('thud'); swim.sign = 'reach'; P.pulses.send(m, { a: 1, speed: 7, far: 24 }); ui.ring({ v: n / 2, lo: 0.01, hi: 0.01, state: 'go', text: n < 2 ? 'Encore' : '' }); } return n >= 2; });
    await G.wait(0.5);
    ui.ring(null);
    G.goal('');
    swim.sign = 'float';
    G.shot(m.clone().add(V(-2.5, -0.1, 3)), V(m.x + 1.4, -0.5, m.z + 1.2), { time: 10, fov: 60 });
    await G.wait(2.6);
    boat.at(SCAR.x + 6, SCAR.z + 5.5, -2.4);
    audio.fx('knock2');
    ui.caption('Deux coups sur une coque, très loin au-dessus');
    P.pulses.send(V(m.x + 5, 0, m.z + 5), { a: 1, speed: 7, far: 26 });
    await G.wait(2.2);
    guided(G, false);
    bg(G.think('works7'));
    swim.sign = null; swim.hold = false;
    swim.air = Math.max(swim.air, 0.6);
    D.place(m.x - 3, -3.4, m.z + 3, 1);
    L.go(V(m.x - 1.6, -3, m.z + 1.8));
    await G.until(() => L.near);
    await L.sign('up', 2);
    G.goal('Remonter avec Tiana', `Maintiens ${swim.riseName}. Le pouce : on remonte. Cette fois, c’est le bon.`);
    L.go(V(m.x + 1, -0.3, m.z + 2));
    await G.until(() => !swim.under);
    await G.wait(1.4);
    G.goal('');
    G.cine(true);
    await G.fade(1, 1);

    // --- vu d'en haut
    swim.stop();
    ui.ring(null);
    dive.root.visible = false;
    G.actors.Tiana = tiana;
    G.withFins = false;
    G.dress();
    boat.at(62, -57, 2.7);
    boat.board([[nell, -2.5, false], [mamy, 0.1, true], [tiana, 2.1, true]]);
    P.hush = true;
    G.shot(boat.local(7, 3, 6), boat.local(0, 0.8, 0), { time: 8, fov: 46 });
    ui.fade(0, 1);
    await G.wait(1.6);
    await G.say('circle7', { stay: true, on: async (id) => { P.sweep.visible = ['rope', 'chain'].includes(id); if (id === 'chain') audio.fx('grate'); if (id === 'invite') audio.motor(0.45); } });
    G.save();
    G.cine(true);
    await G.fade(1, 1.3);
    return 'silence';
  },
};

// ------------------------------------------------------------ 4. à bord du « Silence »
/** Le voilier où l'on marche. `o` : où il est posé. */
function deckPlace(S, G, { lit, gen = true, x, z }) {
  const yacht = silenceYacht({ lit, gen });
  yacht.position.set(x, 0, z);
  S.root.add(yacht);
  const at = (a, b, c) => V(x + a, DECK + b, z + c);
  return {
    yacht, at, ground: () => DECK, solids: DECK_SOLIDS.map((s) => ({ ...s, x: s.x + x, z: s.z + z })), step: () => 'wood', pace: 1.7, run: false, camDist: 3.4,
    keep(p) { const c = Math.max(-9.9, Math.min(8.6, p.z - z)); p.z = z + c; const w = Math.max(0.2, beam(SIZE.L, SIZE.W, SIZE.stern, c) - 0.42); p.x = x + Math.max(-w, Math.min(w, p.x - x)); },
  };
}

export const silence = {
  build(G) {
    const S = bay(G, { air: 'moored', wet: 'undernight', box: { x0: -20, x1: 100, z0: -112, z1: -24 }, step: 1.6, reef: { x0: 12, x1: 88, z0: -96, z1: -48, density: 0.7 }, fleet: NEIGH });
    const { root } = S;
    S.water.uDay.value = 0.75;
    aqua.uCa.value = 0.3;
    const Y = deckPlace(S, G, { x: HOME.x, z: HOME.z });
    const P = { ...S.base, ...Y, shadowSpan: 12, spawn: { x: HOME.x + 1.75, z: HOME.z - 7.4, yaw: 0 }, view: 'Le pont du « Silence »' };
    life(S, G, P, { night: true });
    P.dust.m.visible = false;
    P.fx = [P.clicks.m];
    const at = Y.at;
    // la table : une carte, un chèque, quatre petites bouées, et des verres qui tremblent
    const k = new Kit();
    k.at(HOME.x, DECK + 0.745, HOME.z - 4.3).box(0.62, 0.006, 0.46, '#efe3c4', 0.12, 0, 0.3, { r: [0, 0.2, 0] }).box(0.2, 0.006, 0.12, '#8fc7cf', 0.05, 0.006, 0.32, { r: [0, 0.5, 0] }).box(0.12, 0.006, 0.1, '#7a5a3c', 0.24, 0.006, 0.24).box(0.3, 0.006, 0.13, '#dfeede', -0.34, 0, -0.1, { r: [0, -0.3, 0] }).box(0.13, 0.012, 0.012, '#23405f', -0.3, 0.008, -0.2, { r: [0, 0.5, 0] });
    for (let i = 0; i < 4; i++) k.ball(0.045, '#f2c230', 0.3 + (i % 2) * 0.12, 0.045, -0.3 - (i > 1 ? 0.12 : 0), { seg: 9, seg2: 7 });
    k.at();
    root.add(k.build());
    P.cups = [[-0.3, -0.5], [0.05, -0.56], [-0.42, 0.42], [0.42, 0.52]].map(([x, z]) => { const c = new Kit().cyl(0.035, 0.028, 0.09, '#cfe4e6', 0, 0, 0, { seg: 9 }).cyl(0.03, 0.026, 0.05, '#c98a4a', 0, 0.01, 0, { seg: 9 }).build(); c.position.copy(at(x, 0.745, z - 4.3)); root.add(c); return c; });
    // la bosse que tout le monde évite de regarder : le gros bouton
    P.button = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.115, 0.07, 20).rotateX(Math.PI / 2), new THREE.MeshStandardMaterial({ color: '#d8281c', emissive: '#a01208', emissiveIntensity: 0.6 }));
    P.button.position.copy(at(0, 0.49, -8.43)); root.add(P.button);
    P.puff = new Bubbles(root, 40);
    P.puff.m.material.map.dispose(); P.puff.m.material.map = glowTex(); P.puff.m.material.color.set('#4a4a4c'); P.puff.m.material.size = 0.5; P.puff.m.material.opacity = 0.4;
    // des lanternes, pour quand il fera nuit
    P.lamps = [[-1.3, 1.9, -2.2], [1.3, 1.9, -2.2], [0, 2.35, -7.6]].map((q) => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex(), color: '#ffcf8a', transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false })); s.position.copy(at(...q)); s.scale.setScalar(0.9); root.add(s); return s; });
    P.lamp = new THREE.PointLight('#ffbe78', 0, 16, 1.4); P.lamp.position.copy(at(0, 2.3, -4)); root.add(P.lamp);
    Object.assign(P, { mamy: S.human(MAMY), zaliha: S.human(ZALIHA), tiana: S.human(TIANA), rado: S.human(RADO), hum: 1 });
    P.humans = [P.mamy, P.zaliha, P.tiana, P.rado];
    P.subjects = [{ id: 'silence2', text: 'Un voilier qui s’appelle « Silence »', pos: () => at(0, 6, 3.4), range: 20 }];
    P.lineShot = (id, n) => {
      if (id === 'aboard7' && n === 'button') return [at(1.7, 1.5, -6.4), at(0, 0.5, -8.6), { to: at(1.1, 1.2, -6.9), time: 6, fov: 44 }];
      if (id === 'hull7' && n === 'reef') return [V(26, -1.7, -60), V(31, -3.6, -68), { to: V(27, -1.9, -61.5), time: 9, fov: 60 }];
      if (id === 'hull7' && n === 'two') return [V(52, -2.9, -66), V(SCAR.x, -5.6, SCAR.z), { to: V(54.5, -3.1, -68), time: 12, fov: 60 }];
      if (id === 'offer7' && ['but', 'zal'].includes(n)) return [at(0.9, 1.75, -3.1), at(n === 'but' ? -0.2 : 0.25, 0.72, -4.35), { to: at(0.8, 1.6, -3.3), time: 9, fov: 44 }];
      return null;
    };
    let puff = 0;
    P.update = function update(dt, t) {
      const P = this; // la copie que le moteur donne au script : c'est elle qui change
      S.tick(P, dt, t);
      const c = G.camera.position;
      P.clicks.life = P.sub ? alive(c.x, c.z) : 0;
      P.clicks.update(dt, c, 16);
      G.audio.crackle((P.sub ? 1 : P.ear ?? 0) * (P.hum > 0.1 ? 0 : 1) * (P.sub ? alive(c.x, c.z) : 1));
      P.cups.forEach((g, i) => { g.position.y = DECK + 0.745 + Math.abs(Math.sin(t * 57 + i * 2)) * 0.006 * P.hum; g.rotation.y = t * 0.3 * (i % 2 ? 1 : -1) * P.hum; });
      if (P.hum > 0.4 && (puff -= dt) < 0) { puff = 0.16; P.puff.emit(at(0.55, 1.45, -9.05), 1); }
      P.puff.update(dt * 0.9, t);
      P.puff.p.forEach((_, i) => { if (i % 3 === 1 && P.puff.p[i] > 4.6) P.puff.p[i] = -999; });
      P.lamps.forEach((s, i) => { s.material.opacity = (P.dusk ?? 0.25) * (0.85 + 0.15 * Math.sin(t * 3 + i * 2)); });
      P.lamp.intensity = (P.dusk ?? 0) * 30;
      S.stars.material.opacity = (P.dusk ?? 0) * 0.85;
      S.water.uDay.value = 0.75 - 0.55 * (P.dusk ?? 0);
    };
    P.puff.update = function up(dt, t) { this.a.forEach((b, j) => { if (b.t > 3) { this.p[j * 3 + 1] = -999; return; } b.t += dt; this.p[j * 3 + 1] += dt * 0.8; this.p[j * 3] += dt * 0.5 + Math.sin(t * 2 + b.x) * dt * 0.1; }); this.m.geometry.attributes.position.needsUpdate = true; };
    P.S = S;
    return P;
  },
  async script(G, P) {
    const { ui, audio, nell } = G;
    const { at, mamy, zaliha, tiana, rado } = P;
    const { once } = tools(G, P);
    enter(G, P, 'boat');
    const put = (h, x, z, yaw, want = 'stand', dy = 0) => person(P, h, HOME.x + x, DECK + dy, HOME.z + z, yaw, want);
    put(rado, -0.95, -6.05, Math.PI - 0.5);
    put(zaliha, 1.66, -4.5, -Math.PI / 2, 'sit', 0.07);
    put(mamy, -1.66, -3.5, Math.PI / 2, 'sit', 0.07);
    put(tiana, -1.66, -4.7, Math.PI / 2, 'sit', 0.07);
    [zaliha, mamy, tiana].forEach((h) => { h.solid = false; });
    audio.motor(0.6);
    G.cine(true);
    G.shot(V(HOME.x + 24, 5, HOME.z - 22), V(HOME.x, 5.5, HOME.z), { to: V(HOME.x + 17, 3.6, HOME.z - 18), lookTo: V(HOME.x, 4, HOME.z), time: 9, fov: 50 });
    ui.fade(0, 1.8);
    ui.caption('Un moteur ronfle, très fort');
    await title(G, 'Le « Silence »', 'En fin de journée', 5);
    G.cine(false);
    await G.say('aboard7');
    G.save();
    G.goal('Éteindre le groupe électrogène', 'Un coffre gris, tout à l’arrière du bateau, avec un gros bouton rouge.', at(0, 0.9, -8.5));
    await once('button', at(0, 0.6, -8.45), 'Appuyer sur le gros bouton rouge', 1.7);

    // --- et tout s'arrête
    G.cine(true);
    ui.goal('');
    person(P, nell, HOME.x, DECK, HOME.z - 7.75, Math.PI, 'reach');
    rado.face(V(HOME.x, 0, HOME.z + 40));
    G.shot(at(0.75, 0.95, -7.3), at(0, 0.45, -8.45), { to: at(0.5, 0.75, -7.7), time: 4, fov: 40 });
    await G.wait(1.5);
    audio.fx('button');
    P.button.position.z -= 0.05;
    P.button.material.emissiveIntensity = 0;
    await ease(G, 1.5, (u) => { P.hum = 1 - u; if (u < 0.96) audio.motor(0.6 * (1 - u) + 0.01); });
    P.hum = 0;
    audio.motor(0);
    audio.music(null);
    audio.ambience('deck');
    nell.want = 'stand';
    G.shot(V(HOME.x + 17, 3.2, HOME.z - 18), V(HOME.x, 4, HOME.z), { to: V(HOME.x + 25, 6, HOME.z - 25), lookTo: V(HOME.x, 7, HOME.z), time: 14, fov: 50, ease: false });
    P.air = 'starsea';
    G.sky.blend('starsea', 9);
    bg(ease(G, 9, (u) => { P.dusk = u; }));
    await G.wait(3.6);
    ui.caption('Rien. Une drisse, quelque part. De l’eau contre du bois');
    await G.wait(4.6);
    person(P, nell, HOME.x + 0.9, DECK, HOME.z - 6.1, -Math.PI / 2);
    G.cine(false);
    await G.say('hush7');
    G.goal('Poser l’oreille sur le pont', 'Le long du roufle, n’importe où. Là, juste devant la table.', at(1.9, 0.4, -1.9));
    await once('ear', at(1.9, 0.2, -1.9), 'Poser l’oreille sur le pont', 2);

    // --- à travers la coque
    G.cine(true);
    ui.goal('');
    G.nell.hold(null);
    person(P, nell, HOME.x + 1.9, DECK, HOME.z - 2.1, 0, 'lie');
    nell.scripted = true;
    nell.body.rotation.set(Math.PI / 2, 0, 0); nell.body.position.set(0, 0.16, -0.9);
    person(P, rado, HOME.x - 0.9, DECK, HOME.z - 2.6, 0.6, 'crouch');
    G.shot(at(3.1, 1.1, -0.6), at(1.9, 0.12, -1.7), { to: at(2.5, 0.5, -0.7), time: 5, fov: 40 });
    await ease(G, 2.6, (u) => { P.ear = 0.35 * u; });
    ui.caption('Sous le bois, quelque chose grésille');
    await G.wait(1.7);
    await G.fade(1, 0.5, '#04121e');
    P.pulses.send(V(HOME.x, -1.5, HOME.z), { a: 0.9, speed: 9, far: 40 });
    G.shot(V(HOME.x - 4, -1.9, HOME.z - 6), V(38, -3.6, -62), { to: V(33, -1.4, -57), lookTo: V(30, -3.6, -68), time: 11, fov: 64 });
    ui.fade(0, 0.7);
    await G.wait(5);
    ui.caption('Des milliers de petites pinces');
    await G.wait(4.6);
    await G.fade(1, 0.5, '#04121e');
    nell.scripted = false;
    nell.body.rotation.set(0, 0, 0); nell.body.position.set(0, 0, 0);
    person(P, nell, HOME.x + 1.75, DECK, HOME.z - 2.05, -1.2, 'crouch');
    person(P, rado, HOME.x + 1.9, DECK, HOME.z - 0.8, Math.PI, 'crouch');
    P.ear = 0.12;
    G.shot(at(3.4, 1.5, -3), at(1.8, 0.8, -1.4), { time: 5, fov: 46 });
    ui.fade(0, 0.6);
    G.cine(false);
    await G.say('hull7', { stay: true });
    G.save();

    // --- la proposition
    G.cine(true);
    await G.fade(1, 0.6);
    put(rado, -0.02, -6.05, 0, 'stand');
    rado.root.visible = true;
    put(nell, 1.66, -3.3, -Math.PI / 2, 'sit', 0.07);
    nell.scripted = true;
    P.ear = 0.06;
    G.shot(at(3.6, 2.3, -7.4), at(0, 0.8, -4.2), { to: at(3, 2, -7), time: 7, fov: 50 });
    ui.fade(0, 0.8);
    await G.wait(1.8);
    G.cine(false);
    await G.say('offer7', { stay: true });
    G.save();
    G.cine(true);
    G.shot(V(HOME.x - 16, 6, HOME.z - 14), V(HOME.x, 4, HOME.z), { to: V(HOME.x - 24, 11, HOME.z - 22), time: 8, fov: 52 });
    await G.wait(3);
    await G.fade(1, 1.5);
    nell.scripted = false;
    return 'nightsea';
  },
};

// ------------------------------------------------------------ 5. la nuit, sous l'eau
const EAR = [40, -71];
const HORN = [61.5, -77];
export const nightsea = {
  build(G) {
    const P = reefPlace(G, { air: 'starsea', wet: 'undernight', night: true });
    const { S } = P;
    const { root, lagoon } = S;
    const k = new Kit();
    const y = (a) => lagoon.read(...a);
    hydrophone(k, EAR[0], y(EAR) + 0.35, EAR[1]);
    hydrophone(k, HORN[0], y(HORN), HORN[1], { ear: false });
    root.add(k.build());
    P.ear = V(EAR[0], y(EAR) + 1, EAR[1]);
    P.horn = V(HORN[0], y(HORN) + 0.65, HORN[1]);
    P.cable = new Cable(root, 300, '#ffb45c');
    P.small = new Shoal(root, 'larve', 46, { at: P.ear.clone().add(V(3, 1.4, 5)), R: 1.6, size: 0.12, speed: 1.4, flat: 0.6, seed: 21, glow: 0.75 });
    P.small.shown = 0;
    P.torch = new THREE.PointLight('#cfe6ff', 0, 11, 1.2);
    root.add(P.torch);
    P.boat.at(47, -58.5, 2.6);
    P.stir = [];
    // les étincelles autour de la bouche, une fois le fil posé
    const spots = Array.from({ length: 90 }, () => { const a = Math.random() * 6.3; const R = Math.sqrt(Math.random()) * 9; const [x, z] = [HORN[0] + Math.cos(a) * R, HORN[1] + Math.sin(a) * R]; return [x, lagoon.read(x, z), z]; });
    P.new = new Clicks(root, spots, 60); P.new.life = 0; P.new.u.uC.value.set('#8fe9ff'); P.fx.push(P.new.m); P.new.m.visible = false;
    P.lineShot = (id, n) => {
      if (id !== 'live7') return null;
      if (['start', 'six', 'cold', 'if', 'who'].includes(n)) return [P.boat.local(0.75, 1.15, -1.75), P.boat.local(0.05, 0.72, -1.2), { to: P.boat.local(0.6, 1.05, -1.65), time: 12, fov: 38 }];
      if (n === 'why') return [V(30, 7, -40), V(52, 1, -62), { to: V(27, 10, -34), time: 14, fov: 46 }];
      if (n === 'whale') return [V(56, 2.4, -46), V(60, 5, -140), { to: V(56, 3.4, -44), time: 14, fov: 52 }];
      if (n === 'b') return [V(35, -1.7, -64), V(EAR[0], -3.4, EAR[1]), { time: 10, fov: 56 }];
      return null;
    };
    // le petit haut-parleur de Mamy, gros comme une boîte de sardines
    const box = new Kit().box(0.2, 0.13, 0.09, '#c9482f', 0, 0, 0).cyl(0.045, 0.045, 0.02, '#2a2622', 0, 0.02, 0.045, { r: [Math.PI / 2, 0, 0], p: [-0.03, 0.065, 0.048] }).box(0.05, 0.015, 0.02, '#e8c67a', 0.065, 0.08, 0.045).cyl(0.004, 0.004, 0.3, '#c9cfcc', 0.08, 0.12, 0).build();
    box.position.set(0.05, 0.62, -1.2); box.rotation.y = Math.PI + 0.35; P.canoe.add(box);
    P.radio = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex(), color: '#7fe08a', transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }));
    P.radio.scale.setScalar(0.1); P.radio.position.set(0.1, 0.72, -1.27); P.canoe.add(P.radio);
    const hand = V(0, 0, 0);
    P.hand = hand;
    let v = 0;
    P.update = function update(dt, t) {
      const P = this; // la copie que le moteur donne au script : c'est elle qui change
      P.tick(dt, t);
      const { swim } = P;
      const at = swim.on ? swim.p : G.camera.position;
      const s = swim.speed ?? 0;
      const f = V(Math.sin(swim.yaw), 0, Math.cos(swim.yaw));
      hand.copy(swim.p).addScaledVector(f, 0.55).add(V(-f.z * 0.25, -0.18, f.x * 0.25));
      P.stir.length = 0;
      if (swim.on) {
        const w = 0.35 + Math.min(1.2, s);
        P.stir.push([hand, 0.95, w], [swim.p.clone().addScaledVector(f, -1.1), 1.05, w * 1.2], [swim.p.clone().add(V(f.z * 0.5, -0.1, -f.x * 0.5)), 0.8, w], [P.diver.p, 1.2, 0.25 + P.diver.v]);
        P.torch.color.set('#cfe6ff'); P.torch.intensity = 7; P.torch.position.copy(swim.p).addScaledVector(f, 1.6).add(V(0, 0.5, 0));
      } else { P.torch.color.set('#ffbe78'); P.torch.intensity = P.sub ? 0 : 9; P.torch.position.copy(P.boat.local(0.5, 1.75, -1.5)); } // la lampe de Mamy, au bout de son crochet
      const a = alive(at.x, at.z);
      const near = P.linked ? smooth(17, 4, far(at, ...HORN)) : 0;
      v += (Math.max(a, near * 0.8) - v) * Math.min(1, dt * 1.6);
      P.clicks.life = a * 0.8;
      P.new.life = P.linked ? 0.8 : 0;
      P.new.update(dt, at, 14);
      G.audio.crackle(P.hush ? 0 : (P.sub ? 0.9 : 0.1) * v);
      P.live(dt, t, at, { stir: P.stir });
      P.small.m.visible = P.small.shown > 0.02 && Boolean(P.sub);
      P.small.update(dt, t, { floor: P.floor, eye: G.camera.position, always: P.small.shown > 0.02 }); // ils suivent aussi quand Nell respire en haut
      P.cable.update(P.carry ? hand : null, G.camera.position, 0.026);
      P.radio.material.opacity = P.on ? 0.5 + 0.5 * Math.random() : 0;
    };
    return P;
  },
  async script(G, P) {
    const { ui, audio, nell, state } = G;
    const { swim, diver: D, guide: L, boat, mamy, zaliha, tiana, dive, small } = P;
    const key = ui.key('use');
    enter(G, P, 'nightsea');
    const crew = () => boat.board([[nell, -2.5, false], [zaliha, -0.62, true, 'sit', 0.02], [mamy, 0.75, true], [tiana, 2.3, true]]);
    crew();
    G.cine(true);
    G.shot(V(30, 9, -36), V(54, 0, -66), { to: V(37, 4.6, -46), lookTo: V(48, 0.8, -59), time: 9, fov: 52 });
    ui.fade(0, 2);
    await title(G, 'La même nuit', 'Les moteurs dorment. Les petits rentrent.', 5.5);
    audio.fx('buzz');
    G.cine(false);
    await G.say('noro7', { phone: true, stay: true });
    nell.want = 'sit';
    await G.say('plan7', { stay: true });
    G.save();
    G.cine(true);
    await G.fade(1, 0.8);

    // --- dans le noir, avec des ailes
    P.sit.splice(0, 99, ...P.sit.filter((s) => s.h === mamy || s.h === zaliha));
    tiana.root.visible = false; dive.root.visible = true; G.actors.Tiana = dive;
    G.withFins = true;
    G.dress();
    D.place(43.4, -0.6, -63.6, 0);
    swim.place(43.7, -0.2, -63.2, Math.atan2(-1.6, -2));
    swim.top = 1.5; swim.breath = 44;
    swim.start();
    audio.fx('plunge');
    G.cine(false);
    ui.fade(0, 1.2);
    const E = P.ear;
    L.eye = E;
    L.go(E.clone().add(V(-1.5, 0.5, 1.5)));
    G.goal('Descendre avec Tiana jusqu’à l’oreille', `Une boule de cuivre, posée sur le récif vivant. ${key} pour plonger, ${swim.riseName} pour respirer.`, E.clone().add(V(0, 0.7, 0)));
    await G.until(() => swim.p.y < -1.1);
    audio.music('wonder', [1.5, 50]);
    bg(G.think('glow7'));
    P.spots.push({ id: 'ear', pos: E, label: 'Brancher le fil sur l’oreille', r: 2.3, dy: 2.4, if: () => swim.under, run: async () => { P.spots = []; P.plug = 1; } });
    await G.until(() => P.plug);
    G.cine(true);
    const d = swim.p.clone().sub(E).setY(0).normalize();
    swim.place(E.x + d.x * 1.1, E.y + 0.45, E.z + d.z * 1.1, Math.atan2(-d.x, -d.z));
    swim.sign = 'reach';
    G.shot(E.clone().add(V(d.z * 2.2 + d.x, 0.6, -d.x * 2.2 + d.z)), E.clone().addScaledVector(d, 0.4), { time: 6, fov: 48 });
    await G.wait(1.1);
    audio.fx('clip');
    P.pulses.send(E, { a: 1, speed: 6, far: 18 });
    P.cable.add(E);
    P.carry = true;
    small.shown = 1;
    small.c.copy(E).add(V(4, 1.6, 5));
    await G.wait(1.4);
    swim.sign = null;
    G.cine(false);
    G.save();

    // --- le fil, et ceux qui suivent
    const H = P.horn;
    L.eye = H;
    L.gap = 7;
    L.go(H.clone().add(V(-1.6, 0.8, 1.6)));
    G.goal('Porter le fil jusqu’à la bouche, au milieu du rond', 'Nage lentement, sans courir : si tu ne te presses pas, les petits te suivent.', H.clone().add(V(0, 0.8, 0)));
    let trust = 0;
    let told = false;
    let ran = -20;
    P.spots.push({ id: 'horn', pos: H, label: 'Brancher le fil sur la bouche', r: 2.3, dy: 2.6, if: () => swim.under, run: async () => { P.spots = []; P.plug = 2; } });
    await G.until((dt) => {
      const last = P.cable.pts.at(-1);
      if (last.distanceTo(P.hand) > 0.55) { const q = P.hand.clone(); q.y = Math.max(P.floor(q.x, q.z) + 0.1, q.y - 0.5); P.cable.add(q); }
      P.cable.pts.forEach((q, i) => { if (i && i < P.cable.pts.length - 2) q.y = Math.max(P.floor(q.x, q.z) + 0.08, q.y - dt * 0.35); });
      const fast = swim.speed > 1.75;
      trust = Math.max(0, Math.min(1, trust + dt * (fast ? -0.9 : swim.under ? 0.22 : 0.05)));
      if (fast && trust < 0.5 && G.t - ran > 9) { ran = G.t; small.fear = 1; if (!told) { told = true; bg(G.think('fast7')); } else ui.caption('Ils ont filé. Ils reviennent'); }
      if (trust > 0.6 && !P.met) { P.met = true; bg(G.think('small7')); }
      const back = V(-Math.sin(swim.yaw), 0, -Math.cos(swim.yaw));
      const want = swim.p.clone().addScaledVector(back, 1.5 + (1 - trust) * 5).add(V(0, -0.1 + (1 - trust) * 0.6, 0));
      want.y = Math.min(-0.6, want.y);
      small.c.lerp(want, Math.min(1, dt * (0.35 + trust * 1.5)));
      small.R = 0.9 + (1 - trust) * 1.6;
      return P.plug === 2;
    });
    G.cine(true);
    G.goal('');
    const e = swim.p.clone().sub(H).setY(0).normalize();
    swim.place(H.x + e.x * 1.15, H.y + 0.5, H.z + e.z * 1.15, Math.atan2(-e.x, -e.z));
    swim.sign = 'reach';
    G.shot(H.clone().add(V(e.z * 3 + e.x * 1.4, 0.9, -e.x * 3 + e.z * 1.4)), H.clone().add(V(0, 0.2, 0)), { to: H.clone().add(V(e.z * 5 + e.x * 2, 1.9, -e.x * 5 + e.z * 2)), time: 14, fov: 54 });
    audio.music(null);
    await G.wait(1.2);
    audio.fx('clip');
    P.cable.add(H);
    P.carry = false;
    await G.wait(1.4);
    P.linked = true;
    for (let i = 0; i < 4; i++) after(P, i * 1.7, () => P.pulses.send(H, { a: 1, speed: 5.5, far: 22 }));
    ui.caption('Le rond se met à grésiller, avec la voix du voisin');
    const c0 = small.c.clone();
    small.R = 1.5;
    bg(ease(G, 5, (u) => { small.c.lerpVectors(c0, H.clone().add(V(0.8, 0.5, -0.6)), u); }));
    await G.wait(4.4);
    ui.caption('Les petits s’arrêtent. Ils écoutent');
    await G.wait(3.6);
    G.apply({ clue: 'relay6' });
    ui.toast('Relais secondaire : Nosy Be', 'Il ne garde rien. Il passe à nouveau.');
    audio.fx('good');
    G.save();
    swim.sign = null;
    G.cine(false);
    swim.air = Math.max(0.6, swim.air);
    await L.sign('up', 1.8);
    L.go(V(H.x - 2, -0.35, H.z + 3));
    G.goal('Remonter', `Maintiens ${swim.riseName}. Doucement : il y a du monde, maintenant.`);
    await G.until(() => !swim.under);
    await G.wait(1.2);
    G.goal('');
    G.cine(true);
    await G.fade(1, 1);

    // --- en direct
    swim.stop();
    ui.ring(null);
    dive.root.visible = false; G.actors.Tiana = tiana;
    G.withFins = false;
    G.dress();
    boat.at(58, -64, 2.6);
    crew();
    P.hush = true;
    P.on = true;
    G.shot(boat.local(5, 2.2, 5), boat.local(0, 0.8, 0), { to: boat.local(4, 1.9, 4), time: 7, fov: 44 });
    ui.fade(0, 1.2);
    await G.wait(1.5);
    audio.fx('crackle');
    ui.caption('Le haut-parleur de Mamy s’allume tout seul');
    await G.wait(2.2);
    G.cine(false);
    delete G.actors.Dera;
    await G.say('live7', { stay: true, on: async (n) => {
      if (n === 'a') { ui.hush(); audio.fx('knock2'); P.pulses.send(boat.local(0, -0.3, 0), { a: 1, speed: 8, far: 30 }); await G.wait(1.9); }
      if (n === 'b') { ui.hush(); P.hush = false; G.shot(V(34, -1.6, -63), V(EAR[0], -3.2, EAR[1]), { to: V(35.5, -2, -65.5), time: 7, fov: 58 }); P.pulses.send(P.ear, { a: 1, speed: 5, far: 24 }); await G.wait(3.6); }
      if (n === 'who') P.hush = true;
      if (n === 'c') { ui.hush(); await G.wait(3); }
      if (n === 'whale') { ui.hush(); audio.whale(0.16, V(60, -6, -150)); G.shot(V(56, 2.4, -46), V(60, 5, -140), { to: V(56, 3.4, -44), time: 14, fov: 52 }); ui.caption('Une baleine chante, très loin'); P.pulses.send(V(60, -2, -96), { a: 1, speed: 11, far: 60 }); await G.wait(3.6); }
      if (n === 'gone') { P.on = false; audio.fx('recoff'); }
    } });
    G.save();
    G.cine(true);
    P.on = false;
    G.shot(boat.local(-1.5, 1.6, -0.4), nell.head(), { to: boat.local(-1.2, 1.5, -0.8), time: 9, fov: 36 });
    await G.think(closed4(state) ? 'closedTurned' : 'closedRaised');
    G.cine(false);
    await G.say('told7', { phone: true, stay: true });
    G.save();
    G.cine(true);
    G.shot(V(44, 3, -50), V(58, 1, -66), { to: V(38, 10, -40), lookTo: V(60, 8, -80), time: 8, fov: 52 });
    await G.wait(3.4);
    await G.fade(1, 1.6);
    return 'sails';
  },
};

// ------------------------------------------------------------ 6. l'aube, sans moteur
export const sails = {
  build(G) {
    const low = G.state.flags.reef7 === 'refuse';
    const S = bay(G, { air: 'starsea', night: true, fleet: [], hills: false });
    const { root } = S;
    for (const [x, z, R, H, seed] of [[-210, -300, 90, 34, 6], [120, -380, 120, 44, 2], [-390, 60, 90, 26, 3], [330, 190, 60, 16, 5]]) { const h = hill({ R, H, seed, color: '#6f8f9a', dark: '#5b7a88' }); h.position.set(x, 0, z); root.add(h); }
    S.water.uGlow.value = 0;
    S.water.uMove.value.set(40, -1090); // plus rien sous la coque que du bleu
    S.water.uSee.value = 0;
    const P = { ...S.base, low, shadowSpan: 14, view: 'L’aube, à la voile' };
    Object.assign(P, { mamy: S.human(MAMY), zaliha: S.human(ZALIHA), tiana: S.human(TIANA), rado: S.human(RADO) });
    P.humans = [P.mamy, P.zaliha, P.tiana, P.rado];
    if (low) {
      const canoe = sailCanoe();
      root.add(canoe);
      P.boat = new Rest(S, canoe).at(0, 0, 0);
      P.hoist = (u) => { canoe.userData.sail.up = 0.08 + 0.92 * u; canoe.userData.sail.full = smooth(0.6, 1, u); };
      P.at = (x, y, z) => V(x, y, z);
      P.spawn = { x: 0, z: -2.5, yaw: 0 };
      P.ground = () => 0;
    } else {
      const Y = deckPlace(S, G, { lit: true, x: 0, z: 0 });
      Object.assign(P, Y, { hoist: (u) => Y.yacht.userData.set(u), spawn: { x: 2, z: 2.6, yaw: Math.PI }, solids: [...Y.solids] });
    }
    P.whale = new Whale(1.05);
    P.whale.root.visible = false;
    root.add(P.whale.root);
    P.spray = new THREE.Points(new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(new Float32Array(90 * 3).fill(-99), 3)), new THREE.PointsMaterial({ map: glowTex(), color: '#fff4ea', size: 1.25, transparent: true, opacity: 0.75, depthWrite: false }));
    P.spray.frustumCulled = false; P.spray.renderOrder = 4; root.add(P.spray);
    const drops = Array.from({ length: 90 }, () => ({ t: 9, v: V(0, 0, 0) }));
    const sp = P.spray.geometry.attributes.position;
    let di = 0;
    P.blow = (q, n, w, h) => { for (let i = 0; i < n; i++) { const j = di++ % 90; drops[j].t = 0; drops[j].v.set(rand(-w, w), rand(h * 0.5, h), rand(-w, w)); sp.setXYZ(j, q.x + rand(-0.2, 0.2), q.y, q.z + rand(-0.2, 0.2)); } };
    P.subjects = [{ id: 'baleine', text: 'Un grand dos, à l’aube', pos: () => (P.whale.root.visible ? P.whale.root.position.clone().setY(0.6) : null), range: 60, fx: { species: 'baleine' } }, { id: 'aube', text: 'L’horizon, qui s’est poussé', pos: () => P.at(6, 3, 60), range: 90 }];
    P.way = 0;
    P.update = function update(dt, t) {
      const P = this; // la copie que le moteur donne au script : c'est elle qui change
      S.tick(P, dt, t);
      const s = S.water.uMove.value;
      s.y += dt * P.way; // la mer défile : c'est nous qui avançons
      if (s.y > -600) s.y -= 900;
      if (!low) { P.yacht.userData.tick(dt); P.yacht.position.y = 0; }
      S.water.uWake.value.set(0, low ? -5 : -11.5, P.way / 4, 0);
      P.whale.update(dt, 0.7);
      drops.forEach((d, j) => { if (d.t > 2.4) { sp.setY(j, -99); return; } d.t += dt; d.v.y -= dt * 3.4; d.v.multiplyScalar(1 - dt * 0.7); sp.setXYZ(j, sp.getX(j) + (d.v.x + 0.5) * dt, sp.getY(j) + d.v.y * dt, sp.getZ(j) + d.v.z * dt - P.way * dt * 0.4); });
      sp.needsUpdate = true;
    };
    P.S = S;
    return P;
  },
  async script(G, P) {
    const { ui, audio, nell } = G;
    const { low, at, mamy, zaliha, tiana, rado, whale } = P;
    enter(G, P, 'dawnsea');
    P.hoist(0);
    const { uDay } = P.S.water;
    if (low) { P.boat.board([[nell, -2.5, false], [mamy, 0.35, true], [zaliha, 1.7, true], [tiana, 2.9, false]]); rado.root.visible = false; } else {
      person(P, nell, 2, DECK, 2.7, -1.2);
      person(P, mamy, 2.05, DECK, 4.3, -2.6);
      person(P, rado, 0, DECK, -7.5, 0);
      person(P, zaliha, 1.66, DECK + 0.07, -4.2, -Math.PI / 2, 'sit');
      person(P, tiana, 0.1, DECK, 8, 0);
      rado.want = 'drive'; rado.want = 'reach';
    }
    G.cine(true);
    G.sky.blend('milk', 26, [0.42, -0.05, 0.88]);
    P.air = 'milk';
    bg(ease(G, 24, (u) => { uDay.value = 0.35 + 0.65 * u; P.S.stars.material.opacity = 0.85 * (1 - u) ** 2; }));
    G.shot(at(low ? 9 : 24, low ? 3 : 4, low ? 9 : 20), at(0, low ? 1.2 : 4, 0), { to: at(low ? 7 : 19, low ? 2.4 : 3, low ? 8 : 17), time: 9, fov: 50 });
    ui.fade(0, 2.4);
    await title(G, 'L’aube', low ? 'Sur la pirogue de Mamy' : 'À bord du « Silence », qui n’a jamais navigué sans son moteur', 6);
    G.cine(false);
    await G.say('dawn7', { stay: true });
    G.save();

    // --- hisser
    guided(G, true);
    G.goal('Hisser la voile', `Appuie sur ${ui.key('use')} quand le cercle se ferme et que Mamy dit « Tire ! ».`);
    G.hint();
    G.shot(low ? at(4.6, 1.8, -3.4) : at(6.6, 2.6, -5.6), low ? at(0.6, 2.1, 1) : at(0.4, 6.4, 3), { to: low ? at(4, 1.7, -3.8) : at(6, 2.4, -6.6), lookTo: low ? at(0.6, 2.4, 1) : at(0.4, 7.4, 3), time: 26, fov: low ? 56 : 66 });
    let up = 0;
    let goal = 0;
    let held = true;
    audio.music('calm', [0.5, 40]);
    for (let n = 0; goal < 0.99 && n < 14; n++) {
      let t = 0;
      let hit = null;
      let late = false;
      nell.want = low ? 'sit' : 'pull';
      await G.until((dt) => {
        t += dt;
        const now = G.act('use') || G.keys.has('Space');
        if (now && !held && hit === null && t > 0.5) { late = t > 1.5; hit = Math.abs(t - 1.5) < 0.42; if (hit) { audio.fx('haul'); goal = Math.min(1, goal + 0.17); nell.want = low ? 'pull' : 'hoist'; } }
        held = now;
        if (t > 1.2 && t - dt <= 1.2) { ui.caption('Mamy : « Tire ! »'); mamy.talking = 0.4; if (!low) mamy.want = 'hoist'; }
        if (t > 1.95 && t - dt <= 1.95) { mamy.want = low ? 'sit' : 'pull'; if (hit === null) goal = Math.min(1, goal + 0.06); }
        up += (goal - up) * Math.min(1, dt * 3.2);
        P.hoist(up);
        ui.pull(hit !== null || t > 2 ? (hit ? 1 : 2.4) : Math.max(1, 1 + (1.5 - t) * 1.3), hit ? 'Elle monte !' : hit === false ? (late ? 'Un peu tard : tire dès que le cercle se ferme' : 'Trop tôt : attends que le cercle se ferme') : 'Attends… et tire', hit);
        return t >= 2.3;
      });
    }
    ui.pull(null);
    G.goal('');
    ui.hush();
    await ease(G, 1.2, (u) => { P.hoist(up + (1 - up) * u); });
    audio.fx('sail');
    ui.caption('La voile se gonfle, d’un coup');
    nell.want = low ? 'sit' : 'stand'; mamy.want = low ? 'sit' : 'stand';
    audio.music(null);
    bg(ease(G, 6, (u) => { P.way = 4.2 * u; audio.gust(0.35 * u); }));
    G.shot(at(low ? 8 : 20, low ? 1.6 : 2.2, low ? 12 : 26), at(0, low ? 1.6 : 6.5, 0), { to: at(low ? 10 : 26, low ? 3 : 7, low ? 6 : 6), lookTo: at(0, low ? 1.8 : 7, 2), time: 10, fov: 54 });
    await G.wait(7.5);
    guided(G, false);

    // --- et on se tait
    if (low) { perch(G, { eye: 1.5, dist: 4.8 }); G.yaw = Math.PI + 0.3; G.pitch = -0.08; } else { person(P, nell, 2.15, DECK, 4.6, 0.3); G.yaw = Math.PI + 0.35; }
    G.goal('Écouter le vent', low ? 'Il n’y a rien à faire. Regarde où tu veux.' : 'Il n’y a rien à faire. Marche sur le pont, regarde où tu veux.');
    await G.wait(6);
    const w = whale.root;
    const X = low ? 9 : 12.5;
    w.visible = true;
    w.rotation.order = 'YXZ';
    let z = -36;
    let blown = -99;
    let dove = false;
    let t = 0;
    audio.whale(0.05, V(X, -4, -40));
    await G.until((dt) => {
      t += dt;
      z += dt * 3;
      const c = (t % 8.5) / 8.5; // elle respire, elle glisse, elle respire
      const last = z > 9;
      const dip = last ? smooth(9, 25, z) : 0;
      w.position.set(X, -1.75 + Math.sin(c * Math.PI) * 1.5 - dip * dip * 5.8 + dip * 1.2, z);
      w.rotation.set((c - 0.5) * 0.16 + Math.sin(dip * Math.PI * 0.62) * 0.72, 0, 0);
      if (!last && c > 0.3 && t - blown > 7) { blown = t; audio.fx('spout'); P.blow(V(X, 1.3, z + 4.6), 60, 0.6, 6.4); if (!P.saw) { P.saw = true; ui.caption('Un souffle, tout près'); G.apply({ species: 'baleine' }); if (!low) for (const h of [mamy, zaliha, tiana, rado]) h.lookAt = w.position; } }
      if (last && !dove && z > 22) { dove = true; audio.fx('slap'); P.blow(V(X, 0.2, z - 7), 40, 1.3, 3.4); }
      return z > 38;
    });
    w.visible = false;
    await G.wait(2);
    G.goal('');
    await G.think('wall7');
    await G.wait(5);
    G.cine(true);
    G.shot(at(low ? -7 : -15, low ? 2 : 3, low ? -9 : -22), at(0, low ? 2 : 7, 10), { to: at(low ? -9 : -20, low ? 4 : 10, low ? -16 : -38), lookTo: at(0, low ? 2 : 7, 30), time: 9, fov: 50 });
    await G.wait(4.6);
    await G.fade(1, 2, '#f6e6d2');
    G.ride = null;
    return 'moorings';
  },
};

// ------------------------------------------------------------ 7. deux mois plus tard
const MASTS = [...NEIGH, ['cata', -24, 26, 0.5, { L: 12, band: '#a63d2a' }], ['sail', 6, 30, 0.4, { L: 11, band: '#d8a227' }], ['motor', 32, 24, 0.6, { L: 12 }], ['sail', 44, 30, 0.5, { L: 13, band: '#2b4a6b' }], ['cata', -42, 14, 0.6, { L: 13, color: '#e9e4d8', band: '#5b4a3a' }], ['sail', 20, 4, 0.5, { L: 12, band: '#2f7f86' }]];
const FEW = [NEIGH[0], NEIGH[2], NEIGH[4]];
const good = (lagoon, m) => { let bad = 0; for (let r = 0; r <= SWING; r += 1) for (let a = 0; a < 6.28; a += 0.3) if (lagoon.read(m.x + Math.cos(a) * r, m.z + Math.sin(a) * r) > -1.3) bad++; return bad; };

export const moorings = {
  build(G) {
    const r7 = G.state.flags.reef7 ?? 'share';
    const P = beach(G, { air: 'silver', later: true, fleet: r7 === 'open' ? MASTS : r7 === 'refuse' ? [] : FEW });
    const { root, lagoon } = P;
    const y = (x, z) => lagoon.read(x, z);
    P.ways = r7;
    P.stack = [[-2.2, 88.4, 1], [-0.7, 87.8, 1], [0.6, 88.7, 1], [-1.2, 89.6, 0.72]].map(([x, z, s]) => { const b = buoy(s * 1.15); b.position.set(x, y(x, z) + 0.36 * s, z); b.rotation.set(0.3 * (x % 1), x, 0.4); b.visible = r7 === 'share'; root.add(b); return b; });
    const k = new Kit();
    if (r7 === 'refuse') { // une poule, à la place du moteur
      const [hx, hz] = [-16.5, 86.6];
      k.at(hx, y(hx, hz) + 0.9, hz, 0.4).ball(0.17, '#a5532c', 0, 0.15, 0, { s: [0.8, 0.85, 1.25], seg: 9, seg2: 7 }).ball(0.075, '#a5532c', 0, 0.36, 0.17, { seg: 8, seg2: 6 }).box(0.02, 0.06, 0.08, '#c8281c', 0, 0.42, 0.17).add(new THREE.ConeGeometry(0.02, 0.06, 5), '#e8b04a', { p: [0, 0.35, 0.27], r: [Math.PI / 2, 0, 0] }).add(new THREE.ConeGeometry(0.09, 0.22, 6), '#5b2f1c', { p: [0, 0.25, -0.22], r: [-0.8, 0, 0] }).at();
    }
    if (r7 === 'open') { // la patrouille, son moteur neuf
      k.parts.push(hull({ L: 7, W: 2.3, H: 0.9, draft: 0.4, stern: 0.86, rise: 0.4, color: '#f4f1e8', band: '#d8412c' }).rotateY(1.3).translate(-14, 0, 68));
      k.at(-14, 0, 68, 1.3).box(1.2, 1, 1.4, '#f4f1e8', 0, 0.9, 0.3).box(1.24, 0.4, 1.44, '#31454f', 0, 1.4, 0.3).box(0.4, 0.8, 0.4, '#22262c', 0, 0.4, -3.6).at();
    }
    if (k.parts.length) root.add(k.build());
    const [bx, bz] = [6.4, 84.4];
    P.crate = new Kit().at(bx, y(bx, bz), bz, 0.3).box(0.6, 0.4, 0.4, '#8a6a4c', 0, 0, 0).box(0.3, 0.2, 0.2, '#c9482f', 0, 0.4, 0).at().build();
    root.add(P.crate);
    return P;
  },
  async script(G, P) {
    const { ui, audio, nell, state } = G;
    const { above, once, look, place, gone } = tools(G, P);
    const { mamy, zaliha, tiana } = P;
    const way = P.ways;
    const f = state.flags;
    f.reef7 ??= 'share';
    delete f.repaired7;
    enter(G, P, 'lagoon', { bag: true });
    const who = way === 'open' ? mamy : zaliha;
    const name = way === 'open' ? 'Mamy' : 'Zaliha';
    place(mamy, 5.6, 85.6, 0.4);
    if (way === 'open') zaliha.root.visible = false; else place(zaliha, 1.4, 86.6, 0.2);
    if (way === 'open') zaliha.solid = false;
    place(tiana, 15.8, 90.2, Math.PI);
    if (way === 'open') look('masts7', V(-3, 0.6, 79), 'Regarder la baie', 4); else if (way === 'refuse') look('bare7', V(-15.6, 1.2, 86), 'Regarder la barque', 3.6); else look('buoys7t', V(-1, 0.7, 88.4), 'Regarder les bouées', 2.6);

    G.cine(true);
    G.shot(V(-22, 17, 106), V(4, 0, 30), { to: V(-30, 11, 100), lookTo: V(10, 0, 40), time: 11, fov: 58 });
    ui.fade(0, 2.2, '#f6e6d2');
    audio.music('calm', [1, 30]);
    await title(G, 'Deux mois plus tard', 'Octobre, à Nosy Be', 6);
    G.cine(false);
    G.goal(`Retrouver ${name}`, 'Au bord de l’eau, devant la pirogue.', () => above(who, 2.1));
    await once('months', above(who), `Parler à ${name}`);
    await G.say('months7', { on: async (id) => { if (id === 'c2') who.lookAt = null; if (id !== 'a4' && id !== 'b4') return; ui.hush(); await G.fade(1, 0.8); ui.card('<h2>Le lendemain</h2>', 'place'); await G.wait(1.6); ui.card(''); await G.fade(0, 0.8); } });
    G.save();
    gone('masts7', 'bare7', 'buoys7t');

    if (buoyed(state)) {
      if (way !== 'share') {
        G.cine(true);
        await G.fade(1, 0.8);
        P.stack.forEach((b) => { b.visible = true; });
        place(zaliha, 1.4, 86.6, 0.2);
        zaliha.solid = true;
        place(nell, 1.6, 89.2, Math.PI);
        ui.card('<h2>Trois jours plus tard</h2><p>Quatre bouées, sur le sable</p>', 'place');
        await G.wait(2.6);
        ui.card('');
        ui.fade(0, 1);
        await G.wait(0.8);
        G.cine(false);
      }
      G.goal('Voir les bouées avec Zaliha', 'Quatre boules jaunes, sur le sable.', () => above(zaliha, 2.1));
      await once('buoys', above(zaliha), 'Parler à Zaliha', 3.2);
      await G.say('buoys7');
      await lay(G, P);
      await G.say('laid7');
      G.save();
    }

    // --- écouter le rond
    G.goal('Mettre le casque de Mamy', 'Il est assis près de sa boîte rouge, au bord de l’eau.', () => above(mamy, 2.1));
    await once('hear', above(mamy), 'Prendre le casque', 3);
    await G.say('listen7', { on: async (id) => { if (!['three', 'zero'].includes(id)) return; ui.hush(); audio.music(null); audio.duck(true, 0.2); G.shot(nell.head().add(V(0.8, 0.1, -0.9)), nell.head(), { to: nell.head().add(V(0.6, 0.05, -0.7)), time: 8, fov: 36 }); nell.lookAt = null; if (id === 'zero') { await G.wait(4.4); audio.duck(false, 0.4); return; } for (const t of [0.9, 2, 2.35, 3.9]) after(P, t, () => { audio.fx('tok'); ui.caption('Tac'); }); await G.wait(5); audio.duck(false, 0.4); } });
    if (buoyed(state)) { state.sounds.reef7 ??= 1; ui.toast('Le récif qui parle', 'Le côté vivant, rangé dans le carnet. Zaliha est d’accord, à condition qu’on ne note pas où.'); audio.fx('good'); await G.wait(1.6); }
    G.save();

    // --- le téléphone, la fin
    G.cine(true);
    await G.wait(0.6);
    audio.fx('buzz');
    ui.caption('Le téléphone vibre');
    await G.wait(1);
    G.cine(false);
    await G.say('ripple7', { phone: true, stay: true });
    G.save();
    G.cine(true);
    nell.want = 'stand';
    nell.face(V(nell.position.x, 0, 0));
    nell.scripted = true;
    audio.music('wonder', [0.4, 30]);
    const p = nell.position;
    G.shot(V(p.x + 1.4, p.y + 1.9, p.z + 3.4), V(p.x - 0.6, p.y + 1.2, p.z - 6), { to: V(p.x + 5, p.y + 11, p.z + 13), lookTo: V(p.x - 2, 0, p.z - 24), time: 15, fov: 54 });
    await G.wait(4.6);
    audio.fx('title');
    ui.card(`${waveMark()}<h1>À suivre</h1><h2>Chapitre 8, le Sud : celle qui ne répond pas</h2>`);
    await G.wait(7);
    nell.scripted = false;
    state.scene = 'end7';
    G.save();
    ui.recap(state.decisions, 'Une ancre, ça ne tient pas en place.');
    G.unlock();
    await G.wait(1);
    const i = await G.ask(ui.choose([{ text: 'Relire mon carnet' }, { text: 'Revenir au menu' }]));
    if (i === 0) { ui.card(''); await G.ask(ui.notebook(state, 'choix')); }
    await G.fade(1, 1.4);
    return null;
  },
};

/** Vu du ciel : on choisit, le bateau fait le tour, et l'eau dit si c'était une bonne idée. */
async function lay(G, P) {
  const { ui, audio } = G;
  const { root, lagoon } = P;
  G.cine(true);
  await G.fade(1, 0.7);
  P.stack.forEach((b, i) => { b.visible = i === 3; });
  P.fleet.forEach(({ b }) => { b.visible = false; }); // la place est libre, le temps de choisir
  const eye = V(2, 74, 22.02);
  G.shot(eye, V(2, 0, 22), { time: 1, fov: 50 });
  const ship = neighbour('sail', { L: 6.4, band: '#d8412c' });
  ship.scale.set(1.15, 1, 1);
  ship.visible = false;
  root.add(ship);
  const N = 72;
  const rings = MOORS.map((m) => {
    const g = new THREE.BufferGeometry();
    const pos = [];
    const col = [];
    for (let i = 0; i <= N; i++) {
      const a = (i / N) * Math.PI * 2;
      let bad = false;
      for (let r = 1; r <= SWING; r++) if (lagoon.read(m.x + Math.sin(a) * r, m.z + Math.cos(a) * r) > -1.3) bad = true;
      for (const r of [0.4, SWING]) { pos.push(m.x + Math.sin(a) * r, 0.25, m.z + Math.cos(a) * r); col.push(...(bad ? [0.95, 0.14, 0.06] : [1, 0.93, 0.6])); }
    }
    const idx = [];
    for (let i = 0; i < N; i++) idx.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2);
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx); g.setDrawRange(0, 0);
    const mesh = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.6, side: THREE.DoubleSide, depthWrite: false, fog: false }));
    mesh.renderOrder = 5; mesh.frustumCulled = false;
    root.add(mesh);
    return mesh;
  });
  const float = buoy(2.6);
  float.visible = false;
  root.add(float);
  const kept = [];
  G.goal('Choisir trois endroits pour les bouées', 'Tape un chiffre. Le bateau fera un tour complet : il ne doit jamais passer sur du brun. Le bleu et le vert clair, c’est bon.');
  G.cine(false);
  guided(G, true);
  G.shot(eye, V(2, 0, 22), { time: 1, fov: 50 });
  P.keysHud = [['1 à 5', 'choisir un endroit'], ['Souris', 'changer de numéro'], ['use', 'poser là']];
  ui.fade(0, 1);
  G.hint();
  let pick = null;
  let miss = 0;
  const C = chooser(G, P, MOORS.map((m) => V(m.x, 2.5, m.z)), (i) => { if (pick === null && !C.hide) pick = i; });
  C.size = 17;
  bg(G.until(() => { if (P.laid) return true; C.update(); return false; }));
  while (kept.length < 3) {
    await G.until(() => pick !== null);
    const i = pick;
    const m = MOORS[i];
    const ring = rings[i];
    C.hide = true;
    C.hint = -1;
    float.position.set(m.x, 0, m.z); float.visible = true;
    ship.visible = true;
    audio.fx('water');
    await ease(G, 3.6, (u) => { const a = u * Math.PI * 2 + 0.001; ship.position.set(m.x + Math.sin(a) * (SWING - 3.6), 0, m.z + Math.cos(a) * (SWING - 3.6)); ship.rotation.y = a + Math.PI; ring.geometry.setDrawRange(0, Math.floor(u * N) * 6); });
    if (good(lagoon, m) === 0) {
      const b = buoy(2.6); b.position.copy(float.position); root.add(b);
      kept.push(b);
      audio.fx('good');
      ui.toast(['Une', 'Deux', 'Trois'][kept.length - 1], ['Le tour est libre. Le corail n’a même pas levé la tête.', 'Rien touché. Zaliha coche une case, avec beaucoup de satisfaction.', 'Et de trois. Mamy souffle.'][kept.length - 1]);
      C.off.add(i); C.sel = -1;
    } else {
      miss++;
      audio.fx('bad');
      ui.toast('Ça touche', ['La partie rouge, c’est là où la coque passe au-dessus du brun. Une bouée, ça se déplace.', 'Encore du brun dans le tour. Regarde le rond entier, pas le numéro.', 'Zaliha te montre un endroit, du bout du crayon.'][Math.min(2, miss - 1)], 'bad');
      await G.wait(2.4); // le rond rouge reste : il montre pourquoi
      C.off.add(i); C.sel = -1;
      if (miss >= 2) C.hint = MOORS.findIndex((q, j) => q.ok && !C.off.has(j));
    }
    ship.visible = false; float.visible = false;
    C.hide = false;
    pick = null;
  }
  C.hide = true;
  C.update();
  P.laid = true;
  C.close();
  P.keysHud = null;
  G.goal('');
  await G.wait(1.6);
  await G.fade(1, 0.9);
  guided(G, false);
  rings.forEach((q) => { q.visible = false; });
  kept.forEach((b) => b.scale.setScalar(0.55));
  // et chacun s'attache par le nez : le reste tourne
  [0, 2, 4].forEach((i, n) => {
    const o = P.fleet[P.fleet.length > 3 ? i : i / 2];
    if (!o) return;
    const a = 3.6;
    const reach = NEIGH[i][4].L / 2 + 1;
    const q = kept[n].position;
    o.b.position.set(q.x - Math.sin(a) * reach, 0, q.z - Math.cos(a) * reach);
    o.b.rotation.y = a;
    o.b.visible = true;
  });
  ui.fade(0, 1);
}
