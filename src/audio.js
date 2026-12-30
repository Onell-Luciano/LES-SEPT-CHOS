// Tout le son du jeu est synthétisé : ambiances, faune, valiha, sept échos.
const BUS = ['music', 'ambience', 'dialogue', 'effects', 'nature'];
const rand = (a, b) => a + Math.random() * (b - a);
const SCALE = [146.83, 164.81, 185, 220, 246.94, 293.66, 329.63, 369.99, 440, 493.88, 587.33, 659.26]; // ré majeur pentatonique, aigu et clair

export class Sound {
  constructor(opt) {
    this.opt = opt;
    this.beds = [];
    this.timers = [];
    this.muffle = 1;
    this.cache = new Map();
  }

  start() {
    if (this.ctx) { this.ctx.resume(); return; }
    const c = this.ctx = new (window.AudioContext || window.webkitAudioContext)();
    const lim = c.createDynamicsCompressor();
    lim.threshold.value = -10;
    lim.ratio.value = 8;
    this.out = c.createGain();
    this.out.connect(lim).connect(c.destination);
    this.wet = c.createConvolver();
    const len = c.sampleRate * 2.6;
    const ir = c.createBuffer(2, len, c.sampleRate);
    for (let ch = 0; ch < 2; ch++) {
      const d = ir.getChannelData(ch);
      for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len) ** 2.6;
    }
    this.wet.buffer = ir;
    const wg = c.createGain();
    wg.gain.value = 0.32;
    this.wet.connect(wg).connect(this.out);
    this.bus = Object.fromEntries(BUS.map((b) => { const g = c.createGain(); g.connect(this.out); return [b, g]; }));
    // la ville peut être étouffée (événement des sept secondes)
    this.veil = c.createBiquadFilter();
    this.veil.type = 'lowpass';
    this.veil.frequency.value = 18000;
    this.veil.connect(this.bus.ambience);
    this.noise = c.createBuffer(1, c.sampleRate * 4, c.sampleRate);
    const n = this.noise.getChannelData(0);
    let b = 0;
    for (let i = 0; i < n.length; i++) { const w = Math.random() * 2 - 1; b = b * 0.97 + w * 0.03; n[i] = w * 0.5 + b * 2; }
    this.volumes();
    if (this.pending) { const p = this.pending; this.pending = null; this.ambience(p); }
  }

  volumes() {
    if (!this.ctx) return;
    const o = this.opt;
    const t = this.ctx.currentTime;
    this.out.gain.setTargetAtTime(this.paused ? o.vMaster * 0.25 : o.vMaster, t, 0.1);
    for (const b of BUS) this.bus[b].gain.setTargetAtTime(o[`v${b[0].toUpperCase()}${b.slice(1)}`], t, 0.1);
  }

  duck(v, time = 1.2) { if (this.ctx) this.veil.frequency.setTargetAtTime(v ? 260 : 18000, this.ctx.currentTime, time / 3); this.quiet = v; }

  /** Sortie spatialisée. */
  at(pos, bus = 'nature', { ref = 4, roll = 1, wet = 0.5 } = {}) {
    const c = this.ctx;
    const p = c.createPanner();
    p.panningModel = 'equalpower';
    p.refDistance = ref;
    p.rolloffFactor = roll;
    if (pos) { p.positionX.value = pos.x; p.positionY.value = pos.y; p.positionZ.value = pos.z; } else p.rolloffFactor = 0;
    p.connect(this.bus[bus]);
    if (wet) { const g = c.createGain(); g.gain.value = wet; p.connect(g); g.connect(this.wet); }
    return p;
  }

  listen(cam, dir) {
    if (!this.ctx) return;
    const l = this.ctx.listener;
    if (l.positionX) {
      l.positionX.value = cam.x; l.positionY.value = cam.y; l.positionZ.value = cam.z;
      l.forwardX.value = dir.x; l.forwardY.value = dir.y; l.forwardZ.value = dir.z;
    } else { l.setPosition(cam.x, cam.y, cam.z); l.setOrientation(dir.x, dir.y, dir.z, 0, 1, 0); }
  }

  env(out, t, a, peak, d, sustain = 0) {
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(peak, t + a);
    if (sustain) g.gain.setValueAtTime(peak, t + a + sustain);
    g.gain.exponentialRampToValueAtTime(0.0001, t + a + sustain + d);
    g.connect(out);
    return g;
  }

  tone(out, { f = 440, f2, type = 'sine', t = 0, a = 0.01, d = 0.3, s = 0, g = 0.2, vib = 0, vf = 6 }) {
    const c = this.ctx;
    const at = c.currentTime + t;
    const o = c.createOscillator();
    o.type = type;
    o.frequency.setValueAtTime(f, at);
    if (f2) o.frequency.exponentialRampToValueAtTime(f2, at + a + s + d * 0.8);
    if (vib) {
      const l = c.createOscillator();
      const lg = c.createGain();
      l.frequency.value = vf;
      lg.gain.value = vib;
      l.connect(lg).connect(o.frequency);
      l.start(at);
      l.stop(at + a + s + d + 0.05);
    }
    o.connect(this.env(out, at, a, g, d, s));
    o.start(at);
    o.stop(at + a + s + d + 0.05);
  }

  hiss(out, { f = 1000, q = 1, type = 'bandpass', t = 0, a = 0.01, d = 0.2, s = 0, g = 0.2, f2 }) {
    const c = this.ctx;
    const at = c.currentTime + t;
    const n = c.createBufferSource();
    n.buffer = this.noise;
    n.loop = true;
    const fl = c.createBiquadFilter();
    fl.type = type;
    fl.Q.value = q;
    fl.frequency.setValueAtTime(f, at);
    if (f2) fl.frequency.exponentialRampToValueAtTime(f2, at + a + s + d);
    n.connect(fl).connect(this.env(out, at, a, g, d, s));
    n.start(at, Math.random() * 3);
    n.stop(at + a + s + d + 0.05);
  }

  /** Corde pincée (Karplus-Strong), esprit valiha. */
  pluck(f, t = 0, g = 0.3, bus = 'music', bright = 0.5) {
    if (!this.ctx) return;
    const c = this.ctx;
    const key = `${f.toFixed(1)}/${bright}`;
    let buf = this.cache.get(key);
    if (!buf) {
      const n = Math.round(c.sampleRate * 2.2);
      buf = c.createBuffer(1, n, c.sampleRate);
      const d = buf.getChannelData(0);
      const p = Math.round(c.sampleRate / f);
      for (let i = 0; i < p; i++) d[i] = Math.random() * 2 - 1;
      for (let i = 1; i < p; i++) d[i] = d[i] * bright + d[i - 1] * (1 - bright);
      for (let i = p; i < n; i++) d[i] = (d[i - p] + d[i - p + 1]) * 0.4985;
      this.cache.set(key, buf);
    }
    const s = c.createBufferSource();
    s.buffer = buf;
    const v = c.createGain();
    v.gain.value = g;
    const pan = c.createStereoPanner();
    pan.pan.value = rand(-0.35, 0.35);
    s.connect(v).connect(pan).connect(this.bus[bus]);
    const w = c.createGain();
    w.gain.value = 0.6;
    pan.connect(w).connect(this.wet);
    s.start(c.currentTime + t);
  }

  // ------------------------------------------------------------ musique : des phrases, puis du silence
  phrase(mood = 'calm') {
    const M = { calm: [0.34, 9], bright: [0.24, 14], grave: [0.62, 7], wonder: [0.42, 12] }[mood];
    let i = mood === 'grave' ? 2 : Math.floor(rand(4, 8));
    let t = 0.1;
    for (let n = 0; n < M[1]; n++) {
      this.pluck(SCALE[i], t, rand(0.13, 0.24), 'music', mood === 'grave' ? 0.3 : 0.55);
      if (n % 4 === 0) this.pluck(SCALE[Math.max(0, i - 5)] / 2, t, 0.16, 'music', 0.3);
      i = Math.min(SCALE.length - 1, Math.max(0, i + [-2, -1, -1, 1, 1, 2][Math.floor(Math.random() * 6)]));
      t += M[0] * [1, 1, 0.5, 1.5][Math.floor(Math.random() * 4)];
    }
    return t;
  }

  music(mood, gap = [14, 30]) {
    this.timers = this.timers.filter((x) => x.kind !== 'music');
    if (mood) this.every('music', gap, () => this.phrase(mood), 1.5);
  }

  every(kind, gap, run, first) { this.timers.push({ kind, gap, run, t: first ?? rand(0, gap[1]) }); }

  // ------------------------------------------------------------ ambiances
  bed({ f, q = 0.6, type = 'bandpass', g, lfo = 0, rate = 0.1, bus }) {
    const c = this.ctx;
    const s = c.createBufferSource();
    s.buffer = this.noise;
    s.loop = true;
    const fl = c.createBiquadFilter();
    fl.type = type;
    fl.frequency.value = f;
    fl.Q.value = q;
    const v = c.createGain();
    v.gain.value = 0;
    v.gain.setTargetAtTime(g, c.currentTime, 1.2);
    if (lfo) {
      const l = c.createOscillator();
      const lg = c.createGain();
      l.frequency.value = rate;
      lg.gain.value = g * lfo;
      l.connect(lg).connect(v.gain);
      l.start();
      v.stopLfo = () => l.stop(c.currentTime + 2);
    }
    s.connect(fl).connect(v).connect(bus ?? this.veil);
    s.start();
    this.beds.push({ s, v });
    return v;
  }

  ambience(name) {
    this.name = name;
    if (!this.ctx) { this.pending = name; return; }
    const now = this.ctx.currentTime;
    for (const { s, v } of this.beds) { v.gain.cancelScheduledValues(now); v.gain.setTargetAtTime(0, now, 0.5); s.stop(now + 2.5); v.stopLfo?.(); }
    this.beds = [];
    this.timers = [];
    this.deep = null;
    this.snap = 0;
    this.duck(false, 0.1);
    const amb = () => this.veil;
    const nat = () => this.bus.nature;
    const chirp = (g = 0.05) => {
      const p = this.at(null, 'nature', { wet: 0.7 });
      const f = rand(2100, 4200);
      const n = Math.floor(rand(2, 6));
      for (let i = 0; i < n; i++) this.tone(p, { f, f2: f * rand(0.75, 1.3), t: i * rand(0.09, 0.2), a: 0.01, d: 0.09, g });
    };
    if (name === 'home' || name === 'street' || name === 'dusk') {
      const k = name === 'home' ? 0.35 : name === 'dusk' ? 0.7 : 1;
      this.bed({ f: 190, type: 'lowpass', g: 0.2 * k, lfo: 0.35, rate: 0.07 });
      this.bed({ f: 900, q: 0.4, g: 0.035 * k, lfo: 0.5, rate: 0.05 });
      this.every('horn', [6, 17], () => { const f = rand(330, 470); for (let i = 0; i < (Math.random() < 0.5 ? 2 : 1); i++) for (const m of [1, 1.26]) this.tone(amb(), { f: f * m, type: 'square', t: i * 0.22, a: 0.02, d: 0.05, s: 0.1, g: 0.007 * k }); });
      this.every('moto', [9, 24], () => this.tone(amb(), { f: 74, f2: 118, type: 'sawtooth', a: 1.2, s: 0.6, d: 2, g: 0.035 * k }));
      this.every('bird', [4, 10], () => chirp(0.028 * k + 0.008));
      this.every('voices', [3, 8], () => { let t = 0; for (let i = 0; i < rand(3, 9); i++) { const f = rand(130, 260); this.tone(amb(), { f, f2: f * rand(0.8, 1.2), type: 'triangle', t, a: 0.03, d: 0.13, g: 0.018 * k }); t += rand(0.12, 0.25); } });
      this.every('dog', [18, 45], () => { for (let i = 0; i < 2; i++) this.tone(amb(), { f: 420, f2: 210, type: 'sawtooth', t: i * 0.3, a: 0.01, d: 0.12, g: 0.018 * k }); });
      if (name !== 'dusk') this.every('rooster', [22, 60], () => [620, 760, 980, 700].forEach((f, i) => this.tone(amb(), { f, f2: f * 0.92, type: 'sawtooth', t: i * 0.2, a: 0.03, s: i === 2 ? 0.3 : 0, d: 0.18, g: 0.009 * k })), 5);
      if (name === 'dusk') this.bed({ f: 4300, q: 9, g: 0.012, lfo: 0.8, rate: 3, bus: nat() });
    }
    if (name === 'coast' || name === 'port') {
      const port = name === 'port';
      this.bed({ f: 420, q: 0.3, g: port ? 0.1 : 0.05, lfo: 0.75, rate: 0.13, bus: nat() }); // ressac
      this.bed({ f: 1900, q: 0.4, g: port ? 0.03 : 0.018, lfo: 0.9, rate: 0.13, bus: nat() });
      this.bed({ f: port ? 70 : 170, type: 'lowpass', g: port ? 0.34 : 0.16, lfo: 0.3, rate: 0.09 });
      if (port) {
        this.every('clank', [2, 7], () => { const f = rand(500, 1300); for (const m of [1, 2.32, 3.7]) this.tone(amb(), { f: f * m, a: 0.002, d: 0.5 / m, g: 0.022 / m }); });
        this.every('winch', [8, 18], () => this.tone(amb(), { f: 160, f2: 230, type: 'sawtooth', a: 0.6, s: 1.6, d: 0.8, g: 0.012, vib: 9, vf: 17 }));
        this.every('ship', [26, 60], () => { for (const m of [1, 1.5, 2.02]) this.tone(this.at(null, 'ambience', { wet: 1 }), { f: 87 * m, type: 'sawtooth', a: 0.3, s: 1.5, d: 1.2, g: 0.022 / m }); }, 12);
      } else {
        this.every('bajaj', [5, 13], () => this.tone(amb(), { f: 52, f2: 96, type: 'square', a: 1, s: 0.9, d: 1.6, g: 0.016, vib: 8, vf: 27 }));
        this.every('horn', [7, 18], () => { for (let i = 0; i < 2; i++) this.tone(amb(), { f: rand(480, 620), type: 'square', t: i * 0.18, a: 0.01, d: 0.05, s: 0.06, g: 0.006 }); });
        this.every('bird', [4, 9], () => chirp(0.022));
      }
      this.every('voices', [2.5, 7], () => { let t = 0; for (let i = 0; i < rand(3, 9); i++) { const f = rand(120, 270); this.tone(amb(), { f, f2: f * rand(0.8, 1.2), type: 'triangle', t, a: 0.03, d: 0.13, g: 0.016 }); t += rand(0.12, 0.25); } });
      this.every('tern', [6, 16], () => { const p = this.at(null, 'nature', { wet: 0.6 }); for (let i = 0; i < rand(2, 5); i++) this.tone(p, { f: rand(2300, 2700), f2: 1700, type: 'sawtooth', t: i * 0.24, a: 0.02, d: 0.13, g: 0.007 }); });
    }
    if (name === 'grove') { // la vanilleraie à l'aube : oiseaux, insectes, coq très loin
      this.bed({ f: 420, q: 0.4, g: 0.03, lfo: 0.6, rate: 0.07, bus: nat() });
      this.bed({ f: 5600, q: 12, g: 0.01, lfo: 0.7, rate: 4.6, bus: nat() });
      this.every('bird', [1.2, 3.6], () => chirp(rand(0.015, 0.045)));
      this.every('coo', [7, 16], () => { const p = this.at(null, 'nature', { wet: 0.9 }); for (let i = 0; i < 3; i++) this.tone(p, { f: 410, f2: 350, t: i * 0.42, a: 0.05, s: 0.08, d: 0.16, g: 0.028 }); });
      this.every('rooster', [18, 44], () => { const p = this.at(null, 'nature', { wet: 1.2 }); [620, 760, 980, 700].forEach((f, i) => this.tone(p, { f, f2: f * 0.92, type: 'sawtooth', t: i * 0.2, a: 0.03, s: i === 2 ? 0.3 : 0, d: 0.18, g: 0.006 })); }, 6);
      this.every('dew', [2, 6], () => this.tone(this.at(null, 'nature', { wet: 0.8 }), { f: rand(1200, 1900), f2: 2600, a: 0.002, d: 0.06, g: 0.02 }));
    }
    if (name === 'yard' || name === 'lamps') { // la cour, le jour ou à la lampe
      const day = name === 'yard';
      this.bed({ f: 300, q: 0.4, g: 0.03, lfo: 0.5, rate: 0.08, bus: nat() });
      if (day) {
        this.every('bird', [2.5, 7], () => chirp(rand(0.012, 0.03)));
        this.every('hen', [3, 9], () => { const p = this.at(null, 'nature', { wet: 0.2 }); for (let i = 0; i < rand(2, 6); i++) this.tone(p, { f: rand(420, 560), f2: 330, type: 'sawtooth', t: i * rand(0.16, 0.26), a: 0.01, d: 0.06, g: 0.008 }); });
        this.every('axe', [9, 22], () => { for (let i = 0; i < 3; i++) { this.tone(amb(), { f: 210, f2: 120, t: i * 0.8, a: 0.002, d: 0.08, g: 0.03 }); this.hiss(amb(), { f: 1400, t: i * 0.8, d: 0.04, g: 0.02 }); } });
      } else {
        this.bed({ f: 4300, q: 10, g: 0.016, lfo: 0.85, rate: 3.1, bus: nat() });
        this.bed({ f: 5100, q: 13, g: 0.01, lfo: 0.9, rate: 1.7, bus: nat() });
        this.every('frog', [4, 10], () => { const p = this.at(null, 'nature'); const f = rand(820, 1200); for (let i = 0; i < 4; i++) this.tone(p, { f, t: i * 0.17, a: 0.004, d: 0.05, g: 0.016 }); });
      }
      this.every('voices', [3, 8], () => { let t = 0; for (let i = 0; i < rand(3, 8); i++) { const f = rand(150, 290); this.tone(amb(), { f, f2: f * rand(0.8, 1.2), type: 'triangle', t, a: 0.03, d: 0.13, g: 0.013 }); t += rand(0.12, 0.25); } });
    }
    if (['mangrove', 'mud', 'tidenight', 'tree'].includes(name)) { // l'eau entre les racines, à toute heure
      const n = name === 'tidenight';
      const flat = name === 'mud';
      this.bed({ f: flat ? 520 : 340, q: 0.4, g: flat ? 0.05 : 0.03, lfo: 0.6, rate: 0.09, bus: nat() });
      this.every('lap', [1.4, 4], () => { const p = this.at(null, 'nature', { wet: 0.5 }); for (let i = 0; i < rand(1, 4); i++) this.tone(p, { f: rand(260, 480), f2: rand(520, 900), t: i * rand(0.1, 0.24), a: 0.006, d: 0.09, g: flat ? 0.012 : 0.024 }); });
      if (n) {
        this.bed({ f: 4400, q: 11, g: 0.013, lfo: 0.85, rate: 2.7, bus: nat() });
        this.bed({ f: 5300, q: 14, g: 0.008, lfo: 0.9, rate: 1.3, bus: nat() });
        this.every('owl', [12, 26], () => { const p = this.at(null, 'nature', { wet: 1.2 }); for (let i = 0; i < 2; i++) this.tone(p, { f: 330, f2: 300, t: i * 0.7, a: 0.08, s: 0.14, d: 0.24, g: 0.022 }); });
      } else {
        this.every('bird', name === 'mangrove' ? [2, 6] : [5, 12], () => chirp(rand(0.01, 0.03)));
        this.every('egret', [9, 22], () => { const p = this.at(null, 'nature', { wet: 0.8 }); for (let i = 0; i < 2; i++) this.tone(p, { f: rand(300, 380), f2: 210, type: 'sawtooth', t: i * 0.34, a: 0.02, d: 0.16, g: 0.008 }); });
      }
      if (flat) { this.every('pop', [0.3, 1.1], () => this.tone(this.at(null, 'nature', { wet: 0.2 }), { f: rand(500, 1500), f2: rand(900, 2600), a: 0.002, d: 0.03, g: rand(0.008, 0.024) })); this.every('eagle', [16, 34], () => { const p = this.at(null, 'nature', { wet: 1.3 }); for (let i = 0; i < 5; i++) this.tone(p, { f: 1500 - i * 90, f2: 1150 - i * 60, t: i * 0.21, a: 0.02, d: 0.13, g: 0.018 }); }, 8); }
      if (name === 'tree') this.every('voices', [3, 8], () => { let t = 0; for (let i = 0; i < rand(3, 8); i++) { const f = rand(140, 290); this.tone(amb(), { f, f2: f * rand(0.8, 1.2), type: 'triangle', t, a: 0.03, d: 0.13, g: 0.013 }); t += rand(0.12, 0.25); } });
    }
    if (['menabe', 'ember', 'veillee', 'rains'].includes(name)) { // l'ouest sec : du vent, des insectes, une tourterelle
      const eve = name === 'ember' || name === 'veillee';
      this.bed({ f: 480, q: 0.3, g: name === 'rains' ? 0.03 : 0.05, lfo: 0.7, rate: 0.08, bus: nat() });
      this.bed({ f: name === 'veillee' ? 4100 : 6300, q: 13, g: eve ? 0.014 : 0.009, lfo: 0.8, rate: eve ? 2.4 : 5.1, bus: nat() });
      if (name !== 'veillee') this.every('dove', [6, 15], () => { const p = this.at(null, 'nature', { wet: 0.9 }); for (let i = 0; i < 4; i++) this.tone(p, { f: 470, f2: 420, t: i * 0.3, a: 0.04, s: 0.06, d: 0.13, g: 0.022 }); });
      if (!eve) { this.every('bird', name === 'rains' ? [1.2, 4] : [4, 10], () => chirp(rand(0.01, 0.03))); this.every('far', [10, 26], () => this.bell(null, 0.05)); }
      if (name === 'rains') this.every('frog', [1.5, 4], () => { const p = this.at(null, 'nature'); const f = rand(520, 1000); for (let i = 0; i < 6; i++) this.tone(p, { f, t: i * 0.12, a: 0.004, d: 0.05, g: 0.018 }); });
      if (name === 'veillee') { this.every('spark', [0.15, 0.7], () => this.hiss(this.bus.effects, { f: rand(1600, 4200), q: 1.4, a: 0.001, d: rand(0.01, 0.04), g: rand(0.02, 0.09) })); this.bed({ f: 260, q: 0.5, g: 0.05, lfo: 0.4, rate: 0.6, bus: this.bus.effects }); this.every('owl', [14, 30], () => { const p = this.at(null, 'nature', { wet: 1.2 }); for (let i = 0; i < 2; i++) this.tone(p, { f: 350, f2: 310, t: i * 0.6, a: 0.07, s: 0.12, d: 0.22, g: 0.02 }); }); }
    }
    if (['camp', 'canyon', 'heights', 'cavern'].includes(name)) { // la pierre : du vent qui cherche son chemin, et des gouttes
      const cave = name === 'cavern';
      const high = name === 'heights';
      this.bed({ f: cave ? 110 : high ? 620 : 240, q: high ? 0.3 : 0.9, type: cave ? 'lowpass' : 'bandpass', g: cave ? 0.16 : high ? 0.09 : 0.05, lfo: 0.7, rate: 0.07, bus: nat() });
      if (high) this.windBed = this.bed({ f: 900, q: 0.4, g: 0.001, bus: nat() });
      if (name === 'canyon' || cave) this.every('drip', cave ? [1.2, 4] : [3, 9], () => { const p = this.at(null, 'nature', { wet: 1.6 }); const f = rand(900, 1500); this.tone(p, { f, f2: f * 1.7, a: 0.002, d: 0.08, g: cave ? 0.05 : 0.03 }); });
      if (!cave) { this.every('bird', name === 'camp' ? [2, 6] : [5, 13], () => chirp(rand(0.01, 0.03))); this.every('vasa', [12, 28], () => { const p = this.at(null, 'nature', { wet: 1.3 }); for (let i = 0; i < 3; i++) this.tone(p, { f: 1150, f2: 760, type: 'triangle', t: i * 0.34, a: 0.03, d: 0.2, g: 0.02 }); }); }
      if (cave) this.every('bats', [2, 6], () => { const p = this.at(null, 'nature', { wet: 1.2 }); for (let i = 0; i < rand(3, 9); i++) this.hiss(p, { f: rand(4200, 6800), q: 6, t: i * rand(0.05, 0.11), a: 0.001, d: 0.012, g: 0.05 }); });
      if (name === 'camp') { this.every('voices', [3, 8], () => { let t = 0; for (let i = 0; i < rand(3, 8); i++) { const f = rand(140, 290); this.tone(amb(), { f, f2: f * rand(0.8, 1.2), type: 'triangle', t, a: 0.03, d: 0.13, g: 0.012 }); t += rand(0.12, 0.25); } }); this.bed({ f: 6100, q: 12, g: 0.008, lfo: 0.8, rate: 4.4, bus: nat() }); }
    }
    if (['lagoon', 'boat', 'deck', 'nightsea', 'dawnsea'].includes(name)) { // Nosy Be : de l'eau contre du bois, à toute heure
      const n = name === 'nightsea' || name === 'deck';
      this.bed({ f: name === 'lagoon' ? 520 : 360, q: 0.35, g: name === 'dawnsea' ? 0.05 : 0.055, lfo: 0.75, rate: 0.12, bus: nat() });
      this.bed({ f: 1700, q: 0.4, g: name === 'lagoon' ? 0.02 : 0.009, lfo: 0.9, rate: 0.12, bus: nat() });
      this.windBed = this.bed({ f: 640, q: 0.35, g: 0.004, bus: nat() });
      this.every('lap', name === 'lagoon' ? [2.5, 6] : [1, 3], () => { const p = this.at(null, 'nature', { wet: 0.4 }); for (let i = 0; i < rand(1, 4); i++) this.tone(p, { f: rand(200, 420), f2: rand(420, 800), t: i * rand(0.1, 0.24), a: 0.006, d: 0.1, g: 0.026 }); });
      if (!n) this.every('tern', [6, 16], () => { const p = this.at(null, 'nature', { wet: 0.6 }); for (let i = 0; i < rand(2, 5); i++) this.tone(p, { f: rand(2300, 2700), f2: 1700, type: 'sawtooth', t: i * 0.24, a: 0.02, d: 0.13, g: 0.006 }); });
      if (name !== 'lagoon') this.every('creak', [4, 11], () => this.fx('creak'));
      if (name === 'deck') this.every('halyard', [2.5, 7], () => { const p = this.at(null, 'nature', { wet: 0.7 }); for (let i = 0; i < 2; i++) this.tone(p, { f: rand(1500, 1750), t: i * 0.17, a: 0.001, d: 0.12, g: 0.012 }); });
      if (name === 'lagoon') this.every('voices', [3, 8], () => { let t = 0; for (let i = 0; i < rand(3, 9); i++) { const f = rand(130, 290); this.tone(amb(), { f, f2: f * rand(0.8, 1.2), type: 'triangle', t, a: 0.03, d: 0.13, g: 0.014 }); t += rand(0.12, 0.25); } });
    }
    if (name === 'road') {
      this.bed({ f: 95, type: 'lowpass', g: 0.6, lfo: 0.2, rate: 0.4 });
      this.bed({ f: 520, q: 0.4, g: 0.07, lfo: 0.4, rate: 0.13 });
      this.every('rattle', [1.5, 5], () => { for (let i = 0; i < 4; i++) this.hiss(amb(), { f: 2300, q: 3, t: i * 0.06, d: 0.04, g: 0.03 }); });
    }
    if (name === 'forest') {
      this.bed({ f: 380, q: 0.4, g: 0.045, lfo: 0.6, rate: 0.06, bus: nat() });
      this.bed({ f: 5200, q: 11, g: 0.018, lfo: 0.7, rate: 5.3, bus: nat() });
      this.bed({ f: 6900, q: 14, g: 0.011, lfo: 0.9, rate: 0.21, bus: nat() });
      this.windBed = this.bed({ f: 700, q: 0.3, g: 0.001, bus: nat() });
      this.every('bird', [1.6, 5], () => chirp(rand(0.012, 0.045)));
      this.every('frog', [5, 12], () => { const p = this.at(null, 'nature'); const f = rand(900, 1300); for (let i = 0; i < 5; i++) this.tone(p, { f, t: i * 0.16, a: 0.004, d: 0.05, g: 0.022 }); });
      this.every('call', [11, 26], () => { const p = this.at(null, 'nature', { wet: 1 }); this.tone(p, { f: 1500, f2: 900, a: 0.05, s: 0.12, d: 0.35, g: 0.03 }); this.tone(p, { f: 1500, f2: 900, t: 0.6, a: 0.05, s: 0.12, d: 0.35, g: 0.022 }); });
    }
  }

  /** Un claquement de langue. */
  tongue(k = 1) { if (!this.ctx) return; const e = this.bus.effects; this.tone(e, { f: 1750, f2: 620, a: 0.001, d: 0.045, g: 0.34 * k }); this.hiss(e, { f: 2600, q: 0.8, a: 0.001, d: 0.016, g: 0.3 * k }); }

  /** Ce que la pierre en renvoie, après `t` secondes : plus c'est loin, plus c'est sourd. */
  rebound(pos, t, g = 1) {
    if (!this.ctx) return;
    const p = this.at(pos, 'nature', { ref: 7, roll: 0.5, wet: 0.5 + t });
    const m = 1 / (1 + t * 0.35);
    this.tone(p, { f: 1600 * m, f2: 560 * m, t, a: 0.002, d: 0.06 + t * 0.05, g: 0.3 * g });
    this.hiss(p, { f: 2100 * m, q: 0.7, t, a: 0.002, d: 0.03 + t * 0.04, g: 0.2 * g });
  }

  /** Les quatre draperies de pierre : de la calcite qui sonne comme un verre très lourd. */
  chime(i, pos = null, g = 0.3) {
    if (!this.ctx) return;
    const f = [293.66, 369.99, 440, 587.33][i];
    const p = this.at(pos, 'nature', { ref: 9, roll: 0.5, wet: 1.2 });
    for (const [m, k, d] of [[1, 1, 2.4], [2.76, 0.32, 1.1], [5.4, 0.12, 0.5]]) this.tone(p, { f: f * m, a: 0.004, d, g: g * k });
    this.hiss(p, { f: 2400, q: 1, a: 0.001, d: 0.02, g: g * 0.5 });
  }
  stoneTape() { [0, 2, 1, 3].forEach((i, n) => setTimeout(() => this.chime(i, null, 0.22), n * 620)); }

  /** Vony siffle. `part` : 'whole', 'half' (la fin manque), 'end' (elle la refait, plus bas). Renvoie la durée. */
  whistle(pos, part = 'whole', g = 0.2) {
    const N = [[784, 0.3], [880, 0.22], [988, 0.5], [880, 0.2], [784, 0.2], [659, 0.55], [0, 0.18], [740, 0.24], [784, 0.24], [988, 0.42], [1175, 0.62], [988, 0.24], [880, 0.3], [784, 0.95]];
    const list = part === 'half' ? N.slice(0, 7) : part === 'end' ? N.slice(7) : N;
    const k = part === 'end' ? 0.84 : 1;
    const slow = part === 'end' ? 1.25 : 1;
    let t = 0;
    const p = this.ctx && this.at(pos, 'nature', { ref: 8, roll: 0.5, wet: 0.9 });
    for (const [f, len] of list) {
      if (f && p) { this.tone(p, { f: f * k * 0.96, f2: f * k, t, a: 0.04, s: len * slow * 0.6, d: len * slow * 0.5, g, vib: 9 * k, vf: 5.6 }); this.hiss(p, { f: f * 2, q: 8, t, a: 0.03, s: len * 0.5, d: 0.1, g: g * 0.18 }); }
      t += len * slow;
    }
    return t;
  }

  /** Un cœur de sept mois : rapide, tout proche. `n` battements. */
  heart(n = 6, g = 0.5) { if (!this.ctx) return; const e = this.bus.nature; for (let i = 0; i < n; i++) for (const [o, k] of [[0, 1], [0.15, 0.6]]) { this.tone(e, { f: 74, f2: 44, t: i * 0.43 + o, a: 0.006, d: 0.1, g: g * k }); this.hiss(e, { f: 160, type: 'lowpass', t: i * 0.43 + o, a: 0.01, d: 0.07, g: g * 0.5 * k }); } }

  /** Une clochette de zébu : deux partiels un peu faux, et ça suffit à rentrer chez soi. */
  bell(pos, g = 0.3) {
    if (!this.ctx) return;
    const p = this.at(pos, 'nature', { ref: 7, roll: 0.8, wet: 0.35 });
    for (let i = 0; i < 2; i++) for (const [m, k] of [[1, 1], [2.41, 0.5], [3.86, 0.22]]) this.tone(p, { f: 610 * m * (i ? 0.97 : 1), t: i * 0.19 + rand(0, 0.03), a: 0.002, d: 0.55 / m, g: g * k * (i ? 0.6 : 1) });
  }

  /** Le vent dans le géant creux : une seule note grave qui se cherche. `v` de 0 à 1, 0 l'éteint. */
  trunk(v) {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    if (!this.hollow) {
      if (!v) return;
      const g = this.ctx.createGain();
      g.gain.value = 0;
      g.connect(this.bus.nature); g.connect(this.wet);
      const all = [[98, 'sine', 0.5], [147.3, 'sine', 0.24], [196.8, 'triangle', 0.1], [293, 'sine', 0.05]].map(([f, type, k]) => { const o = this.ctx.createOscillator(); const q = this.ctx.createGain(); o.type = type; o.frequency.value = f; o.f0 = f; q.gain.value = k; o.connect(q).connect(g); o.start(); return o; });
      this.hollow = { g, all, air: this.bed({ f: 300, q: 1.6, g: 0.0001, bus: g }) };
    }
    const h = this.hollow;
    h.g.gain.setTargetAtTime(v * 0.55, t, 0.5);
    h.air.gain.setTargetAtTime(v * 0.9, t, 0.4);
    h.all.forEach((o, i) => o.frequency.setTargetAtTime(o.f0 * (0.97 + v * 0.05 + Math.sin(t * (0.7 + i * 0.3)) * 0.006), t, 0.3));
    if (!v) { h.all.forEach((o) => o.stop(t + 3)); this.hollow = null; }
  }

  /** La même chose, rejouée depuis le carnet. */
  giantsTape() { this.trunk(0.9); setTimeout(() => this.trunk(0.45), 2400); setTimeout(() => this.trunk(0.95), 3600); setTimeout(() => this.trunk(0), 6200); }

  gust(v) { if (this.windBed && this.ctx) this.windBed.gain.setTargetAtTime(0.004 + v * 0.16, this.ctx.currentTime, 0.4); }

  loopRain(g) {
    if (!this.ctx) return;
    this.rain ??= null;
    if (g && !this.rain) this.rain = this.bed({ f: 2600, q: 0.3, g: 0.001, bus: this.bus.nature });
    this.rain?.gain.setTargetAtTime(g * 0.2, this.ctx.currentTime, 0.8);
  }

  /** Petit moteur du bajaj ; 0 l'arrête. */
  motor(v) {
    if (!this.ctx) return;
    const c = this.ctx;
    const t = c.currentTime;
    if (!v) { if (this.eng) { this.eng.g.gain.setTargetAtTime(0, t, 0.25); this.eng.all.forEach((o) => o.stop(t + 1.2)); this.eng = null; } return; }
    if (!this.eng) {
      const g = c.createGain();
      g.gain.value = 0;
      const lp = c.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.value = 620;
      const all = [[1, 'sawtooth'], [0.5, 'square']].map(([m, type]) => { const o = c.createOscillator(); o.type = type; o.m = m; o.connect(lp); o.start(); return o; });
      const chug = c.createGain();
      const l = c.createOscillator();
      const lg = c.createGain();
      lg.gain.value = 0.45;
      chug.gain.value = 0.6;
      l.connect(lg).connect(chug.gain);
      l.start();
      lp.connect(chug).connect(g).connect(this.bus.effects);
      this.eng = { g, all: [...all, l], osc: all, l };
    }
    const e = this.eng;
    e.osc.forEach((o) => o.frequency.setTargetAtTime((46 + v * 58) * o.m, t, 0.12));
    e.l.frequency.setTargetAtTime(11 + v * 17, t, 0.12);
    e.g.gain.setTargetAtTime(this.paused ? 0 : 0.035 + v * 0.03, t, 0.15);
  }

  /** Voix chantée : dents de scie passées dans deux formants. */
  sing(out, { f, f2 = f, t, len, g = 0.1, open = 1 }) {
    const c = this.ctx;
    const at = c.currentTime + t;
    const e = this.env(out, at, 0.05, g, 0.16, Math.max(0.02, len - 0.12));
    const fs = [[540 * open, 5, 1], [1050 * open, 8, 0.55], [2500, 9, 0.16]].map(([ff, q, a]) => { const b = c.createBiquadFilter(); b.type = 'bandpass'; b.frequency.value = ff; b.Q.value = q; const v = c.createGain(); v.gain.value = a * 2.4; b.connect(v).connect(e); return b; });
    const o = c.createOscillator();
    o.type = 'sawtooth';
    o.frequency.setValueAtTime(f * 0.97, at);
    o.frequency.linearRampToValueAtTime(f, at + 0.07);
    o.frequency.linearRampToValueAtTime(f2, at + len);
    const l = c.createOscillator();
    const lg = c.createGain();
    l.frequency.value = rand(4.6, 5.6);
    lg.gain.value = f * 0.009;
    l.connect(lg).connect(o.frequency);
    fs.forEach((b) => o.connect(b));
    for (const x of [o, l]) { x.start(at); x.stop(at + len + 0.4); }
  }

  /** Une phrase de la chanson du quai : un appel, puis tous ensemble sur l'effort. */
  heave(out, i = 0, { t = 0, g = 0.16 } = {}) {
    if (!this.ctx) return;
    const [call, answer] = [[[220, 246.9, 220, 185], [146.8, 164.8, 185]], [[246.9, 293.7, 246.9, 220], [185, 164.8, 146.8]], [[293.7, 246.9, 220, 246.9], [164.8, 185, 220]], [[220, 185, 164.8, 185], [164.8, 146.8, 146.8]]][i % 4];
    call.forEach((f, n) => this.sing(out, { f, t: t + n * 0.24, len: n === 3 ? 0.32 : 0.2, g, open: n % 2 ? 0.9 : 1.15 }));
    answer.forEach((f, n) => { for (const d of [0.5, 0.996, 1.007]) this.sing(out, { f: f * d, t: t + 1.06 + n * 0.3, len: n === 2 ? 0.5 : 0.24, g: g * 0.6, open: 0.95 + n * 0.08 }); });
    this.tone(out, { f: 82, f2: 46, t: t + 1.66, a: 0.004, d: 0.22, g: g * 1.6 });
    this.hiss(out, { f: 380, t: t + 1.66, a: 0.004, d: 0.12, g: g * 0.8 });
  }

  /** La table de tri : des gousses qu'on roule, du raphia qu'on serre, un rire qui passe. */
  hands(pos, len = 9, g = 1) {
    if (!this.ctx) return;
    const p = this.at(pos, 'nature', { ref: 3.5, roll: 1, wet: 0.25 });
    for (let t = 0.1; t < len - 0.4; t += rand(0.22, 0.5)) {
      const k = Math.random();
      if (k < 0.55) this.hiss(p, { f: rand(1500, 2600), f2: rand(900, 1700), q: 0.9, t, a: 0.05, d: rand(0.1, 0.22), g: 0.1 * g });
      else if (k < 0.8) { this.tone(p, { f: rand(170, 240), f2: 120, t, a: 0.002, d: 0.07, g: 0.14 * g }); this.hiss(p, { f: 700, t, d: 0.03, g: 0.07 * g }); } else for (let i = 0; i < 4; i++) this.hiss(p, { f: 3200 + i * 260, q: 2, t: t + i * 0.035, d: 0.03, g: 0.08 * g });
    }
    for (const at of [len * 0.38, len * 0.8]) for (let i = 0; i < 4; i++) this.tone(p, { f: rand(270, 330) * (1 - i * 0.05), f2: 240, type: 'triangle', t: at + i * 0.13, a: 0.015, d: 0.08, g: 0.045 * g });
  }

  /** Un coup de pagaie : l'eau s'ouvre, puis goutte. */
  stroke() {
    if (!this.ctx) return;
    const e = this.bus.effects;
    this.hiss(e, { f: rand(480, 640), f2: rand(900, 1300), q: 0.6, a: 0.09, d: 0.34, g: 0.11 });
    for (let i = 0; i < 3; i++) this.tone(e, { f: rand(700, 1300), f2: rand(1500, 2300), t: 0.55 + i * rand(0.08, 0.16), a: 0.003, d: 0.06, g: 0.025 });
  }

  /** Les crevettes-pistolets : un crépitement qui remplit toute l'eau, puis s'arrête à l'étale. `v` de 0 à 1. */
  crackle(v) { this.snap = v; }

  /** Passer sous la surface : le monde d'en haut devient sourd, celui d'en bas s'ouvre. */
  dive(v) {
    if (!this.ctx) return;
    this.duck(v, 0.25);
    if (v && !this.deep) this.deep = this.bed({ f: 150, type: 'lowpass', g: 0.0001, lfo: 0, bus: this.bus.nature });
    this.deep?.gain.cancelScheduledValues(this.ctx.currentTime);
    this.deep?.gain.setTargetAtTime(v ? 0.3 : 0, this.ctx.currentTime, 0.2);
  }

  /** Le récif, pris dans le carnet : ça grésille, ça grogne, ça croque. */
  reefTape() {
    if (!this.ctx) return;
    const p = this.at(null, 'nature', { wet: 0.5 });
    for (let i = 0; i < 150; i++) this.hiss(p, { f: rand(2400, 6800), q: 1.7, t: rand(0, 6), a: 0.001, d: rand(0.006, 0.018), g: rand(0.06, 0.26) });
    for (let i = 0; i < 6; i++) this.tone(p, { f: rand(150, 240), f2: rand(110, 170), type: 'triangle', t: rand(0.4, 5.4), a: 0.01, d: 0.12, g: 0.1 });
    for (const t of [2, 4.4]) for (let i = 0; i < 3; i++) this.hiss(p, { f: 900, q: 1.2, t: t + i * 0.12, a: 0.002, d: 0.05, g: 0.22 });
  }

  /** Une baleine à bosse, loin. Renvoie la durée. */
  whale(g = 0.2, pos = null) {
    const S = [[0, 210, 330, 1.7], [2.1, 340, 180, 1.9], [4.3, 160, 150, 1.4], [6, 420, 640, 1.1], [7.3, 620, 260, 2.3], [10, 130, 190, 1.9]];
    if (this.ctx) {
      const p = this.at(pos, 'nature', { ref: 30, roll: 0.5, wet: 1.7 });
      for (const [t, a, b, len] of S) { this.tone(p, { f: a, f2: b, t, a: 0.35, s: len * 0.45, d: len * 0.6, g, vib: 5, vf: 3.4 }); this.tone(p, { f: a * 2, f2: b * 2.02, t: t + 0.05, a: 0.4, s: len * 0.35, d: len * 0.5, g: g * 0.22, type: 'triangle' }); }
    }
    return 12;
  }

  /** L'étale, prise dans le carnet : ça claque, ça s'éteint, et il reste l'air. */
  slack() {
    if (!this.ctx) return;
    const p = this.at(null, 'nature', { wet: 0.7 });
    for (let i = 0; i < 46; i++) { const t = rand(0, 1) ** 1.7 * 3.4; this.hiss(p, { f: rand(2600, 6200), q: 1.6, t, a: 0.001, d: 0.014, g: 0.3 * (1 - t / 3.8) }); }
    this.tone(p, { f: 196, t: 3.7, a: 0.8, s: 1.4, d: 1.8, g: 0.03 });
    this.drop(null);
  }

  /** Le module chante, quelque part. Le niveau suit le réglage du filtre. */
  startSong(pos) {
    if (!this.ctx) return;
    this.stopSong();
    const c = this.ctx;
    const g = c.createGain();
    g.gain.value = 0;
    g.connect(this.at(pos, 'nature', { ref: 7, roll: 0.9, wet: 0.35 }));
    const h = this.bed({ f: 2400, q: 0.5, g: 0.0001, bus: this.bus.nature });
    this.song = { g, h };
  }

  songLevel(clear, on) {
    if (!this.song) return;
    const t = this.ctx.currentTime;
    this.song.g.gain.setTargetAtTime(on ? clear * 1.5 : 0.04, t, 0.08);
    this.song.h.gain.setTargetAtTime(on ? 0.012 + (1 - clear) * 0.13 : 0.0001, t, 0.08);
  }

  songPhrase(i) { if (this.song) this.heave(this.song.g, i); }
  stopSong() { if (!this.song) return; const t = this.ctx.currentTime; this.song.g.gain.setTargetAtTime(0, t, 0.3); this.song.h.gain.setTargetAtTime(0, t, 0.3); this.song = null; }

  update(dt) {
    if (!this.ctx || this.paused) return;
    if (this.snap > 0.01) for (let n = Math.random() * dt * 60 * this.snap; n > 0.5; n--) this.hiss(this.snapOut ??= this.at(null, 'nature', { wet: 0.35 }), { f: rand(2400, 6400), q: 1.8, t: rand(0, 0.03), a: 0.001, d: rand(0.006, 0.018), g: rand(0.03, 0.16) * this.snap });
    for (const x of this.timers) {
      x.t -= dt;
      if (x.t > 0) continue;
      const len = this.quiet && x.kind !== 'music' ? 0 : x.run() ?? 0;
      x.t = rand(...x.gap) + len;
    }
  }

  // ------------------------------------------------------------ nature
  drop(pos) {
    if (!this.ctx) return;
    const p = this.at(pos, 'nature', { ref: 3, roll: 1.1, wet: 0.9 });
    const f = rand(820, 1080);
    this.tone(p, { f, f2: f * 1.9, a: 0.003, d: 0.12, g: 0.4 });
    this.tone(p, { f: f * 0.5, f2: f * 0.8, t: 0.05, a: 0.004, d: 0.2, g: 0.16 });
  }

  bamboo(pos, power = 1) {
    if (!this.ctx) return;
    const p = this.at(pos, 'nature', { ref: 5, roll: 1.1, wet: 0.7 });
    if (Math.random() < 0.5) this.tone(p, { f: rand(190, 330), f2: rand(160, 380), type: 'sawtooth', a: 0.12, s: 0.1, d: 0.35, g: 0.05 * power, vib: 14, vf: 23 });
    else for (const m of [1, 2.7]) this.tone(p, { f: rand(420, 780) * m, a: 0.002, d: 0.13, g: 0.2 * power / m });
  }

  /** Chant d'indri : longues notes tenues qui descendent, reprises en famille. */
  indri(pos, far = 1) {
    if (!this.ctx) return;
    const p = this.at(pos, 'nature', { ref: 22, roll: 0.9, wet: 1.1 });
    const song = [[0, 720, 760, 0.7], [0.9, 980, 900, 1.5], [2.3, 860, 640, 1.6], [3.4, 1080, 980, 1.5], [4.7, 960, 700, 1.7], [6.0, 780, 560, 1.6], [7.2, 1120, 1000, 1.5], [8.5, 940, 660, 1.8], [10.0, 700, 480, 1.7]];
    for (const [t, a, b, len] of song) {
      const j = rand(0.98, 1.02);
      this.tone(p, { f: a * j, f2: b * j, t, a: 0.16, s: len * 0.5, d: len * 0.5, g: 0.3 * far, vib: 7, vf: 5.2 });
      this.tone(p, { f: a * j * 2, f2: b * j * 2, t, a: 0.2, s: len * 0.4, d: len * 0.4, g: 0.055 * far, type: 'triangle' });
    }
  }

  // ------------------------------------------------------------ les sept échos
  echo(i) {
    if (!this.ctx) return;
    const p = this.at(null, 'nature', { wet: 1.2 });
    [
      () => { this.tone(p, { f: 960, f2: 690, a: 0.12, s: 0.3, d: 0.7, g: 0.3, vib: 7 }); },
      () => { for (let k = 0; k < 4; k++) this.tone(p, { f: rand(800, 1300), f2: 2100, t: k * 0.22, a: 0.003, d: 0.12, g: 0.3 }); },
      () => { this.hiss(p, { f: 420, f2: 1300, q: 1.4, a: 0.2, d: 0.5, g: 0.5 }); this.tone(p, { f: 210, f2: 420, t: 0.35, a: 0.02, d: 0.2, g: 0.2 }); },
      () => { this.hiss(p, { f: 1500, f2: 600, q: 4, a: 0.4, d: 0.7, g: 0.5 }); },
      () => { this.hiss(p, { f: 300, f2: 2600, q: 0.4, a: 0.5, d: 0.7, g: 0.55 }); },
      () => { for (let k = 0; k < 12; k++) this.tone(p, { f: rand(160, 420), type: 'triangle', t: rand(0, 0.8), a: 0.02, d: 0.14, g: 0.12 }); for (let k = 0; k < 3; k++) this.tone(p, { f: 2400, t: 0.2 + k * 0.2, d: 0.08, g: 0.1 }); },
      () => { this.tone(p, { f: 220, a: 0.35, s: 0.2, d: 0.8, g: 0.16 }); this.hiss(p, { f: 640, q: 6, a: 0.4, d: 0.8, g: 0.35 }); },
    ][i]?.();
  }

  // ------------------------------------------------------------ petits gestes
  fx(name) {
    if (!this.ctx) return;
    const e = this.bus.effects;
    const k = this.opt.soft ? 0.5 : 1;
    ({
      tongue: () => this.tongue(),
      sand: () => this.hiss(e, { f: rand(900, 1500), q: 0.7, a: 0.02, d: 0.1, g: 0.06 }),
      slapfoot: () => { this.hiss(e, { f: rand(500, 800), q: 0.8, a: 0.004, d: 0.09, g: 0.17 }); this.tone(e, { f: 150, f2: 80, a: 0.003, d: 0.06, g: 0.09 }); },
      plunge: () => { this.hiss(e, { f: 1500, f2: 260, q: 0.5, a: 0.01, d: 0.5, g: 0.26 }); for (let i = 0; i < 9; i++) this.tone(e, { f: rand(160, 420), f2: rand(420, 900), t: rand(0.05, 0.9), a: 0.006, d: 0.07, g: 0.05 }); },
      breathe: () => { this.hiss(e, { f: 1900, f2: 900, q: 0.6, a: 0.01, d: 0.22, g: 0.24 }); this.hiss(e, { f: 700, f2: 1500, q: 1.1, t: 0.4, a: 0.35, d: 0.3, g: 0.09 }); },
      finkick: () => this.hiss(e, { f: 210, f2: 120, type: 'lowpass', a: 0.1, d: 0.3, g: 0.13 }),
      crunch: () => { for (let i = 0; i < 4; i++) this.hiss(e, { f: rand(700, 1300), q: 1.3, t: i * 0.11, a: 0.002, d: 0.05, g: 0.17 }); },
      sail: () => { this.hiss(e, { f: 420, f2: 1100, q: 0.5, a: 0.06, d: 0.3, g: 0.2 }); this.tone(e, { f: 88, f2: 52, t: 0.12, a: 0.004, d: 0.2, g: 0.22 }); },
      haul: () => { this.hiss(e, { f: 900, f2: 1500, q: 2.2, a: 0.08, d: 0.2, g: 0.11 }); this.tone(e, { f: rand(230, 280), f2: 200, type: 'sawtooth', t: 0.1, a: 0.03, d: 0.12, g: 0.014 }); },
      button: () => { this.tone(e, { f: 170, f2: 80, a: 0.002, d: 0.14, g: 0.4 }); this.hiss(e, { f: 1800, a: 0.001, d: 0.03, g: 0.25 }); this.tone(e, { f: 96, f2: 34, type: 'sawtooth', t: 0.1, a: 0.01, s: 0.2, d: 1.5, g: 0.09 }); },
      knock2: () => { for (let i = 0; i < 2; i++) { this.tone(e, { f: 190, f2: 120, t: i * 0.36, a: 0.002, d: 0.11, g: 0.36 * k }); this.hiss(e, { f: 640, t: i * 0.36, d: 0.03, g: 0.18 * k }); } },
      spout: () => { this.hiss(e, { f: 900, f2: 380, q: 0.4, a: 0.05, s: 0.35, d: 1.3, g: 0.3 * k }); },
      slap: () => { this.hiss(e, { f: 320, f2: 1400, q: 0.4, a: 0.01, d: 1.1, g: 0.42 * k }); this.tone(e, { f: 70, f2: 38, a: 0.004, d: 0.35, g: 0.4 * k }); },
      stone: () => { this.hiss(e, { f: rand(1500, 2600), q: 1.2, a: 0.002, d: 0.035, g: 0.09 }); this.hiss(e, { f: 300, a: 0.003, d: 0.06, g: 0.08 }); },
      grate: () => { this.hiss(e, { f: rand(1700, 2600), q: 3, a: 0.002, d: 0.03, g: 0.05 }); this.tone(e, { f: rand(240, 320), a: 0.002, d: 0.09, g: 0.05 }); },
      clip: () => { this.tone(e, { f: 2900, a: 0.001, d: 0.05, g: 0.1 }); this.tone(e, { f: 4300, t: 0.05, a: 0.001, d: 0.09, g: 0.09 }); this.hiss(e, { f: 3800, q: 2, t: 0.05, d: 0.02, g: 0.12 }); },
      tok: () => { this.tone(e, { f: 118, f2: 84, a: 0.002, d: 0.07, g: 0.4 }); this.hiss(e, { f: 420, q: 0.7, a: 0.002, d: 0.05, g: 0.22 }); },
      ting: () => { for (const [m, q] of [[1, 1], [2.72, 0.4], [4.1, 0.15]]) this.tone(e, { f: rand(430, 455) * m, a: 0.002, d: 0.7 / m, g: 0.28 * q }); this.hiss(e, { f: 1300, d: 0.03, g: 0.14 }); },
      groan: () => { this.tone(e, { f: 62, f2: 44, type: 'sawtooth', a: 0.3, s: 0.5, d: 0.9, g: 0.09, vib: 6, vf: 13 }); for (let i = 0; i < 7; i++) this.hiss(e, { f: rand(1200, 3400), q: 2.4, t: rand(0, 1.3), a: 0.001, d: 0.03, g: 0.16 * k }); },
      rockfall: () => { this.hiss(e, { f: 170, f2: 60, type: 'lowpass', a: 0.03, s: 0.8, d: 2.2, g: 0.8 * k }); for (let i = 0; i < 16; i++) { this.tone(e, { f: rand(70, 150), f2: 48, t: rand(0, 1.6), a: 0.002, d: 0.16, g: 0.3 * k }); this.hiss(e, { f: rand(500, 1900), t: rand(0, 2.2), a: 0.002, d: 0.06, g: 0.2 * k }); } },
      flutter: () => { for (let i = 0; i < 30; i++) this.hiss(e, { f: rand(420, 900), q: 0.9, t: rand(0, 1.6), a: 0.008, d: 0.035, g: 0.09 }); },
      unlock: () => { this.tone(e, { f: 900, a: 0.001, d: 0.05, g: 0.12 }); this.tone(e, { f: 190, f2: 120, t: 0.28, a: 0.002, d: 0.16, g: 0.32 }); this.hiss(e, { f: 340, f2: 200, q: 4, t: 0.4, a: 0.2, s: 0.5, d: 0.5, g: 0.18 }); },
      step: () => this.hiss(e, { f: rand(240, 380), q: 0.8, a: 0.004, d: 0.08, g: 0.09 }),
      leaf: () => { this.hiss(e, { f: rand(1300, 2300), q: 0.8, a: 0.01, d: 0.12, g: 0.075 }); this.hiss(e, { f: 260, a: 0.004, d: 0.07, g: 0.06 }); },
      wood: () => this.tone(e, { f: rand(95, 125), f2: 60, a: 0.003, d: 0.09, g: 0.15 }),
      mud: () => { this.hiss(e, { f: 330, f2: 190, q: 1.6, a: 0.03, d: 0.12, g: 0.12 }); this.tone(e, { f: 150, f2: 330, t: 0.09, a: 0.01, d: 0.07, g: 0.05 }); },
      snap: () => { for (let i = 0; i < 3; i++) this.hiss(e, { f: rand(2600, 5200), q: 1.5, t: i * 0.05, a: 0.001, d: 0.02, g: 0.2 }); },
      tug: () => { this.tone(e, { f: 120, f2: 74, a: 0.004, d: 0.14, g: 0.3 }); this.hiss(e, { f: 420, d: 0.1, g: 0.16 }); },
      flock: () => { for (let i = 0; i < 26; i++) this.hiss(e, { f: rand(500, 1100), q: 0.8, t: rand(0, 1.9), a: 0.02, d: 0.07, g: 0.09 }); for (let i = 0; i < 7; i++) this.tone(e, { f: rand(330, 420), f2: 220, type: 'sawtooth', t: rand(0, 1.4), a: 0.02, d: 0.15, g: 0.016 }); },
      conch: () => { for (const m of [1, 2.01]) this.tone(e, { f: 174 * m, f2: 196 * m, type: 'sawtooth', a: 0.3, s: 0.9, d: 0.7, g: 0.035 / m, vib: 2 }); },
      splash: () => this.hiss(e, { f: 1100, f2: 2600, a: 0.02, d: 0.25, g: 0.14 }),
      tick: () => this.tone(e, { f: 1300, a: 0.002, d: 0.04, g: 0.05 }),
      ok: () => { this.pluck(440, 0, 0.18, 'effects'); this.pluck(587.33, 0.09, 0.16, 'effects'); },
      paper: () => { for (let i = 0; i < 3; i++) this.hiss(e, { f: rand(2400, 4200), q: 0.6, t: i * 0.07, a: 0.02, d: 0.09, g: 0.09 }); },
      shutter: () => { this.hiss(e, { f: 3200, q: 0.7, d: 0.03, g: 0.3 }); this.hiss(e, { f: 1800, q: 0.7, t: 0.08, d: 0.04, g: 0.22 }); },
      rec: () => { this.tone(e, { f: 660, d: 0.07, g: 0.09 }); this.tone(e, { f: 990, t: 0.08, d: 0.09, g: 0.09 }); },
      recoff: () => { this.tone(e, { f: 990, d: 0.07, g: 0.08 }); this.tone(e, { f: 660, t: 0.08, d: 0.09, g: 0.08 }); },
      good: () => [440, 587.33, 739.99, 880].forEach((f, i) => this.pluck(f, i * 0.1, 0.26, 'effects')),
      bad: () => { this.tone(e, { f: 196, f2: 174, type: 'triangle', d: 0.4, g: 0.14 }); },
      crackle: () => { for (let i = 0; i < 9; i++) this.hiss(e, { f: rand(900, 4000), q: 2, t: rand(0, 0.7), d: 0.03, g: 0.18 * k }); },
      alarm: () => { for (let i = 0; i < 3; i++) this.tone(e, { f: 880, t: i * 0.17, a: 0.01, d: 0.1, g: 0.09 * k }); },
      buzz: () => { for (let i = 0; i < 2; i++) this.tone(e, { f: 150, type: 'square', t: i * 0.4, a: 0.02, s: 0.2, d: 0.05, g: 0.05 * k }); },
      door: () => { this.hiss(e, { f: 500, f2: 260, q: 5, a: 0.1, d: 0.35, g: 0.14 }); this.tone(e, { f: 90, f2: 50, t: 0.42, d: 0.15, g: 0.35 * k }); },
      shutters: () => { this.hiss(e, { f: 700, f2: 340, q: 7, a: 0.15, d: 0.3, g: 0.13 }); this.tone(e, { f: 130, f2: 80, t: 0.4, d: 0.1, g: 0.2 }); },
      cloth: () => this.hiss(e, { f: 900, f2: 1900, q: 0.5, a: 0.08, d: 0.25, g: 0.13 }),
      cup: () => { this.tone(e, { f: 1750, d: 0.18, g: 0.07 }); this.tone(e, { f: 2630, d: 0.12, g: 0.04 }); },
      water: () => this.hiss(e, { f: 1600, f2: 900, q: 0.8, a: 0.1, s: 0.5, d: 0.5, g: 0.14 }),
      keys: () => { for (let i = 0; i < 5; i++) this.tone(e, { f: rand(3000, 5200), t: i * 0.05, d: 0.09, g: 0.035 }); },
      radio: () => { this.hiss(e, { f: 1400, q: 1, a: 0.05, s: 1, d: 0.3, g: 0.06 }); [392, 440, 493.88, 440, 392, 329.63].forEach((f, i) => this.tone(e, { f, type: 'triangle', t: 0.25 + i * 0.2, d: 0.2, g: 0.05 })); },
      leap: () => { this.hiss(e, { f: 700, f2: 2400, q: 0.6, a: 0.1, d: 0.35, g: 0.1 }); },
      honk: () => { for (let i = 0; i < 2; i++) for (const m of [1, 1.26]) this.tone(e, { f: 430 * m, type: 'square', t: i * 0.16, a: 0.01, s: 0.07, d: 0.05, g: 0.045 }); },
      bubble: () => { for (let i = 0; i < 4; i++) this.tone(e, { f: rand(190, 380), f2: rand(420, 700), t: rand(0, 0.35), a: 0.006, d: 0.07, g: 0.05 }); },
      blow: () => this.hiss(e, { f: 520, f2: 260, q: 0.6, a: 0.12, d: 0.4, g: 0.08 }),
      raffia: () => { for (let i = 0; i < 6; i++) this.hiss(e, { f: 2600 + i * 240, q: 2, t: i * 0.035, d: 0.035, g: 0.1 }); },
      pod: () => { this.hiss(e, { f: 1900, f2: 1200, q: 0.8, a: 0.03, d: 0.12, g: 0.13 }); this.tone(e, { f: 190, f2: 120, t: 0.09, d: 0.06, g: 0.1 }); },
      sniff: () => { this.hiss(e, { f: 1100, f2: 2300, q: 0.7, a: 0.35, d: 0.2, g: 0.07 }); },
      call: () => { for (let i = 0; i < 2; i++) this.tone(e, { f: 260 + i * 60, f2: 340 + i * 30, type: 'triangle', t: i * 0.24, a: 0.03, d: 0.14, g: 0.11 }); this.hiss(e, { f: 1500, q: 3, t: 0.55, d: 0.05, g: 0.12 }); },
      moo: () => { this.tone(e, { f: 118, f2: 92, type: 'sawtooth', t: 0.5, a: 0.25, s: 0.5, d: 0.6, g: 0.05, vib: 3, vf: 5 }); this.tone(e, { f: 236, f2: 178, t: 0.5, a: 0.25, s: 0.4, d: 0.6, g: 0.05 }); },
      creak: () => this.tone(e, { f: rand(190, 330), f2: rand(150, 280), type: 'sawtooth', a: 0.06, s: 0.05, d: 0.16, g: 0.012, vib: 12, vf: 19 }),
      pass: () => { this.hiss(e, { f: 220, f2: 90, type: 'lowpass', a: 1.1, s: 0.3, d: 1.7, g: 0.5 }); this.tone(e, { f: 96, f2: 62, type: 'sawtooth', a: 1, s: 0.3, d: 1.5, g: 0.06 }); },
      develop: () => { this.hiss(e, { f: 500, f2: 3200, q: 0.5, a: 1.4, d: 1.2, g: 0.09 }); [220, 329.63, 440, 659.26].forEach((f, i) => this.tone(this.bus.music, { f, t: 0.3 + i * 0.22, a: 0.6, s: 1.2, d: 2.2, g: 0.045 })); },
      pencil: () => { for (let i = 0; i < 3; i++) this.hiss(e, { f: 2100 + i * 300, q: 1.2, t: i * 0.13, a: 0.03, d: 0.1, g: 0.1 }); },
      plank: () => { this.hiss(e, { f: 700, f2: 300, q: 4, a: 0.05, d: 0.25, g: 0.2 }); this.tone(e, { f: 170, f2: 95, t: 0.22, a: 0.003, d: 0.14, g: 0.28 }); },
      peg: () => { this.tone(e, { f: 240, f2: 130, a: 0.002, d: 0.09, g: 0.3 }); this.hiss(e, { f: 900, d: 0.06, g: 0.16 }); },
      dig: () => { this.hiss(e, { f: 1100, f2: 380, q: 0.6, a: 0.05, d: 0.22, g: 0.2 }); this.tone(e, { f: 95, f2: 60, t: 0.14, a: 0.004, d: 0.12, g: 0.22 }); },
      thunder: () => { this.hiss(e, { f: 130, f2: 50, type: 'lowpass', a: 0.08, s: 0.7, d: 2.6, g: 0.75 * k }); this.hiss(e, { f: 260, f2: 70, type: 'lowpass', t: 0.5, a: 0.1, s: 0.3, d: 1.8, g: 0.45 * k }); },
      wash: () => this.hiss(e, { f: 700, f2: 2100, q: 0.5, a: 0.05, d: 0.5, g: 0.2 }),
      lid: () => { this.hiss(e, { f: 420, f2: 230, q: 6, a: 0.12, d: 0.4, g: 0.2 }); this.tone(e, { f: 110, f2: 60, t: 0.5, d: 0.16, g: 0.3 }); },
      thud: () => { this.tone(e, { f: 78, f2: 44, a: 0.004, d: 0.25, g: 0.4 }); this.hiss(e, { f: 300, d: 0.1, g: 0.15 }); },
      title: () => { [146.83, 220, 293.66, 369.99, 440, 587.33, 739.99].forEach((f, i) => this.pluck(f, i * 0.24, 0.32, 'music', 0.6)); this.tone(this.bus.music, { f: 73.4, a: 1.2, s: 1.4, d: 3, g: 0.14 }); },
    })[name]?.();
  }

  /** Murmure de voix : une hauteur par personnage, jamais un vrai mot. */
  murmur(who) {
    if (!this.ctx) return;
    const f = { Neny: 235, Noro: 262, 'Noro (message)': 262, 'Mme Lalao': 220, Tahina: 175, Ranaivo: 118, Nell: 150, Tsiory: 132, Aina: 285, Bako: 248, Randria: 104, Solo: 138, Vola: 226, 'Mme Soa': 196, Tojo: 310, Gardien: 112, Hery: 128, Zaly: 292, Perline: 188, Rivo: 158, 'Mme Vasseur': 232, Donat: 108, Fara: 214, 'Fara (message)': 214, 'Bako (message)': 248, Zaïna: 184, Tovo: 126, Lanto: 162, Nirina: 322, 'Saholy (message)': 240, Toky: 142, Mirana: 236, Vony: 198, 'Voix de Vony': 252, 'Mamy (message)': 128, Mamy: 128, Zaliha: 206, Tiana: 270, Rado: 112, 'Noro (appel)': 262, 'Dera (en direct)': 122, 'Hery (message)': 128, 'Zaly (message)': 292, 'Neny (appel)': 235, 'Voix de Dera': 122, 'Voix enregistrée': 205 }[who] ?? 160;
    const j = f * rand(0.9, 1.14);
    const far = who.startsWith('Voix') || who.includes('message');
    this.tone(this.bus.dialogue, { f: j, f2: j * rand(0.88, 1.08), type: 'triangle', a: 0.02, d: 0.09, g: far ? 0.07 : 0.11 });
    this.hiss(this.bus.dialogue, { f: rand(500, 1500), q: 6, a: 0.015, d: 0.06, g: far ? 0.09 : 0.05 });
  }
}
