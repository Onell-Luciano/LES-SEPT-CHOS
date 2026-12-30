// Indris : noir et blanc, oreilles en pompon, presque pas de queue, toujours accrochés à la verticale.
import * as THREE from 'three';
import { Kit, smooth } from './kit.js';

const B = '#1d1c20';
const W = '#ece7da';

export class Indri {
  constructor(s = 1) {
    this.root = new THREE.Group();
    this.body = new THREE.Group();
    this.root.add(this.body);
    this.root.scale.setScalar(s);
    // repère : tronc devant lui en +z
    const k = new Kit();
    k.add(new THREE.CapsuleGeometry(0.145, 0.26, 6, 14), B, { p: [0, 0.3, -0.03], r: [0.12, 0, 0] });
    k.ball(0.15, W, 0, 0.1, -0.07, { s: [1, 0.85, 0.9] }).ball(0.09, W, 0, 0.12, -0.17, { s: [1.05, 1.2, 0.6] });
    k.ball(0.028, B, 0, 0.0, -0.17); // reste de queue
    this.body.add(k.build());
    this.neck = new THREE.Group();
    this.neck.position.set(0, 0.52, 0);
    this.body.add(this.neck);
    k.ball(0.1, B, 0, 0.075, 0.0, { s: [0.95, 1, 1] }).ball(0.075, W, 0, 0.1, -0.055, { s: [1.1, 1, 0.75] });
    k.add(new THREE.SphereGeometry(0.052, 12, 8), '#2a282d', { p: [0, 0.05, 0.1], s: [0.75, 0.68, 1.25] }).ball(0.018, '#0c0b0d', 0, 0.06, 0.163);
    for (const s2 of [-1, 1]) {
      k.ball(0.044, B, s2 * 0.098, 0.145, -0.01, { s: [0.9, 1, 0.6] });
      for (let i = 0; i < 5; i++) k.add(new THREE.ConeGeometry(0.014, 0.06, 4), B, { p: [s2 * (0.11 + i * 0.006), 0.165 - i * 0.017, -0.012], r: [0, 0, -s2 * (0.5 + i * 0.32)] });
      k.ball(0.02, '#c8d24a', s2 * 0.044, 0.095, 0.08).ball(0.0105, '#0c0b0d', s2 * 0.047, 0.096, 0.0955);
    }
    this.neck.add(k.build());
    this.jaw = new THREE.Group();
    this.jaw.position.set(0, 0.03, 0.08);
    this.neck.add(this.jaw);
    k.ball(0.032, '#8a2f3a', 0, -0.004, 0.045, { s: [0.7, 0.5, 1.1] }).ball(0.034, '#2a282d', 0, -0.018, 0.045, { s: [0.75, 0.4, 1.2] });
    this.jaw.add(k.build());
    const limb = (x, y, z, len, thick, top, end) => {
      const a = new THREE.Group();
      a.position.set(x, y, z);
      k.add(new THREE.CapsuleGeometry(thick, len, 4, 8), top, { p: [0, -len / 2, 0] });
      a.add(k.build());
      const b = new THREE.Group();
      b.position.y = -len;
      k.add(new THREE.CapsuleGeometry(thick * 0.75, len * 0.9, 4, 8), end, { p: [0, -len / 2, 0] }).ball(thick * 1.05, B, 0, -len * 1.02, 0.01, { s: [0.9, 0.7, 1.3] });
      b.add(k.build());
      a.add(b);
      this.body.add(a);
      return [a, b];
    };
    this.arms = [-1, 1].map((s2) => limb(s2 * 0.13, 0.45, 0.01, 0.21, 0.042, B, W));
    this.legs = [-1, 1].map((s2) => limb(s2 * 0.105, 0.1, -0.02, 0.3, 0.062, W, B));
    this.t = Math.random() * 10;
    this.open = 0;
    this.pose(0);
  }

  /** u : 0 accroché, 1 en plein bond. */
  pose(u) {
    const m = (a, b) => a + (b - a) * u;
    this.arms.forEach(([a, b], i) => { const s = i ? 1 : -1; a.rotation.set(m(-2.0, -2.5), 0, s * m(-0.1, 0.3)); b.rotation.x = m(-0.35, -0.2); });
    this.legs.forEach(([a, b], i) => { const s = i ? 1 : -1; a.rotation.set(m(-2.05, -0.5), 0, s * m(0.22, 0.12)); b.rotation.x = m(1.75, 0.35); });
  }

