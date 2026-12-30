// Les Tsingy : on s'y présente en claquant la langue, et la pierre répond. La cinquième station VATO est dedans.
import * as THREE from 'three';
import { Kit, MAT, instances, rng, smooth } from '../world/kit.js';
import { bigTrees, fernGeometry } from '../world/plants.js';
import { sign, statue, LOOKS } from '../world/coast.js';
import { gecko, jeep, mist, shafts, stiltHouse } from '../world/vanilla.js';
import { Dust, Streaks, campfire, groundAt } from '../world/menabe.js';
import { Human } from '../world/human.js';
import { Bats, Echo, EchoWord, Footbridge, Maze, Sifaka, blades, cliffs, drape, floor, ledge, needles, noise, onPath, pachypodium, rod, roost, root3, spikes, stone, stoneStation, vault } from '../world/tsingy.js';
import { BOARDS, FORKS, RUBBLE, SONG, closed6 } from '../content/chapitre6.js';
import { register } from '../gestes.js';
import { Take } from '../core/recorder.js';
import { waveMark } from '../ui.js';
import { V } from '../game.js';

const TOKY = { skin: '#6a412b', hair: 'court', top: '#d9d2bd', over: '#4f6a5a', bottom: '#4b4136', shoes: '#2f2722', hat: '#b9a27a', band: '#2f4a3e', beard: '#1c1512' };
const MIRANA = { skin: '#7d4e35', hair: 'tresses', top: '#e2792c', bottom: '#2f3f46', shoes: '#4a3a30' };
const VONY = { skin: '#70452f', hair: 'chignon', hairColor: '#c2bcb0', top: '#e7c65a', bottom: '#7a2f3f', dress: true, lamba: '#c2452f', height: 0.94 };
const far = (a, x, z) => Math.hypot(a.x - x, a.z - z);
const rand = (a, b) => a + Math.random() * (b - a);

// ------------------------------------------------------------ ce que toutes les scènes partagent
function stage(G, sky, seed) {
  const root = new THREE.Group();
  const echo = new Echo();
  G.sky.set(sky);
  const human = (o, h) => { const m = new Human({ ...o, harness: h }); root.add(m.root); m.root.visible = false; return m; };
  return {
    root, echo, r: rng(seed), k: new Kit(), human,
    /** Champs communs du lieu : ondes, mots dans l'air, rendez-vous. */
    base: { root, echo, words: [], later: [], solids: [], spots: [], humans: [], subjects: [], spawn: { x: 0, z: 0, yaw: Math.PI }, step: () => 'stone' },
    tick(P, dt) {
      echo.update(dt);
      P.words = P.words.filter((w) => !w.update(dt));
      for (const l of [...P.later]) if ((l.t -= dt) <= 0) { P.later.splice(P.later.indexOf(l), 1); l.fn(); }
    },
  };
}
const boulderGeo = (r) => { const g = new THREE.IcosahedronGeometry(1, 1); const p = g.attributes.position; const c = new Float32Array(p.count * 3); for (let i = 0; i < p.count; i++) { const [x, y, z] = [p.getX(i), p.getY(i), p.getZ(i)]; const k = 0.78 + noise(x * 2.3 + 5, y * 2.3 + z * 1.7) * 0.42; p.setXYZ(i, x * k, y * k * 0.85, z * k); const s = 0.34 + (y + 1) * 0.12; c.set([s, s * 1.01, s * 0.98], i * 3); } g.setAttribute('color', new THREE.BufferAttribute(c, 3)); g.computeVertexNormals(); void r; return g; };
const boulders = (root, mat, r, list) => root.add(instances(boulderGeo(r), mat, list.map(([x, y, z, s]) => ({ p: [x, y, z], ry: r() * 6, s: [s * r.range(0.8, 1.2), s * r.range(0.7, 1), s * r.range(0.8, 1.2)] })), { cast: true, receive: true }));

export const tools = (G, P) => ({
  above: (h, y = 1.35) => h.position.clone().add(V(0, h.want === 'sit' ? y - 0.35 : y * h.o.height, 0)),
  gone: (...ids) => { P.spots = P.spots.filter((s) => !ids.includes(s.id)); },
  look(id, pos, label, r = 2.6, fn) { P.spots.push({ id, pos, label, r, run: async () => { G.nell.face(pos); G.nell.lookAt = pos; await G.wait(0.2); fn?.(); G.think(id); P.spots = P.spots.filter((s) => s.id !== id); await G.wait(0.5); G.nell.lookAt = null; } }); },
  once(id, pos, label, r = 3) { return G.ask(new Promise((x) => { P.spots.push({ id, pos, label, r, run: async () => { P.spots = P.spots.filter((s) => s.id !== id); x(); } }); })); },
  place(h, x, z, yaw, want = 'stand') { h.position.set(x, P.ground(x, z), z); h.yaw = h.root.rotation.y = yaw; h.want = want; h.root.visible = true; h.speed = 0; },
});
export const card = async (G, title, text, sec = 6) => { G.ui.card(`<h2>${title}</h2><p>${text}</p>`, 'place'); await G.wait(sec); G.ui.card(''); };
const start = (G, P, amb, harness) => { G.withBag = true; G.withHarness = harness; G.dress(); G.audio.ambience(amb); Object.assign(G.actors, { Toky: P.toky, Mirana: P.mirana, ...(P.vony ? { Vony: P.vony } : {}) }); };
export const tapper = (G) => { let held = true; return () => { const now = G.act('use') || G.keys.has('Space'); const hit = now && !held; held = now; return hit; }; };
export const ease = (G, sec, fn) => { let t = 0; return G.until((dt) => { t = Math.min(1, t + dt / sec); fn(smooth(0, 1, t)); return t >= 1; }); };
export const bg = (p) => { p.catch(() => {}); };
export const after = (P, t, fn) => P.later.push({ t, fn });
const say = (P, text, sub, pos, o) => P.words.push(new EchoWord(P.root, text, sub, pos, o));

/** Deux qui marchent derrière, assez loin pour ne pas boucher la vue. */
function follow(G, P, list) {
  const n = G.nell;
  const trail = [[n.position.x, n.position.z]];
  const all = list.map(([h, d]) => ({ h, d, i: 0 }));
  all.forEach(({ h }) => { h.solid = false; h.root.visible = true; });
  const F = { on: true };
  bg(G.until((dt) => {
    if (F.stop) return true;
    const p = n.position;
    if (far(p, ...trail.at(-1)) > 0.4) trail.push([p.x, p.z]);
    for (const f of all) {
      const gap = far(f.h.position, p.x, p.z);
      if (gap < 1.4) f.i = trail.length - 1;
      f.h.root.visible = f.h.position.distanceTo(G.camera.position) > 1.25 || Boolean(G.shot_);
      if (!F.on || gap <= f.d || f.i >= trail.length) { f.h.speed = 0; if (F.on && gap > 1) f.h.face(p); continue; }
      const [x, z] = trail[f.i];
      const d = far(f.h.position, x, z);
      if (d < 0.35) { f.i++; continue; }
      const v = Math.min(4, 1.5 + (gap - f.d) * 1.3);
      const s = Math.min(d, v * dt);
      f.h.position.x += ((x - f.h.position.x) / d) * s; f.h.position.z += ((z - f.h.position.z) / d) * s;
      f.h.position.y = P.ground(f.h.position.x, f.h.position.z);
      f.h.yaw = Math.atan2(x - f.h.position.x, z - f.h.position.z);
      f.h.speed = v;
    }
    return false;
  }));
  return F;
}

/** Choisir parmi des choses posées dans le monde : chiffres, flèches et E, ou la souris et un clic. */
export function chooser(G, P, spots, hit) {
  const tags = spots.map((pos, i) => {
    const c = document.createElement('canvas'); c.width = c.height = 96;
    const x = c.getContext('2d');
    x.beginPath(); x.arc(48, 48, 40, 0, 7); x.fillStyle = 'rgba(24,20,16,.8)'; x.fill(); x.lineWidth = 5; x.strokeStyle = '#ffd68a'; x.stroke();
    x.fillStyle = '#fff4dc'; x.font = '700 54px "Alegreya Sans"'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(String(i + 1), 48, 51);
    const map = new THREE.CanvasTexture(c); map.colorSpace = THREE.SRGBColorSpace;
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map, transparent: true, depthTest: false, fog: false }));
    s.position.copy(pos); s.scale.setScalar(0.3); s.renderOrder = 20; P.root.add(s); // par-dessus l'eau aussi
    return s;
  });
  const C = { size: 1, sel: -1, hint: -1, tags, off: new Set() };
  const n = spots.length;
  const step = (d) => { let q = C.sel < 0 ? (d > 0 ? 0 : n - 1) : C.sel + d; while (C.off.has(q) && q >= 0 && q < n) q += d; if (q >= 0 && q < n) { C.sel = q; G.audio.fx('tick'); } };
  let acc = 0;
  G.ui.picker = {
    world: true,
    key(e) {
      if (e.code === 'Escape') { G.pause(); return; }
      const d = Number(/^(Digit|Numpad)([1-9])$/.exec(e.code)?.[2] ?? 0);
      if (d && d <= n && !C.off.has(d - 1)) { C.sel = d - 1; hit(d - 1); } else if (['ArrowLeft', 'KeyA', G.opt.keys.left].includes(e.code)) step(-1);
      else if (['ArrowRight', 'KeyD', G.opt.keys.right].includes(e.code)) step(1);
      else if (['Enter', 'Space', G.opt.keys.use].includes(e.code) && C.sel >= 0) hit(C.sel);
    },
    move(_, dx = 0) { acc += dx; if (Math.abs(acc) > 60) { step(Math.sign(acc)); acc = 0; } },
    click: () => C.sel >= 0 && hit(C.sel),
    abort() { G.ui.picker = null; },
  };
  C.update = () => tags.forEach((s, i) => { s.visible = !C.off.has(i) && !C.hide; const big = (i === C.sel ? 0.4 : 0.3) * C.size; s.scale.setScalar(big * (i === C.hint ? 1.15 + Math.sin(G.t * 7) * 0.18 : 1)); s.material.color.set(i === C.sel || i === C.hint ? '#ffffff' : '#c9c2b4'); });
  C.close = () => { G.ui.picker = null; tags.forEach((s) => { s.removeFromParent(); s.material.map.dispose(); s.material.dispose(); }); };
  C.update();
  return C;
}

/** Claquer la langue. Renvoie faux si c'est trop tôt pour s'entendre. */
function click(G, P, { gap = 1.1, a = 1, speed = 13, reach = 34, dull = 0.35 } = {}) {
  const early = G.t - (P.clicked ?? -9) < gap;
  P.clicked = G.t;
  G.nell.talking = 0.25;
  G.audio.tongue(early ? 0.5 : 1);
  P.echo.send(G.nell.head(), { a: a * (early ? dull : 1), speed, far: early ? reach * 0.4 : reach });
  if (early) G.ui.caption('Trop vite : les deux échos se mélangent');
  return !early;
}

/** Avancer quand c'est calme, s'arrêter quand ça bouge. Le même anneau pour la fente et la passerelle. */
function hush(G, P, { calm, loud, words, on, off, caught }) {
  let t = calm();
  let len = t;
  let noisy = false;
  let grace = 0;
  const H = { noisy: () => noisy, stop: false, hold: false };
  bg(G.until((dt) => {
    if (H.stop) { G.ui.ring(null); return true; }
    if (G.busy || H.hold) { if (!H.mine) { G.ui.ring(null); return false; } }
    t -= dt;
    if (t <= 0) { noisy = !noisy; t = len = noisy ? loud() : calm(); grace = 0; if (noisy) on?.(); else off?.(); }
    if (noisy) { grace = G.nell.speed > 0.35 ? grace + dt : 0; if (grace > 0.55) { grace = -9; caught?.(t); } }
    G.ui.ring({ high: true, v: Math.max(0, t / len), state: noisy ? 'stop' : 'go', text: words[noisy ? 1 : 0] });
    return false;
  }));
  return H;
}

