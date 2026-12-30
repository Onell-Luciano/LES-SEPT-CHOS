// La route de l'Est : des hautes terres rouges à la forêt humide. On peut la passer.
import * as THREE from 'three';
import { Kit, MAT, instances, leafCluster, relief, rng, roofGeometry, smooth } from '../world/kit.js';
import { bigTrees, treeFerns } from '../world/plants.js';
import { minibus } from '../world/vehicles.js';
import { V } from '../game.js';

const END = -560;
const STEP = 1.5;
const cx = (z) => 15 * Math.sin(z * 0.0125) + 5 * Math.sin(z * 0.031);
const ry = (z) => 2.5 * Math.sin(z * 0.012 + 1) - smooth(-250, -480, z) * 9;
function land(x, z) {
  const d = x - cx(z);
  const a = Math.abs(d);
  const base = ry(z);
  if (a < 4.2) return base;
  const f = smooth(-290, -390, z); // part de forêt
  const k = smooth(4.2, 40, a);
  const roll = Math.sin(x * 0.045 + z * 0.02) * 3 + Math.sin(z * 0.037 - x * 0.02) * 2.4;
  let y = d < 0 ? base - smooth(4.2, 21, a) * 14 + smooth(26, 92, a) * 25 + roll * k : base + k * 13 + smooth(40, 110, a) * 12 + roll * k;
  if (d < -9 && a < 84 && f < 0.5) y = Math.floor(y / STEP) * STEP; // rizières en terrasses
  return y * 1;
}

