import * as THREE from 'three';
import { Kit, MAT, rng } from './kit.js';

// Postures : rotations des articulations. x négatif = vers l'avant pour bras et jambes.
export const POSES = {
  stand: { armLz: 0.1, armRz: -0.1, foreL: -0.15, foreR: -0.15 },
  talk: { armLz: 0.16, armRz: -0.2, armRx: -0.5, foreR: -1.25, foreL: -0.3 },
  phone: { armRx: -0.75, armRz: -0.35, foreR: -2.25, foreL: -0.2, armLz: 0.1, neckY: -0.12 },
  record: { armRx: -1.15, armRz: 0.12, foreR: -0.55, armLx: -0.5, armLz: 0.1, foreL: -1.5, neck: -0.05 },
  camera: { armRx: -1.05, armRz: 0.3, foreR: -1.6, armLx: -1.05, armLz: -0.3, foreL: -1.6 },
  read: { armRx: -0.6, armRz: 0.25, foreR: -1.35, armLx: -0.6, armLz: -0.25, foreL: -1.35, neck: 0.42 },
  crouch: { y: -0.4, spine: 0.35, legLx: -1.45, legRx: -1.2, shinL: 2.2, shinR: 2.0, armLx: -0.5, armRx: -0.5, foreL: -0.8, foreR: -0.8, armLz: 0.15, armRz: -0.15 },
  sit: { y: -0.44, legLx: -1.5, legRx: -1.5, shinL: 1.5, shinR: 1.5, armLx: -0.5, armRx: -0.5, foreL: -0.7, foreR: -0.7 },
  sort: { y: -0.44, spine: 0.16, neck: 0.3, legLx: -1.5, legRx: -1.5, shinL: 1.5, shinR: 1.5, armLx: -0.72, armRx: -0.8, armLz: -0.08, armRz: 0.08, foreL: -0.95, foreR: -0.85 },
  drive: { y: -0.44, legLx: -1.42, legRx: -1.42, shinL: 1.25, shinR: 1.25, armLx: -1.05, armRx: -1.05, armLz: 0.12, armRz: -0.12, foreL: -0.5, foreR: -0.5 },
  paddle: { y: -0.44, spine: 0.12, legLx: -1.42, legRx: -1.42, shinL: 1.25, shinR: 1.25, armLx: -0.95, armRx: -0.95, foreL: -0.75, foreR: -0.75 },
  sitrecord: { y: -0.44, legLx: -1.42, legRx: -1.42, shinL: 1.25, shinR: 1.25, armRx: -1.15, armRz: 0.12, foreR: -0.55, armLx: -0.5, armLz: 0.1, foreL: -1 },
  sitphone: { y: -0.44, legLx: -1.42, legRx: -1.42, shinL: 1.25, shinR: 1.25, armRx: -0.75, armRz: -0.35, foreR: -2.25, armLx: -0.4, foreL: -0.7 },
  hook: { spine: 0.75, neck: -0.25, armRx: -1.15, foreR: -0.35, armLx: -0.7, foreL: -0.9, legLx: -0.5, shinL: 0.75, legRx: -0.1, y: -0.12 },
  lie: { armLz: 0.2, armRz: -0.2, foreL: -0.1, foreR: -0.1 },
  stretch: { armLx: -2.7, armRx: -2.9, armLz: 0.25, armRz: -0.25, foreL: -0.35, foreR: -0.25, neck: -0.3, spine: -0.12 },
  rub: { armRx: -1.3, armRz: 0.3, foreR: -2.05, armLz: 0.08, neck: 0.22 },
  reach: { armRx: -1.4, foreR: -0.3, spine: 0.18, armLz: 0.1 },
  carry: { armLx: -0.85, armRx: -0.85, armLz: -0.05, armRz: 0.05, foreL: -0.95, foreR: -0.95 },
  pull: { spine: -0.22, armLx: -1.25, armRx: -1.25, foreL: -0.55, foreR: -0.55, legLx: -0.35, legRx: 0.2, shinL: 0.35, shinR: 0.2, y: -0.05 },
  bend: { spine: 0.95, armRx: -1.0, armLx: -0.8, legLx: -0.25, shinL: 0.4, neck: -0.2, y: -0.06 },
  tree: { armRx: -1.35, armRz: -0.25, foreR: -0.12, armLz: 0.1, foreL: -0.25, spine: 0.05 },
  hug: { spine: 0.12, armLx: -1.35, armRx: -1.35, armLz: -0.3, armRz: 0.3, foreL: -0.5, foreR: -0.5 },
  swim: { neck: -0.72, armLz: 0.22, armRz: -0.22, foreL: -0.18, foreR: -0.18 },
  float: { neck: -0.1, armLx: -0.5, armRx: -0.5, armLz: 0.75, armRz: -0.75, foreL: -0.55, foreR: -0.55, legLx: -0.3, shinL: 0.5, legRx: 0.12, shinR: 0.35 },
  sOk: { neck: -0.1, armRx: -1.5, armRz: -0.12, foreR: -1.15, armLx: -0.4, armLz: 0.7, foreL: -0.5, legLx: -0.3, shinL: 0.5, legRx: 0.12, shinR: 0.35 },
  sLook: { neck: -0.1, armRx: -1.35, armRz: 0.3, foreR: -1.75, armLx: -0.4, armLz: 0.7, foreL: -0.5, legLx: -0.3, shinL: 0.5, legRx: 0.12, shinR: 0.35 },
  sSlow: { neck: -0.1, armRx: -1.3, armRz: -0.2, foreR: -0.2, armLx: -0.4, armLz: 0.7, foreL: -0.5, legLx: -0.3, shinL: 0.5, legRx: 0.12, shinR: 0.35 },
  sUp: { neck: -0.1, armRx: -2.1, armRz: -0.2, foreR: -0.75, armLx: -0.4, armLz: 0.7, foreL: -0.5, legLx: -0.3, shinL: 0.5, legRx: 0.12, shinR: 0.35 },
  point: { armRx: -1.5, armRz: -0.15, foreR: -0.08, armLz: 0.1 },
  hoist: { spine: -0.12, armLx: -2.2, armRx: -2.5, armLz: -0.12, armRz: 0.12, foreL: -0.5, foreR: -0.35, legLx: -0.3, shinL: 0.35, y: -0.04 },
  wave: { armRx: -2.4, armRz: -0.5, foreR: -0.5, armLz: 0.1 },
};
const JOINTS = ['y', 'spine', 'neck', 'neckY', 'armLx', 'armLz', 'armRx', 'armRz', 'foreL', 'foreR', 'legLx', 'legRx', 'shinL', 'shinR'];

