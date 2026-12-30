/** Bruit produit par Nell, de 0 (immobile) à 1 (course). */
export function noiseOf({ speed, crouch, turning = 0 }) {
  const steps = speed > 4 ? 1 : speed > 0.2 ? 0.55 : 0;
  return Math.min(1, steps * (crouch ? 0.45 : 1) + Math.min(0.1, turning * 0.05));
}

/**
 * Une prise de son. On écoute en continu ; seul compte le moment où le son existe
 * dans la nature. Rien ne permet de le provoquer.
 */
export class Take {
  constructor({ near, far, wide = false }) {
    this.near = near;
    this.far = far;
    this.need = wide ? 0.4 : 0.6;
    this.reset();
  }

  reset() {
    this.heard = 0;
    this.clean = 0;
  }

  /** Qualité d'écoute à cette distance. */
  reach(dist) {
    if (dist <= this.near) return 1;
    return Math.max(0, 1 - (dist - this.near) / (this.far - this.near));
  }

  /** Renvoie null, ou { ok, quality, why } quand le son vient de se terminer. */
  feed(dt, { sounding, dist, noise, tuned = 1 }) {
    if (sounding) {
      this.heard += dt;
      this.clean += dt * this.reach(dist) * Math.max(0, 1 - noise * 1.6) * tuned;
      this.far_ = this.reach(dist) < 0.5;
      this.off = tuned < 0.6;
      return null;
    }
    if (!this.heard) return null;
    const quality = this.clean / this.heard;
    const result = { ok: quality >= this.need, quality, why: this.off ? 'filtre' : this.far_ ? 'loin' : 'bruit' };
    this.reset();
    return result;
  }
}

/** Netteté du motif selon l'écart entre le filtre et la bonne fréquence (0 à 1 chacun). */
export const tuning = (at, target) => Math.max(0, 1 - (Math.abs(at - target) / 0.16) ** 2);

export const describe = (q) => (q > 0.92 ? 'limpide' : q > 0.75 ? 'claire' : 'un peu voilée');