function build(G) {
  const root = new THREE.Group();
  const r = rng(33);
  G.sky.set('road');
  const geo = new THREE.PlaneGeometry(250, 760, 180, 300).rotateX(-Math.PI / 2).translate(0, 0, -300).toNonIndexed();
  const p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) p.setY(i, land(p.getX(i), p.getZ(i)));
  geo.computeVertexNormals();
  const col = new Float32Array(p.count * 3);
  const c = new THREE.Color();
  const n = geo.attributes.normal;
  for (let i = 0; i < p.count; i += 3) {
    const x = (p.getX(i) + p.getX(i + 1) + p.getX(i + 2)) / 3;
    const y = p.getY(i);
    const z = p.getZ(i);
    const a = Math.abs(x - cx(z));
    const f = smooth(-290, -390, z + r.range(-22, 22));
    if (a < 6) c.set(a > 4.4 ? '#a8603c' : '#a8603c');
    else if (x < cx(z) - 8 && a > 9 && a < 84 && f < 0.5) c.set(n.getY(i) > 0.97 ? ['#a4bd4c', '#7fa846', '#c9b651', '#9cc3b6', '#8fb24a'][Math.abs(Math.round(y / STEP) + Math.floor(z / 34 + Math.sin(a * 0.2) * 0.4)) % 5] : ['#7f8f42', '#8d8a45', '#75883f'][Math.floor(r() * 3)]);
    else c.set('#b7a354').lerp(new THREE.Color('#b0603a'), smooth(0.25, 0.6, relief(x * 1.6, z * 1.6) + r() * 0.12)).offsetHSL(0, 0, r.range(-0.02, 0.02));
    c.lerp(new THREE.Color(a < 6 ? '#8a5a3c' : '#3f6a34'), f * (a < 6 ? 0.6 : 1)).offsetHSL(0, 0, r.range(-0.018, 0.018));
    for (let j = 0; j < 3; j++) c.toArray(col, (i + j) * 3);
  }
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  const ground = new THREE.Mesh(geo, MAT.solid);
  ground.receiveShadow = true;
  root.add(ground);
  // la route, un ruban lisse
  const rib = [];
  for (let z = 70; z > -660; z -= 3) {
    const q = (zz, s) => [cx(zz) + s * 2.9, ry(zz) + 0.07, zz];
    rib.push(...q(z, -1), ...q(z, 1), ...q(z - 3, 1), ...q(z, -1), ...q(z - 3, 1), ...q(z - 3, -1));
  }
  const rg = new THREE.BufferGeometry();
  rg.setAttribute('position', new THREE.Float32BufferAttribute(rib, 3));
  rg.computeVertexNormals();
  root.add(new Kit().add(rg, '#7c7269').build(MAT.solid, { cast: false }));
  const dash = [];
  for (let z = 60; z > -650; z -= 6) dash.push({ p: [cx(z), ry(z) + 0.085, z], ry: Math.atan2(cx(z) - cx(z - 1), 1) });
  root.add(instances(new Kit().box(0.13, 0.012, 2, '#e9dcbc').geometry(), MAT.solid, dash));

  // hameaux de brique
  const k = new Kit();
  for (const [z, d] of [[-30, 11], [-38, 17], [-52, 13], [-128, 12], [-140, 19], [-150, 11], [-214, 13], [-226, 20]]) for (const s of [0, 1]) {
    const x = cx(z) + d + s * 6;
    const y = land(x, z - s * 5);
    k.at(x, y - 0.6, z - s * 5, -Math.PI / 2 + r.range(-0.3, 0.3));
    k.box(4.4, 4.6, 3.6, r.pick(['#b5674a', '#c07a55', '#a85d42']), 0, 0, 0, { ao: 0.25 }).add(roofGeometry(5.2, 2.5, 4.6), r.pick(['#8c7446', '#9c4630', '#7d6a44']), { p: [0, 4.6, 0] });
    for (const u of [-1.2, 1.2]) for (const v of [1, 2.9]) k.box(0.75, 0.95, 0.08, '#33302c', u, v, 1.8);
    k.at();
  }
  root.add(k.build());
  // eucalyptus et bosquets, puis la forêt
  const trees = [];
  const ferns = [];
  const bush = [];
  for (let i = 0; i < 1500; i++) {
    const z = r.range(-650, 60);
    const f = smooth(-270, -390, z);
    const s = r() < 0.5 ? -1 : 1;
    const a = 6.5 + r() ** 1.6 * (f > 0.3 ? 62 : 90);
    const x = cx(z) + s * a;
    const y = land(x, z);
    if (r() < f) { if (r() < 0.36) trees.push({ p: [x, y, z], ry: r() * 6, s: [r.range(0.7, 1.1), r.range(0.6, 0.95), r.range(0.7, 1.1)] }); else if (r() < 0.4) ferns.push({ p: [x, y, z], ry: r() * 6, s: r.range(0.7, 1.3) }); else bush.push({ p: [x, y + 0.5, z], ry: r() * 6, s: r.range(0.9, 2) }); } else if ((s > 0 || a > 86) && r() < 0.42) bush.push({ p: [x, y + 1.6, z], ry: r() * 6, s: [r.range(0.7, 1.2), r.range(1.2, 2.6), r.range(0.7, 1.2)] });
  }
  const far = (t) => Math.abs(t.p[0] - cx(t.p[2])) > 26;
  bigTrees(root, trees.filter((t) => !far(t)), r, { crowns: 3 });
  bigTrees(root, trees.filter(far), r, { crowns: 3, simple: true, cast: false });
  treeFerns(root, ferns, r);
  root.add(instances(leafCluster(r, { count: 52, size: 0.62, dark: '#2c5a30', light: '#8fb257' }), MAT.leaf, bush, { cast: true }));

  const bus = minibus({ band: '#2f6f8f', load: true });
  root.add(bus);
  // cadre de fenêtre, vu de la place de Nell
  const frame = new Kit().box(2.6, 0.5, 0.05, '#2a2622', 0, 0.38, -0.8).box(2.6, 0.6, 0.05, '#2a2622', 0, -1.02, -0.8).box(0.09, 1.6, 0.05, '#2a2622', -0.62, -0.8, -0.8).box(0.6, 1.6, 0.05, '#2a2622', 1.02, -0.8, -0.8).build();
  frame.material = new THREE.MeshBasicMaterial({ color: '#17120f' });
  frame.visible = false;
  root.add(frame);

  let s = 40;
  const fog = new THREE.Color('#9fbfa4');
  const fog0 = G.sky.fogColor.clone();
  const place = {
    root, bus, frame, play: false, camera: false, shadowSpan: 20,
    at: (o = 0) => V(cx(s + o), ry(s + o), s + o),
    get z() { return s; },
    jump(z) { s = z; },
    update(dt, t) {
      s = Math.max(END - 40, s - dt * 12.5);
      bus.position.set(cx(s) + 1.35, ry(s) + 0.08 + Math.sin(t * 9) * 0.012, s);
      bus.rotation.set(Math.sin(t * 5) * 0.006 + Math.atan(ry(s - 2) - ry(s)) * 0.45, Math.PI + Math.atan2(cx(s) - cx(s - 1), 1), Math.sin(t * 2.3) * 0.012);
      const f = smooth(-260, -430, s);
      G.sky.fogColor.lerpColors(fog0, fog, f);
      G.scene.fog.near = 60 - f * 48; G.scene.fog.far = 420 - f * 300;
      this.cam?.(dt);
    },
  };
  return place;
}