// ------------------------------------------------------------ au pied du mur (et trois semaines plus tard)
const CRACK = [-13, 5.6];
const ENTRY = [0, 6];
function buildGate(G, later) {
  const S = stage(G, later ? 'lateday' : 'foot', 61);
  const { root, echo, r, k } = S;
  const f = G.state.flags;
  const maze = new Maze({ boxes: [[-46, 6, 46, 54]], rooms: [[-27, 5, 5], [20, 5, 5], [9.5, 6, 2.6], [-6.5, 6.5, 2.4], [34, 4, 6], [-38, 4, 5]], tubes: [[[0, 9, 2.2], [0, 2, 1.5], [0.6, -8, 1.4], [0, -18, 1.4]], [[-13, 8, 1.3], [-13, 3, 0.85], [-12, -8, 0.7]]], rough: 0.9 });
  const rock = stone(echo, { moss: 0.35, warm: 0.6 });
  const H = (x, z) => 15 + noise(x * 0.13, z * 0.1) * 9 + (z < 2 ? 3 : 0);
  cliffs(root, maze, rock, H, { step: 0.75, skip: (x, z) => z > 13, lean: 0.9 });
  const spots = [];
  for (let z = 3; z > -34; z -= 2.6) for (let x = -58; x < 58; x += 2.6) {
    const [px, pz] = [x + r.range(-1, 1), z + r.range(-1, 1)];
    if (maze.raw(px, pz) < 1.2) continue;
    const top = H(px, pz) + r.range(-1.5, 3.5) - pz * 0.16;
    spots.push({ p: [px, top - 15, pz], ry: r() * 6.3, s: [r.range(2.1, 3.4), 15.5, r.range(2.1, 3.4)] });
  }
  needles(root, spots, rock, r, { o: { sides: 5 } });
  // le sol, et la plaine derrière nous
  const soil = new THREE.MeshStandardMaterial({ vertexColors: true });
  floor(root, maze, echo, { step: 1.3, mat: soil, dark: '#8a7448', light: '#b9a66c', margin: 3 });
  const plain = new THREE.Mesh(new THREE.CircleGeometry(330, 40).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: '#93935a' }));
  plain.position.set(0, -0.14, 90);
  plain.receiveShadow = true;
  root.add(plain);
  const tufts = Array.from({ length: 330 }, () => [r.range(-44, 44), r.range(8.5, 60)]).filter(([x, z]) => Math.abs(x - 1) > 4.4 + (z > 30 ? 0 : 1.6) && Math.hypot(x + 13, z - 8) > 3 && Math.hypot(x - 8.6, z - 21) > 4.2);
  root.add(instances(fernGeometry(r, { n: 8, len: 0.62, width: 0.05, droop: 0.3, segs: 3, dark: '#7f7d3a', light: '#cdbf70' }), MAT.leaf, tufts.map(([x, z]) => ({ p: [x, 0, z], ry: r() * 6, s: r.range(0.7, 1.6) }))));
  const trees = [[-24, 15], [-31, 22], [-34, 33], [-23, 42], [-38, 46], [-14, 48], [26, 14], [33, 23], [24, 33], [36, 38], [19, 47], [30, 52], [-3, 60], [9, 62], [-30, 60], [42, 60]].map(([x, z]) => ({ p: [x, 0, z], ry: r() * 6, s: [r.range(0.8, 1.15), r.range(0.62, 0.9), r.range(0.8, 1.15)] }));
  bigTrees(root, trees, r, { dark: '#3d5a2c', light: '#9db25a' });
  bigTrees(root, Array.from({ length: 34 }, (_, i) => { const a = 0.35 + (i / 33) * 2.44; const R = r.range(74, 120); return { p: [Math.cos(a) * R, -0.2, 14 + Math.sin(a) * R], ry: r() * 6, s: [1.5, r.range(0.7, 1.1), 1.5] }; }), r, { simple: true, cast: false, dark: '#4c6334', light: '#93a45a' });
  boulders(root, rock, r, [[4.4, 0.2, 9.6, 1.25], [5.9, 0.1, 10.9, 0.7], [-3.8, 0.1, 10.2, 0.75], [-9.6, 0.2, 9, 1.1], [12.6, 0.2, 9.6, 1.4], [-18, 0.2, 9.6, 1.5], [24, 0.2, 11, 1.7], [-6, 0, 12.2, 0.4], [15, 0, 12, 0.5]]);
  pachypodium(k, 4.5, 1.05, 9.5, 1.25, r); pachypodium(k, 12.6, 1.2, 9.5, 0.9, r); pachypodium(k, -9.4, 0.95, 9, 0.8, r);
  // l'abri des guides, les cordes, les baudriers
  k.at(8.8, 0, 21.4, -0.5);
  for (const [x, z] of [[-2, -1.5], [2, -1.5], [-2, 1.5], [2, 1.5]]) k.cyl(0.07, 0.09, 2.5, '#7d6040', x, 0, z, { seg: 7 });
  for (let i = 0; i < 12; i++) k.box(0.44, 0.09, 4.1, i % 2 ? '#c4aa6a' : '#ab9052', -2.42 + i * 0.44, 2.5, 0, { r: [0.1, 0, 0] });
  k.box(3.6, 0.08, 0.6, '#9a7750', 0, 0.8, -1.2).box(0.1, 0.8, 0.5, '#7d5b3a', -1.6, 0, -1.2).box(0.1, 0.8, 0.5, '#7d5b3a', 1.6, 0, -1.2).box(4, 0.07, 0.07, '#7d5b3a', 0, 1.95, -1.5);
  for (let i = 0; i < 6; i++) { const c = ['#2f7fd0', '#d8412c', '#e2b23a', '#3a9a6a'][i % 4]; k.add(new THREE.TorusGeometry(0.17, 0.03, 6, 16), c, { p: [-1.6 + i * 0.62, 1.68, -1.44], s: [0.8, 1.2, 1] }); if (i % 2) k.add(new THREE.TorusGeometry(0.13, 0.05, 6, 16), c, { p: [-1.2 + i * 0.5, 0.92, -1.2], r: [Math.PI / 2, 0, 0] }); }
  k.at();
  const board = sign('TSINGY\nGUIDE OBLIGATOIRE\nBAUDRIER OBLIGATOIRE', { w: 2.2, h: 1.1, bg: '#ead9ad', fg: '#7a2e22', font: '700 62px "Alegreya Sans"' });
  board.position.set(5.4, 1.75, 13.1); board.rotation.y = -0.3; root.add(board);
  const small = sign('Modestie conseillée.', { w: 1.5, h: 0.3, bg: '#f6ecd0', fg: '#2f4a3e', font: '600 60px Caveat' });
  small.position.set(5.4, 0.98, 13.12); small.rotation.y = -0.3; root.add(small);
  for (const s of [-1, 1]) k.cyl(0.06, 0.07, 2.4, '#6f5338', 5.4 + s * 0.96, 0, 13.05 + s * 0.29, { seg: 7 });
  // chez Vony
  k.at(-19.5, 0, 25, 0.95); stiltHouse(k, r, { w: 5, d: 3.6, wall: '#d9b06a', roof: '#a5533f' }); k.at();
  k.box(2.6, 0.03, 1.9, '#b5452c', -14.6, 0.01, 23.6, { r: [0, 0.3, 0] }).box(2.3, 0.035, 0.2, '#e7c65a', -14.6, 0.012, 23.2, { r: [0, 0.3, 0] });
  const fireAt = [-10.8, 25.4];
  const pit = new THREE.Group(); pit.position.y = -groundAt(...fireAt); root.add(pit);
  const fire = campfire(pit, ...fireAt);
  k.ball(0.34, '#26282b', fireAt[0], 0.62, fireAt[1], { s: [1, 0.8, 1] }).cyl(0.36, 0.34, 0.05, '#3b3e42', fireAt[0], 0.78, fireAt[1], { seg: 14 });
  for (let i = 0; i < 6; i++) k.cyl(0.1, 0.06, 0.07, '#e9e2d0', -12.6 + (i % 3) * 0.26, 0.02, 25.6 + Math.floor(i / 3) * 0.28, { seg: 10 });
  const car = jeep('#cfd3cc'); car.position.set(14.5, 0, 36); car.rotation.y = 2.5; root.add(car);
  // des gens du village
  [[LOOKS[0], 'sit', -12.4, 27.2, 2.6], [LOOKS[3], 'talk', 18, 33.6, -2.2], [LOOKS[4], 'stand', 17, 31.8, 0.2]].forEach(([o, w, x, z, ry]) => { const m = new THREE.Mesh(statue(o, w, { x, z, y: w === 'sit' ? -0.1 : 0, ry }), MAT.solid); m.castShadow = true; root.add(m); });
  // la fente : tranquille, ou fermée
  const shut = later && f.path === 'short';
  let pile = [];
  if (shut) {
    boulders(root, rock, r, [[-14.4, 0.4, 5.8, 1.05], [-11.7, 0.4, 5.9, 1], [-13, 1.7, 4.6, 1.2], [-14, 2.6, 4.6, 0.9], [-12, 2.6, 4.7, 0.95], [-13, 3.5, 4.4, 0.9], [-13.2, 0.5, 4.2, 1.1]]);
    const g = boulderGeo(r);
    pile = RUBBLE.map((q, i) => { const m = new THREE.Mesh(g, stone(echo, { warm: 0.5 })); m.position.set(CRACK[0] + q.x, q.y + 0.1, CRACK[1] + 0.7 - q.y * 0.28); m.scale.setScalar(q.ok ? 0.4 : 0.52); m.rotation.set(i, i * 2, 0); m.castShadow = true; root.add(m); return m; });
    const hole = new THREE.Mesh(new THREE.CircleGeometry(1, 9), new THREE.MeshBasicMaterial({ color: '#0b0d10' })); hole.position.set(CRACK[0] + 0.02, 1.14, CRACK[1] + 0.36); hole.scale.set(0.66, 0.5, 1); root.add(hole);
    k.ball(0.09, '#fbf5e6', -13.3, 2.72, 5.5, { s: [1.6, 0.5, 1] });
  } else if (later) {
    for (const s of [-1, 1]) k.cyl(0.035, 0.045, 1, '#7a5c3e', -13 + s * 1, 0, 8.6, { seg: 6 });
    root3(k, [[-14, 0.9, 8.6], [-13, 0.7, 8.6], [-12, 0.9, 8.6]], 0.018, '#d8c08e');
    const q = sign('Elle se repose.', { w: 0.9, h: 0.26, bg: '#f6ecd0', fg: '#2f4a3e', font: '600 84px Caveat' }); q.position.set(-13, 0.62, 8.65); root.add(q);
  }
  if (later && f.path === 'bridge') { k.cyl(0.08, 0.1, 2, '#7a5c3e', 2.9, 0, 9.2, { seg: 7 }); const q = sign('MIRANA A VÉRIFIÉ', { w: 1.5, h: 0.36, bg: '#f6d9a0', fg: '#b5452c', font: '700 60px "Alegreya Sans"' }); q.position.set(2.9, 1.62, 9.32); root.add(q); }
  root.add(k.build());
  const [toky, mirana, vony] = [S.human(TOKY, !later), S.human(MIRANA, !later), S.human(VONY, false)];
  const lemurs = later ? [new Sifaka(1.2), new Sifaka(1.1)] : [new Sifaka(1.2)];
  const perches = [[-8, 0], [-4, 1], [3.4, 1], [7, 0], [11, 1], [-11, 1], [15, 0]].map(([x, z]) => V(x, H(x, z) + 1.2, z + 2.4));
  lemurs.forEach((l, i) => { l.root.position.copy(perches[i * 3 + 1]); root.add(l.root); });
  const bats = later ? new Bats(root, 420) : null;
  const flight = new THREE.CatmullRomCurve3([[3, 11, -3], [2, 19, 6], [-6, 25, 20], [-24, 29, 34], [-58, 33, 46], [-120, 42, 60]].map((q) => V(...q)));
  const P = {
    ...S.base, toky, mirana, vony, humans: [toky, mirana, vony], maze, lemurs, bats, pile, perches,
    solids: [...trees.slice(0, 12).map((t) => ({ x: t.p[0], z: t.p[2], r: 0.5, h: 6 })), { x: 4.4, z: 9.6, r: 1.1, h: 1.1 }, { x: 12.6, z: 9.6, r: 1.3, h: 1.1 }, { x: -9.6, z: 9, r: 1, h: 1 }, { x: 8.2, z: 20.3, w: 3.8, d: 0.8, ry: -0.5, h: 1 }, { x: -19.5, z: 25, w: 5.2, d: 5, ry: 0.95, h: 4 }, { x: fireAt[0], z: fireAt[1], r: 0.7, h: 0.6 }, { x: 14.5, z: 36, w: 2, d: 4.4, ry: 2.5, h: 1.9 }, { x: 5.4, z: 13.1, w: 2.2, d: 0.3, ry: -0.3, h: 1.1 }, { x: -12.4, z: 27.2, r: 0.4, h: 1 }, { x: 18, z: 33.6, r: 0.35, h: 1.6 }, { x: 17, z: 31.8, r: 0.35, h: 1.6 }],
    ground: () => 0,
    wall: (p) => p.y < 15 && p.z < 12 && maze.d(p.x, p.z) > -0.2,
    keep(p) { p.x = Math.min(29, Math.max(-29, p.x)); p.z = Math.min(44, p.z); if (p.z < 12) press(maze, p, 0.55); if (P2().bar && p.z < 7.6) p.z = 7.6; },
    outside: (x, z) => z < 12 && maze.d(x, z) > -0.4,
    spawn: later ? { x: 3, z: 26, yaw: Math.PI } : { x: 5, z: 36, yaw: Math.PI + 0.1 },
    step: (p) => (p.z > 9 ? 'step' : 'stone'), shadowSpan: 24, bias: 0.2, view: 'Le mur des Tsingy',
    subjects: lemurs.map((l) => ({ id: 'sifaka', text: 'Sifaka de Decken, pieds nus', pos: () => l.root.position.clone(), range: 60, fx: { species: 'sifaka' } })),
    update(dt, t) { S.tick(this, dt); fire(t); lemurs.forEach((l) => l.update(dt, l.free ? null : perches)); bats?.update(dt, flight); },
  };
  const P2 = () => G.place ?? P;
  P.bar = true;
  return P;
}
/** La pierre repousse : on glisse le long de la paroi. */
function press(maze, p, m = 0.42) {
  for (let i = 0; i < 4; i++) { const d = maze.d(p.x, p.z) + m; if (d <= 0) return; const [gx, gz] = maze.grad(p.x, p.z); p.x -= gx * Math.min(0.5, d); p.z -= gz * Math.min(0.5, d); }
}

export const gate = {
  build: (G) => buildGate(G, false),
  async script(G, P) {
    const { ui, audio, nell, state } = G;
    const { above, once, look, place, gone } = tools(G, P);
    start(G, P, 'camp', false);
    place(P.toky, 1.4, 22, 0.2); place(P.mirana, 7.4, 22.6, 0.4);
    place(P.vony, 0, 0, 0); P.vony.root.visible = false; P.vony.position.set(-80, 0, 20);
    look('wall6', V(-1.6, 3, 9.4), 'Lever les yeux vers le mur', 7);
    look('pachy', V(4.5, 1.9, 9.6), 'Regarder l’arbre-bouteille', 3.2);
    look('bowl6', V(-11.4, 0.7, 25.4), 'Regarder la marmite', 3);
    look('board6', V(5.4, 1.8, 13.2), 'Lire le panneau', 3);

    G.cine(true);
    G.shot(V(-12, 2.2, 36), V(-4, 12, 4), { to: V(-3, 3, 33), lookTo: V(1, 7.5, 6), time: 11, fov: 52 });
    ui.fade(0, 2.4);
    audio.music('wonder', [0.8, 24]);
    await card(G, 'Tsingy de Bemaraha', 'Avril. La piste vient de rouvrir.', 7);
    G.cine(false);
    G.goal('Parler au guide', 'Toky t’attend devant le mur, avec un chapeau clair.', () => above(P.toky, 2.1));
    await once('toky', above(P.toky), 'Saluer Toky');
    await G.say('tokyMeet');
    audio.fx('keys');
    ui.toast('La clé de la pièce du fond', 'Elle ouvre quelque chose, quelque part.');
    G.save();
    G.goal('Se faire équiper par Mirana', 'Elle est sous l’abri, à côté des cordes.', () => above(P.mirana, 2.1));
    await once('mirana', above(P.mirana), 'Lever les bras');
    await G.say('miranaMeet');
    G.cine(true);
    nell.want = 'stretch';
    nell.face(P.mirana.position);
    P.mirana.want = 'reach';
    G.shot(nell.position.clone().add(V(-1.6, 1.3, 1.5)), nell.position.clone().add(V(0, 0.95, 0)), { to: nell.position.clone().add(V(-1.2, 1.15, 1.7)), time: 4, fov: 40 });
    await G.wait(0.9);
    audio.fx('cloth');
    await G.wait(0.5);
    G.withHarness = true; G.dress();
    audio.fx('clip'); await G.wait(0.45); audio.fx('clip');
    ui.caption('La longe bleue, la longe rouge');
    await G.wait(1.5);
    nell.want = 'stand'; P.mirana.want = 'stand';
    G.cine(false);

    // --- se présenter
    bg(G.walk(P.toky, [[2.3, 16], [2.2, 11.4]], { speed: 2.6 }).then(() => P.toky.face(V(0, 0, 8))));
    G.goal('Rejoindre Toky devant l’entrée', 'L’entrée est le passage étroit, au milieu du mur.', V(0.2, 1.6, 10.4));
    await G.until(() => far(nell.position, 0.2, 10.4) < 1.7 && far(P.toky.position, 2.2, 11.4) < 0.3);
    gone('wall6', 'pachy', 'bowl6', 'board6');
    await G.say('hello');
    let done = false;
    P.onUse = () => {
      if (!click(G, P) || done) return;
      done = true;
      const w = V(0.2, 2.6, 7);
      audio.rebound(w, 0.35);
      after(P, 0.4, () => { say(P, 'toc !', 'tout de suite', w, { size: 1.3 }); P.echo.send(w, { a: 0.5 }); });
    };
    G.goal('Claquer la langue face au mur', `Appuie sur ${ui.key('use')}, une fois. Puis tais-toi.`);
    G.yaw = 0; G.pitch = 0.12;
    await G.until(() => done);
    await G.wait(2.6);
    P.onUse = null;
    await G.say('answered');
    P.bar = false;
    P.onUse = () => click(G, P);
    bg(G.walk(P.mirana, [[4, 18], [1.8, 13]], { speed: 1.8 }));
    G.goal('Entrer dans la pierre', 'Passe devant. Toky et Mirana te suivent.', V(0.4, 1.6, -3));
    await G.until(() => nell.position.z < 0.5 && Math.abs(nell.position.x) < 3);
    void state;
    G.cine(true);
    G.shot(nell.position.clone().add(V(0.3, 1.2, 4.6)), nell.position.clone().add(V(0, 2.2, -3)), { to: nell.position.clone().add(V(0.2, 1.5, 3.6)), lookTo: nell.position.clone().add(V(0, 5, -4)), time: 4, fov: 58 });
    bg(G.walk(nell, [[0.5, -5]], { speed: 1.4 }));
    await G.wait(1.5);
    await G.fade(1, 1.3);
    return 'maze';
  },
};