const OUTFITS = {
  ville: { top: '#e9e2d0', over: '#3f6b73', bottom: '#2f3a52', shoes: '#efeae0' },
  terrain: { top: '#c9b48a', over: '#6d7a4a', bottom: '#5b4a3a', shoes: '#6b4630' },
  sortie: { top: '#fff6e6', over: '#b3432f', bottom: '#2b2a33', shoes: '#3a2a22' },
};
export { OUTFITS };

/** Personnage articulé, entièrement construit par le code. */
export class Human {
  constructor(o = {}) {
    this.o = { skin: '#7a4a30', hair: 'court', hairColor: '#17110f', top: '#d9c7a0', over: null, bottom: '#39435c', shoes: '#40302a', dress: false, hat: null, height: 1, build: 1, ...o };
    this.root = new THREE.Group();
    this.body = new THREE.Group();
    this.root.add(this.body);
    this.pose = Object.fromEntries(JOINTS.map((j) => [j, 0]));
    this.want = 'stand';
    this.speed = 0;
    this.walk = Math.random() * 6;
    this.crouch = false;
    this.talking = 0;
    this.lookAt = null;
    this.t = Math.random() * 10;
    this.make();
    this.root.scale.setScalar(this.o.height);
  }

  joint(parent, x, y, z) {
    const g = new THREE.Group();
    g.position.set(x, y, z);
    parent.add(g);
    return g;
  }

