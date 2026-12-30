// La vanilleraie, un matin de brume : attendre, puis féconder à la main.
import * as THREE from 'three';
import { Kit, MAT, instances, leafCluster, relief, rng, smooth, wind } from '../world/kit.js';
import { bigTrees, fernGeometry, treeFerns } from '../world/plants.js';
import { palms, ravinala, sea } from '../world/coast.js';
import { smoke } from '../world/city.js';
import { Human } from '../world/human.js';
import { Flower, bananas, flowerSmall, gecko, greenPods, leaf, mist, shafts, stiltHouse, sunbird, vines } from '../world/vanilla.js';
import { V } from '../game.js';

const EDGE = -27; // au-delà, la pente tombe vers la mer
export function ground(x, z) {
  const side = Math.max(0, Math.abs(x) - 9);
  return z * 0.045 + relief(x * 1.3, z * 1.3) * 0.34 * smooth(1, 6, Math.abs(x)) + side * 0.07 - Math.max(0, EDGE - z) ** 1.25 * 0.32;
}
const FIRST = [2.3, 10.4, -1]; // la fleur que Hery fait attendre : x, z, côté du chemin
const FIVE = [[-2.3, 5.8, 1], [2.3, 2.6, -1], [-2.3, -1.2, 1], [2.3, -4.6, -1], [-2.3, -8.2, 1]];
const EXTRA = [[2.3, -11.2], [-2.3, -13.4], [2.3, -17.4]];