// ------------------------------------------------------------ le labyrinthe : à chaque nœud, demander à la pierre
const HALL = [2, -66];
const HOLE = [10, -38.6];
const DEAD = [{ id: 'cul6', at: [-11, -14], fork: 0 }, { id: 'hole6', at: [10, -36.4], fork: 1 }, { id: 'dead2', at: [19, -33.5], fork: 1 }, { id: 'dead3', at: [-26, -38.4], fork: 2 }];
const SAYS = { vite: ['toc !', 'tout de suite'], tard: ['to… oc', 'bien plus tard'], rien: ['. . .', 'rien ne revient'], deux: ['toc. to… oc', 'deux fois'] };
function buildMaze(G) {
  const S = stage(G, 'canyon', 73);
  const { root, echo, r, k } = S;
  const maze = new Maze({
    rough: 0.5, rooms: [[...HALL, 5.4]],
    tubes: [
      [[0, 9, 1.8], [0, -4, 1.45], [0, -10, 2.5]], [[0, -10, 1.6], [-5, -12, 1.4], [-11, -14, 1.7]],
      [[0, -10, 1.6], [4.5, -14, 1.4], [9, -18, 1.45], [11, -24, 1.35], [10, -30, 2.8]], [[10, -30, 1.6], [10, -35, 1.45], [10, -39, 1.8]],
      [[10, -30, 1.6], [14.5, -31.5, 1.4], [19, -33.5, 1.7]], [[10, -30, 1.6], [5, -33, 1.4], [0, -36, 1.4], [-4, -41, 1.4], [-8, -44, 2.7]],
      [[-8, -44, 1.6], [-13, -45, 1.4], [-20, -46, 1.35], [-25, -42, 1.4], [-26, -38, 1.8]], [[-8, -44, 1.6], [-7, -49, 1.4], [-6, -56, 1.35], [-2, -62, 1.6], [2, -66, 2]],
      [[2, -66, 1], [-3.5, -70, 0.95], [-6, -74, 0.75], [-7, -79, 0.6]],
    ],
  });
  const rock = stone(echo, { moss: 0.6, warm: 0.45, deep: 1 });
  const H = (x, z) => 11 + noise(x * 0.17, z * 0.17) * 7 + (Math.hypot(x - HALL[0], z - HALL[1]) < 9 ? 3 : 0);
  cliffs(root, maze, rock, H, { step: 0.5, amp: 0.75, lean: 0.75 });
  const spots = [];
  for (let z = 14; z > -88; z -= 2.5) for (let x = -40; x < 34; x += 2.5) { const [a, b] = [x + r.range(-0.9, 0.9), z + r.range(-0.9, 0.9)]; const d = maze.raw(a, b); if (d < 1.5 || d > 8.5) continue; spots.push({ p: [a, H(a, b) - 10 + r.range(-1, 3), b], ry: r() * 6.3, s: [r.range(1.7, 2.7), 13, r.range(1.7, 2.7)] }); }
  needles(root, spots, rock, r, { o: { sides: 5 } });
  floor(root, maze, echo, { step: 0.7, skip: (x, z) => Math.hypot(x - HOLE[0], z - HOLE[1]) < 1.75, y: (x, z) => (noise(x * 0.9, z * 0.9) - 0.5) * 0.08 });
  const well = new THREE.Mesh(new THREE.CylinderGeometry(2.1, 1.4, 14, 14, 6, true), rock); { const g = well.geometry; g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 3).map((_, i) => 0.1 + Math.max(0, g.attributes.position.getY(Math.floor(i / 3)) - 2) * 0.05), 3)); } well.position.set(HOLE[0], -7, HOLE[1]); root.add(well);
  const dark = new THREE.Mesh(new THREE.CircleGeometry(1.7, 18).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#04060a' })); dark.position.set(HOLE[0], -8, HOLE[1]); root.add(dark);
  boulders(root, rock, r, Array.from({ length: 13 }, (_, i) => { const a = i * 0.483; return [HOLE[0] + Math.cos(a) * 1.75, -0.05, HOLE[1] + Math.sin(a) * 1.75, r.range(0.2, 0.42)]; }));
  // des fougères au ras du sol, des racines qui descendent chercher l'eau
  const ferns = [];
  const litter = [];
  for (let i = 0; i < 2600; i++) { const [x, z] = [r.range(-29, 23), r.range(-76, 8)]; const d = maze.d(x, z); if (d > -0.62 && d < -0.3 && Math.hypot(x - HOLE[0], z - HOLE[1]) > 3 && ferns.length < 130 && noise(x * 0.3, z * 0.3) > 0.42) ferns.push({ p: [x, 0, z], ry: r() * 6, s: r.range(0.45, 0.95) }); else if (d < -0.4 && litter.length < 420) litter.push({ p: [x, 0.03, z], ry: r() * 6, s: r.range(0.6, 1.3), color: new THREE.Color().setHSL(r.range(0.06, 0.12), r.range(0.3, 0.55), r.range(0.2, 0.42)) }); }
  root.add(instances(fernGeometry(r, { n: 7, len: 0.85, segs: 5, dark: '#2c5a34', light: '#8fbf57' }), MAT.leaf, ferns));
  const chip = new THREE.PlaneGeometry(0.14, 0.07).rotateX(-Math.PI / 2); chip.setAttribute('color', new THREE.BufferAttribute(new Float32Array(12).fill(1), 3));
  root.add(instances(chip, MAT.solid, litter, { receive: true }));
  for (const [x, z] of [[-1.1, -3], [1.2, -8], [3.4, -12.5], [8.4, -20], [10.9, -26], [2.6, -34.6], [-6, -43], [-6.8, -52], [-4, -60], [-15, -45.4], [5.4, -63], [-1, -70]]) { // une racine colle à la paroi la plus proche
    const [gx, gz] = maze.grad(x, z); let q = 0; while (maze.d(x + gx * q, z + gz * q) < -0.3 && q < 5) q += 0.15;
    const [a, b] = [x + gx * q, z + gz * q]; const h = H(a, b);
    root3(k, [[a + gx * 0.9, h + 0.5, b + gz * 0.9], [a + gx * 0.2, h * 0.7, b + gz * 0.2], [a - gz * 0.25, h * 0.4, b + gx * 0.25], [a + gz * 0.12, h * 0.16, b - gx * 0.12], [a - gx * 0.12, -0.05, b - gz * 0.12]], r.range(0.05, 0.1), '#7a6b55');
  }
  // les petites récompenses des culs-de-sac
  const lizard = gecko(); lizard.scale.setScalar(2.2); { const [x, z] = DEAD[0].at; const [gx, gz] = [-0.93, -0.36]; let q = 0; while (maze.d(x + gx * q, z + gz * q) < -0.35) q += 0.1; lizard.position.set(x + gx * q, 1.35, z + gz * q); lizard.rotation.y = Math.atan2(-gx, -gz); } root.add(lizard);
  for (let i = 0; i < 17; i++) k.ball(0.055, i % 3 ? '#e9dcc0' : '#c9a982', 19.6 + (i % 5) * 0.13 - 0.2, 0.05 + Math.floor(i / 5) * 0.07, -34 + Math.floor((i % 5) / 2) * 0.12, { s: [1, 0.8, 1.2], seg: 8, seg2: 6 });
  const name = sign('JULIEN 2009', { w: 1.3, h: 0.32, bg: null, fg: '#d9d5c6', font: '700 82px "Alegreya Sans"' }); { const [x, z] = DEAD[3].at; let q = 0; while (maze.d(x, z + q) < -0.42) q += 0.05; name.position.set(x, 1.5, z + q - 0.12); name.rotation.y = Math.PI; } root.add(name);
  // l'échelle de fer, vers le haut
  { const x = 6.1; const z = -68.6; for (const s of [-1, 1]) rod(k, V(x + s * 0.2, 0, z), V(x + 0.7 + s * 0.2, 9, z - 1.3), 0.03, '#a9584a'); for (let i = 0; i < 24; i++) rod(k, V(x - 0.2 + i * 0.03, 0.3 + i * 0.37, z - i * 0.053), V(x + 0.2 + i * 0.03, 0.3 + i * 0.37, z - i * 0.053), 0.02, '#c9ced2'); rod(k, V(x + 0.6, 0.9, z + 0.2), V(x + 1.2, 9, z - 1), 0.014, '#e6e9ec'); }
  root.add(k.build());
  const sun = G.sky.dir.toArray();
  const rays = shafts(root, [[0.4, 7, -9, 1.6, 13], [9.6, 7, -28, 1.8, 13], [10.6, 7, -31, 1.1, 12], [-8, 7, -43, 1.7, 13], [-7, 7, -46, 1, 12], [2, 8, -65, 2.4, 14], [4, 8, -67, 1.5, 14], [0.4, 7, 2, 1.2, 12]], sun, '#ffe9b8');
  const [toky, mirana] = [S.human(TOKY, true), S.human(MIRANA, true)];
  return {
    ...S.base, toky, mirana, humans: [toky, mirana], maze, solids: [{ x: 6.4, z: -68.8, r: 0.5, h: 3 }],
    ground: () => 0, wall: (p) => p.y < 10 && maze.d(p.x, p.z) > -0.22,
    keep(p) { press(maze, p, 0.44); if (far(p, ...HOLE) < 2.35) { const d = far(p, ...HOLE) || 1; p.x = HOLE[0] + ((p.x - HOLE[0]) / d) * 2.35; p.z = HOLE[1] + ((p.z - HOLE[1]) / d) * 2.35; } if (far(p, -5.4, -72.6) < 1.6) { p.x += 0.05; p.z += 0.08; } if (p.z > 6) p.z = 6; },
    outside: (x, z) => maze.d(x, z) > -0.35,
    spawn: { x: 0, z: 4, yaw: Math.PI }, camDist: 2.7, ceil: 4, shadowSpan: 15, bias: 0.12, view: 'Entre deux lames',
    subjects: [{ id: 'gecko6', text: 'Le propriétaire du cul-de-sac', pos: () => lizard.position.clone(), range: 6, fx: { species: 'phelsuma' } }],
    update(dt, t) { S.tick(this, dt); lizard.update(t); rays(t); },
  };
}

export const maze = {
  build: buildMaze,
  async script(G, P) {
    const { ui, audio, nell, state } = G;
    const { place } = tools(G, P);
    start(G, P, 'canyon', true);
    place(P.toky, 0.5, 6.6, Math.PI); place(P.mirana, -0.4, 8, Math.PI);
    const F = follow(G, P, [[P.toky, 4.6], [P.mirana, 6.4]]);
    ui.fade(0, 1.6);
    audio.music('calm', [6, 26]);
    const forks = FORKS.map((f) => ({ ...f, heard: 0, tried: 0 }));
    const near = () => forks.find((f) => far(nell.position, ...f.at) < 3.7);
    P.onUse = () => {
      if (!click(G, P)) return;
      const f = near();
      if (!f) { const w = nell.head().add(V(-Math.sin(G.yaw) * 2.4, 0.5, -Math.cos(G.yaw) * 2.4)); audio.rebound(w, 0.18, 0.6); after(P, 0.2, () => say(P, 'toc', 'une paroi', w, { size: 0.7, sec: 1.4 })); return; }
      let last = 0;
      for (const m of f.mouths) {
        const w = V(m.to[0], 2.1, m.to[1]);
        const [word, sub] = SAYS[m.says];
        const t = m.delay ?? 2.3;
        last = Math.max(last, t);
        if (m.says !== 'rien') audio.rebound(w, t, m.says === 'vite' ? 1 : 0.8);
        if (m.says === 'deux') audio.rebound(w, 1.9, 0.7);
        after(P, t, () => { say(P, word, sub, w, { size: 1.15, sec: 4.2, color: m.says === 'rien' ? '#a9c4d8' : '#ffe0a6' }); if (m.says !== 'rien') P.echo.send(w, { a: 0.55, speed: m.says === 'vite' ? 11 : 6, far: 12 }); });
      }
      after(P, last + 0.5, () => { f.heard++; });
    };
    // les culs-de-sac : on y trouve toujours quelque chose, et on revient
    const seen = new Set();
    bg(G.until(() => {
      const d = DEAD.find((q) => !seen.has(q.id) && far(nell.position, ...q.at) < 1.9 + (q.id === 'hole6' ? 0.5 : 0));
      if (d && !G.busy) { seen.add(d.id); forks[d.fork].tried++; G.think(d.id); audio.fx(d.id === 'hole6' ? 'blow' : 'tick'); }
      return P.over;
    }));
    const rule = 'Vite : c’est bouché. Tard : c’est long. Rien : c’est un trou.';
    const at = (i) => (i < forks.length ? forks[i].at : HALL);
    for (const [i, f] of forks.entries()) {
      G.goal(i ? 'Avancer jusqu’au prochain carrefour' : 'Avancer entre les lames', 'La flèche montre le chemin.', V(f.at[0], 1.5, f.at[1]));
      await G.until(() => far(nell.position, ...f.at) < 2);
      if (!f.heard) {
        G.goal(`Demander le chemin à la pierre (${i + 1} sur 3)`, `Place-toi au milieu du carrefour, appuie sur ${ui.key('use')}, et écoute les réponses.`);
        if (!i) ui.toast('Écoute, puis choisis', rule);
        await G.until(() => f.heard || far(nell.position, ...at(i + 1)) < 4);
      }
      if (i === 2 && !f.heard) break;
      const good = f.mouths.find((m) => m.good);
      const helped = () => G.opt.puzzle || f.tried > 0 || f.heard > 2;
      G.goal(i === 2 ? 'Prendre le passage qui a répondu deux fois' : 'Prendre le passage qui a répondu le plus tard', i === 2 ? 'Deux réponses : il y a une salle au bout.' : rule, () => (helped() ? V(good.to[0], 1.6, good.to[1]) : null));
      if (i === 2) { await G.wait(0.4); G.think('twice'); }
      await G.until(() => far(nell.position, ...at(i + 1)) < (i === 2 ? 6 : 4.5));
      if (i < 2) { audio.fx('ok'); ui.caption(['Toky ne dit rien. C’est bon signe', 'Derrière, Mirana souffle : « Il apprend »'][i]); }
    }
    G.goal('Rejoindre le milieu de la salle', 'Il y a de la lumière, et deux sorties.', V(HALL[0], 1.5, HALL[1]));
    await G.until(() => far(nell.position, ...HALL) < 1.8);
    P.over = true;
    P.onUse = null;
    F.stop = true;
    G.cine(true);
    await G.fade(1, 0.5);
    nell.position.set(2, 0, -66); nell.speed = 0;
    place(P.toky, 3.1, -67.6, 0); place(P.mirana, 4.5, -65.6, -1.5);
    nell.face(P.toky.position, true); P.toky.face(nell.position, true);
    P.mirana.lookAt = nell.head();
    G.shot(V(-0.6, 1.5, -61.6), V(-3.2, 2.2, -70), { to: V(0, 1.7, -62), lookTo: V(5.8, 4.4, -68.6), time: 6.6, fov: 58 });
    ui.fade(0, 0.8);
    await G.wait(6);
    G.cine(false);
    P.lineShot = (id, n) => (id !== 'fissure' ? null : n === 'start' ? [V(0.6, 1.7, -65.6), V(-5.2, 1.9, -72.4), { to: V(-0.6, 1.6, -67.2), time: 9, fov: 44 }] : n === 'long' ? [V(3, 1.5, -64.6), V(6.4, 4.6, -69), { to: V(3.4, 1.8, -65.2), lookTo: V(6.8, 8.6, -70), time: 8, fov: 50 }] : null);
    await G.say('fissure');
    G.save();
    audio.fx('develop');
    G.cine(true);
    const short = state.flags.path === 'short';
    P.toky.solid = P.mirana.solid = false;
    if (short) { bg(G.walk(P.toky, [[-1, -68.4], [-4.4, -71.4]], { speed: 1.4 })); G.shot(V(3.6, 1.7, -64), V(-4, 1.4, -71), { to: V(1.6, 1.5, -66.4), time: 5, fov: 46 }); } else { bg(G.walk(P.mirana, [[5.6, -67.4]], { speed: 1.4 })); G.shot(V(1, 1.2, -64.4), V(6, 1.6, -68.4), { to: V(2, 1.4, -64.8), lookTo: V(6.6, 7, -69.6), time: 5, fov: 50 }); }
    await G.wait(2.4);
    await G.fade(1, 1.3);
    return short ? 'crack' : 'heights';
  },
};