async function script(G, P) {
  const { ui, audio } = G;
  if (G.opt.skipRoad) return 'forest';
  audio.ambience('road');
  audio.music('bright', [5, 9]);
  G.cine(true);
  let skip = false;
  G.onSkip = () => { skip = true; };
  ui.skip(['Espace', 'passer le trajet']);
  /** Plan qui suit le taxi-brousse. */
  const follow = async (from, look, sec, { fov = 48, to = from, frame = false } = {}) => {
    let t = 0;
    P.frame.visible = frame;
    P.bus.visible = !frame;
    P.cam = (dt) => {
      t += dt;
      const e = smooth(0, sec, t);
      const b = P.at();
      const c = from.clone().lerp(to, e);
      const eye = V(cx(b.z + c.z) + c.x, 0, b.z + c.z);
      eye.y = frame ? b.y + 1.75 : Math.max(b.y + c.y, land(eye.x, eye.z) + 0.7);
      const l = V(b.x + look.x, b.y + look.y, b.z + look.z);
      G.shot(eye, l, { time: 1, fov });
      if (frame) { P.frame.position.copy(eye); P.frame.lookAt(eye.clone().multiplyScalar(2).sub(l)); }
    };
    P.cam(0);
    await G.until(() => t >= sec || skip);
  };
  const say = (text) => { ui.line({ who: 'Nell', text, think: true }).then(() => ui.endLine || ui.hush()); };
  P.jump(48);
  ui.fade(0, 1.6);
  ui.card('<h2>Route de l’Est</h2><p>Le lendemain, à l’heure où les taxis-brousse se remplissent</p>', 'place');
  await follow(V(-9, 5.5, -26), V(0, 0.8, -4), 7, { to: V(-11, 4.2, -8) });
  ui.card('');
  if (!skip) { say('Quatre heures de route. Le chauffeur en annonce trois depuis le départ.'); await follow(V(-24, 5, 5), V(3, 0, -6), 9.5, { to: V(-17, 7, -9), fov: 44 }); }
  if (!skip) { P.jump(-150); say('Les rizières tournent avec les collines. Quelqu’un a dessiné tout ça à la main.'); await follow(V(0.2, 1.6, 0), V(-26, -3.4, -12), 10, { frame: true, fov: 58 }); }
  if (!skip) {
    P.jump(-268);
    audio.music(null);
    say('« Tu peux traverser une île en regardant ses paysages. Ou tu peux apprendre à l’écouter. »');
    await follow(V(5, 13, 30), V(-3, 0, -22), 11.5, { to: V(2, 7, 15), fov: 50 });
  }
  if (!skip) { P.jump(-424); audio.music('wonder', [9, 9]); say('Et puis la route descend, et l’air change.'); await follow(V(-3.6, 1.5, -17), V(1.4, 1.5, 0), 8.5, { to: V(-4.4, 2.1, -7), fov: 42 }); }
  ui.skip(null);
  G.onSkip = null;
  ui.endLine?.();
  await G.fade(1, 1.2);
  return 'forest';
}

export default { build, script };