  put(kit, joint) {
    const m = kit.build();
    joint.add(m);
    return m;
  }

  /** Reconstruit le corps (changement de tenue). */
  make() {
    this.body.clear();
    const o = this.o;
    const cloth = o.over ?? o.top;
    const w = o.build;
    const hips = this.hips = this.joint(this.body, 0, 0.9, 0);
    const spine = this.spine = this.joint(hips, 0, 0.04, 0);
    const neck = this.neck = this.joint(spine, 0, 0.54, 0);
    const low = o.low; // silhouettes figées : mêmes formes, beaucoup moins de facettes
    const caps = (r, h) => new THREE.CapsuleGeometry(r, h, low ? 2 : 4, low ? 6 : 10);
    const ball = (r, c, x, y, z, s) => [new THREE.SphereGeometry(r, low ? 8 : 16, low ? 6 : 12), c, { p: [x, y, z], s }];

    const k = new Kit();
    k.add(...ball(0.16, o.bottom, 0, -0.05, 0, [1.02 * w, 0.72, 0.74]));
    this.put(k, hips);

    // buste : un profil tourné puis aplati
    const torso = new THREE.LatheGeometry([[0.001, -0.1], [0.16, -0.09], [0.156, 0], [0.15, 0.12], [0.165, 0.28], [0.18, 0.4], [0.14, 0.49], [0.06, 0.53], [0.001, 0.54]].map(([x, y]) => new THREE.Vector2(x, y)), low ? 9 : 20);
    k.add(torso, cloth, { s: [1.1 * w, 1, 0.76 * w], ao: 0.18 });
    if (o.over) { // chemise visible sous la veste
      const front = new THREE.LatheGeometry([[0.159, -0.06], [0.16, 0], [0.155, 0.12], [0.17, 0.28], [0.185, 0.4], [0.145, 0.49], [0.066, 0.53]].map(([x, y]) => new THREE.Vector2(x, y)), 5, -0.24, 0.48);
      k.add(front, o.top, { s: [1.1 * w, 1, 0.76 * w] });
    }
    k.cyl(0.05, 0.058, 0.12, o.skin, 0, 0.48, 0.005);
    if (o.collar) k.add(new THREE.TorusGeometry(0.075, 0.022, 6, 16), o.collar, { p: [0, 0.5, 0.005], r: [Math.PI / 2, 0, 0] });
    if (o.bag) {
      k.box(0.27, 0.34, 0.13, o.bag, 0, 0.08, -0.2, { ao: 0.3 });
      k.box(0.19, 0.14, 0.05, o.bag, 0, 0.1, -0.285, { ao: 0.4 });
      for (const s of [-1, 1]) k.add(new THREE.TorusGeometry(0.17, 0.016, 6, 14, Math.PI), o.bag, { p: [s * 0.11, 0.28, -0.03], r: [0, Math.PI / 2, 0], s: [1, 1.15, 1] });
    }
    if (o.harness) { // un baudrier : ceinture, cuissards, et deux longes, la bleue et la rouge
      k.add(new THREE.TorusGeometry(0.165, 0.02, 6, 22), '#22262c', { p: [0, -0.02, 0], r: [Math.PI / 2, 0, 0], s: [1.08 * w, 0.8 * w, 1.6] }).box(0.05, 0.07, 0.03, '#d9dde0', 0, -0.05, 0.135);
      for (const [s, c] of [[-1, '#2f7fd0'], [1, '#d8412c']]) k.add(new THREE.TorusGeometry(0.085, 0.011, 5, 14), c, { p: [s * 0.13, -0.12, 0.1], r: [0, s * 0.9, 0], s: [0.7, 1.35, 1] }).box(0.022, 0.06, 0.016, '#c9ced2', s * 0.155, -0.26, 0.115);
    }
    if (o.lamba) k.add(new THREE.TorusGeometry(0.16, 0.055, 8, 20), o.lamba, { p: [0, 0.43, 0], r: [Math.PI / 2 + 0.12, 0.15, 0], s: [1.15, 0.85, 1.4] });
    this.put(k, spine);

    // tête
    const skin = o.skin;
    k.add(...ball(0.118, skin, 0, 0.13, 0.008, [0.9, 1.12, 0.98]));
    k.add(...ball(0.07, skin, 0, 0.066, 0.036, [0.95, 0.75, 0.9]));
    k.add(...ball(0.02, new THREE.Color(skin).multiplyScalar(1.12), 0, 0.115, 0.124, [1, 0.95, 0.9]));
    for (const s of [-1, 1]) {
      k.add(...ball(0.024, skin, s * 0.108, 0.12, 0, [0.5, 1, 0.8]));
      k.add(...ball(0.0185, '#f4efe6', s * 0.041, 0.142, 0.103, [1.15, 0.85, 0.55]));
      k.add(...ball(0.0105, '#1b110c', s * 0.041, 0.142, 0.1125, [1, 1.1, 0.5]));
      k.box(0.044, 0.0095, 0.012, o.brow ?? o.hairColor, s * 0.042, 0.17, 0.108, { r: [0, 0, s * -0.08] });
    }
    k.add(...ball(0.026, new THREE.Color(skin).lerp(new THREE.Color('#8a2f2a'), 0.42), 0, 0.068, 0.097, [1.15, 0.28, 0.5]));
    this.hairdo(k, o);
    if (o.mask) k.box(0.185, 0.092, 0.05, o.mask, 0, 0.098, 0.112).box(0.155, 0.066, 0.02, '#bfe6ee', 0, 0.111, 0.134).add(new THREE.TorusGeometry(0.122, 0.012, 5, 20), '#22262c', { p: [0, 0.142, 0.002], r: [Math.PI / 2, 0, 0] }).cyl(0.014, 0.014, 0.34, o.mask, 0.128, 0.08, 0.03, { seg: 7, r: [-0.15, 0, 0] }).cyl(0.017, 0.017, 0.06, '#d8412c', 0.128, 0.41, 0.0, { seg: 7, r: [-0.15, 0, 0] });
    this.put(k, neck);
    // paupières : un battement de temps en temps, fermées pendant le sommeil
    const lid = new THREE.Color(skin).multiplyScalar(0.86);
    for (const s of [-1, 1]) k.add(...ball(0.0208, lid, s * 0.041, 0, 0, [1.15, 0.92, 0.62]));
    this.lids = this.put(k, neck);
    this.lids.position.set(0, 0.142, 0.103);

    this.arms = [-1, 1].map((s) => {
      const arm = this.joint(spine, s * 0.2 * w, 0.42, 0);
      k.add(caps(0.05 * w, 0.2), cloth, { p: [0, -0.12, 0] });
      this.put(k, arm);
      const fore = this.joint(arm, 0, -0.26, 0);
      const sleeve = o.over || o.longSleeves;
      k.add(caps(0.039 * w, 0.17), sleeve ? cloth : skin, { p: [0, -0.1, 0] });
      k.add(...ball(0.045, skin, 0, -0.245, 0.006, [0.8, 1.2, 0.62]));
      this.put(k, fore);
      return { arm, fore };
    });
    this.legs = [-1, 1].map((s) => {
      const leg = this.joint(hips, s * 0.088 * w, -0.05, 0);
      const bare = o.shorts;
      k.add(caps(0.073 * w, 0.27), o.dress ? skin : o.bottom, { p: [0, -0.19, 0] });
      if (o.harness) k.add(new THREE.TorusGeometry(0.078 * w, 0.014, 5, 16), '#22262c', { p: [0, -0.1, 0], r: [Math.PI / 2 + s * 0.25, s * 0.2, 0] });
      this.put(k, leg);
      const shin = this.joint(leg, 0, -0.4, 0);
      k.add(caps(0.052 * w, 0.27), o.dress || bare ? skin : o.bottom, { p: [0, -0.18, 0] });
      if (o.fins) k.add(...ball(0.05, '#22262c', 0, -0.42, 0.01, [0.85, 1.5, 0.75])).box(0.17, 0.5, 0.016, o.fins, 0, -0.96, 0.02, { r: [0.12, 0, 0] });
      else k.add(...ball(0.066, o.shoes, 0, -0.405, 0.045, [0.78, 0.62, 1.75]));
      this.put(k, shin);
      return { leg, shin };
    });
    if (o.dress) { // jupe
      const skirt = new THREE.LatheGeometry([[0.15, 0.06], [0.19, -0.1], [0.235, -0.4], [0.25, -0.56]].map(([x, y]) => new THREE.Vector2(x, y)).reverse(), low ? 9 : 20);
      k.add(skirt, o.bottom, { s: [1.02 * w, 1, 0.85 * w], ao: 0.22 });
      const m = this.put(k, hips);
      m.material = MAT.leaf.clone();
      m.material.onBeforeCompile = () => {};
    }
    this.prop = this.joint(this.arms[0].fore, 0, -0.27, 0.03);
    this.hold(this.held);
  }