// ------------------------------------------------------------ la fente : avancer quand elle se tait
const SLOT = [[0, 9, 1.05], [-0.8, 1, 0.92], [1.2, -7, 0.88], [0.2, -15, 1], [-1.4, -23, 0.88], [-1, -31, 1], [-1, -36, 1.1]];
function buildCrack(G) {
  const S = stage(G, 'canyon', 87);
  const { root, echo, r, k } = S;
  const maze = new Maze({ tubes: [SLOT], rough: 0.24 });
  const rock = stone(echo, { moss: 0.5, warm: 0.3, deep: 1 });
  const H = (x, z) => 14 + noise(x * 0.2, z * 0.2) * 5;
  cliffs(root, maze, rock, H, { step: 0.4, amp: 0.5, lean: 0.12 });
  const spots = [];
  for (let z = 12; z > -40; z -= 2.4) for (const s of [-1, 1]) for (const o of [2.6, 5]) spots.push({ p: [s * (o + r.range(-0.4, 0.7)), H(o, z) - 9 + r.range(-1, 2), z + r.range(-1, 1)], ry: r() * 6, s: [2.2, 13, 2.2] });
  needles(root, spots, rock, r, { o: { sides: 5 } });
  floor(root, maze, echo, { step: 0.6, dark: '#3d3a30', light: '#6d6552', y: (x, z) => (noise(x * 1.4, z * 1.4) - 0.5) * 0.1 });
  // des pierres coincées en travers : c'est elles qui parlent
  boulders(root, rock, r, [[-0.4, 4.6, 2.4, 0.95], [0.6, 5.4, -3.4, 1.05], [1.3, 3.9, -8.8, 0.85], [0.4, 6, -12, 1.2], [-1, 4.4, -20, 0.95], [-1.3, 5.2, -26, 1.05], [-1.2, 4.4, -30, 0.8]]);
  root3(k, [[-0.2, 13, 1.8], [-0.5, 8, 1.4], [-1.3, 3, 1.2], [-1.5, 0, 1.3]], 0.07, '#7a6b55'); root3(k, [[0.9, 13, -19], [-0.3, 7, -19.4], [-0.6, 2.4, -19.2], [-0.4, 0, -19.4]], 0.06, '#7a6b55');
  root.add(k.build());
  const g = boulderGeo(r);
  const rocks = Array.from({ length: 15 }, (_, i) => { const m = new THREE.Mesh(g, rock); m.castShadow = true; m.visible = false; m.home = V(0.3 + r.range(-0.75, 0.75), 0.25 + Math.floor(i / 3) * 0.62 + r() * 0.2, -14.6 + r.range(-1.2, 1.2)); m.scale.setScalar(r.range(0.42, 0.85)); m.drop = 7 + r() * 7; m.lag = r() * 0.9; m.spin = [r.range(-4, 4), r.range(-4, 4)]; root.add(m); return m; });
  const grit = new Dust(root, 130, '#c9c2ae');
  const toky = S.human(TOKY, true);
  return {
    ...S.base, toky, humans: [toky], maze, rocks, grit, ground: () => 0, run: false, pace: 1.25, camDist: 1.7, ceil: 2.3, shadowSpan: 12, bias: 0.12, view: 'La fente',
    wall: (p) => p.y < 12 && maze.d(p.x, p.z) > -0.16,
    keep(p) { press(maze, p, 0.36); const Q = G.place; if (p.z > 6.4) p.z = 6.4; if (Q?.shut && p.z > -17.4) p.z = -17.4; if (Q?.hold && p.z < Q.hold) p.z = Q.hold; },
    outside: (x, z) => maze.d(x, z) > -0.2, spawn: { x: 0, z: 5.4, yaw: Math.PI },
    update(dt, t) { S.tick(this, dt); grit.update(dt, t); },
  };
}
export const crack = {
  build: buildCrack,
  async script(G, P) {
    const { ui, audio, nell } = G;
    const { place } = tools(G, P);
    start(G, P, 'canyon', true);
    G.actors = { Toky: P.toky };
    P.toky.solid = false;
    place(P.toky, -0.3, 3.4, 0);
    ui.fade(0, 1.4);
    await G.wait(0.4);
    await G.say('crackIn');
    G.think('tight');
    const lead = [[-0.8, 0], [0.4, -4], [1.2, -8], [0.6, -12.4]];
    const tail = [[-0.9, -21.6], [-1.3, -25], [-1, -30.6], [-1, -34.6]];
    let way = lead;
    let j = 0;
    bg(G.until((dt) => { // Toky garde quelques pas d'avance
      const q = way[j];
      const t = P.toky;
      if (P.gone) return true;
      if (!q || G.busy || far(nell.position, t.position.x, t.position.z) > 3.4 || H.noisy()) { t.speed = 0; if (!G.busy) t.face(nell.position); return false; }
      const d = far(t.position, ...q);
      if (d < 0.2) { j++; return false; }
      const s = Math.min(d, 1.5 * dt);
      t.position.x += ((q[0] - t.position.x) / d) * s; t.position.z += ((q[1] - t.position.z) / d) * s;
      t.yaw = Math.atan2(q[0] - t.position.x, q[1] - t.position.z); t.speed = 1.5;
      return false;
    }));
    let dusty = false;
    const H = hush(G, P, {
      calm: () => rand(3.4, 4.6), loud: () => rand(1.9, 2.5), words: ['Elle se tait. Avance.', 'Elle craque. Ne bouge plus.'],
      on() { audio.fx('groan'); const p = nell.position; P.echo.send(V(p.x, 5, p.z - 1), { a: 0.5, speed: 9, far: 14 }); for (let i = 0; i < 16; i++) P.grit.emit(p.x + rand(-0.5, 0.5), rand(2.4, 5), p.z + rand(-3, 1.5), { s: 0.5, life: 2.6, a: 0.3, up: -0.9 }); if (!dusty) { dusty = true; after(P, 0.8, () => !G.busy && G.think('dust6')); } },
      caught(t) { audio.fx('cloth'); ui.caption('Toky te retient par le baudrier. Sans un mot'); G.busy++; nell.speed = 0; after(P, Math.max(0.4, t), () => { G.busy = Math.max(0, G.busy - 1); }); H.mine = true; after(P, Math.max(0.4, t) + 0.05, () => { H.mine = false; }); },
    });
    G.goal('Suivre Toky dans la fente', 'Avance quand elle se tait. Dès qu’elle craque, lâche tout et attends.', () => P.toky.position.clone().add(V(0, 1.9, 0)));
    await G.until(() => nell.position.z < -10.4 && !G.busy);

    // --- elle se referme
    H.hold = true;
    G.goal('');
    G.cine(true);
    audio.music(null);
    audio.fx('groan');
    P.toky.position.set(0, 0, -13.4); P.toky.face(nell.position, true);
    G.shot(V(0.6, 0.9, -13.2), V(0.4, 7, -11), { to: V(0.4, 1.1, -13.8), lookTo: V(0.3, 5, -11.4), time: 1.6, fov: 62 });
    ui.caption('« COURS ! »');
    await G.wait(1.1);
    nell.position.set(-0.4, 0, -18.6); P.toky.position.set(-0.9, 0, -20.2);
    nell.face(V(0, 0, -14), true); P.toky.face(V(0, 0, -14), true);
    nell.want = 'crouch';
    audio.fx('rockfall');
    P.rocks.forEach((m) => { m.visible = true; m.position.copy(m.home).setY(m.home.y + m.drop); m.t = -m.lag; m.v = 0; });
    G.shot(V(-0.9, 1.1, -21.4), V(0.2, 2.6, -14.6), { to: V(-0.7, 1.4, -20.8), lookTo: V(0.2, 1.6, -14.6), time: 3.4, fov: 58 });
    await G.until((dt) => {
      let left = 0;
      for (const m of P.rocks) {
        m.t += dt;
        if (m.t < 0) { left++; continue; }
        if (m.position.y > m.home.y) { left++; m.v += 19 * dt; m.position.y = Math.max(m.home.y, m.position.y - m.v * dt); m.rotation.x += m.spin[0] * dt; m.rotation.z += m.spin[1] * dt; if (m.position.y === m.home.y) for (let i = 0; i < 5; i++) P.grit.emit(m.home.x, 0.4 + Math.random() * 1.6, m.home.z, { s: 1.8, life: 3.4, a: 0.42, vz: rand(-1.6, 0.4), up: 0.5 }); }
      }
      return !left;
    });
    P.shut = true;
    P.echo.send(V(0.2, 1, -14.6), { a: 0.9, speed: 8, far: 26 });
    await G.wait(1.5);
    ui.caption('Des cailloux roulent. Puis plus rien');
    await G.wait(1.3);
    nell.want = 'stand';
    P.toky.position.set(-1, 0, -20.4); nell.position.set(-0.5, 0, -18.9);
    G.cine(false);
    await G.say('crackFall', { stay: true });
    G.save();
    way = tail; j = 0;
    H.hold = false;
    G.goal('Suivre Toky jusqu’à la porte', 'Même règle. Et cette fois, tu sais pourquoi.', () => P.toky.position.clone().add(V(0, 1.9, 0)));
    await G.until(() => nell.position.z < -30.4 && !G.busy);
    H.stop = true; P.gone = true;
    G.cine(true);
    await G.fade(1, 1.2);
    return 'chamber';
  },
};