function build(G) {
  const root = new THREE.Group();
  const r = rng(303);
  G.sky.set('mist');
  wind.uWind.value = 0.16;
  const solids = [];

  // --- terrain
  const geo = new THREE.PlaneGeometry(150, 170, 74, 84).rotateX(-Math.PI / 2).translate(0, 0, -30);
  const p = geo.attributes.position;
  const col = new Float32Array(p.count * 3);
  const c = new THREE.Color();
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i);
    const z = p.getZ(i);
    p.setY(i, ground(x, z));
    const path = 1 - smooth(0.7, 1.7, Math.abs(x + Math.sin(z * 0.2) * 0.35));
    c.set('#6d7c3c').lerp(new THREE.Color('#94a04a'), 0.5 + relief(x * 3, z * 3) * 0.5).lerp(new THREE.Color('#b06a42'), Math.max(path, 0.22 + 0.2 * Math.sin(x * 2.4)) * (z > EDGE - 4 ? 1 : 0.2));
    c.multiplyScalar(0.92 + r() * 0.12).toArray(col, i * 3);
  }
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  geo.computeVertexNormals();
  const land = new THREE.Mesh(geo, MAT.solid);
  land.receiveShadow = true;
  root.add(land);

  // --- les rangs de vanille
  const vine = [];
  const add = (x, z, s = 1) => { vine.push({ p: [x, ground(x, z), z], ry: r() * 6, s }); if (Math.abs(x) < 11) solids.push({ x, z, r: 0.13, h: 2 }); };
  const special = [FIRST, ...FIVE, ...EXTRA];
  special.forEach(([x, z]) => add(x, z));
  for (const x0 of [2.3, 4.9, 7.6, 10.4, 13.4]) for (const s of [-1, 1]) for (let z = 27; z > -25; z -= 2.35) {
    const x = x0 * s + r.range(-0.2, 0.2);
    const zz = z + r.range(-0.4, 0.4);
    if (special.some(([a, b]) => Math.hypot(a - x, b - zz) < 1.5) || (s < 0 && x0 < 6 && zz > 9 && zz < 14.5) || (x0 > 9 && r() < 0.3)) continue;
    add(x, zz, r.range(0.9, 1.08));
  }
  vines(root, vine, r);
  const k = new Kit();
  for (const [i, v] of vine.entries()) { if (i < 9 || Math.abs(v.p[0]) > 8 || r() < 0.62) continue; const [x, y, z] = v.p; const s = x > 0 ? -1 : 1; if (r() < 0.6) flowerSmall(k, x + s * 0.2, y + r.range(0.9, 1.5), z + 0.1, s * 1.57); else greenPods(k, x + s * 0.22, y + r.range(0.9, 1.4), z, r, 6); }
  const [ox, oz] = EXTRA[0];
  k.at(ox - 0.24, ground(ox, oz) + 1.12, oz, -1.57); // celle d'hier, fanée
  for (let i = 0; i < 5; i++) k.add(leaf(0.14, 0.08, 0.75), '#b39a5c', { r: [1.2, 0, i * 1.25], s: 0.12, tint: '#d8c48a' });
  k.at();
  const [gx, gz] = EXTRA[1];
  greenPods(k, gx + 0.24, ground(gx, gz) + 1.35, gz, r, 11);
  // clôture, cloche, abri de guet
  for (let z = 24; z > -26; z -= 3) for (const x of [-15.6, 15.6]) k.cyl(0.035, 0.05, 1.3, '#7d6a50', x, ground(x, z) - 0.1, z, { seg: 5, r: [0, 0, r.range(-0.06, 0.06)] });
  const [bx, bz] = EXTRA[2];
  k.box(0.02, 0.02, 5, '#d8c9a4', bx, ground(bx, bz) + 1.02, bz).add(new THREE.CylinderGeometry(0.035, 0.075, 0.12, 9), '#c79a3e', { p: [bx, ground(bx, bz) + 0.95, bz] }).ball(0.02, '#5a4020', bx, ground(bx, bz) + 0.88, bz);
  // la pierre où l'on s'assoit
  k.ball(0.5, '#8a8478', -3.6, ground(-3.6, 11.6) + 0.1, 11.6, { s: [1.3, 0.55, 0.9] }).ball(0.3, '#7d776c', -4.4, ground(-4.4, 12.3) + 0.05, 12.3, { s: [1.2, 0.6, 1] });
  solids.push({ x: -3.6, z: 11.6, r: 0.6, h: 0.5 });
  root.add(k.build());

  // --- l'ombre et le sous-bois
  const trees = [];
  for (let i = 0; i < 26; i++) { const s = i % 2 ? 1 : -1; const x = s * r.range(i < 8 ? 6.2 : 14, i < 8 ? 9 : 34); const z = r.range(-24, 34); trees.push({ p: [x, ground(x, z), z], ry: r() * 6, s: [r.range(0.62, 0.95), r.range(0.62, 0.9), r.range(0.62, 0.95)] }); if (Math.abs(x) < 12) solids.push({ x, z, r: 0.4, h: 6 }); }
  bigTrees(root, trees.filter((t) => Math.abs(t.p[0]) < 16), r, { dark: '#33602f', light: '#a3c65c', crowns: 3 });
  bigTrees(root, trees.filter((t) => Math.abs(t.p[0]) >= 16), r, { dark: '#33602f', light: '#a3c65c', crowns: 3, simple: true, cast: false });
  const at = (x, z, s) => ({ p: [x, ground(x, z), z], ry: r() * 6, s });
  treeFerns(root, [[-9.2, 18], [10.4, 14], [-12, 2], [12.2, -8], [-10.6, -17]].map(([x, z]) => at(x, z, r.range(0.8, 1.1))), r);
  bananas(root, [[-7, 21.5], [-8, 23], [8.8, 20], [13.2, 4], [-12.4, -8], [9.4, -19.5], [-8.6, -21], [-10, -22.4], [12, -24]].map(([x, z]) => at(x, z, r.range(0.9, 1.3))), r);
  ravinala(root, [[-17, 9, 0.4], [18, -2, -0.5], [-19, -22, 0.9], [15, -27, -0.8]].map(([x, z, ry]) => ({ p: [x, ground(x, z), z], ry, s: 1.25 })));
  const low = [];
  for (let i = 0; i < 260 * G.level.density; i++) { const s = r() < 0.5 ? -1 : 1; const x = s * r.range(1.6, 16); low.push(at(x, r.range(-26, 30), r.range(0.35, 0.75))); }
  root.add(instances(fernGeometry(r, { n: 7, len: 0.8, segs: 5, dark: '#3c6b35', light: '#a5c25c' }), MAT.leaf, low));

  // --- tout en bas : le village, la mer
  sea(root, G, { z: -470, w: 1300, d: 700, y: -46, shore: 'vec2(0.,-1.)', at: 118, foam: 0.4 });
  const coast = new Kit();
  coast.add(new THREE.SphereGeometry(60, 24, 10), '#5f8a4a', { p: [-75, -52, -95], s: [1.5, 0.42, 0.7], tint: '#7fa656' }).add(new THREE.SphereGeometry(70, 24, 10), '#557f4a', { p: [92, -56, -120], s: [1.4, 0.5, 0.6], tint: '#87ab5c' }).box(160, 1, 46, '#9fb070', 0, -46.4, -98).box(170, 1, 7, '#ecd9a6', 0, -46.2, -122);
  root.add(coast.build(MAT.solid, { cast: false }));
  const v = new Kit();
  for (let i = 0; i < 16; i++) { v.at(r.range(-34, 34), -45.4, r.range(-112, -84), r.range(-0.5, 0.5), 1); stiltHouse(v, r, { stairs: false, w: r.range(4, 6) }); }
  v.at();
  root.add(v.build(MAT.solid, { cast: false }));
  palms(root, Array.from({ length: 46 }, () => ({ p: [r.range(-60, 60), -45.6, r.range(-119, -80)], ry: r() * 6, s: r.range(0.9, 1.4) })), r, { cast: false });
  const puff = smoke(root, [[-12, -41, -96], [9, -41, -100], [22, -41, -92]]);

  // --- habitants
  const humans = [];
  const person = (o, x, z, yaw, want = 'stand') => { const h = new Human(o); h.position.set(x, ground(x, z), z); h.yaw = h.root.rotation.y = yaw; h.want = want; root.add(h.root); humans.push(h); return h; };
  const hery = person({ skin: '#6d432b', hair: 'court', hairColor: '#4a4542', brow: '#3a3532', beard: '#5d5652', top: '#e9dcc0', over: '#8a5a34', bottom: '#4a4a38', shoes: '#4a3524', hat: '#e0c480', band: '#3f6f4a', height: 0.98, build: 1.02 }, 0.9, 13.6, 0.5);
  const zaly = person({ skin: '#75492f', hair: 'tresses', top: '#e2574c', bottom: '#2f5a7d', shoes: '#6b4630', height: 0.9, build: 0.88, collar: '#f7e3b0' }, -5.6, -3.4, 1.4, 'tree');
  Object.assign(G.actors, { Hery: hery, Zaly: zaly });

  // --- fleurs vivantes
  const skin = G.nell?.o.skin;
  const make = ([x, z, s], open) => {
    const f = new Flower(skin);
    f.root.position.set(x + s * 0.3, ground(x, z) + 1.28, z);
    f.root.rotation.y = s * 1.2;
    f.open = open; f.side = s; f.update();
    root.add(f.root);
    return f;
  };
  const first = make(FIRST, 0);
  const five = FIVE.map((q) => make(q, 1));

  // --- petites bêtes
  const gk = gecko();
  const [tx, tz] = [2.3, 0.2];
  add(tx, tz); // son tuteur à lui
  vines(root, [vine.at(-1)], r);
  gk.position.set(tx - 0.075, ground(tx, tz) + 1.55, tz);
  gk.rotation.set(0, -1.57, 0);
  root.add(gk);
  const birds = [0, 1].map((i) => { const b = sunbird(); root.add(b); b.i = i; b.home = V(i ? -5 : 5.4, 0, i ? -6 : 4); b.from = V(0, 4, 0); b.to = V(0, 4, 0); b.k = 1; b.rest = i * 2; return b; });
  const perches = vine.filter((q) => Math.abs(q.p[0]) < 8);

  const fog = mist(root, [[-9, 1.9, 14, 17], [8, 1.7, 7, 16], [0, 1.2, 1, 13], [-12, 1.8, -2, 20], [11, 1.4, -12, 19], [-1, 0.6, -16, 16], [-6, 1, -21, 17], [3, -3, -36, 34], [-26, -10, -46, 50], [24, -14, -54, 52], [0, -26, -76, 78]], '#fff2da', 0.32);
  const rays = shafts(root, [[-5.4, 4.4, 8, 2, 12], [4.2, 4.6, 3, 1.5, 12], [-3.2, 4, -5, 2.4, 11], [6.2, 4.2, -12, 1.8, 12], [-7.6, 4.2, -15, 2.2, 12], [1.2, 4.8, 15, 1.6, 12]], [-0.62, 0.72, -0.62]);

  return {
    root, humans, solids, ground, hery, zaly, first, five, gk, birds, shadowSpan: 15, mist: 1, pace: 2.05,
    spawn: { x: 0.2, z: 25, yaw: Math.PI }, view: 'La vanilleraie, un matin', step: () => 'leaf',
    keep(q) { q.x = Math.min(8.2, Math.max(-8.2, q.x)); q.z = Math.min(26.5, Math.max(EDGE + 2.2, q.z)); },
    outside: (x, z) => Math.abs(x) > 8.6 || z > 27 || z < EDGE + 1.8,
    subjects: [
      { id: 'gecko', text: 'Un gecko, vert comme une feuille neuve', range: 9, pos: () => gk.position.clone(), fx: { species: 'phelsuma' }, after: () => G.think('Il m’a regardé, puis il s’est léché l’œil. Je ne sais pas comment le prendre.') },
      { id: 'souimanga', text: 'Un souimanga dans la vanille', range: 14, pos: () => birds.map((b) => b.position).sort((a, b) => a.distanceTo(G.nell.position) - b.distanceTo(G.nell.position))[0].clone(), fx: { species: 'souimanga' } },
      { id: 'fleur', text: 'Une fleur d’un seul matin', range: 6, pos: () => five.map((f) => f.root.position).sort((a, b) => a.distanceTo(G.nell.position) - b.distanceTo(G.nell.position))[0].clone(), fx: { species: 'vanille' } },
    ],
    update(dt, t) {
      puff(t);
      fog(t, this.mist);
      rays(t);
      gk.update(t);
      for (const b of birds) {
        if (b.k >= 1) {
          b.rest -= dt;
          b.wings.forEach((w, i) => { w.rotation.z = (i ? 1 : -1) * -1.1; });
          b.rotation.x = Math.sin(t * 2 + b.i) > 0.6 ? 0.5 : 0;
          if (b.rest <= 0) { const q = perches[Math.floor(r() * perches.length)]; b.from.copy(b.position); b.to.set(q.p[0] + r.range(-0.4, 0.4), q.p[1] + r.range(1.5, 2.3), q.p[2]); b.k = 0; b.time = Math.max(0.7, b.from.distanceTo(b.to) / 5); b.rest = r.range(2.5, 6); b.rotation.set(0, Math.atan2(b.to.x - b.from.x, b.to.z - b.from.z), 0); }
        } else {
          b.k = Math.min(1, b.k + dt / b.time);
          b.position.lerpVectors(b.from, b.to, smooth(0, 1, b.k));
          b.position.y += Math.sin(b.k * Math.PI) * 0.7;
          b.wings.forEach((w, i) => { w.rotation.z = (i ? 1 : -1) * Math.sin(t * 46) * 0.9; });
        }
      }
      this.more?.(dt, t);
    },
  };
}