  /** Accroche l'animal à un arbre { x, z, r, y } en faisant face au tronc. */
  cling(spot) {
    this.spot = spot;
    const a = spot.a ?? 0;
    this.root.position.set(spot.x + Math.sin(a) * (spot.r + 0.2), spot.y, spot.z + Math.cos(a) * (spot.r + 0.2));
    this.root.rotation.y = a + Math.PI;
    this.jump = null;
    this.pose(0);
  }

  leap(spot, delay = 0) {
    const from = this.root.position.clone();
    const a = spot.a ?? 0;
    const to = new THREE.Vector3(spot.x + Math.sin(a) * (spot.r + 0.2), spot.y, spot.z + Math.cos(a) * (spot.r + 0.2));
    this.jump = { from, to, spot, t: -delay, T: 0.55 + from.distanceTo(to) * 0.045 };
  }

  update(dt, singing, look) {
    this.t += dt;
    if (this.jump) {
      const j = this.jump;
      j.t += dt;
      if (j.t >= 0) {
        const u = Math.min(1, j.t / j.T);
        this.root.position.lerpVectors(j.from, j.to, u);
        this.root.position.y += Math.sin(u * Math.PI) * 1.5;
        this.root.rotation.y = Math.atan2(j.to.x - j.from.x, j.to.z - j.from.z);
        this.pose(Math.sin(Math.min(1, u * 1.15) * Math.PI));
        if (u >= 1) { this.cling(j.spot); return true; }
      }
    }
    const s = singing ? smooth(0, 1, Math.sin(this.t * 2.3) * 0.5 + 0.62) : 0;
    this.open += (s - this.open) * Math.min(1, dt * 7);
    this.jaw.rotation.x = this.open * 0.6;
    this.jaw.position.y = 0.03 - this.open * 0.012;
    let yaw = Math.sin(this.t * 0.33) * 0.8 + Math.sin(this.t * 0.13) * 0.5;
    if (look) { yaw = Math.atan2(look.x - this.root.position.x, look.z - this.root.position.z) - this.root.rotation.y; yaw = Math.max(-2.3, Math.min(2.3, Math.atan2(Math.sin(yaw), Math.cos(yaw)))); }
    this.neck.rotation.y += (yaw - this.neck.rotation.y) * Math.min(1, dt * 3);
    this.neck.rotation.x += ((singing ? -0.55 : 0.05) - this.neck.rotation.x) * Math.min(1, dt * 4);
    this.body.scale.set(1, 1 + Math.sin(this.t * 2) * 0.012 + this.open * 0.03, 1);
    return false;
  }
}

/** Caméléon posé sur sa branche ; renvoie { mesh, eyes }. */
export function chameleon() {
  const g = new THREE.Group();
  const k = new Kit();
  const c = '#5fae4e';
  k.add(new THREE.SphereGeometry(0.075, 14, 10), c, { p: [0, 0.095, 0], s: [0.55, 0.85, 1.75], tint: '#9fd46a' });
  for (let i = 0; i < 6; i++) k.add(new THREE.TorusGeometry(0.056 - Math.abs(i - 2.5) * 0.005, 0.005, 5, 14), i % 2 ? '#2f7f6a' : '#e0c25a', { p: [0, 0.095, -0.085 + i * 0.034], s: [0.68, 1.08, 1] });
  k.ball(0.046, c, 0, 0.115, 0.15, { s: [0.7, 0.9, 1.25] }).add(new THREE.ConeGeometry(0.035, 0.09, 5), '#7cc45a', { p: [0, 0.165, 0.115], r: [-0.7, 0, 0], s: [0.5, 1, 1] });
  for (let i = 0; i < 26; i++) { const a = i * 0.36; const q = 0.052 * (1 - i / 34); k.ball(0.018 * (1 - i / 36), i % 3 ? c : '#2f7f6a', 0, 0.045 - Math.sin(a) * q - 0.03 + Math.min(0.04, i * 0.002), -0.16 - i * 0.0026 - Math.cos(a) * q + 0.045, { seg: 7, seg2: 5 }); }
  for (const s of [-1, 1]) for (const z of [-0.07, 0.075]) k.add(new THREE.CapsuleGeometry(0.0095, 0.07, 3, 6), c, { p: [s * 0.034, 0.045, z], r: [0, 0, s * 0.35] });
  g.add(k.build());
  const eyes = [-1, 1].map((s) => { const e = new THREE.Group(); e.position.set(s * 0.03, 0.128, 0.165); e.add(new Kit().ball(0.0175, '#8fce62', 0, 0, 0).ball(0.0062, '#120e0c', s * 0.0145, 0, 0.004).build()); g.add(e); return e; });
  return { g, eyes };
}