// ------------------------------------------------------------ par en haut : des câbles, du vide, et un endroit pour s'asseoir
const LONG = [[0, 20, 0], [-4, 12, 0.7], [-10, 4, 1.5], [-12, -6, 2.3], [-10, -15, 3], [-2, -20, 2.5], [3, -22, 2.1]];
const LONG2 = [[21, -30, 2.1], [25, -33, 2.3], [29, -36, 2.3]];
const OLD = [[0, 20, 0], [2, 10, 0.6], [6, 2, 1.1], [8, -1, 1.1]];
const OLD2 = [[12.6, -10.7, 1.1], [17, -20, 1.6], [20, -26, 1.9], [25, -33, 2.3], [29, -36, 2.3]];
const GAP = [[36, 14, 6], [22, 2, 5.4], [10.3, -5.8, 4.6], [9.5, -16, 6.4], [12, -26, 8], [12, -44, 7], [18, -70, 8]];
function buildHeights(G) {
  const S = stage(G, 'heights', 95);
  const { root, echo, r, k } = S;
  const old = G.state.flags.path === 'bridge';
  const lines = old ? [OLD, OLD2] : [LONG, LONG2];
  const rock = stone(echo, { warm: 0.5 });
  const gap = new Maze({ tubes: [GAP], rough: 1.6 });
  const free = (x, z) => Math.min(...lines.map((l) => onPath(l, x, z).d));
  const lift = (x, z) => { let y = 0; let w = 0; for (const l of lines) { const q = onPath(l, x, z); const m = 1 / (1 + q.d * q.d); y += q.y * m; w += m; } return y / w; };
  const nearS = [];
  const midS = [];
  const farS = [];
  for (let z = 62; z > -110; z -= 2.7) for (let x = -86; x < 92; x += 2.7) {
    const [a, b] = [x + r.range(-1.2, 1.2), z + r.range(-1.2, 1.2)];
    const d = free(a, b);
    if (d < 2.3 || gap.d(a, b) < 0.6) continue;
    if (d > 46 && r() < 0.35) continue;
    const top = lift(a, b) + (noise(a * 0.09, b * 0.09) - 0.45) * 9 * smooth(4, 26, d) + (noise(a * 0.33 + 5, b * 0.33) - 0.5) * 7.5 * smooth(2, 9, d) + r.range(-2, 1.2) - smooth(6, 2, d) * 1.6;
    if (noise(a * 0.21 + 40, b * 0.21) < 0.2) continue; // des trous d'ombre entre les massifs
    const w = r.range(2.2, 4.2) * (d > 30 ? 1.2 : 1) * smooth(1, 5, d);
    (d < 9 ? nearS : d < 30 ? midS : farS).push({ p: [a, top - 21, b], ry: 0.5 + r.range(-0.4, 0.4) + (r() < 0.2 ? 1.5 : 0), s: [w * 1.25, 21, w * 0.8] });
  }
  const tall = [[0.3, 1], [0.62, 0.86], [0.8, 0.62], [0.92, 0.3], [1, 0]];
  needles(root, nearS, rock, r, { o: { levels: tall, spread: 0.8 } });
  needles(root, midS, rock, r, { o: { levels: tall.slice(1), sides: 4 } });
  needles(root, farS, rock, r, { cast: false, o: { levels: [[0.55, 0.9], [0.84, 0.5], [1, 0]], sides: 4, n: 4 } });
  // en bas : la forêt du canyon, comme du persil
  const down = new THREE.Mesh(new THREE.CircleGeometry(420, 40).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: '#4a5a38' })); down.position.y = -25; root.add(down);
  const herbs = [];
  for (let i = 0; i < 400 && herbs.length < 70; i++) { const [x, z] = [r.range(0, 40), r.range(-72, 16)]; if (gap.d(x, z) < -1.4) herbs.push({ p: [x, -25, z], ry: r() * 6, s: [0.95, r.range(0.6, 0.95), 0.95] }); }
  bigTrees(root, herbs, r, { simple: true, cast: false, dark: '#2c4a26', light: '#86a548' });
  bigTrees(root, Array.from({ length: 90 }, () => { const a = r() * 6.283; const R = r.range(115, 260); return { p: [Math.cos(a) * R, -25, Math.sin(a) * R - 20], ry: r() * 6, s: [2, r.range(1, 1.5), 2] }; }), r, { simple: true, cast: false, dark: '#46603a', light: '#8a9f5a', crowns: 3 });
  lines.forEach((l) => ledge(root, k, rock, l, { w: 0.78, side: -1 }));
  const bridge = old ? new Footbridge(root, OLD.at(-1), OLD2[0], { boards: BOARDS, rope: true, sag: 0.55 }) : new Footbridge(root, LONG.at(-1), LONG2[0], { sag: 1.1 });
  if (old) { const q = sign('FERMÉE', { w: 0.8, h: 0.3, bg: '#e9dcc0', fg: '#a3261a', font: '700 110px "Alegreya Sans"' }); q.position.set(7.2, 1.9, -0.2); q.rotation.y = 0.2; root.add(q); k.cyl(0.035, 0.04, 1.2, '#7a5c3e', 7.2, 1, -0.26, { seg: 6 }); }
  for (const [x, z, s] of old ? [[0.4, 13.2, 1], [8.4, 3.4, 0.8]] : [[-7.4, 10.4, 1], [-14, -2, 1.2], [-8, -17.6, 0.9]]) pachypodium(k, x, lift(x, z) - 0.7, z, s, r);
  // le fil de VATO : de pic en pic, vers le sud
  const poles = [[-13.5, 4.4, -13], [-19, 5.2, -2], [-25, 5, 14], [-29, 5.6, 32], [-33, 5.4, 54], [-37, 6, 80]];
  poles.forEach(([x, y, z], i) => { k.cyl(0.04, 0.06, 2.4, '#6b5c4c', x, y - 1.9, z, { seg: 6 }).cyl(0.09, 0.05, 0.14, '#e9e2d0', x, y + 0.4, z, { seg: 8 }); if (i) { const [a, b, c] = poles[i - 1]; root3(k, Array.from({ length: 7 }, (_, q) => { const u = q / 6; return [a + (x - a) * u, b + 0.5 + (y - b) * u - Math.sin(u * Math.PI) * 1.1, c + (z - c) * u]; }), 0.028, '#c9834a'); } });
  boulders(root, rock, r, old ? [] : [[-10.9, 3, -16, 0.42]]);
  root.add(k.build());
  // les sifakas sautent là-dessus toute la journée
  const perches = [[-19, -13], [-17.4, -16.6], [-21.6, -10], [-16.6, -20.4], [-14.4, -23.6], [-22, -17], [-19.4, -21.4], [-24.4, -13.8], [-18, -8.6]].map(([x, z]) => V(x, 3.4 + noise(x, z) * 1.6, z));
  const pin = blades(r, { n: 3, sides: 6, levels: tall });
  root.add(instances(pin, rock, perches.map((p) => ({ p: [p.x, p.y - 21.05, p.z], s: [1.5, 21, 1.5], ry: r() * 6 })), { cast: true, receive: true }));
  const lemurs = Array.from({ length: old ? 2 : 4 }, (_, i) => { const l = new Sifaka(i === 2 ? 0.8 : 1.15); l.root.position.copy(perches[i * 2]); root.add(l.root); return l; });
  const [toky, mirana] = [S.human(TOKY, true), S.human(MIRANA, true)];
  const wisps = new Streaks(root, 46);
  const clips = ['#2f7fd0', '#e0452f'].map((c) => { const q = new Kit(); q.add(new THREE.TorusGeometry(0.055, 0.012, 6, 16), '#e6e9ec', { s: [0.75, 1.3, 1] }).box(0.03, 0.17, 0.022, c, 0, -0.26, 0); const m = q.build(); m.visible = false; root.add(m); return m; });
  const spans = [...lines.map((l) => ({ l })), { l: [bridge.A, bridge.B], b: true }];
  const best = (x, z) => { let q = null; for (const s of spans) { const e = onPath(s.l, x, z); if (!q || e.d < q.d - (s.b ? 0 : 0.001)) q = { ...e, ...s }; } return q; };
  return {
    ...S.base, toky, mirana, humans: [toky, mirana], bridge, lines, clips, lemurs, perches, old, gust: 0,
    ground: (x, z) => { const q = best(x, z); return q.d > 1.25 ? -24 : q.b ? bridge.y(q.u) : q.y; },
    keep(p) { const q = best(p.x, p.z); const m = q.b ? 0.3 : 0.55; if (q.d > m) { const [a, b] = [q.l[q.i - 1], q.l[q.i]]; const [x, z] = [a[0] + (b[0] - a[0]) * q.u, a[1] + (b[1] - a[1]) * q.u]; p.x = x + ((p.x - x) / q.d) * m; p.z = z + ((p.z - z) / q.d) * m; } const s = G.place?.stopAt; if (s && far(p, ...s) < 0.5) { const [a, b] = s; const d = far(p, a, b) || 1; p.x = a + ((p.x - a) / d) * 0.5; p.z = b + ((p.z - b) / d) * 0.5; } if (p.z > 19.4) p.z = 19.4; },
    outside: (x, z) => best(x, z).d > 0.9,
    spawn: { x: 0, z: 19, yaw: Math.PI + 0.3 }, run: false, pace: 1.7, camDist: 3.4, shadowSpan: 22, bias: 0.16, view: 'La mer de lames',
    subjects: lemurs.map((l) => ({ id: 'sifaka', text: 'Sifaka de Decken, entre deux lames', pos: () => l.root.position.clone().add(V(0, 0.4, 0)), range: 26, fx: { species: 'sifaka' } })),
    update(dt, t) { S.tick(this, dt); bridge.pose(t); lemurs.forEach((l) => l.update(dt, perches)); wisps.update(dt, t, G.camera.position, 0.25 + this.gust, [1, 0.2]); },
  };
}

/** Un piton : la bleue, puis la rouge. Jamais les deux dans le vide. */
async function anchor(G, P, line, i, first) {
  const { ui, audio, nell } = G;
  const [a, b, c] = [line[i - 1], line[i], line[i + 1]];
  const norm = (p, q) => { const L = Math.hypot(q[0] - p[0], q[1] - p[1]); return [(q[0] - p[0]) / L, (q[1] - p[1]) / L]; };
  const [d1, d2] = [norm(a, b), norm(b, c)];
  const off = (p, d, s, y) => V(p[0] + d[0] * s + d[1] * 0.9, p[2] + y, p[1] + d[1] * s - d[0] * 0.9);
  const pin = off(b, d2, 0, 0.92);
  const before = (s) => { const L = Math.hypot(b[0] - a[0], b[1] - a[1]); const q = pin.clone().sub(off(a, d1, 0, 0.92)).normalize(); return pin.clone().addScaledVector(q, -s).add(V(0, -Math.min(0.08, s * 0.05) + (L > 0 ? 0 : 0), 0)); };
  const behind = (s) => { const q = off(c, norm(b, c), 0, 0.92).sub(pin).normalize(); return pin.clone().addScaledVector(q, s).add(V(0, -Math.min(0.08, s * 0.05), 0)); };
  G.cine(true);
  nell.face(pin);
  nell.root.visible = false;
  const [bl, re] = P.clips;
  const yaw = Math.atan2(d1[0], d1[1]);
  bl.visible = re.visible = true;
  bl.position.copy(before(0.2)); re.position.copy(before(0.36));
  bl.rotation.y = re.rotation.y = yaw;
  const eye = nell.position.clone().lerp(V(pin.x, nell.position.y, pin.z), 0.1);
  G.shot(V(eye.x + d1[0] * -0.75, pin.y + 0.5, eye.z + d1[1] * -0.75), pin.clone().add(V(0, -0.06, 0)), { to: V(eye.x + d1[0] * -0.6, pin.y + 0.42, eye.z + d1[1] * -0.6), time: 5, fov: 40 });
  const tap = tapper(G);
  let n = 0;
  let moving = false;
  bg(G.until(() => { if (n < 2) ui.ring({ v: n / 2, lo: 0.98, hi: 1.05, text: n === 0 ? 'Déplace la longe bleue' : 'Maintenant la rouge' }); return n >= 2; }));
  await G.until(() => {
    if (!moving && n < 2 && tap()) {
      moving = true;
      const m = n ? re : bl;
      const [from, to] = [m.position.clone(), behind(n ? 0.2 : 0.36)];
      audio.fx('clip');
      bg(ease(G, 0.42, (u) => { m.position.lerpVectors(from, to, u); m.position.y += Math.sin(u * Math.PI) * 0.16; }).then(() => { audio.fx('clip'); n++; moving = false; }));
    }
    return n >= 2;
  });
  ui.ring({ v: 1, state: 'done', text: first ? 'Toujours au moins une. C’est tout le secret.' : ['Attaché.', 'Clic, clac.', 'Bruno grince un peu.', 'Les mains savent, maintenant.'][i % 4] });
  await G.wait(first ? 1.3 : 0.6);
  ui.ring(null);
  bl.visible = re.visible = false;
  nell.root.visible = true;
  nell.want = 'stand';
  G.cine(false);
}

export const heights = {
  build: buildHeights,
  async script(G, P) {
    const { ui, audio, nell, state } = G;
    const { place, once, look, gone } = tools(G, P);
    const { bridge, toky, mirana } = P;
    start(G, P, 'heights', true);
    P.onUse = () => { if (click(G, P, { a: 0.8, reach: 50, speed: 20 })) audio.rebound(nell.head().add(V(12, 0, -16)), 1.5, 0.5); };
    toky.solid = mirana.solid = false;
    place(toky, P.old ? 1 : -2, P.old ? 15 : 16, 0); place(mirana, 0.1, 19.8, Math.PI);
    G.cine(true);
    G.shot(V(16, 13, 34), V(-4, 0, 0), { to: V(7, 7, 29), lookTo: V(-3, 1.5, 8), time: 9, fov: 54 });
    ui.fade(0, 1.8);
    audio.music('bright', [1.5, 28]);
    await card(G, 'La mer de lames', P.old ? 'Le chemin de la vieille passerelle' : 'Le long chemin, trois heures', 6);
    G.cine(false);
    toky.face(nell.position);
    await G.say('ledge', { stay: true });
    const line = P.lines[0];
    let ahead = 1;
    bg(G.until((dt) => { // Toky précède, Mirana ferme la marche
      if (P.free) return true;
      const q = line[Math.min(ahead, line.length - 1)];
      const d = far(toky.position, q[0], q[1]);
      if (d > 0.3 && !G.busy && far(nell.position, toky.position.x, toky.position.z) < 5) { const s = Math.min(d, 1.8 * dt); toky.position.x += ((q[0] - toky.position.x) / d) * s; toky.position.z += ((q[1] - toky.position.z) / d) * s; toky.position.y = P.ground(toky.position.x, toky.position.z); toky.yaw = Math.atan2(q[0] - toky.position.x, q[1] - toky.position.z); toky.speed = 1.8; } else { toky.speed = 0; if (!G.busy) toky.face(nell.position); if (d <= 0.3 && ahead < P.limit) ahead++; }
      return false;
    }));
    P.limit = 2;
    const F = follow(G, P, [[mirana, 4.4]]);
    look('down6', V(...(P.old ? [5.6, 0.6, 1] : [-7.2, 0.6, 9])), 'Regarder en bas', 2.6);
    const stops = P.old ? [1, 2] : [1, 2, 3];
    for (const [n, i] of stops.entries()) {
      const q = line[i];
      P.limit = i + 1;
      G.goal(`Suivre le câble (piton ${n + 1} sur ${stops.length})`, 'Reste sur la vire. À chaque piton, déplace la bleue, puis la rouge.', V(q[0], q[2] + 1.4, q[1]));
      await G.until(() => far(nell.position, q[0], q[1]) < 0.75 && !G.busy);
      nell.position.set(q[0], q[2], q[1]);
      await anchor(G, P, line, i, !n);
    }
    gone('down6');

    if (!P.old) {
      // --- un endroit pour s'asseoir
      const v = LONG[4];
      P.limit = 4;
      G.goal('Rejoindre l’endroit où on s’assoit', 'C’est juste après le virage. Toky y est déjà.', V(v[0], v[2] + 1.4, v[1]));
      await once('seat', V(v[0] - 0.4, v[2] + 0.6, v[1]), 'T’asseoir', 2.2);
      G.cine(true);
      await G.fade(1, 0.6);
      F.on = false;
      nell.scripted = true;
      const seat = (h, x, z, yaw) => { place(h, x, z, yaw, 'sit'); h.position.y = v[2] - 0.02; };
      seat(nell, -10.3, -14.6, -2.3); seat(toky, -9.2, -15.4, -2.1); place(mirana, -10.9, -12.6, -1.9);
      const lem = P.lemurs;
      lem.forEach((l, i) => { l.root.position.copy(P.perches[[0, 1, 5, 6][i]]); l.wait = 0.6 + i * 0.9; });
      G.shot(V(-6.9, 5, -12.4), V(-17, 3.6, -17), { to: V(-7.4, 4.7, -12.9), lookTo: V(-18, 3.8, -16), time: 9, fov: 48 });
      audio.music(null);
      await G.fade(0, 1);
      ui.caption('Du vent. Et de temps en temps, un bond');
      await G.wait(6);
      G.cine(false);
      audio.music('wonder', [1, 30]);
      P.lineShot = (id, n) => (id !== 'view' ? null : n === 'sifaka' ? [V(-12.4, 5, -13.4), V(-18.6, 4.6, -15.6), { to: V(-13, 4.9, -13.8), time: 9, fov: 34 }] : n === 'wire' || n === 'south' ? [V(-9, 5.2, -16), V(-24, 5.4, 10), { to: V(-9.4, 5.6, -15.4), lookTo: V(-31, 5.4, 40), time: 10, fov: 42 }] : null);
      await G.say('view', { stay: true });
      P.lineShot = null;
      G.save();
      ui.toast('Prends ton temps', `Une photo ? ${ui.key('photo')}. Sinon, la passerelle est à droite.`);
      nell.scripted = false; nell.want = 'stand';
      toky.want = 'stand';
      F.on = true;
      ahead = 5; P.limit = 5;
      const q = line[5];
      G.goal('Reprendre le câble vers la passerelle', 'Encore un piton, puis le vide.', V(q[0], q[2] + 1.4, q[1]));
      await G.until(() => far(nell.position, q[0], q[1]) < 0.75 && !G.busy);
      nell.position.set(q[0], q[2], q[1]);
      await anchor(G, P, line, 5, false);
      P.limit = 5;

      // --- la passerelle : elle se calme quand on s'arrête
      let told = false;
      const H = hush(G, P, {
        calm: () => rand(3.6, 5), loud: () => rand(2.2, 3), words: ['Le vent dort. Avance.', 'Une rafale. Arrête-toi, elle se calme.'],
        on() { P.gust = 1; audio.gust(1); audio.fx('creak'); if (!told && bridge.near(nell.position.x, nell.position.z).u > 0.1) { told = true; G.think('swing'); } },
        off() { P.gust = 0; audio.gust(0); },
        caught() { audio.fx('creak'); ui.caption('La passerelle s’énerve. Toi aussi, un peu'); },
      });
      bg(G.until((dt) => { const on = nell.speed > 0.3; const goal = P.gust * (on ? 1.5 : 0.55) + (on ? 0.12 : 0.03); bridge.swing += (goal - bridge.swing) * Math.min(1, dt * (goal > bridge.swing ? 1.6 : 1.1)); P.pace = P.gust ? 0.6 : 1.7; const e = bridge.near(nell.position.x, nell.position.z); if (e.u > 0 && e.u < 1 && e.d < 0.8 && !G.shot_) G.yaw += Math.cos(G.t * 1.9) * bridge.swing * dt * 0.05; return P.free; }));
      P.step = (p) => { const e = bridge.near(p.x, p.z); return e.u > 0 && e.u < 1 && e.d < 0.8 ? 'grate' : 'stone'; };
      G.goal('Traverser la passerelle', 'Avance quand le vent dort. Pendant une rafale, arrête-toi au milieu.', V(21.5, 3.6, -30.2));
      await G.until(() => bridge.near(nell.position.x, nell.position.z).u > 0.99);
      H.stop = true; P.gust = 0; audio.gust(0); P.pace = 1.7;
      audio.fx('ok');
      G.goal('Descendre vers la chambre', 'Suis la vire jusqu’au bout. La chambre est juste en dessous.', V(27, 3.6, -34.6));
      await G.until(() => far(nell.position, 27, -34.6) < 2.2);
    } else {
      // --- la vieille passerelle
      P.limit = 2;
      const A = OLD.at(-1);
      P.stopAt = [bridge.A[0] + bridge.dir[0] * 0.6, bridge.A[1] + bridge.dir[1] * 0.6];
      G.goal('Rejoindre la vieille passerelle', 'Elle est au bout de la vire. Ne monte pas encore dessus.', V(A[0], A[2] + 1.5, A[1]));
      await G.until(() => far(nell.position, A[0], A[1]) < 1.4 && !G.busy);
      F.on = false;
      place(mirana, 7.1, 0.7, 0); mirana.face(nell.position, true);
      ui.caption('Sur un poteau : « FERMÉE »');
      await G.say('planks', { stay: true });
      P.stopAt = null;
      await mend(G, P);
      G.cine(true);
      await G.fade(1, 0.6);
      place(nell, 13.4, -12.2, 0); place(mirana, 14.4, -13.4, -0.6); place(toky, 12.9, -10.9, Math.PI);
      P.free = true;
      nell.face(toky.position, true); toky.face(mirana.position, true); mirana.face(toky.position, true);
      ui.fade(0, 0.7);
      G.cine(false);
      G.actors = { Toky: toky, Mirana: mirana };
      await G.say('bridged', { stay: true });
      G.save();
      G.goal('Suivre Mirana', 'C’est elle qui guide, maintenant.', () => mirana.position.clone().add(V(0, 2, 0)));
      bg(G.walk(mirana, [[17, -20], [20, -26], [24.6, -32.6], [27, -34.6]], { speed: 1.65 }));
      await G.until(() => far(nell.position, 27, -34.6) < 2.6);
    }
    void state;
    P.free = true; F.stop = true;
    G.cine(true);
    G.shot(nell.position.clone().add(V(-3.4, 2.4, 3)), nell.position.clone().add(V(1, 1, -1)), { to: nell.position.clone().add(V(-3, 4.6, 3.6)), time: 4, fov: 50 });
    await G.wait(1);
    await G.fade(1, 1.4);
    return 'chamber';
  },
};