  hairdo(k, o) {
    const c = o.hairColor;
    const r = rng(7);
    if (o.hair !== 'chauve') k.add(new THREE.SphereGeometry(o.low ? 0.134 : 0.126, o.low ? 9 : 18, o.low ? 5 : 12, 0, Math.PI * 2, 0, Math.PI * 0.52), c, { p: [0, 0.145, -0.012], r: [-0.34, 0, 0], s: [0.94, 1.06, 1.02] });
    if (o.hair === 'court' || o.hair === 'boucles') {
      const big = o.hair === 'boucles';
      for (let i = 0; i < (o.low ? (big ? 22 : 0) : big ? 74 : 46); i++) {
        const a = r() * Math.PI * 2;
        const e = Math.acos(1 - r() * 0.92);
        const R = big ? 0.142 : 0.122;
        const x = Math.sin(e) * Math.cos(a) * R;
        const y = Math.cos(e) * R;
        const z = Math.sin(e) * Math.sin(a) * R;
        if (z > 0.045 && y < 0.082) continue;
        k.add(new THREE.IcosahedronGeometry(o.low ? 0.05 : big ? 0.034 : 0.024, 0), c, { p: [x * 0.95, 0.147 + y, z - 0.012], r: [r() * 3, r() * 3, 0] });
      }
    }
    if (o.hair === 'chignon') k.ball(0.066, c, 0, 0.17, -0.145);
    if (o.hair === 'tresses') for (const s of [-1, 1]) for (let i = 0; i < 6; i++) k.ball(0.027 - i * 0.002, c, s * (0.1 + i * 0.004), 0.1 - i * 0.045, -0.055 - i * 0.006, { seg: 8, seg2: 6 });
    if (o.hair === 'long') k.add(new THREE.CapsuleGeometry(0.092, 0.2, 4, 12), c, { p: [0, 0.03, -0.075], s: [1.05, 1, 0.55] });
    if (o.hat) { // chapeau de paille à bord rond
      k.cyl(0.21, 0.225, 0.014, o.hat, 0, 0.19, -0.01, { seg: 22, r: [-0.12, 0, 0] });
      k.cyl(0.098, 0.128, 0.1, o.hat, 0, 0.195, -0.022, { seg: 18, r: [-0.12, 0, 0], ao: 0.3 });
      k.cyl(0.13, 0.131, 0.022, o.band ?? '#7a2e22', 0, 0.2, -0.02, { seg: 18, r: [-0.12, 0, 0] });
    }
    if (o.beard) k.add(new THREE.SphereGeometry(0.075, 12, 8), o.beard, { p: [0, 0.052, 0.04], s: [1, 0.72, 0.9] });
  }