/** Plan serré sur une fleur, dans son axe. */
function close(G, f, time = 20, far = 0.44) {
  const p = f.root.position;
  const y = f.root.rotation.y;
  const n = V(Math.sin(y), 0, Math.cos(y));
  const s = V(n.z, 0, -n.x);
  const from = p.clone().addScaledVector(n, far).addScaledVector(s, 0.13).add(V(0, 0.08, 0));
  G.shot(from, p.clone().addScaledVector(n, 0.05), { to: from.clone().addScaledVector(s, -0.05).addScaledVector(n, -0.03), time, fov: 38 });
}

/** Ne rien faire. Toute touche remet la fleur en attente, sans rien casser. */
async function patience(G, P) {
  const { ui, state, nell } = G;
  const f = P.first;
  const lines = [[1.5, 'Rien.'], [5.2, 'Toujours rien.'], [9.6, 'Ah. Un pétale a bougé. Ou c’est moi.']];
  G.cine(true);
  nell.want = 'crouch';
  P.hery.want = 'crouch';
  close(G, f, 26, 0.46);
  G.goal('Ne rien faire', 'Vraiment. Ne touche à aucune touche. La fleur s’ouvrira toute seule.');
  await G.wait(1.4);
  let v = 0;
  let still = 0;
  let next = 0;
  await G.until((dt) => {
    if (G.keys.size) {
      if (still > 0.4) { state.flags.restless = true; G.think('Hery n’a rien dit. Il a juste levé un sourcil.'); }
      still = 0;
    } else still += dt;
    if (still > 0.8) v += dt;
    if (next < lines.length && v > lines[next][0]) G.think(lines[next++][1]);
    f.open = smooth(7.5, 15.5, v);
    f.root.rotation.z = Math.sin(v * 1.3) * 0.02 * f.open;
    f.update();
    ui.ring({ v: v / 16, text: still > 0.8 ? 'Ne touche à rien' : 'Lâche tout. Respire.', state: still > 0.8 ? '' : 'bad' });
    return v >= 16;
  });
  ui.ring(null);
  G.audio.fx('good');
  G.audio.pluck(587.33, 0.5, 0.2);
  G.think('Elle s’est ouverte. Je n’ai rien fait, et c’est la première fois que j’en suis fier.');
  await G.wait(4.6);
  nell.want = 'stand';
  P.hery.want = 'stand';
  await G.wait(0.9);
  G.goal('');
  G.cine(false);
}