/** Onze planches : toquer, écouter, changer les trois qui s'excusent. */
async function mend(G, P) {
  const { ui, audio, nell, opt } = G;
  const { bridge, mirana } = P;
  const N = BOARDS.length;
  const slats = bridge.slats;
  let spare = 3;
  let i = 0;
  let knocked = false;
  let hold = 0;
  let was = true;
  let fwd = true;
  let lock = 0;
  let note = '';
  nell.scripted = true;
  G.busy++;
  const stand = (n) => bridge.at(Math.max(0, (n + 0.35) / N), G.t);
  const cam = () => {
    const [x, y, z] = bridge.at((i + 0.5) / N, G.t);
    const [a, , c] = stand(i - 1);
    const d = bridge.dir;
    G.shot(V(a - d[0] * 1.25 + d[1] * 0.95, y + 2.15, c - d[1] * 1.25 - d[0] * 0.95), V(x + d[0] * 0.3, y + 0.1, z + d[1] * 0.3), { time: 0.01, fov: 52 });
  };
  const at = { x: nell.position.x, y: nell.position.y, z: nell.position.z };
  let step = 1;
  G.goal('Vérifier la vieille passerelle', 'Toque. Si la planche chante, avance. Si elle fait « tok », change-la.');
  ui.toast('Toque, écoute, avance', `${ui.key('use')} : toquer. Maintenir ${ui.key('use')} : changer la planche. ${ui.key('forward')} : avancer.`);
  await G.until((dt) => {
    lock -= dt;
    const [x, y, z] = stand(i - 1);
    step = Math.min(1, step + dt * 1.6);
    const e = smooth(0, 1, step);
    nell.position.set(at.x + (x - at.x) * e, at.y + (y - at.y) * e, at.z + (z - at.z) * e);
    nell.speed = step < 1 ? 1 : 0;
    nell.yaw = bridge.ry;
    bridge.swing = 0.12 + (step < 1 ? 0.14 : 0);
    cam();
    if (i >= N) return step >= 1;
    const m = slats[i];
    const use = G.act('use') || G.keys.has('Space');
    const go = G.act('forward') || G.keys.has('ArrowUp');
    if (lock <= 0 && step >= 1) {
      if (use) { hold += dt; if (hold > 0.32 && knocked && m.bad) nell.want = 'crouch'; }
      if (was && !use && hold > 0 && hold < 0.38) { // un coup sec
        knocked = true; note = '';
        const p = V(m.position.x, m.position.y + 0.55, m.position.z);
        audio.fx(m.bad ? 'tok' : 'ting');
        P.echo.send(m.position, { a: m.bad ? 0.25 : 0.8, speed: 9, far: 12 });
        say(P, m.bad ? 'tok…' : 'tiiing', m.bad ? 'elle s’excuse' : 'elle chante', p, { size: 0.62, sec: 1.8, color: m.bad ? '#e8a88c' : '#ffe8a8' });
        nell.want = 'reach'; after(P, 0.4, () => { if (nell.want === 'reach') nell.want = 'stand'; });
      }
      if (use && hold > 1.35) {
        hold = 0; lock = 0.6; nell.want = 'stand'; G.keys.delete(opt.keys.use); G.keys.delete('Space');
        if (!knocked) note = 'Toque d’abord. On ne juge pas sans écouter';
        else if (!m.bad) { note = 'Celle-là chante. Garde ta planche'; audio.fx('bad'); } else {
          const k = new Kit();
          for (let q = 0; q < 4; q++) k.box(1.04, 0.055, (bridge.L / N) * 0.225 - 0.02, ['#e0bd84', '#d6b076', '#e6c690', '#dab57c'][q], 0, -0.05, ((bridge.L / N) * 0.9) * (-0.5 + (q + 0.5) / 4));
          const fresh = k.build();
          Object.assign(fresh, { u: m.u, bad: false });
          bridge.g.add(fresh); m.removeFromParent(); m.geometry.dispose();
          slats[i] = fresh;
          spare--;
          audio.fx('plank'); after(P, 0.35, () => audio.fx('peg')); after(P, 0.6, () => audio.fx('ting'));
          note = spare ? `Neuve. Encore ${spare} dans la pile` : 'Neuve. C’était la dernière';
        }
      }
      if (!use) { hold = 0; if (nell.want === 'crouch') nell.want = 'stand'; }
      if (go && !fwd) {
        if (!knocked) { note = 'Toque avant de poser le pied'; audio.fx('tick'); } else if (slats[i].bad) {
          note = 'Elle a dit « tok », celle-là. Maintiens pour la changer'; audio.fx('creak'); audio.fx('tok'); ui.caption('Mirana te rattrape par la ceinture'); m.gone = 0.12; after(P, 0.5, () => { m.gone = 0; }); lock = 0.5;
        } else { Object.assign(at, { x: nell.position.x, y: nell.position.y, z: nell.position.z }); i++; step = 0; knocked = false; note = ''; hold = 0; audio.fx('wood'); if (mirana.root.visible && i > 1) { const q = bridge.at((i - 1.8) / N, G.t); mirana.position.set(q[0], q[1], q[2]); mirana.yaw = bridge.ry; } }
      }
    }
    was = use; fwd = go;
    for (const h of [mirana, P.toky]) h.root.visible = h.position.distanceTo(G.camera.position) > 2.3;
    if (i < N) {
      const b = slats[i].bad;
      const text = note || (!knocked ? `Planche ${i + 1} sur ${N} : toque` : b ? 'Tok… Maintiens pour la changer' : `Elle chante. ${ui.key('forward')} : avance`);
      ui.ring({ v: hold > 0.32 ? Math.min(1, hold / 1.35) : (i / N) * 0.999, lo: 0.98, hi: 1.05, state: knocked && !b ? 'go' : '', text });
    }
    return false;
  });
  // le hauban du fond : tendu, mais pas trop
  audio.fx('ok');
  ui.caption('Onze sur onze');
  let v = 0;
  let held = false;
  let done = false;
  let last = 0;
  note = 'Maintiens pour tendre le hauban';
  const B = bridge.B;
  G.shot(V(B[0] - 1.9, B[2] + 1.9, B[1] + 0.6), V(B[0] + 0.5, B[2] + 0.7, B[1] - 0.2), { time: 1, fov: 46 });
  G.goal('Tendre le dernier câble', 'Maintiens, puis relâche dans la zone dorée.');
  await G.until((dt) => {
    const use = G.act('use') || G.keys.has('Space');
    if (use) { v += dt * 0.46; if (v - last > 0.13) { last = v; audio.fx('creak'); } }
    if (v > 1.12) { v = 0; last = 0; note = 'Trop tendu : il chante faux. Recommence'; audio.fx('bad'); G.keys.delete(opt.keys.use); G.keys.delete('Space'); }
    if (held && !use && v > 0) { if (v >= 0.74) done = true; else { v = 0; last = 0; note = 'Encore mou. Maintiens plus longtemps'; audio.fx('tick'); } }
    held = use && v > 0;
    bridge.swing *= 0.98;
    ui.ring({ v, lo: 0.74, hi: 1.06, state: v >= 0.74 ? 'go' : '', text: v >= 0.74 ? 'Relâche' : v > 0.05 ? 'Doucement…' : note });
    return done;
  });
  audio.fx('ting');
  ui.ring({ v: 1, state: 'done', text: 'Il chante juste.' });
  await G.wait(1);
  ui.ring(null);
  G.goal('');
  nell.scripted = false;
  nell.want = 'stand';
  G.shot_ = null;
  G.busy = Math.max(0, G.busy - 1);
}