  wear(changes) {
    Object.assign(this.o, changes);
    this.make();
  }

  /** Objet tenu dans la main droite. */
  hold(name) {
    this.held = name;
    this.prop?.clear();
    if (!name) return;
    const k = new Kit();
    if (name === 'phone') k.box(0.068, 0.14, 0.012, '#1a1c24', 0, -0.05, 0.02).box(0.06, 0.125, 0.004, '#8fd0ff', 0, -0.043, 0.028);
    if (name === 'recorder') k.box(0.06, 0.13, 0.034, '#c8472f', 0, -0.1, 0.02).cyl(0.026, 0.026, 0.06, '#26262c', 0, -0.17, 0.02).ball(0.036, '#3c3c46', 0, -0.19, 0.02);
    if (name === 'camera') k.box(0.12, 0.078, 0.05, '#24242a', -0.05, -0.05, 0.03).cyl(0.028, 0.03, 0.05, '#3a3a44', -0.05, -0.035, 0.07, { r: [Math.PI / 2, 0, 0] });
    if (name === 'book') k.box(0.2, 0.016, 0.26, '#7b4a2a', -0.1, -0.03, 0.09).box(0.18, 0.018, 0.24, '#efe2c2', -0.1, -0.024, 0.09);
    if (name === 'hook') k.cyl(0.011, 0.013, 1.5, '#b08a5c', 0, -0.85, 0.05, { seg: 6 }).add(new THREE.TorusGeometry(0.05, 0.008, 5, 10, 3.6), '#7d8488', { p: [0.05, -0.86, 0.05] });
    if (name === 'shell') k.add(new THREE.ConeGeometry(0.075, 0.2, 9), '#f0c9a0', { p: [0, -0.06, 0.06], r: [1.2, 0, 0.4], tint: '#fbe9d2' }).ball(0.07, '#e8a37c', 0, -0.06, 0.0, { s: [1, 0.9, 1] });
    if (name === 'cup') k.cyl(0.034, 0.028, 0.075, '#f3efe6', 0, -0.05, 0.05);
    this.prop.add(k.build());
  }

