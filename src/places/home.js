// La maison de Nell et de sa mère : un réveil libre, rien n'est obligatoire.
import * as THREE from 'three';
import { Kit, MAT, leafCluster, rng } from '../world/kit.js';
import { cityBackdrop } from '../world/city.js';
import { Human } from '../world/human.js';
import { V } from '../game.js';

const W = 8.4; // x : de -4.2 à 4.2
const D = 6.2; // z : de -3.1 à 3.1
const H = 2.85;

function build(G) {
  const root = new THREE.Group();
  const r = rng(4);
  G.sky.set('dawn');
  G.sky.dir.set(0.42, 0.42, -0.8).normalize();
  G.sky.u.uSun.value.copy(G.sky.dir);
  cityBackdrop(root, { seed: 9, from: 24, to: 300, lights: 0.1, arc: [Math.PI, Math.PI * 2], base: -19 });

  // murs vus de l'intérieur seulement : la caméra peut reculer au-delà
  const k = new Kit();
  const [kS, kW, kN, kE] = [new Kit(), new Kit(), new Kit(), new Kit()]; // meubles rangés par mur
  const f = G.state.flags;
  const wall = (w, h, x, y, z, ry, c, o = {}) => k.add(new THREE.PlaneGeometry(w, h), c, { p: [x, y + h / 2, z], r: [0, ry, 0], ...o });
  const plaster = '#e9cfa0';
  const low = '#4f8a86';
  const band = (w, x, z, ry, y0 = 0, h = H) => { // soubassement peint
    const l = Math.min(1.05, y0 + h) - y0;
    if (l > 0) wall(w, l, x, y0, z, ry, low, { ao: 0.12 });
    if (y0 + h > 1.05) wall(w, y0 + h - Math.max(1.05, y0), x, Math.max(1.05, y0), z, ry, plaster, { tint: '#f1dcb4' });
  };
  // nord : fenêtre de x=-0.9 à 1.1, y=0.95 à 2.35
  band(3.3, -2.55, -D / 2, 0); band(3.1, 2.65, -D / 2, 0); band(2, 0.1, -D / 2, 0, 0, 0.95); band(2, 0.1, -D / 2, 0, 2.3, H - 2.3);
  band(W, 0, D / 2, Math.PI); // sud
  band(D, -W / 2, 0, Math.PI / 2); // ouest
  // est : porte de z=0.9 à 1.9
  band(4, W / 2, -1.1, -Math.PI / 2); band(1.2, W / 2, 2.5, -Math.PI / 2); band(1, W / 2, 1.4, -Math.PI / 2, 2.15, H - 2.15);
  k.add(new THREE.PlaneGeometry(W, D), '#c9ad86', { p: [0, H, 0], r: [Math.PI / 2, 0, 0] });
  for (let i = 0; i < 6; i++) k.box(W, 0.14, 0.12, '#6b4630', 0, H - 0.14, -2.6 + i * 1.04);
  for (let i = 0; i < 24; i++) k.box(0.34, 0.05, D, r.pick(['#8a5a3a', '#7e5134', '#956442', '#855539']), -W / 2 + 0.175 + i * 0.35, -0.05, 0);
  // cadre de fenêtre
  const wood = '#f0e6d0';
  for (const x of [-0.93, 1.13]) k.box(0.09, 1.45, 0.2, wood, x, 0.92, -D / 2);
  k.box(2.2, 0.09, 0.34, wood, 0.1, 0.88, -D / 2 + 0.05).box(2.2, 0.09, 0.2, wood, 0.1, 2.3, -D / 2).box(0.05, 1.4, 0.06, wood, 0.1, 0.95, -D / 2);
  // porte
  k.box(0.1, 2.15, 0.1, wood, W / 2 - 0.02, 0, 0.88).box(0.1, 2.15, 0.1, wood, W / 2 - 0.02, 0, 1.92).box(0.1, 0.1, 1.1, wood, W / 2 - 0.02, 2.12, 1.4);
  k.box(0.07, 2.1, 0.96, '#3f6b86', W / 2 - 0.02, 0, 1.4, { ao: 0.2 }).ball(0.035, '#d9b45a', W / 2 - 0.08, 1.02, 1.05);

  // lit (nord-ouest)
  k.box(1.25, 0.3, 2.15, '#6b4630', -3.45, 0, -1.95, { ao: 0.4 }).box(1.3, 0.75, 0.08, '#6b4630', -3.45, 0, -3.02);
  k.box(1.18, 0.2, 2.05, '#f0e6d4', -3.45, 0.3, -1.95);
  k.add(new THREE.CapsuleGeometry(0.15, 0.5, 6, 12), '#fffaf0', { p: [-3.45, 0.56, -2.72], r: [0, 0, Math.PI / 2], s: [0.8, 1, 1] });
  // table de nuit, réveil-téléphone, casque
  k.box(0.46, 0.52, 0.42, '#7d5236', -2.45, 0, -2.78, { ao: 0.3 });
  k.add(new THREE.TorusGeometry(0.1, 0.018, 8, 20, Math.PI), '#26262c', { p: [-2.52, 0.6, -2.78], r: [0.3, 0.4, 0] }).ball(0.04, '#c8472f', -2.62, 0.58, -2.75).ball(0.04, '#c8472f', -2.43, 0.58, -2.82);
  // tapis tressé
  for (let i = 0; i < 7; i++) k.box(2.4, 0.012, 0.21, ['#b5452c', '#e6c98d', '#3f6b73', '#e6c98d', '#7a2e22', '#e6c98d', '#b5452c'][i], -1.4, 0.004, -0.85 + i * 0.21);
  // armoire (mur sud-ouest) et miroir
  kS.box(1.35, 2.05, 0.55, '#8a5a3a', -3.3, 0, 2.78, { ao: 0.25 }).box(0.6, 1.8, 0.05, '#a06c46', -3.62, 0.12, 2.48).box(0.6, 1.8, 0.05, '#a06c46', -2.97, 0.12, 2.48);
  kS.ball(0.03, '#d9b45a', -3.36, 1, 2.44).ball(0.03, '#d9b45a', -3.23, 1, 2.44);
  kS.box(0.62, 0.95, 0.05, '#6b4630', -1.75, 1.05, 3.06).box(0.52, 0.85, 0.02, '#b9d4d8', -1.75, 1.1, 3.02, { tint: '#eaf4ee' });
  kS.box(0.7, 0.1, 0.42, '#f3efe6', -1.75, 0.78, 2.88).cyl(0.05, 0.05, 0.78, '#d8cfbd', -1.75, 0, 2.92).cyl(0.02, 0.02, 0.2, '#9aa3a5', -1.75, 0.88, 3.0);
  // étagère, livres, radio (mur ouest)
  kW.box(0.3, 1.5, 1.3, '#7d5236', -4.02, 0, 0.75, { ao: 0.3 });
  for (const y of [0.42, 0.88, 1.32]) { kW.box(0.32, 0.03, 1.26, '#a06c46', -3.99, y, 0.75); if (y > 1) continue; for (let i = 0; i < 14; i++) kW.box(0.2, r.range(0.22, 0.34), 0.05, r.pick(['#b5452c', '#3f6b73', '#e0b75a', '#5f7d4c', '#f0e2c4', '#6a4fa0']), -3.95, y + 0.03, 0.2 + i * 0.062 + (i > 8 ? 0.2 : 0)); }
  kW.box(0.24, 0.26, 0.42, '#a9653c', -3.98, 1.5, 0.5, { ao: 0.2 }).box(0.02, 0.17, 0.2, '#e9d9b0', -3.85, 1.55, 0.42).cyl(0.03, 0.03, 0.02, '#2a2018', -3.85, 1.6, 0.62, { r: [0, 0, Math.PI / 2] }).cyl(0.006, 0.006, 0.5, '#aaa', -4, 1.74, 0.66, { r: [0.3, 0, 0] });
  // carte de Madagascar au mur ouest
  kW.box(0.03, 1.02, 0.74, '#6b4630', -W / 2 + 0.02, 1.32, -0.55).box(0.02, 0.94, 0.66, '#cfe0dc', -W / 2 + 0.04, 1.36, -0.55);
  kW.add(new THREE.SphereGeometry(0.16, 14, 10), '#d9a35a', { p: [-W / 2 + 0.05, 1.83, -0.55], r: [0.22, 0, 0], s: [0.08, 2.35, 0.72] });
  for (const [y, z] of [[1.86, -0.5], [1.95, -0.62], [1.72, -0.6]]) kW.ball(0.016, '#b5452c', -W / 2 + 0.075, y, z);
  // table et petit-déjeuner
  k.box(1.5, 0.06, 0.95, '#a06c46', 0.7, 0.7, 0.75); for (const x of [0.06, 1.34]) for (const z of [0.36, 1.14]) k.box(0.07, 0.7, 0.07, '#7d5236', x, 0, z);
  k.box(1.1, 0.012, 0.5, '#f0e2c4', 0.7, 0.762, 0.75).box(1.1, 0.013, 0.06, '#b5452c', 0.7, 0.763, 0.56).box(1.1, 0.013, 0.06, '#b5452c', 0.7, 0.763, 0.94);
  k.cyl(0.16, 0.13, 0.03, '#fbf6ea', 0.85, 0.775, 0.72, { seg: 20 });
  for (const [x, z] of [[0.8, 0.68], [0.92, 0.7], [0.85, 0.8], [0.86, 0.71]]) k.ball(0.052, '#dba55a', x, z === 0.71 ? 0.86 : 0.815, z, { s: [1, 0.55, 1] });
  k.cyl(0.036, 0.03, 0.08, '#c8472f', 0.45, 0.775, 0.68).cyl(0.036, 0.03, 0.08, '#3f6b73', 0.5, 0.775, 0.9).cyl(0.07, 0.085, 0.17, '#8d9698', 1.18, 0.775, 0.84).cyl(0.02, 0.02, 0.05, '#2a2018', 1.18, 0.945, 0.84);
  for (const [x, z, a] of [[0.45, 0.02, 0], [1.05, 1.52, 3.1]]) { k.at(x, 0, z, a).box(0.42, 0.05, 0.4, '#8a5a3a', 0, 0.42, 0).box(0.42, 0.5, 0.04, '#8a5a3a', 0, 0.45, -0.19); for (const u of [-0.17, 0.17]) for (const w of [-0.16, 0.16]) k.box(0.045, 0.42, 0.045, '#6b4630', u, 0, w); k.at(); }
  // cuisine le long du mur nord-est
  kN.box(2.3, 0.86, 0.6, '#7fa39a', 2.95, 0, -2.78, { ao: 0.25 }).box(2.36, 0.05, 0.66, '#e8dcc2', 2.95, 0.86, -2.76);
  for (const x of [2.2, 2.95, 3.7]) kN.box(0.62, 0.62, 0.02, '#93b5ab', x, 0.12, -2.47).ball(0.02, '#d9b45a', x + 0.22, 0.46, -2.45);
  kN.box(0.6, 0.05, 0.42, '#30343a', 2.5, 0.91, -2.78).cyl(0.17, 0.15, 0.2, '#b9bfc0', 2.38, 0.96, -2.76, { seg: 18 }).cyl(0.18, 0.18, 0.02, '#dfe3e2', 2.38, 1.16, -2.76, { seg: 18 }).box(0.4, 0.06, 0.3, '#c3cccb', 3.5, 0.89, -2.78);
  kN.box(2.1, 0.04, 0.28, '#8a5a3a', 2.95, 1.72, -2.94);
  for (let i = 0; i < 8; i++) kN.cyl(0.055, 0.045, r.range(0.12, 0.22), r.pick(['#e9d9b0', '#c8472f', '#5f7d4c', '#e0b75a', '#f3efe6']), 2.1 + i * 0.25, 1.76, -2.93);
  // porte-manteau, console de l'entrée, courrier et clés
  kE.box(0.06, 0.1, 0.9, '#6b4630', W / 2 - 0.04, 1.7, 0.2); for (const z of [-0.1, 0.2, 0.5]) kE.ball(0.03, '#d9b45a', W / 2 - 0.12, 1.72, z);
  kE.box(0.36, 0.05, 0.8, '#8a5a3a', W / 2 - 0.22, 0.8, -0.75).box(0.05, 0.8, 0.05, '#6b4630', W / 2 - 0.35, 0, -1.08).box(0.05, 0.8, 0.05, '#6b4630', W / 2 - 0.35, 0, -0.42);
  for (let i = 0; i < 4; i++) kE.box(0.2, 0.008, 0.14, ['#fffaf0', '#e9d9b0', '#dfe9ea', '#fffaf0'][i], W / 2 - 0.24 + r.range(-0.03, 0.03), 0.855 + i * 0.009, -0.7 + r.range(-0.06, 0.06), { r: [0, r.range(-0.5, 0.5), 0] });
  // photo de famille
  kS.box(0.52, 0.4, 0.03, '#d9b45a', 1.9, 1.5, 3.06).box(0.44, 0.32, 0.02, '#8cc3d6', 1.9, 1.54, 3.04, { tint: '#f1e4be' });
  for (const [x, h, c] of [[1.99, 0.17, '#b5452c'], [1.9, 0.1, '#fff'], [1.81, 0.19, '#2f3a52']]) kS.box(0.05, h, 0.01, c, x, 1.56, 3.025).ball(0.022, '#6b4030', x, 1.58 + h, 3.024);
  kS.box(1.5, 0.42, 0.62, '#b5452c', 2.05, 0, 2.72, { ao: 0.25 }).box(1.5, 0.5, 0.16, '#a03c26', 2.05, 0.4, 2.98).box(0.5, 0.36, 0.12, '#e6c98d', 1.7, 0.48, 2.84, { r: [-0.25, 0.1, 0] });
  root.add(k.build());
  const [south, west, north, east] = [kS, kW, kN, kE].map((q) => { const m = q.build(); root.add(m); return m; });

  // couette : défaite puis bien mise
  const messy = new Kit();
  for (let i = 0; i < 9; i++) messy.ball(r.range(0.2, 0.34), r.pick(['#3f6b86', '#4d7d99', '#386079']), -3.45 + r.range(-0.4, 0.45), 0.52, -1.35 + r.range(-0.35, 0.45), { s: [1.2, 0.42, 1], r: [0, r() * 3, 0] });
  const neat = new Kit().box(1.24, 0.09, 1.5, '#3f6b86', -3.45, 0.46, -1.66).box(1.26, 0.1, 0.26, '#e6c98d', -3.45, 0.462, -2.3);
  const duvet = messy.build();
  const made = neat.build();
  made.visible = false;
  root.add(duvet, made);

  // volets, veste, clés, téléphone, plante : objets qui changent
  const shut = [-1, 1].map((s) => {
    const g = new THREE.Group();
    g.position.set(0.1 + s * 1.0, 0, -D / 2 - 0.1);
    const v = new Kit().box(0.99, 1.4, 0.05, '#3f6b86', -s * 0.495, 0.94, 0);
    for (let i = 0; i < 9; i++) v.box(0.8, 0.03, 0.07, '#2f5570', -s * 0.495, 1.02 + i * 0.145, 0);
    g.add(v.build());
    root.add(g);
    return g;
  });
  const coat = new Kit().box(0.14, 0.75, 0.42, '#d8a227', W / 2 - 0.13, 0.98, 0.2, { ao: 0.35 }).add(new THREE.CapsuleGeometry(0.06, 0.42, 4, 8), '#c69220', { p: [W / 2 - 0.13, 1.4, -0.03] }).add(new THREE.CapsuleGeometry(0.06, 0.42, 4, 8), '#c69220', { p: [W / 2 - 0.13, 1.4, 0.43] }).build();
  const ring = new Kit().add(new THREE.TorusGeometry(0.028, 0.006, 6, 14), '#d9b45a', { p: [W / 2 - 0.2, 0.9, -0.62], r: [Math.PI / 2, 0, 0] }).box(0.018, 0.006, 0.07, '#b9bfc0', W / 2 - 0.23, 0.897, -0.59).box(0.018, 0.006, 0.06, '#b9bfc0', W / 2 - 0.19, 0.897, -0.57).build();
  const phone = new Kit().box(0.07, 0.012, 0.145, '#1a1c24', -2.36, 0.525, -2.68).box(0.06, 0.004, 0.13, '#8fd0ff', -2.36, 0.536, -2.68).build();
  root.add(coat, ring, phone);
  root.add(new Kit().cyl(0.11, 0.085, 0.16, '#b0563a', 0.85, 0.97, -2.98).build());
  const plant = new THREE.Mesh(leafCluster(r, { count: 60, size: 0.12, rx: 0.17, ry: 0.2, rz: 0.17 }), MAT.leaf);
  plant.position.set(0.85, 1.3, -2.98);
  plant.castShadow = true;
  root.add(plant);
  // la carcasse fait de l'ombre : le soleil n'entre que par la fenêtre
  const shell = new Kit().box(W + 0.8, 0.1, D + 0.8, '#000', 0, H + 0.02, 0);
  for (const x of [-1, 1]) { for (const z of [-1, 1]) shell.box(0.4, H, 0.4, '#000', x * (W / 2 + 0.2), 0, z * (D / 2 + 0.2)); shell.box(0.4, 0.5, D, '#000', x * (W / 2 + 0.2), -0.4, 0).box(W, 0.5, 0.4, '#000', 0, -0.4, x * (D / 2 + 0.2)); }
  const roof = shell.build();
  roof.material = new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false });
  root.add(roof);

  const lamp = new THREE.PointLight('#ffc27a', 7, 9, 1.7);
  lamp.position.set(2.2, 2.25, -1.6);
  root.add(lamp);
  root.add(new Kit().cyl(0.012, 0.012, 0.45, '#2a2018', 2.2, 2.4, -1.6).add(new THREE.ConeGeometry(0.2, 0.18, 18, 1, true), '#d9a35a', { p: [2.2, 2.42, -1.6] }).build(MAT.leaf));
  const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.05, 10, 8), new THREE.MeshBasicMaterial({ color: '#fff0c8' }));
  bulb.position.set(2.2, 2.32, -1.6);
  root.add(bulb);
  // rayon de soleil dans la poussière
  const ray = new THREE.Mesh(new THREE.BoxGeometry(1.9, 1.3, 4.4), new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, uniforms: { a: { value: 0 } },
    vertexShader: 'varying vec3 p; void main(){ p=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: 'varying vec3 p; uniform float a; void main(){ float e=(1.-smoothstep(.3,.95,abs(p.x)))*(1.-smoothstep(.1,.65,abs(p.y))); gl_FragColor=vec4(1.,.76,.44,1.)*a*e*smoothstep(2.2,-2.2,p.z)*.16; }',
  }));
  ray.position.set(-0.85, 0.85, -1.35);
  ray.lookAt(ray.position.clone().add(G.sky.dir.clone().negate()));
  root.add(ray);

  const neny = new Human({ skin: '#84543a', hair: 'chignon', hairColor: '#2b211d', top: '#d98b5f', bottom: '#7a3b52', shoes: '#5a4334', dress: true, lamba: '#f0dcb0', height: 0.93, build: 1.08 });
  neny.position.set(2.45, 0, -2.0);
  neny.yaw = neny.root.rotation.y = Math.PI;
  neny.want = 'reach';
  root.add(neny.root);
  G.actors.Neny = neny;

  let open = 0;
  const place = {
    root, humans: [neny], neny, shut, coat, ring, phone, duvet, made, lamp,
    spawn: { x: -2.45, z: -1.7, yaw: 1.2 }, seeThrough: true, camDist: 2.5, ceil: 2.55, pace: 1.7, run: false, shadowSpan: 11, view: 'La maison, un matin', step: () => 'wood',
    solids: [{ x: -3.45, z: -1.98, w: 1.3, d: 2.2 }, { x: -2.45, z: -2.8, w: 0.46, d: 0.5 }, { x: -3.3, z: 2.75, w: 1.4, d: 0.7 }, { x: -1.75, z: 2.9, w: 0.7, d: 0.5 }, { x: -4.02, z: 0.75, w: 0.4, d: 1.3 }, { x: 0.7, z: 0.75, w: 1.5, d: 0.95 }, { x: 0.45, z: 0.02, w: 0.4, d: 0.4 }, { x: 1.05, z: 1.52, w: 0.4, d: 0.4 }, { x: 2.95, z: -2.75, w: 2.4, d: 0.75 }, { x: 4, z: -0.75, w: 0.45, d: 0.85 }, { x: 2.05, z: 2.75, w: 1.6, d: 0.75 }],
    keep(p) { p.x = Math.min(W / 2 - 0.3, Math.max(-W / 2 + 0.3, p.x)); p.z = Math.min(D / 2 - 0.3, Math.max(-D / 2 + 0.3, p.z)); },
    outside: (x, z) => Math.abs(x) > W / 2 - 0.25 || Math.abs(z) > D / 2 - 0.25,
    subjects: [{ id: 'neny', text: 'Neny à la cuisine', pos: () => neny.head(), range: 8 }],
    openShutters() { this.want = 1; },
    update(dt, t) {
      open += ((this.want ?? 0) - open) * Math.min(1, dt * 3);
      shut[0].rotation.y = open * 2.75;
      shut[1].rotation.y = -open * 2.75;
      G.sky.lift = 0.95 + open * 0.55;
      const cam = G.camera.position;
      south.visible = cam.z < 2.2; west.visible = cam.x > -3.65; north.visible = cam.z > -2.3; east.visible = cam.x < 3.6;
      coat.visible = east.visible && !f.jacket;
      ray.material.uniforms.a.value = open * (0.9 + Math.sin(t * 0.5) * 0.1) * G.opt.effects;
    },
  };
  return place;
}