// ------------------------------------------------------------ la chambre : voir avec les oreilles
const DESK = [-3, -19.6];
const SING = [[-7.7, -11.9, 0.75], [-5.7, -13.9, 0.4], [-0.3, -13.9, -0.4], [1.7, -11.9, -0.75]];
function buildChamber(G) {
  const S = stage(G, 'cave', 103);
  const { root, echo, r, k } = S;
  const maze = new Maze({ rough: 0.8, rooms: [[0, 8, 7], [-3, -8, 8.2], [-3, -17, 3.9]], tubes: [[[0, 30, 1.7], [0, 14, 1.7]], [[0, 6, 3], [-1.5, 0, 2.7], [-3, -6, 4]]] });
  const rock = stone(echo, { warm: 0.9 });
  const top = (x, z) => 2.7 + Math.min(5.4, Math.max(0, -maze.raw(x, z)) * 0.95);
  const hole = { x: -3, z: -8.6, r: 2.3 };
  cliffs(root, maze, rock, () => 4.4, { step: 0.55, lean: 0.1, amp: 0.9, rows: [0, 0.12, 0.28, 0.46, 0.64, 0.82, 1] });
  const ceil = vault(root, maze, rock, top, { step: 0.7, hole });
  // la cheminée de lumière
  const lip = new THREE.Mesh(new THREE.CylinderGeometry(3.4, 2.5, 5, 18, 4, true), rock); { const g = lip.geometry; const p = g.attributes.position; const c = new Float32Array(p.count * 3); for (let i = 0; i < p.count; i++) { const q = 0.85 + noise(p.getX(i) * 1.7 + 4, p.getZ(i) * 1.7) * 0.4; p.setX(i, p.getX(i) * q); p.setZ(i, p.getZ(i) * q); const s = 0.3 + (p.getY(i) + 2.5) * 0.09; c.set([s, s, s * 0.95], i * 3); } g.setAttribute('color', new THREE.BufferAttribute(c, 3)); g.computeVertexNormals(); } lip.position.set(hole.x, 9.6, hole.z); root.add(lip);
  floor(root, maze, echo, { step: 0.7, dark: '#6a5e4c', light: '#a39474', y: (x, z) => (noise(x * 0.8, z * 0.8) - 0.5) * 0.12 });
  const cols = [[-3.4, 11.4, 0.5], [3.2, 9.6, 0.62], [-1.5, 5.6, 0.4], [4.4, 5, 0.46], [-4.8, 6.4, 0.5], [-8.6, -5, 0.6], [2.6, -5.6, 0.5], [1.2, 12.4, 0.34]];
  const list = cols.map(([x, z, w]) => ({ x, y: -0.1, z, w, h: 1 + w * 2.6 }));
  for (const [x, z, w] of cols) list.push({ x: x + 0.1, y: ceil(x, z) + 0.3, z, w: w * 0.8, h: ceil(x, z) - 1.6 - w * 2, down: true });
  for (let i = 0; i < 900 && list.length < 120; i++) { const [x, z] = [r.range(-11, 7), r.range(-16, 15)]; if (maze.raw(x, z) > -0.9 || Math.hypot(x - hole.x, z - hole.z) < 3) continue; const y = ceil(x, z); list.push({ x, y: y + 0.25, z, w: r.range(0.07, 0.22), h: r.range(0.5, 2.1) * Math.min(1, (y - 2.2) / 2.5), down: true }); }
  spikes(root, list.filter((q) => q.h > 0.2), rock, r);
  const singers = SING.map(([x, z, ry]) => drape(root, echo, { x, z, ry, w: 1.25, h: 2.7, y: 0.35 }));
  SING.forEach(([x, z]) => { k.cyl(0.5, 0.75, 0.42, '#a2937a', x, 0, z, { seg: 9, tint: '#d2c3a0' }); });
  const station = stoneStation(root, k, rock, DESK[0], 0, DESK[1]);
  const words = sign('Elle parle la première.\nLaisse-la finir.', { w: 1.3, h: 0.36, bg: null, fg: '#4a3826', font: '700 50px Alegreya' }); words.position.set(DESK[0] - 0.1, 0.76, DESK[1] + 1.86); root.add(words);
  // des plantes sous le trou du ciel
  root.add(instances(fernGeometry(r, { n: 9, len: 0.9, segs: 5, dark: '#2c5a34', light: '#9acb5e' }), MAT.leaf, Array.from({ length: 16 }, (_, i) => { const a = i * 1.3; const R = r.range(1.6, 3.2); return { p: [hole.x + Math.cos(a) * R, 0, hole.z + 0.6 + Math.sin(a) * R * 0.8], ry: a, s: r.range(0.5, 1) }; }).filter((q) => Math.abs(q.p[0] - hole.x) > 1.1)));
  root.add(k.build());
  const dark = roost(root, Array.from({ length: 230 }, () => { const a = r() * 6.28; const R = Math.sqrt(r()) * 4.6; const [x, z] = [Math.cos(a) * R + 0.3, 8 + Math.sin(a) * R]; return { p: [x, ceil(x, z) + 0.05, z], ry: r() * 6, s: r.range(1, 1.45), tilt: [r.range(-0.15, 0.15), 0] }; }));
  const rays = shafts(root, [[hole.x, 6, hole.z, 2.8, 12], [hole.x + 0.7, 6, hole.z + 0.4, 1.5, 12], [hole.x - 0.8, 6, hole.z - 0.5, 1.3, 11]], G.sky.dir.toArray(), '#ffe6b4');
  const spill = new THREE.PointLight('#ffd9a0', 26, 17, 1.6); spill.position.set(hole.x, 2.5, hole.z - 1.4); root.add(spill);
  const lamp = new THREE.PointLight('#ffe2b0', 0, 13, 1.5); root.add(lamp);
  const aura = new THREE.PointLight('#8fb0d8', 1.5, 4.4, 1.4); root.add(aura);
  const shelf = new THREE.PointLight('#ffc98a', 7, 9, 1.4); shelf.position.set(DESK[0], 2.7, DESK[1] + 3.4); root.add(shelf);
  // la tablette 287
  const mine = station.row[286];
  const glow = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.27, 0.03), new THREE.MeshBasicMaterial({ color: '#ffb86a' }));
  glow.position.set(mine.p[0] - Math.sin(-mine.ry) * 0.05, mine.p[1], mine.p[2] + Math.cos(mine.ry) * 0.05); glow.rotation.y = mine.ry; glow.visible = false; root.add(glow);
  const pulse = new THREE.PointLight('#ffb060', 0, 3.2, 1.3); pulse.position.copy(glow.position).add(V(-0.35, 0, 0.4)); root.add(pulse);
  const toky = S.human(TOKY, true);
  const eggs = mist(root, [[-3, 0.5, -8, 6], [-5, 0.7, -10, 5]], '#ffe2b4', 0.07);
  return {
    ...S.base, toky, humans: [toky], maze, singers, station, heart: glow.position, lamp, shelf, aura, spill, dark, ground: () => 0, run: false, pace: 1.75, camDist: 2.7, ceil: 2.4, shadowSpan: 13, view: 'La chambre de pierre',
    solids: [...cols.map(([x, z, w]) => ({ x, z, r: w, h: 1 + w * 2 })), ...SING.map(([x, z]) => ({ x, z, r: 0.62, h: 3 })), { x: DESK[0], z: DESK[1] + 1.5, w: 1.7, d: 0.9, h: 1 }],
    wall: (p) => maze.d(p.x, p.z) > -0.2 || p.y > ceil(p.x, p.z) - 0.35,
    keep(p) { press(maze, p, 0.5); if (p.z > 25.6) p.z = 25.6; if (p.z < DESK[1] + 0.9) p.z = DESK[1] + 0.9; },
    outside: (x, z) => maze.d(x, z) > -0.4, spawn: { x: 0, z: 23.6, yaw: Math.PI },
    subjects: [{ id: 'tablets', text: 'Quatre cent douze promesses', pos: () => V(-3, 1.8, -20), range: 16 }],
    update(dt, t) { S.tick(this, dt); singers.forEach((s) => s.update(dt, t)); rays(t); eggs(t); const h = G.nell.position; aura.position.set(h.x + 0.5, 1.9, h.z + 0.7); lamp.position.set(h.x + 0.6, 2.1, h.z - 1.1); const b = this.beat = Math.max(0, (this.beat ?? 0) - dt * 2.4); glow.material.color.setRGB(1, 0.72 + b * 0.2, 0.42 + b * 0.3).multiplyScalar(0.42 + b * 0.75); pulse.intensity = this.beating ? 1.2 + b * 5 : 0; glow.visible = Boolean(this.beating); },
  };
}

export const chamber = {
  build: buildChamber,
  async script(G, P) {
    const { ui, audio, nell, state } = G;
    const { place, once } = tools(G, P);
    const alone = state.flags.path === 'short';
    start(G, P, 'cavern', true);
    G.actors = { Toky: P.toky };
    P.lamp.intensity = 7;
    P.toky.solid = false;
    place(P.toky, 0.4, 25.3, Math.PI);
    ui.fade(0, 1.6);
    await G.wait(0.5);
    await G.say('dark', { stay: true });
    audio.fx('tick');
    ease(G, 0.5, (u) => { P.lamp.intensity = 7 * (1 - u); }).catch(() => {});
    G.yaw = 0; G.pitch = -0.02;
    const F = alone ? null : follow(G, P, [[P.toky, 4]]);
    if (alone) P.toky.face(V(0, 0, 0));

    // --- traverser à l'oreille
    let clicks = 0;
    let lit = -9;
    P.onUse = () => { const ok = click(G, P, { gap: 1.7, speed: 9, reach: 30, a: 1.25 }); if (ok) { clicks++; lit = G.t; audio.rebound(V(-1.5, 2, nell.position.z - 9), 0.9, 0.7); } else audio.fx('flutter'); };
    const ROUTE = [[0, 15], [0.4, 9.4], [-0.4, 3.4], [-1.8, -1.6], [-3, -5.4]];
    let w = 0;
    G.goal('Traverser la grotte à l’oreille', `${ui.key('use')} : claque la langue. Le son éclaire la pierre un instant. Attends la réponse avant de recommencer.`, () => (G.t - lit < 4.5 || G.opt.puzzle || nell.position.z < -1 ? V(ROUTE[w][0], 1.4, ROUTE[w][1]) : null));
    let first = true;
    let slept = false;
    await G.until(() => {
      if (far(nell.position, ...ROUTE[w]) < 2 && w < ROUTE.length - 1) w++;
      if (clicks && first) { first = false; after(P, 1.6, () => G.think('black')); }
      if (!slept && nell.position.z < 11 && !G.busy) { slept = true; G.think('bats'); }
      return nell.position.z < -2.4;
    });

    // --- la cinquième station
    P.onUse = null;
    if (F) F.stop = true;
    G.goal('');
    G.cine(true);
    await G.fade(1, 0.5);
    place(nell, -2.6, -6.6, Math.PI);
    if (alone) P.toky.root.visible = false; else place(P.toky, -0.4, -5.8, Math.PI - 0.3);
    G.shot(V(-0.6, 2.2, -4.2), V(-3, 2.6, -12), { to: V(-2.6, 1.7, -11.4), lookTo: V(-3, 1.9, -19.6), time: 9, fov: 54 });
    ui.fade(0, 1);
    P.echo.send(V(-3, 1.6, -16), { a: 0.8, speed: 5, far: 24 });
    audio.music('wonder', [0.4, 30]);
    await card(G, 'La cinquième station', 'Le registre de pierre', 6.6);
    G.cine(false);
    G.think('tablets');
    G.goal('Essayer la clé de Neny', 'Il y a une serrure de cuivre sous le pupitre, au fond.', V(DESK[0] + 0.1, 1.3, DESK[1] + 2));
    await once('lock5', P.station.at, 'Essayer la clé', 2.2);
    nell.face(P.station.at);
    nell.want = 'reach';
    P.lineShot = (id) => (id === 'lockStone' ? [V(DESK[0] + 1.1, 1.25, DESK[1] + 3.4), P.station.at.clone().add(V(-0.1, 0, 0)), { to: V(DESK[0] + 0.7, 1.1, DESK[1] + 3), time: 9, fov: 38 }] : null);
    await G.say('lockStone', { on: (n) => { if (n === 'key') audio.fx('unlock'); } });
    P.lineShot = null;
    nell.want = 'stand';
    await sing(G, P);

    // --- elle parle
    G.cine(true);
    G.actors = {};
    place(nell, -2.7, DESK[1] + 3.5, Math.PI);
    P.voiceShot = [V(-1.5, 1.95, DESK[1] + 4.6), V(-3.2, 1.75, DESK[1]), { to: V(-2.2, 1.85, DESK[1] + 3.6), time: 16, fov: 46 }];
    G.cine(false);
    await G.say('register');
    P.voiceShot = null;
    G.save();
    G.cine(true);
    nell.want = 'reach';
    G.unlock();
    await G.ask(register(ui, state));
    G.lock();
    nell.want = 'stand';
    G.cine(false);
    // le cœur de la ligne 287, pendant toute la conversation
    const { heart } = P;
    P.beating = true;
    let beat = 0;
    let calm = false;
    G.until((dt) => { if ((beat -= dt) <= 0) { beat = 1.72; audio.heart(4, calm ? 0.16 : 0.3); for (let i = 0; i < 4; i++) after(P, i * 0.43, () => { P.beat = 1; }); P.echo.send(heart, { a: 0.75, speed: 6, far: 11 }); } return P.quiet; }).catch(() => {});
    if (!alone) { G.actors = { Toky: P.toky }; place(P.toky, -1.3, DESK[1] + 4.3, -2.4); }
    P.lineShot = (id, n) => (id === 'heart' && ['start', 'dera'].includes(n) ? [V(heart.x - 1.15, heart.y - 0.12, heart.z + 1.5), heart.clone().add(V(-0.12, -0.12, 0)), { to: V(heart.x - 0.75, heart.y - 0.08, heart.z + 1), time: 12, fov: 38 }] : null);
    await G.say('heart', { stay: true, on: (n) => { calm = true; if ('abc'.includes(n)) { audio.fx(n === 'a' ? 'pencil' : 'stone'); if (n === 'c') { P.quiet = true; P.beating = false; } } } });
    P.quiet = true; P.beating = false;
    P.lineShot = null;
    G.save();

    // --- garder la réponse, puis se taire
    if (state.sounds.answer === undefined) {
      P.mics = [{ id: 'answer', name: 'La réponse de la pierre', pos: V(-3, 1.4, -12.4), take: new Take({ near: 5, far: 13, wide: G.opt.wide }), sounding: false, len: 5.2 }];
      G.goal('Enregistrer la réponse de la pierre', `${ui.key('record')} sort l’enregistreur. Place-toi au milieu, sous la lumière, et ne bouge plus.`, V(-3, 1.5, -11));
      let t = 2;
      let n = 0;
      let left = 0;
      await G.until((dt) => {
        const m = P.mics[0];
        t -= dt;
        if (m.sounding) { left -= dt; if (left <= 0) { m.sounding = false; t = 2.6; } }
        if (!m.sounding && t <= 0) { m.sounding = true; left = 5.2; n = 0; t = 0; }
        if (m.sounding && n < 7 && 5.2 - left >= n * 0.66) { const q = [0, 2, 1, 3, 1, 2, 0][n++]; P.singers[q].ring(); audio.chime(q, P.singers[q].pos, 0.26); }
        return state.sounds.answer !== undefined;
      });
      P.mics[0].sounding = false;
    }
    G.goal('');
    await G.wait(1.2);
    G.cine(true);
    audio.music(null);
    G.shot(V(-3.2, 1.7, -6.4), V(-3, 3, -14), { to: V(-3, 2.2, -4), lookTo: V(-3, 5.4, -10), time: 7, fov: 52 });
    ui.caption('Tout au fond, la pierre a fini de parler');
    await G.wait(3.8);
    await G.fade(1, 1.6);
    return 'reply';
  },
};

/** Quatre pierres qui chantent. On répond, mais seulement quand elles ont fini. */
async function sing(G, P) {
  const { ui, audio, opt } = G;
  G.cine(true);
  G.nell.root.visible = false;
  G.shot(V(-3, 1.75, -6), V(-3, 1.75, -14), { time: 0.01, fov: 62 });
  G.goal('Répondre à la pierre', 'Laisse-la finir, attends le silence, puis répète la même suite.');
  const seq = [];
  let mode = 'talk';
  let told = false;
  let bad = '';
  const C = chooser(G, P, P.singers.map((s, i) => V(s.x * 0.92 - 0.24, i === 0 || i === 3 ? 0.62 : 0.55, s.z + 1.1)), (i) => {
    if (mode === 'talk' || mode === 'fade') { bad = 'soon'; return; }
    if (mode !== 'mine') return;
    P.singers[i].ring(); audio.chime(i, P.singers[i].pos, 0.3);
    seq.push(i);
  });
  C.size = 1.9;
  let left = 0;
  let line = [];
  let hud = '';
  bg(G.until(() => { if (P.sung) return true; C.hint = mode === 'mine' && (opt.puzzle || miss > 1) ? line[seq.length] ?? -1 : -1; C.update(); ui.ring({ v: mode === 'fade' ? left : mode === 'mine' ? seq.length / line.length : mode === 'talk' ? 1 : 0, state: mode === 'mine' ? 'go' : mode === 'done' ? 'done' : '', text: hud }); return false; }));
  let miss = 0;
  for (let n = 0; n < SONG.length;) {
    line = SONG[n];
    seq.length = 0;
    bad = '';
    mode = 'talk';
    hud = `Elle parle (${n + 1} sur ${SONG.length}). Écoute.`;
    await G.wait(0.8);
    bad = '';
    for (const i of line) { P.singers[i].ring(); audio.chime(i, P.singers[i].pos, 0.3); await G.wait(0.78); if (bad) break; }
    if (!bad) { // la fin est la partie difficile : ne rien faire
      mode = 'fade';
      hud = 'Elle n’a pas fini. Laisse le son s’éteindre…';
      left = 1;
      await G.until((dt) => { left -= dt / 1.7; return left <= 0 || bad; });
    }
    if (bad) {
      mode = 'wait'; hud = 'Trop tôt : elle parlait encore. Elle recommence.';
      audio.fx('bad');
      if (!told) { told = true; ui.caption('« Laisse-la finir »'); }
      await G.wait(1.9);
      continue;
    }
    mode = 'mine';
    hud = 'À toi. Chiffres 1 à 4, ou la souris et un clic.';
    await G.until(() => seq.length >= line.length || seq.some((v, i) => v !== line[i]));
    if (seq.some((v, i) => v !== line[i])) { mode = 'wait'; miss++; hud = 'Ce n’est pas ce qu’elle a dit. Elle répète.'; await G.wait(0.5); audio.fx('bad'); await G.wait(1.5); continue; }
    mode = 'wait'; hud = ['Elle a entendu.', 'Encore une fois.', 'C’est tout. C’était ça.'][n];
    n++;
    P.echo.u.uGlow.value = n * 0.7;
    await G.wait(1.3);
  }
  mode = 'done';
  P.sung = true;
  bg(ease(G, 4, (u) => { P.shelf.intensity = 7 + u * 13; }));
  C.close();
  ui.ring(null);
  G.goal('');
  audio.fx('develop');
  [0, 1, 2, 3].forEach((i) => after(P, i * 0.12, () => { P.singers[i].ring(); audio.chime(i, P.singers[i].pos, 0.26); }));
  P.echo.send(V(-3, 1.5, -18), { a: 1.3, speed: 6, far: 26 });
  G.shot(V(-3, 1.75, -6), V(-3, 1.75, -14), { to: V(-3, 1.8, -13), lookTo: V(-3, 1.8, -20), time: 4.2, fov: 54 });
  await G.wait(4.2);
  G.nell.root.visible = true;
  G.cine(false);
}