/** Le geste : maintenir pour écarter, relâcher au bon moment pour presser. */
export async function pollinate(G, f, n) {
  const { ui, audio, nell } = G;
  G.cine(true);
  nell.face(f.root.position);
  nell.want = 'tree';
  close(G, f, 40, 0.4);
  const lo = G.opt.wide ? 0.55 : 0.64;
  const hi = G.opt.wide ? 1.06 : 0.96;
  const K = ui.key('use');
  let v = 0;
  let ready = false; // il faut d'abord relâcher la touche qui a lancé le geste
  let was = false;
  let msg = '';
  await G.until((dt) => {
    f.tool = Math.min(1, f.tool + dt * 2.4);
    const down = G.act('use') || G.keys.has('Space');
    if (!down) ready = true;
    const on = down && ready;
    if (on) { v += dt * 0.62; msg = ''; }
    if (was && !on) {
      if (v >= lo && v <= hi) return true;
      if (v > 0.12) { msg = 'Trop tôt : la languette est retombée. Encore.'; audio.fx('tick'); }
    }
    if (on && v > hi + 0.12) { msg = 'Doucement ! Relâche, et recommence.'; ready = false; audio.fx('bad'); }
    if (!on) v = Math.max(0, v - dt * 1.6);
    was = on;
    f.lip = Math.min(1, v / lo);
    f.lift = smooth(lo - 0.12, lo + 0.06, v);
    f.update();
    ui.ring({ v, lo, hi, text: msg || (v >= lo && v <= hi ? 'Relâche : le pouce presse' : `Maintiens ${K} : écarte la fleur`), state: v >= lo && v <= hi ? 'go' : msg ? 'bad' : '' });
    return false;
  });
  let k = 0;
  await G.until((dt) => { k = Math.min(1, k + dt * 3); f.press = k; f.update(); return k >= 1; });
  audio.fx('ok');
  ui.ring({ v: 1, text: ['Une.', 'Deux.', 'Trois.', 'Quatre.', 'Cinq.'][n - 1], state: 'done' });
  await G.wait(0.9);
  ui.ring(null);
  await G.until((dt) => { f.tool = Math.max(0, f.tool - dt * 3); f.lip = Math.max(0, f.lip - dt * 2); f.lift = f.lip; f.update(); return !f.tool && !f.lip; });
  nell.want = 'stand';
  G.cine(false);
}

