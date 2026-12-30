// Conduire le bajaj : simple, indulgent, et personne n'est jamais renversé.
import * as THREE from 'three';

const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));

export class Ride {
  /**
   * @param route points [x, z] à suivre ; sert de guide et au pilotage automatique
   * @param keep  remet un point sur la chaussée, renvoie vrai s'il a fallu le déplacer
   * @param ahead distance libre devant (passants, véhicules)
   */
  constructor(G, { mesh, pillion, keep, ahead, max = 9 }) {
    Object.assign(this, { G, mesh, pillion, keep, ahead, max, v: 0, steer: 0, yaw: 0, on: false, auto: false, free: 0, dist: 0, route: [], i: 0 });
  }

  place(x, z, yaw) { this.x = x; this.z = z; this.yaw = yaw; this.v = 0; this.pose(0); }

  start(route) {
    this.route = route;
    this.i = 0;
    this.on = true;
    this.G.ride = this;
    this.G.nell.want = 'drive';
    this.pillion.want = 'sit';
    this.G.yaw = this.yaw + Math.PI;
    this.G.pitch = -0.1;
    this.G.camD = undefined;
  }

  /** Descend : Nell à gauche, Bako à droite. */
  stop() {
    const { G } = this;
    this.on = false;
    this.v = 0;
    G.ride = null;
    G.audio.motor(0);
    for (const [h, s] of [[G.nell, 1], [this.pillion, -1]]) {
      h.want = 'stand';
      h.position.set(this.x + Math.cos(this.yaw) * 1.5 * s, 0, this.z - Math.sin(this.yaw) * 1.5 * s);
      h.position.y = G.place.ground(h.position.x, h.position.z);
      h.yaw = h.root.rotation.y = this.yaw;
    }
    G.yaw = this.yaw + Math.PI;
  }

  honk() { this.G.audio.fx('honk'); this.honked = 1.4; }
  get end() { const [x, z] = this.route.at(-1) ?? [this.x, this.z]; return Math.hypot(x - this.x, z - this.z); }
  get done() { return this.i >= this.route.length; }

  step(dt) {
    const { G } = this;
    this.honked = Math.max(0, (this.honked ?? 0) - dt);
    // point suivant du trajet
    while (this.i < this.route.length && Math.hypot(this.route[this.i][0] - this.x, this.route[this.i][1] - this.z) < (this.i === this.route.length - 1 ? 3.2 : 5.5)) this.i++;
    let go = 0;
    let turn = 0;
    if (!G.busy && !this.hold) {
      const K = G.keys;
      go = (G.act('forward') || K.has('ArrowUp') ? 1 : 0) - (G.act('back') || K.has('ArrowDown') ? 1 : 0);
      turn = (G.act('left') || K.has('ArrowLeft') ? 1 : 0) - (G.act('right') || K.has('ArrowRight') ? 1 : 0);
      if (go || turn) this.touched = true;
      if (this.auto && !this.done) {
        const [x, z] = this.route[this.i];
        const d = wrap(Math.atan2(x - this.x, z - this.z) - this.yaw);
        turn = turn || Math.max(-1, Math.min(1, d * 2.6));
        go = Math.abs(d) > 0.7 && this.v > 4 ? 0 : 1;
      }
    }
    const top = this.max * (this.slow ?? 1);
    const want = go > 0 ? top : go < 0 ? -2.4 : 0;
    this.v += (want - this.v) * Math.min(1, dt * (go > 0 ? 0.85 : go < 0 && this.v > 0 ? 3.2 : G.busy || this.hold ? 4 : 1.1));
    const free = this.v > 0 ? this.ahead(this) : 99;
    this.free = free;
    if (free < 7) this.v = Math.min(this.v, Math.max(0, (free - 1.2) * 1.5));
    if (Math.abs(this.v) < 0.03 && !go) this.v = 0;
    this.steer += (turn - this.steer) * Math.min(1, dt * 6);
    this.yaw += this.steer * dt * 1.55 * Math.sign(this.v) * Math.min(1, Math.abs(this.v) / 3.2) * (1 - 0.28 * Math.min(1, this.v / 9));
    this.x += Math.sin(this.yaw) * this.v * dt;
    this.z += Math.cos(this.yaw) * this.v * dt;
    this.dist += Math.abs(this.v) * dt;
    if (this.keep(this)) { // le trottoir ramène doucement dans l'axe
      if (this.v > 3.5) this.v = Math.max(3.5, this.v - dt * 9);
      if (!this.done) { const [x, z] = this.route[this.i]; this.yaw += wrap(Math.atan2(x - this.x, z - this.z) - this.yaw) * Math.min(1, dt * 2.2); }
    }
    this.pose(dt);
    G.audio.motor(0.25 + Math.abs(this.v) / 9);
    // la caméra suit, sauf si l'on regarde ailleurs
    this.look = Math.max(0, (this.look ?? 0) - dt);
    if (!this.look) {
      G.yaw += wrap(this.yaw + Math.PI - G.yaw) * Math.min(1, dt * 2.8);
      G.pitch += (-0.1 - G.pitch) * Math.min(1, dt * 2);
    }
  }

  pose() {
    const { mesh, G } = this;
    const t = G.t;
    const lean = -this.steer * Math.min(1, Math.abs(this.v) / 8) * 0.07;
    const hum = Math.sin(t * 31) * 0.004 + Math.sin(t * 7.3) * 0.012 * Math.min(1, Math.abs(this.v) / 6);
    mesh.position.set(this.x, hum, this.z);
    mesh.rotation.set(0, this.yaw, -lean);
    if (!this.on) return;
    for (const [h, f] of [[G.nell, 0.2], [this.pillion, -0.66]]) {
      h.position.set(this.x + Math.sin(this.yaw) * f, 0.2 + hum, this.z + Math.cos(this.yaw) * f);
      h.yaw = h.root.rotation.y = this.yaw;
      h.speed = 0;
    }
  }
}

/** Arrondit un trajet anguleux, décalé à droite de l'axe. */
export function lane(points, side = 2.1, step = 5) {
  const out = [];
  const v = points.map(([x, z]) => new THREE.Vector2(x, z));
  for (let i = 0; i < v.length - 1; i++) {
    const d = v[i + 1].clone().sub(v[i]);
    const L = d.length();
    d.divideScalar(L);
    const o = new THREE.Vector2(-d.y, d.x).multiplyScalar(side); // droite du sens de marche
    const a = i ? 6 : 0;
    const b = i < v.length - 2 ? L - 6 : L;
    for (let s = a; s <= b; s += step) out.push([v[i].x + d.x * s + o.x, v[i].y + d.y * s + o.y]);
    if (b === L) out.push([v[i + 1].x + o.x, v[i + 1].y + o.y]);
  }
  return out;
}