// ------------------------------------------------------------ trois semaines plus tard : rapporter une voix
export const reply = {
  build: (G) => buildGate(G, true),
  async script(G, P) {
    const { ui, audio, nell, state } = G;
    const { above, once, look, place, gone } = tools(G, P);
    const f = state.flags;
    f.path ??= 'long';
    delete state.sounds.whistle;
    const { toky, mirana, vony } = P;
    start(G, P, 'camp', false);
    const who = f.path === 'bridge' ? mirana : toky;
    const short = f.path === 'short';
    if (short) { place(toky, -10.6, 10.4, 1.1); place(mirana, 7.6, 22.6, 0.4); } else { place(who, 1.8, 13.4, 0.2); place(who === toky ? mirana : toky, who === toky ? 7.6 : 6.4, who === toky ? 22.6 : 15.6, 0.2); }
    place(vony, -14.9, 23.9, 1.2, 'sit');
    vony.position.y = -0.02;
    if (short) look('shut6', V(CRACK[0], 1.6, CRACK[1] + 0.9), 'Regarder la fente', 4.4); else look('porch6', V(-13, 1, 8.4), 'Regarder la fente', 3.4);
    if (f.path === 'bridge') look('bridge6', V(2.9, 1.6, 9.3), 'Lire le poteau', 3);

    G.cine(true);
    G.shot(V(15, 7, 32), V(-4, 6, 6), { to: V(8, 3.6, 31), lookTo: V(-2, 4.4, 8), time: 9, fov: 50 });
    ui.fade(0, 2);
    audio.music('calm', [1, 26]);
    await card(G, 'Trois semaines plus tard', 'Au pied des Tsingy, en fin de journée', 6);
    G.cine(false);
    G.goal(`Retrouver ${who === toky ? 'Toky' : 'Mirana'}`, short ? 'Toky est devant la fente, à gauche du mur.' : 'Devant l’entrée, au milieu du mur.', () => above(who, 2.1));
    await once('weeks', above(who), who === toky ? 'Parler à Toky' : 'Parler à Mirana');
    await G.say('weeks');
    G.save();
    gone('shut6', 'porch6', 'bridge6');
    if (f.repaired6 && short) await rubble(G, P);

    // --- le numéro un
    const seat = above(vony, 1.9);
    G.goal('Aller voir Vony', 'Elle est assise sur la natte rouge, près du feu, devant sa maison.', seat);
    await once('vony', V(-14.9, 0.9, 23.9), 'T’asseoir près de Vony', 3);
    G.cine(true);
    await G.fade(1, 0.5);
    place(nell, -13.6, 23.2, 0, 'sit'); nell.position.y = -0.02; nell.scripted = true;
    nell.face(vony.position, true); vony.face(nell.position, true);
    ui.fade(0, 0.6);
    G.cine(false);
    await G.say('vony', { stay: true, on: async (n) => { if (n === 'then') { ui.hush(); await bowl(G, P); } } });
    G.save();
    nell.want = 'stand';
    nell.scripted = false;
    vony.want = 'stand';
    vony.solid = false;
    let there = false;
    bg(G.walk(vony, [[-9, 19], [-2, 14], [-1.4, 12.2]], { speed: 1.5, stopIf: () => there }).then(() => vony.face(V(0, 0, 0))));
    G.goal('Faire entendre sa voix devant le mur', 'Là où tu as claqué la langue la première fois.', V(0.4, 1.5, 11));
    await once('play', V(0.4, 1.2, 10.4), 'Lui rendre son sifflement', 2.6);

    // --- la pierre se souvient de l'air
    G.cine(true);
    await G.fade(1, 0.5);
    place(nell, 0.6, 11.6, Math.PI, 'record'); nell.hold('recorder'); nell.scripted = true;
    there = true;
    await G.wait(0.05);
    place(vony, -0.8, 11.9, Math.PI);
    if (!closed6(state)) place(toky, 2.6, 14, Math.PI + 0.2); else toky.root.visible = false;
    place(mirana, 3.9, 14.6, Math.PI + 0.3);
    G.shot(V(3.6, 1.7, 7.6), V(-0.2, 1.4, 11.8), { to: V(3, 1.6, 8), time: 12, fov: 42 });
    audio.music(null);
    ui.fade(0, 0.8);
    await G.wait(1);
    audio.fx('rec');
    const part = short ? 'half' : 'whole';
    const L = audio.whistle(nell.head(), part);
    P.echo.send(nell.head(), { a: 1, speed: 8, far: 40 });
    ui.caption(short ? 'Une femme siffle. Puis le son se coupe' : 'Une femme siffle. Elle a trente-deux ans');
    await G.wait(L * 0.5);
    G.shot(V(-0.2, 1.7, 13.9), V(-0.7, 6, 5), { to: V(-0.2, 1.9, 14.6), lookTo: V(-0.5, 9, 5), time: 8, fov: 52 });
    await G.wait(L * 0.5 + 0.5);
    audio.whistle(V(0, 7, 2), part, 0.09);
    P.echo.send(V(0, 6, 5), { a: 0.9, speed: 7, far: 34 });
    ui.caption('Le mur siffle à son tour');
    await G.wait(L + 0.8);
    nell.want = 'stand'; nell.hold(null);
    nell.face(vony.position); vony.face(nell.position);
    G.cine(false);
    await G.say('whistled', { stay: true, on: async (n) => { if (n !== 'again') return; ui.hush(); vony.face(V(-0.8, 0, 0)); G.shot(V(1.4, 1.6, 9.4), V(-0.8, 1.4, 11.9), { time: 8, fov: 34 }); const t = audio.whistle(vony.head(), 'end'); P.echo.send(vony.head(), { a: 1, speed: 8, far: 40 }); await G.wait(t + 0.4); audio.whistle(V(0, 7, 2), 'end', 0.08); await G.wait(t * 0.7); } });
    if (!short || f.repaired6) { state.sounds.whistle ??= 1; ui.toast('Le sifflement de Vony', 'Rangé dans le carnet, avec son accord.'); audio.fx('good'); }
    G.save();

    // --- la rivière d'ailes
    G.cine(true);
    G.goal('');
    if (short && !f.repaired6) bg(G.walk(vony, [[-6, 17], [-14, 22]], { speed: 1.1 }));
    G.sky.blend('batdusk', 7);
    audio.ambience('canyon');
    G.shot(V(7, 1.8, 19), V(0, 9, 4), { to: V(5, 2.2, 21), lookTo: V(-9, 17, 14), time: 13, fov: 58 });
    await G.wait(3);
    P.bats.m.visible = true;
    audio.fx('flutter');
    ui.caption('Elles sortent. Toutes. En claquant la langue');
    await G.wait(4.2);
    audio.fx('flutter');
    await G.wait(4);
    ui.caption('Le téléphone vibre');
    audio.fx('buzz');
    place(nell, 3.6, 17.6, 2.4);
    G.cine(false);
    await G.say('ripple6', { phone: true, stay: true });
    G.save();
    G.cine(true);
    nell.want = 'stand';
    audio.music('wonder', [0.5, 30]);
    G.shot(V(2, 2.6, 22), V(-1, 12, 6), { to: V(8, 11, 36), lookTo: V(-6, 14, 6), time: 15, fov: 52 });
    await G.wait(4.6);
    audio.fx('title');
    ui.card(`${waveMark()}<h1>À suivre</h1><h2>Chapitre 7, Nosy Be : le bleu qui n’appartient à personne</h2>`);
    await G.wait(7);
    nell.scripted = false;
    state.scene = 'end6';
    G.save();
    ui.recap(state.decisions, 'Elle parle la première. Laisse-la finir.');
    G.unlock();
    await G.wait(1);
    const i = await G.ask(ui.choose([{ text: 'Partir pour Nosy Be (chapitre 7)' }, { text: 'Relire mon carnet' }, { text: 'Revenir au menu' }]));
    if (i === 1) { ui.card(''); await G.ask(ui.notebook(state, 'choix')); }
    await G.fade(1, 1.4);
    return i === 0 ? 'cove' : null;
  },
};

/** Finir son bol. Vony regarde. */
async function bowl(G, P) {
  const { ui, audio, nell } = G;
  void P;
  nell.hold('cup');
  nell.want = 'sit';
  const p = nell.position;
  G.shot(V(p.x + 1.5, 1.25, p.z + 1.7), V(p.x - 0.5, 0.75, p.z + 0.2), { time: 6, fov: 44 });
  const tap = tapper(G);
  const lines = ['Le bol est plein. Vony attend.', 'Encore.', 'C’est très bon. Encore.', 'Il en reste au bord.', 'Et le fond ?'];
  let n = 0;
  let rest = 0;
  await G.until((dt) => {
    rest -= dt;
    if (rest <= 0 && tap()) { n++; rest = 0.35; audio.fx('cup'); nell.talking = 0.4; }
    ui.ring({ v: n / lines.length, lo: 0.98, hi: 1.05, text: lines[Math.min(n, lines.length - 1)] });
    return n >= lines.length;
  });
  ui.ring({ v: 1, state: 'done', text: 'Vony hoche la tête.' });
  await G.wait(1);
  ui.ring(null);
  nell.hold(null);
}

/** L'éboulis : toquer, écouter, et ne tirer que les pierres qui ne portent personne. */
async function rubble(G, P) {
  const { ui, audio, nell, opt } = G;
  const { place } = tools(G, P);
  const [cx, cz] = CRACK;
  G.goal('Rouvrir une petite porte pour les sifakas', 'Va devant les pierres, avec Toky.', V(cx, 1.6, cz + 2.4));
  await G.until(() => far(nell.position, cx, cz + 2.6) < 2 && !G.busy);
  G.cine(true);
  await G.fade(1, 0.4);
  place(nell, cx + 2.25, cz + 2, Math.PI + 1); place(P.toky, cx - 1.9, cz + 2.6, Math.PI - 0.5);
  G.shot(V(cx + 0.25, 1.65, cz + 4.4), V(cx, 0.42, cz + 0.4), { time: 0.01, fov: 52 });
  ui.fade(0, 0.5);
  G.goal('Enlever trois pierres, les bonnes', 'Toque sur une pierre. Si elle chante, choisis-la encore pour la tirer.');
  let known = -1;
  let taken = 0;
  let wait = 0;
  let note = 'Chiffres 1 à 5, ou la souris et un clic : toque sur une pierre';
  const heard = new Set();
  const C = chooser(G, P, P.pile.map((m) => m.position.clone().add(V(0, 0.02, 0.62))), (i) => {
    if (wait > 0) return;
    const m = P.pile[i];
    const { ok } = RUBBLE[i];
    if (known !== i) {
      known = i; heard.add(i); wait = 0.35;
      audio.fx(ok ? 'ting' : 'tok');
      P.echo.send(m.position, { a: ok ? 0.8 : 0.25, speed: 8, far: 9 });
      say(P, ok ? 'tiiing' : 'tok…', ok ? 'elle est libre' : 'elle porte les autres', m.position.clone().add(V(0, 0.55, 0.7)), { size: 0.55, sec: 1.9, color: ok ? '#ffe8a8' : '#e8a88c' });
      note = ok ? 'Elle chante. Encore une fois pour la tirer' : 'Elle porte les autres. Laisse-la';
      return;
    }
    if (!ok) { wait = 1; audio.fx('groan'); note = 'Le tas grogne. Celle-là reste'; ui.caption('Toky pose la main sur la pierre, et attend que tu enlèves la tienne'); return; }
    wait = 1.1; taken++; known = -1; C.off.add(i); C.sel = -1;
    audio.fx('tug');
    const from = m.position.clone();
    bg(ease(G, 0.9, (u) => { m.position.set(from.x + (from.x < cx ? -1.7 : 1.7) * u, from.y * (1 - u) + 0.2 * u + Math.sin(u * Math.PI) * 0.5, from.z + u * 1.1); m.rotation.x += 0.05; }).then(() => audio.fx('thud')));
    note = taken < 3 ? `Une de moins. Encore ${3 - taken}` : 'Ça suffit';
  });
  await G.until((dt) => {
    wait -= dt;
    C.hint = opt.puzzle ? RUBBLE.findIndex((q, i) => q.ok && !C.off.has(i)) : -1;
    C.update();
    ui.ring({ v: taken / 3, state: taken >= 3 ? 'done' : known >= 0 && RUBBLE[known].ok ? 'go' : '', text: note });
    return taken >= 3 && wait <= 0;
  });
  C.close();
  ui.ring(null);
  G.goal('');
  // la première à passer
  const l = P.lemurs[0];
  l.free = true;
  l.fly = 0;
  l.root.position.set(cx + 3.2, 1.1, cz + 3.4);
  const hop = async (x, y, z) => { l.leap(V(x, y, z)); audio.fx('leap'); await G.until(() => !l.fly); await G.wait(0.5); };
  G.shot(V(cx + 0.9, 1.3, cz + 5.4), V(cx + 0.4, 0.9, cz + 0.8), { to: V(cx + 0.5, 1.2, cz + 4.8), time: 6, fov: 44 });
  await G.wait(0.6);
  await hop(cx + 1.5, 0.45, cz + 2.2);
  ui.caption('Elle regarde le trou. Puis Toky. Puis le trou');
  await G.wait(1);
  await hop(cx + 0.1, 1.05, cz + 0.6);
  await hop(cx, 1.2, cz - 2.4);
  l.root.visible = false;
  audio.fx('good');
  await G.wait(0.9);
  G.cine(false);
  void place;
}