  get position() { return this.root.position; }

  head(out = new THREE.Vector3()) {
    this.neck.updateWorldMatrix(true, false);
    return out.setFromMatrixPosition(this.neck.matrixWorld).add(new THREE.Vector3(0, 0.12, 0));
  }

  face(target, now = false) {
    const y = Math.atan2(target.x - this.position.x, target.z - this.position.z);
    this.yaw = y;
    if (now) this.root.rotation.y = y;
  }

  update(dt) {
    this.t += dt;
    const p = this.pose;
    const goal = POSES[this.crouch ? 'crouch' : this.want] ?? POSES.stand;
    const k = 1 - Math.exp(-dt * 9);
    for (const j of JOINTS) p[j] += ((goal[j] ?? 0) - p[j]) * k;
    if (this.yaw !== undefined) {
      let d = this.yaw - this.root.rotation.y;
      d = Math.atan2(Math.sin(d), Math.cos(d));
      this.root.rotation.y += d * (1 - Math.exp(-dt * 10));
    }

    const v = this.speed;
    this.walk += dt * (v > 3.4 ? 3.1 + v * 1.28 : v * 3.5);
    const amp = Math.min(1, v / 1.6) * (v > 3.4 ? 0.95 : 0.55) * (this.crouch ? 0.45 : 1);
    const s = Math.sin(this.walk);
    const c = Math.cos(this.walk);
    const breath = Math.sin(this.t * 1.6) * 0.012;
    const free = this.want === 'stand' || this.want === 'talk';
    const armSwing = free ? amp * 0.85 : 0;

    this.hips.position.y = 0.9 + p.y + Math.abs(c) * 0.035 * amp - amp * 0.02;
    this.spine.rotation.set(p.spine + breath + (v > 3.4 ? 0.14 : 0.03 * amp), s * 0.09 * amp, 0);
    let ny = p.neckY;
    let nx = p.neck;
    if (this.lookAt) {
      const h = this.head();
      const dy = Math.atan2(this.lookAt.x - h.x, this.lookAt.z - h.z) - this.root.rotation.y;
      ny += Math.max(-1, Math.min(1, Math.atan2(Math.sin(dy), Math.cos(dy)))) * 0.75;
      nx -= Math.max(-0.5, Math.min(0.5, Math.atan2(this.lookAt.y - h.y, Math.hypot(this.lookAt.x - h.x, this.lookAt.z - h.z)))) * 0.8;
    }
    this.gaze ??= [0, 0];
    this.gaze[0] += (ny - this.gaze[0]) * (1 - Math.exp(-dt * 6));
    this.gaze[1] += (nx - this.gaze[1]) * (1 - Math.exp(-dt * 6));
    this.talking = Math.max(0, this.talking - dt);
    const tk = Math.min(1, this.talking * 3);
    this.neck.rotation.set(this.gaze[1] + Math.sin(this.t * 7.3) * 0.045 * tk, this.gaze[0] + Math.sin(this.t * 2.1) * 0.05 * tk, Math.sin(this.t * 0.7) * 0.02);
    const blink = this.asleep || (this.t % 4.3) < 0.13;
    this.lids.scale.y += ((blink ? 1 : 0.05) - this.lids.scale.y) * Math.min(1, dt * 30);
    this.lids.position.y = 0.142 + (1 - this.lids.scale.y) * 0.017;
    const [L, R] = this.arms;
    const ges = Math.sin(this.t * 3.4) * 0.16 * tk;
    // indices : arms[0] est à x négatif, la droite du personnage
    R.arm.rotation.set(p.armLx + s * armSwing, 0, p.armLz + breath);
    L.arm.rotation.set(p.armRx - s * armSwing + ges, 0, p.armRz - breath);
    R.fore.rotation.x = p.foreL - (v > 3.4 ? 0.9 : 0.25 * amp) * (free ? 1 : 0);
    L.fore.rotation.x = p.foreR - (v > 3.4 ? 0.9 : 0.25 * amp) * (free ? 1 : 0) + ges;
    if (this.want === 'paddle' && this.stroke) { // un coup de pagaie : le buste tourne, les bras suivent
      const k2 = this.stroke;
      const o = this.strokeSide ?? 1;
      this.spine.rotation.x += 0.16 * -k2;
      this.spine.rotation.y += o * 0.28 * k2;
      R.arm.rotation.x += k2 * (o > 0 ? 0.5 : 0.25); L.arm.rotation.x += k2 * (o > 0 ? 0.25 : 0.5);
      R.arm.rotation.z += o * 0.3; L.arm.rotation.z += o * 0.3;
    }
    const [a, b] = this.legs;
    a.leg.rotation.x = p.legLx + s * amp;
    b.leg.rotation.x = p.legRx - s * amp;
    a.shin.rotation.x = p.shinL + Math.max(0, c) * amp * 1.15;
    b.shin.rotation.x = p.shinR + Math.max(0, -c) * amp * 1.15;
    if (this.kick !== undefined) { // palmer : depuis la hanche, sans se presser
      const f = Math.sin(this.t * 5.2);
      const e = 0.08 + this.kick * 0.3;
      a.leg.rotation.x += f * e; b.leg.rotation.x -= f * e;
      a.shin.rotation.x += Math.max(0, Math.cos(this.t * 5.2 + 0.5)) * e * 0.9; b.shin.rotation.x += Math.max(0, -Math.cos(this.t * 5.2 + 0.5)) * e * 0.9;
      if (this.glide) { R.arm.rotation.z += this.glide; L.arm.rotation.z -= this.glide; }
    }
  }
}