async function script(G, P) {
  const { ui, audio, state, nell } = G;
  const f = state.flags;
  const above = (h, y = 1.35) => h.position.clone().add(V(0, y, 0));
  const gone = (id) => { P.spots = P.spots.filter((s) => s.id !== id); };
  const spot = (id, pos, label, run, o = {}) => P.spots.push({ id, pos, label, run, ...o });
  const look = (id, pos, label, r = 2.4) => spot(id, pos, label, async () => { nell.face(pos); nell.lookAt = pos; await G.wait(0.2); G.think(id); gone(id); await G.wait(0.5); nell.lookAt = null; }, { r });
  const once = (id, h, label, r = 3.2) => new Promise((x) => { spot(id, above(h), label, async () => { gone(id); x(); }, { r }); });
  G.withBag = true;
  G.dress();
  f.restless = false;
  audio.ambience('grove');
  audio.music('calm', [16, 30]);

  // --- arrivée : au-dessus de la brume, puis sous les feuilles
  G.cine(true);
  P.mist = 1.5;
  P.hery.position.set(0.9, ground(0.9, 13.6), 13.6);
  G.shot(V(-16, 9, -16), V(6, -30, -110), { to: V(-9, 6.4, -8), lookTo: V(2, -10, -70), time: 9, fov: 50 });
  ui.fade(0, 2.4);
  ui.card('<h2>La SAVA</h2><p>Une nuit de bateau, quatre heures de piste, un sac de riz pour siège</p>', 'place');
  await G.wait(7.4);
  ui.card('');
  G.walk(nell, [[0.2, 21], [0.1, 18.4]], { speed: 1.2 }).catch(() => {});
  nell.scripted = true;
  G.shot(V(-0.95, ground(0, 14) + 1.35, 14.5), V(0.1, ground(0, 22) + 1.3, 22), { to: V(-0.8, ground(0, 15) + 1.5, 15.2), lookTo: V(0.1, ground(0, 19) + 1.4, 19), time: 6, fov: 44 });
  await G.wait(5.2);
  nell.scripted = false;
  G.cine(false);
  G.yaw = 0;
  G.until((dt) => { P.mist = Math.max(0.75, P.mist - dt * 0.05); return P.mist <= 0.75; }).catch(() => {});
  look('mist', V(-3.6, ground(-3.6, 11.6) + 0.6, 11.6), 'Écouter la brume', 2.2);

  G.goal('Saluer l’homme au chapeau', 'Il est juste devant toi, sur le chemin, entre les lianes.', above(P.hery, 2.1));
  await G.ask(once('hery', P.hery, 'Dire bonjour'));
  await G.say('heryMeet', { stay: true });

  // --- la première leçon
  G.cine(true);
  await G.fade(1, 0.5);
  nell.position.set(1.25, ground(1.25, 11.2), 11.2); nell.face(P.first.root.position, true);
  P.hery.position.set(1.15, ground(1.15, 9.3), 9.3); P.hery.face(P.first.root.position, true);
  G.fade(0, 0.8).catch(() => {});
  G.cine(false);
  await patience(G, P);
  await G.say('heryWait');
  G.save();

  // --- cinq fleurs
  const total = 5;
  let n = 0;
  let done;
  const all = new Promise((x) => { done = x; });
  const left = () => P.five.filter((q) => !q.done);
  const refresh = () => {
    if (n >= total) { done(); return; }
    G.goal(`Féconder les fleurs ouvertes (${n} sur ${total})`, `Les grandes fleurs claires, au bord du chemin. Approche-toi, puis maintiens ${ui.key('use')} et relâche dans la zone dorée.`, () => left().map((q) => q.root.position).sort((a, b) => a.distanceTo(nell.position) - b.distanceTo(nell.position))[0]?.clone().add(V(0, 0.35, 0)));
  };
  P.five.forEach((q, i) => spot(`f${i}`, q.root.position.clone(), 'Féconder cette fleur', async () => {
    gone(`f${i}`);
    q.done = true;
    await pollinate(G, q, ++n);
    if (n === 2) G.think('La troisième ira mieux. C’est ce que je me disais aussi à la deuxième.');
    refresh();
  }, { r: 1.9 }));
  look('old', V(EXTRA[0][0] - 0.24, ground(...EXTRA[0]) + 1.12, EXTRA[0][1]), 'Regarder cette fleur molle', 2);
  look('green', V(EXTRA[1][0] + 0.24, ground(...EXTRA[1]) + 1.25, EXTRA[1][1]), 'Sentir les gousses vertes', 2);
  look('fence', V(EXTRA[2][0], ground(...EXTRA[2]) + 0.98, EXTRA[2][1]), 'Regarder la cloche', 2);
  look('sea3', V(0, ground(0, EDGE) + 1.2, EDGE + 0.4), 'Regarder tout en bas', 3);
  spot('zaly', above(P.zaly), 'Parler à la jeune fille', async () => { gone('zaly'); await G.say('zaly', { stay: true }); P.zaly.yaw = 1.4; P.zaly.want = 'tree'; }, { r: 2.6 });
  // Zaly va deux fois plus vite, évidemment
  (async () => { const q = [[-5.6, -3.4], [-5.7, -8.2], [-5.6, -12.4], [-5.7, 1.6]]; for (let i = 1; ; i++) { await G.wait(9); if (G.busy) continue; P.zaly.want = 'stand'; await G.walk(P.zaly, [[-6.4, P.zaly.position.z], [-6.4, q[i % 4][1]], q[i % 4]], { speed: 1.5 }); P.zaly.want = 'tree'; P.zaly.yaw = 1.4; const s = P.spots.find((x) => x.id === 'zaly'); s?.pos.copy(above(P.zaly)); } })().catch(() => {});
  G.walk(P.hery, [[0.2, 4], [0.9, -12.6]], { speed: 1 }).then(() => { P.hery.yaw = 0; }).catch(() => {});
  refresh();
  await G.ask(all);

  G.goal('Rejoindre Hery, plus bas sur le chemin', 'Continue à descendre entre les rangées.', () => above(P.hery, 2.1));
  await G.until(() => !P.hery.speed && P.hery.position.z < -12);
  await G.ask(once('hery2', P.hery, 'Montrer ton travail à Hery'));
  await G.say('heryFlowers');
  G.save();

  // --- descendre
  G.walk(P.hery, [[0.6, -20], [1, -24.2]], { speed: 1.5 }).catch(() => {});
  G.goal('Descendre à la cour avec Hery', 'Au bout du chemin, là où l’on voit la mer.', V(0, ground(0, -24) + 1.6, -24));
  await G.until(() => !G.busy && nell.position.z < -22);
  G.goal('');
  G.cine(true);
  P.hery.face(V(0, 0, -100));
  nell.face(V(0, 0, -100));
  G.shot(V(-1.6, ground(0, -19) + 2, -19), V(1, ground(0, -26) + 1, -28), { to: V(-2.2, ground(0, -19) + 4.4, -18), lookTo: V(2, -24, -80), time: 7, fov: 50 });
  await G.wait(5.4);
  await G.fade(1, 1.2);
  return 'yard';
}

export const grove = { build, script };