async function script(G, P) {
  const { ui, audio, state, nell } = G;
  const f = state.flags;
  const [bx, bz] = [-3.45, -1.9];
  G.withBag = false;
  const pyjama = () => nell.wear({ hair: state.look.hair, over: f.jacket ? '#d8a227' : null, top: '#c4d0cc', bottom: '#66788f', shoes: '#7d4c31', longSleeves: false, bag: null });
  pyjama();
  let alarm = true;
  let dressed = false;

  // --- le réveil
  G.cine(true);
  nell.position.set(bx, 0.6, -1.18);
  nell.asleep = true;
  P.duvet.position.y = 0.13;
  P.duvet.scale.set(1, 1, 1);
  nell.root.rotation.y = nell.yaw = 0;
  nell.want = 'lie';
  nell.body.rotation.x = -Math.PI / 2;
  nell.scripted = true;
  G.shot(V(-1.7, 1.5, -1.1), V(-3.4, 0.7, -2.3), { to: V(-2.1, 1.25, -1.5), lookTo: V(-3.3, 0.7, -2.5), time: 12, fov: 44 });
  ui.card('<h2>Antananarivo</h2><p>5 h 52. Il a plu cette nuit.</p>', 'place');
  audio.ambience('home');
  await G.wait(2.4);
  ui.fade(0, 2.6);
  (async () => { while (alarm) { audio.fx('alarm'); ui.caption('Le réveil du téléphone sonne'); await G.wait(1.7); } })().catch(() => {});
  await G.wait(3.6);
  ui.card('');
  const i = await G.ask(ui.choose([{ text: 'Éteindre le réveil' }, { text: 'Cinq minutes. Juste cinq minutes.' }]));
  alarm = false;
  nell.asleep = false;
  audio.fx('tick');
  if (i === 1) {
    await G.fade(1, 1.4);
    await G.wait(1.3);
    ui.card('<p>Onze minutes plus tard</p>');
    await G.wait(2.2);
    ui.card('');
    audio.fx('alarm');
    ui.fade(0, 1);
    await G.wait(0.8);
  }
  G.shot(V(-0.7, 1.55, -0.2), V(-3.0, 0.9, -1.6), { to: V(-0.6, 1.6, -0.5), lookTo: V(-2.5, 1.1, -1.5), time: 6, fov: 46 });
  // il s'assoit, puis se lève
  await G.until((dt) => { nell.body.rotation.x = Math.min(0, nell.body.rotation.x + dt * 1.5); nell.want = 'sit'; nell.position.y = 0.6 - (1 + nell.body.rotation.x / 1.571) * 0.5; P.duvet.position.y = Math.max(0, P.duvet.position.y - dt * 0.2); return nell.body.rotation.x >= 0; });
  nell.yaw = Math.PI / 2;
  nell.want = 'rub';
  nell.position.set(-3.0, 0, -1.25);
  await G.until((dt) => { nell.position.x += dt * 0.55; return nell.position.x > -2.42; });
  nell.want = 'stretch';
  await G.wait(1.9);
  nell.want = 'stand';
  await G.wait(0.5);
  nell.scripted = false;
  G.cine(false);
  G.yaw = -Math.PI / 2 - 0.35;
  audio.music('calm', [20, 40]);
  G.think('La ville est déjà debout. Moi, presque.');
  G.goal('Commencer la journée', 'Rien n’est obligatoire : fais le tour, prends un café, parle à Neny. La porte bleue mène à la rue.');

  // --- la routine, dans l'ordre que l'on veut
  const add = (id, x, y, z, label, run, o = {}) => P.spots.push({ id, pos: V(x, y, z), label, run, ...o });
  const gesture = async (want, sec, at) => { if (at) nell.face(at); nell.want = want; await G.wait(sec); nell.want = 'stand'; };
  const look = (id, x, y, z, label, o) => add(id, x, y, z, label, async (s) => { nell.face(s.pos); nell.lookAt = s.pos; await G.wait(0.25); G.think(id); await G.wait(0.5); nell.lookAt = null; }, o);
  const gone = (id) => { P.spots = P.spots.filter((s) => s.id !== id); };

  add('shutters', 0.1, 1.5, -3.0, 'Ouvrir les volets', async (s) => { await gesture('reach', 0.45, s.pos); audio.fx('shutters'); P.openShutters(); gone('shutters'); look('window', 0.1, 1.5, -3.0, 'Regarder dehors', { r: 1.5 }); await G.wait(0.8); G.think('window'); }, { r: 1.6 });
  add('bed', bx + 0.4, 0.7, bz + 0.5, 'Faire le lit', async (s) => { await gesture('bend', 0.9, s.pos); audio.fx('cloth'); P.duvet.visible = false; P.made.visible = true; f.bedMade = true; gone('bed'); G.think('bed'); }, { r: 1.5 });
  add('phone', -2.4, 0.62, -2.6, () => 'Prendre le téléphone', async () => {
    P.phone.visible = false; nell.want = 'phone'; nell.hold('phone');
    for (;;) {
      const list = [['voicemail', f.heardNoro ? 'Réécouter le message de Noro' : 'Écouter le message (1)'], ['weather', 'Regarder la météo'], ['charge', 'Vérifier la batterie'], ['', 'Ranger le téléphone']];
      const c = list[await G.ask(ui.choose(list.map(([, text]) => ({ text })), { title: 'Téléphone', cancel: 3 }))][0];
      if (!c) break;
      if (c === 'voicemail') { await G.say('voicemail', { phone: true }); nell.want = 'phone'; nell.hold('phone'); } else await G.think(c);
    }
    nell.want = 'stand'; nell.hold(null);
  }, { r: 1.4 });
  look('headset', -2.7, 0.7, -2.7, 'Regarder le casque', { r: 1.1 });
  look('map', -4, 1.8, -0.55, 'Regarder la carte');
  look('book', -3.9, 1, 0.95, 'Feuilleter un livre');
  add('radio', -3.9, 1.65, 0.45, 'Allumer la radio', async (s) => { await gesture('reach', 0.4, s.pos); audio.fx('radio'); ui.caption('Une chanson, entre deux stations'); G.think('radio'); });
  add('wardrobe', -3.3, 1.2, 2.4, 'Choisir une tenue', async () => {
    const c = ['ville', 'terrain', 'sortie'];
    const j = await G.ask(ui.choose([{ text: 'Tenue de ville : veste bleue, baskets claires' }, { text: 'Tenue de terrain : chemise verte, bonnes chaussures' }, { text: 'Belle chemise rouge, on ne sait jamais' }], { title: 'Armoire', cancel: 3 }));
    if (!c[j]) return;
    state.look.outfit = c[j]; dressed = true;
    ui.fade(1, 0.25); await G.wait(0.35); audio.fx('cloth'); G.dress(); ui.fade(0, 0.35);
  });
  add('mirror', -1.75, 1.5, 2.95, 'Se débarbouiller', async (s) => {
    nell.face(s.pos); nell.want = 'rub'; audio.fx('water'); await G.wait(1.2); nell.want = 'stand';
    const c = ['court', 'boucles', 'tresses', 'chauve'];
    const j = await G.ask(ui.choose([{ text: 'Cheveux courts, comme d’habitude' }, { text: 'Laisser les boucles faire leur vie' }, { text: 'Tresses' }, { text: 'Crâne rasé' }], { title: 'Miroir', cancel: 4 }));
    if (c[j]) { state.look.hair = c[j]; if (dressed) G.dress(); else pyjama(); audio.fx('cloth'); }
    G.think('mirror');
  });
  const eat = (id, x, z, label) => add(id, x, 0.85, z, label, async (s) => {
    nell.face(s.pos); await gesture('reach', 0.4, s.pos); audio.fx('cup'); nell.hold('cup'); nell.want = 'phone'; await G.wait(1.7); audio.fx('cup'); nell.hold(null); nell.want = 'stand';
    f.ate = id; gone('coffee'); gone('tea'); G.think(id);
  });
  eat('coffee', 0.45, 0.68, 'Boire un café'); eat('tea', 0.5, 0.95, 'Boire un thé');
  look('photo', 1.9, 1.7, 3, 'Regarder la photo', { r: 1.9 });
  look('plant', 0.95, 1.2, -2.95, 'Saluer la plante', { r: 1.2 });
  add('jacket', 4.05, 1.4, 0.2, 'Prendre la veste de pluie', async (s) => { await gesture('reach', 0.4, s.pos); audio.fx('cloth'); P.coat.visible = false; f.jacket = true; gone('jacket'); if (dressed) G.dress(); else pyjama(); G.think('jacket'); });
  add('keys', 4, 0.95, -0.65, 'Prendre les clés', async (s) => { await gesture('reach', 0.4, s.pos); audio.fx('keys'); P.ring.visible = false; f.keys = true; gone('keys'); G.think('keys'); }, { r: 1.3 });
  add('neny', 2.45, 1.3, -1.9, 'Parler à Neny', async () => { P.neny.want = 'stand'; await G.say('neny'); P.neny.want = 'reach'; P.neny.yaw = Math.PI; }, { r: 1.7 });

  let out;
  const left = new Promise((r) => { out = r; });
  add('door', 4.1, 1.2, 1.4, 'Sortir', async () => {
    if (!f.keys) {
      audio.fx('door');
      P.neny.want = 'stand';
      await G.say('keys', { stay: true });
      P.ring.visible = false;
      audio.fx('keys');
    }
    if (!f.nenyTalked) { P.neny.want = 'stand'; await G.say('neny'); }
    out();
    await G.wait(9);
  });
  G.goal_.pos = V(4.05, 1.25, 1.4);
  await G.ask(left);
  audio.fx('door');
  await G.fade(1, 0.9);
  return 'street';
}

export default { build, script };
