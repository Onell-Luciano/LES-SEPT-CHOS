// Belvédère au-dessus de Tana : écran d'accueil à l'aube, épilogue au crépuscule.
import * as THREE from 'three';
import { Kit, MAT, instances, leafCluster, rng } from '../world/kit.js';
import { cityBackdrop, house, smoke, dot } from '../world/city.js';
import { Human } from '../world/human.js';
import { V } from '../game.js';
import { waveMark } from '../ui.js';

export function jacaranda(root, x, y, z, r, s = 1, colors = { dark: '#6a4fa0', light: '#b9a2f2' }) {
  const k = new Kit().at(x, y, z, r() * 6, s);
  k.cyl(0.13, 0.26, 2.3, '#6b5647', 0, 0, 0, { ao: 0.3 });
  for (let i = 0; i < 5; i++) { const a = (i / 5) * 6.28; k.cyl(0.05, 0.11, 2, '#6b5647', Math.cos(a) * 0.6, 1.9, Math.sin(a) * 0.6, { r: [Math.sin(a) * 0.7, 0, -Math.cos(a) * 0.7] }); }
  root.add(k.build());
  const crowns = [];
  for (let i = 0; i < 7; i++) { const a = (i / 6) * 6.28; const d = i === 6 ? 0 : 1.35; crowns.push({ p: [x + Math.cos(a) * d * s, y + (3.6 + (i === 6 ? 0.9 : r() * 0.5)) * s, z + Math.sin(a) * d * s], ry: r() * 6, s: s * r.range(0.85, 1.15) }); }
  root.add(instances(leafCluster(r, { count: 80, size: 0.34, rx: 1.25, ry: 0.85, rz: 1.25, ...colors }), MAT.leaf, crowns, { cast: true }));
}

function build(G, dusk) {
  const root = new THREE.Group();
  const r = rng(21);
  G.sky.set(dusk ? 'dusk' : 'dawn');
  if (dusk) G.sky.lift = 1.35;
  const city = cityBackdrop(root, { seed: 5, from: 34, to: 330, lights: dusk ? 0.12 : 0.16, base: -20 });
  const k = new Kit();
  // terrasse de pierre et muret
  k.box(15, 0.6, 9, '#a88d70', 0, -0.6, 1.5, { ao: 0.2 });
  for (let i = 0; i < 70; i++) k.box(r.range(0.8, 1.5), 0.05, r.range(0.6, 1.1), r.pick(['#b79c7c', '#a58a6c', '#c2a888', '#98806a']), r.range(-7, 7), -0.02 + i * 0.0002, r.range(-2.6, 5.6), { r: [0, r.range(-0.12, 0.12), 0] });
  for (let i = 0; i < 25; i++) for (let j = 0; j < 3; j++) k.box(0.58, 0.26, 0.42, r.pick(['#b06a4c', '#a45f43', '#bd7a59', '#9d6a50']), -7.2 + i * 0.6 + (j % 2) * 0.3, j * 0.265, -2.9);
  k.box(15.4, 0.12, 0.62, '#d8c3a0', 0, 0.79, -2.9);
  k.box(2.2, 0.09, 0.55, '#7a5238', 3.6, 0.46, -0.6).box(0.12, 0.46, 0.4, '#5a3b28', 2.8, 0, -0.6).box(0.12, 0.46, 0.4, '#5a3b28', 4.4, 0, -0.6);
  root.add(k.build());
  jacaranda(root, 6.4, -0.5, -1.4, r, 1.25);
  const petals = Array.from({ length: 90 }, () => ({ p: [r.range(1.5, 7), 0.05, r.range(-2.5, 3)], ry: r() * 6, s: r.range(0.6, 1.2) }));
  root.add(instances(new Kit().box(0.07, 0.008, 0.045, '#a48ce0').geometry(), MAT.solid, petals));
  for (const [x, z, y] of [[-14, -14, -12], [-4, -19, -14], [7, -17, -13.5], [17, -13, -11], [-21, -6, -10]]) { const h = new Kit().at(x, y, z, Math.atan2(-x, -z) + 0.2 * r()); house(h, r, { w: r.range(5, 7) }); root.add(h.build()); }
  const puff = smoke(root, [[-13, -4, -14], [6, -5, -17], [18, -3, -14]]);

  const humans = [];
  if (dusk) {
    const noro = new Human({ skin: '#8a5538', hair: 'tresses', top: '#f2c14e', over: '#4d7f78', bottom: '#33384e', shoes: '#e7dfce', height: 0.96, build: 0.94 });
    noro.position.set(-0.95, 0, -2.2);
    noro.yaw = noro.root.rotation.y = 2.7;
    noro.solid = false;
    root.add(noro.root);
    humans.push(noro);
    G.actors.Noro = noro;
  }
  // le signal : un fil de lumière vers la côte
  const n = 60;
  const sg = new THREE.BufferGeometry();
  sg.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3));
  const signal = new THREE.Points(sg, new THREE.PointsMaterial({ color: '#ffd98a', size: 2.2, map: dot(), transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }));
  signal.frustumCulled = false;
  root.add(signal);
  const place = {
    root, humans, city, signal, camera: false, play: false, nell: true, spawn: dusk ? { x: 0.45, z: -2.1, yaw: Math.PI } : { x: 1.5, z: -2.05, yaw: Math.PI - 0.1 }, shadowSpan: 12, shadowOnShot: false,
    update(dt, t) {
      puff(t);
      const a = sg.attributes.position;
      for (let i = 0; i < n; i++) { const u = (i / n + t * 0.05) % 1; a.setXYZ(i, 20 + u * 300, 6 + Math.sin(u * 3.1) * 42 + Math.sin(u * 40 + t * 3) * 1.6, -40 - u * 190); }
      a.needsUpdate = true;
    },
  };
  return place;
}

export const title = {
  build: (G) => build(G, false),
  async script(G) {
    G.nell.lookAt = V(40, 8, -120);
    G.audio.ambience('street');
    G.audio.music('calm', [6, 14]);
    G.ui.fade(0, 2.2);
    for (;;) {
      G.shot(V(-2.7, 1.75, 2.3), V(4.6, 1.75, -9), { to: V(-1.3, 2.2, 1.7), lookTo: V(5.4, 2, -9), time: 46, fov: 50 });
      await G.wait(46);
      G.shot(V(-1.3, 2.2, 1.7), V(5.4, 2, -9), { to: V(-2.7, 1.75, 2.3), lookTo: V(4.6, 1.75, -9), time: 46, fov: 50 });
      await G.wait(46);
    }
  },
};

const suite = async (G) => (await G.ask(G.ui.choose([{ text: 'Partir pour Toamasina (chapitre 2)' }, { text: 'Revenir au menu' }]))) === 0;

export const dusk = {
  build: (G) => build(G, true),
  async script(G, P) {
    const { ui, audio, nell, state } = G;
    G.cine(true);
    nell.lookAt = V(-30, 5, -120);
    audio.ambience('dusk');
    audio.music('grave', [16, 26]);
    G.shot(V(6, 5.5, 9), V(0, -1, -30), { to: V(1.5, 2.4, 3.4), lookTo: V(-1, 1.4, -8), time: 9, fov: 50 });
    ui.fade(0, 2);
    ui.card('<h2>Antananarivo</h2><p>Trois semaines après la forêt</p>', 'place');
    let lit = 0.12;
    G.until((dt) => { lit = Math.min(1, lit + dt * 0.022); P.city.setLights(lit); return lit >= 1; }).catch(() => {});
    await G.wait(6);
    ui.card('');
    await G.wait(2.5);
    await G.say('dusk', {
      stay: true,
      on: async (id) => {
        if (id !== 'signal' && id !== 'next') return;
        if (id === 'signal') { audio.duck(true, 1.5); audio.music(null); }
        if (id === 'next') { audio.echo(2); ui.caption('Une pagaie, puis le port, très loin'); G.until((dt) => { P.signal.material.opacity = Math.min(0.9, P.signal.material.opacity + dt * 0.5); return P.signal.material.opacity >= 0.9; }).catch(() => {}); }
      },
    });
    G.cine(true);
    const look = V(130, 22, -170);
    nell.lookAt = look; G.actors.Noro.lookAt = look;
    nell.yaw = G.actors.Noro.yaw = 2.5;
    G.shot(V(-2.4, 1.9, 1.2), V(5, 2.5, -9), { to: V(-3, 2.7, 3), lookTo: V(5.5, 3, -9), time: 14, fov: 48 });
    audio.fx('title');
    await G.wait(4.5);
    ui.card(`${waveMark()}<h1>À suivre</h1><h2>Chapitre 2, Toamasina : la chanson du quai</h2>`);
    await G.wait(5.5);
    state.scene = 'end';
    G.save();
    const lines = state.decisions.map((d) => `<li>${d.text}${d.after ? `<small>${d.after}</small>` : ''}</li>`).join('');
    ui.card(`<h2>Ce que l’île a retenu</h2><ul>${lines}</ul><p>Ton carnet reste ouvert. D’autres choix auraient laissé d’autres traces.</p>`, 'end');
    await G.wait(1);
    const i = await G.ask(ui.choose([{ text: 'Partir pour Toamasina (chapitre 2)' }, { text: 'Relire mon carnet' }, { text: 'Revenir au menu' }]));
    if (i === 1) { ui.card(''); await G.ask(ui.notebook(state, 'choix')); }
    await G.fade(1, 1.4);
    return i === 0 || (i === 1 && await suite(G)) ? 'arrive' : null;
  },
};
