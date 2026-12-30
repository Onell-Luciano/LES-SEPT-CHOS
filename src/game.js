import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { AfterimagePass } from 'three/addons/postprocessing/AfterimagePass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { apply, save } from './core/state.js';
import { Talk } from './core/talk.js';
import { noiseOf, describe, tuning } from './core/recorder.js';
import { TALKS, THOUGHTS } from './content/dialogues.js';
import { SOUNDS } from './content/notebook.js';
import { Human, OUTFITS } from './world/human.js';
import { disposeTree, smooth, wind } from './world/kit.js';
import { Sky } from './world/sky.js';

const CANCEL = Symbol('scène interrompue');
const UP = new THREE.Vector3(0, 1, 0);
const v1 = new THREE.Vector3();
const v2 = new THREE.Vector3();
export const V = (x, y, z) => new THREE.Vector3(x, y, z);
const LEVELS = {
  low: { dpr: 1, shadow: 1024, post: false, density: 0.6 },
  medium: { dpr: 1, shadow: 1536, post: true, density: 0.85 },
  high: { dpr: 2, shadow: 2048, post: true, density: 1 },
};

/** Moteur : boucle, joueur, caméra, interactions, mise en scène. */
export class Game {
  constructor({ canvas, ui, audio, opt, debug }) {
    Object.assign(this, { canvas, ui, audio, opt, debug });
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
    this.renderer.toneMapping = THREE.NeutralToneMapping;
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFShadowMap;
    this.renderer.shadowMap.autoUpdate = false;
    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(58, 1, 0.12, 900);
    this.sky = new Sky(this.scene);
    this.tasks = [];
    this.asks = new Set();
    this.keys = new Set();
    this.token = 0;
    this.busy = 0;
    this.t = 0;
    this.speed = 1;
    this.scale = 1;
    this.yaw = 0;
    this.pitch = -0.12;
    this.vel = V(0, 0, 0);
    this.look = V(0, 1.4, 0);
    this.fov = 58;
    this.actors = {};
    const gl = this.renderer.getContext();
    const info = gl.getExtension('WEBGL_debug_renderer_info');
    const gpu = info ? gl.getParameter(info.UNMASKED_RENDERER_WEBGL) : '';
    this.auto = /intel|swiftshader|mali|adreno|basic render/i.test(gpu) ? 'low' : 'medium';
    this.quality();
    this.bind();
    addEventListener('resize', () => this.resize());
    this.resize();
    this.last = performance.now();
    this.renderer.setAnimationLoop((now) => this.frame(now));
  }

  // ------------------------------------------------------------ réglages
  quality() {
    const name = this.opt.quality === 'auto' ? this.auto : this.opt.quality;
    this.level = LEVELS[name];
    this.levelName = name;
    this.sky.shadows(this.level.shadow, this.place?.shadowSpan ?? 16);
    this.renderer.shadowMap.needsUpdate = true;
    this.renderer.toneMappingExposure = 1.12 * this.opt.bright;
    const post = this.level.post || this.opt.blur;
    if (post && !this.composer) {
      const rt = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, samples: 4 });
      this.composer = new EffectComposer(this.renderer, rt);
      this.composer.addPass(new RenderPass(this.scene, this.camera));
      this.bloom = new UnrealBloomPass(new THREE.Vector2(4, 4), 0.35, 0.7, 0.82);
      this.after = new AfterimagePass(0.55);
      this.composer.addPass(this.bloom);
      this.composer.addPass(this.after);
      this.composer.addPass(new OutputPass());
    }
    this.post = post;
    this.sky.flat = !post;
    if (this.composer) { this.bloom.enabled = this.level.post && this.opt.effects > 0; this.bloom.strength = 0.4 * this.opt.effects; this.after.enabled = this.opt.blur; }
    this.resize();
  }

  resize() {
    const w = innerWidth;
    const h = innerHeight;
    const dpr = Math.min(devicePixelRatio, this.level.dpr) * this.scale;
    this.renderer.setPixelRatio(dpr);
    this.renderer.setSize(w, h, false);
    this.composer?.setPixelRatio(dpr);
    this.composer?.setSize(w, h);
    this.bloom?.setSize((w * dpr) / 2, (h * dpr) / 2);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
  }

  /** En qualité automatique, la finesse s'ajuste toute seule à la machine. */
  adapt(ms) {
    if (this.opt.quality !== 'auto' || document.hidden || this.debug === 'fixed') return;
    this.avg = (this.avg ?? 16) * 0.97 + Math.min(ms, 100) * 0.03;
    this.adaptT = (this.adaptT ?? 0) + ms / 1000;
    if (this.adaptT < 3) return;
    this.adaptT = 0;
    if (this.avg > 23 && this.auto !== 'low') { this.auto = 'low'; this.quality(); }
    else if (this.avg > 23 && this.scale > 0.6) { this.scale = Math.max(0.6, this.scale - 0.12); this.resize(); }
    else if (this.avg < 14 && this.scale < 1) { this.scale = Math.min(1, this.scale + 0.06); this.resize(); }
  }

  // ------------------------------------------------------------ entrées
  act(name) { return this.keys.has(this.opt.keys[name]); }

  bind() {
    addEventListener('keydown', (e) => {
      const typing = this.ui.panelDone || this.ui.$.panel.classList.contains('on');
      if (e.code === 'Tab' || (!typing && ['Space', 'ArrowUp', 'ArrowDown'].includes(e.code))) e.preventDefault();
      if (e.repeat) return;
      if (this.ui.panelKey) { this.ui.panelKey(e); return; }
      if (this.ui.panelDone) { if (['Escape', this.opt.keys.book].includes(e.code)) this.ui.closePanel('resume'); return; }
      if (typing) return;
      if (this.ride && !this.ride.free && !this.busy && e.code === 'Space') { this.ride.auto = !this.ride.auto; const w = this.ride.words ?? [['Conduite facile', 'Le bajaj suit la rue tout seul. Regarde la ville.'], ['À toi le guidon', '']]; this.ui.toast(...w[this.ride.auto ? 0 : 1]); return; }
      if (this.onSkip && ['Space', 'Enter'].includes(e.code)) { this.onSkip(); return; }
      if (this.ui.picker) { this.ui.picker.key(e); return; }
      if (e.code === 'Escape') { this.pause(); return; }
      if (this.ui.advance && !this.ui.thinking && [this.opt.keys.use, 'Space', 'Enter'].includes(e.code)) { this.ui.advance(); return; }
      this.keys.add(e.code);
      if (this.busy || !this.place?.play) return;
      const k = this.opt.keys;
      if (e.code === k.use && this.spot) this.useSpot(this.spot);
      else if (e.code === k.use && this.ride && !this.ride.free) this.ride.honk();
      else if (e.code === k.use) this.place.onUse?.();
      else if (e.code === k.book) this.notebook();
      else if (e.code === k.hint) this.hint();
      else if (e.code === k.crouch) { if (!this.ride?.free) this.nell.crouch = !this.nell.crouch; }
      else if (e.code === k.run && this.opt.run === 'toggle') this.running = !this.running;
      else if (e.code === k.record && this.place.mics) this.record();
      else if (e.code === k.photo && this.place.camera !== false && (!this.ride || this.ride.camera)) this.photo();
    });
    addEventListener('keyup', (e) => this.keys.delete(e.code));
    addEventListener('blur', () => this.keys.clear());
    addEventListener('mousemove', (e) => {
      const locked = document.pointerLockElement === this.canvas;
      if (this.ui.picker) { if (locked) this.ui.picker.move(e.movementY, e.movementX); return; }
      if (!locked && !(this.drag && e.buttons)) return;
      this.turn(e.movementX, e.movementY);
    });
    addEventListener('mousedown', (e) => {
      this.audio.start();
      if (this.ui.$.panel.classList.contains('on')) return;
      this.drag = e.target === this.canvas;
      if (this.ui.picker) { if (document.pointerLockElement) this.ui.picker.click(); else if (this.ui.picker.world) this.lock(); return; }
      if (this.ui.advance && !this.ui.thinking) { this.ui.advance(); return; }
      if (this.shooting && !this.busy) { this.shoot(); return; }
      this.lock();
    });
    addEventListener('wheel', (e) => { if (this.recording && this.place?.filter) this.tune(-Math.sign(e.deltaY) * 0.022); if (this.shooting) this.zoom = Math.min(62, Math.max(14, this.zoom + Math.sign(e.deltaY) * 4)); }, { passive: true });
    document.addEventListener('pointerlockchange', () => {
      if (document.pointerLockElement) { this.wasLocked = true; return; }
      if (this.wasLocked && !this.unlocking && this.place?.play) this.pause();
      this.wasLocked = false;
      this.unlocking = false;
    });
    document.addEventListener('visibilitychange', () => { this.last = performance.now(); if (document.hidden) this.keys.clear(); });
  }

  turn(dx, dy) {
    const k = 0.0023 * this.opt.sens * (this.shooting ? (this.zoom / 60) * (this.opt.aim && this.subject ? 0.45 : 1) : 1);
    this.yaw -= dx * k;
    this.pitch = Math.min(1.1, Math.max(-1.1, this.pitch - dy * k * (this.opt.invert ? -1 : 1)));
    if (this.ride) this.ride.look = 1.8;
    this.turned = Math.min(3, (this.turned ?? 0) + Math.abs(dx) * 0.004);
  }

  lock(force) { if (!this.debug && (force || this.place?.play) && !document.pointerLockElement) this.canvas.requestPointerLock?.()?.catch?.(() => {}); }
  unlock() { if (document.pointerLockElement) { this.unlocking = true; document.exitPointerLock(); } }

  // ------------------------------------------------------------ déroulement
  begin(slot, state) {
    this.slot = slot;
    this.state = state;
    const look = state.look;
    this.nell?.root.removeFromParent();
    this.nell = new Human({ skin: '#7d4c31', hair: look.hair, ...OUTFITS[look.outfit], bag: null });
  }

  dress() {
    const { outfit, hair, bag } = this.state.look;
    const o = { ...OUTFITS[outfit], hair, bag: this.withBag ? bag : null };
    if (this.state.flags.jacket) o.over = '#d8a227';
    o.harness = Boolean(this.withHarness);
    o.mask = this.withFins ? '#f2c230' : null;
    o.fins = this.withFins ? '#2f7f86' : null;
    o.shorts = Boolean(this.withFins);
    if (this.withFins) { o.over = null; o.bag = null; }
    this.nell.wear(o);
  }

  save() { if (this.slot) { save(this.slot, this.state); } }
  apply(fx) { apply(this.state, fx); }

  /** Joue un lieu jusqu'au bout. Renvoie le lieu suivant, ou null si le joueur quitte. */
  async play(module, name) {
    this.leave();
    const token = this.token;
    this.state.scene = name;
    if (name !== 'title') this.save();
    this.ui.fade(1, 0);
    await new Promise((r) => setTimeout(r, 30));
    if (token !== this.token) return null;
    const place = module.build(this);
    this.place = { solids: [], spots: [], humans: [], ground: () => 0, play: true, ...place };
    this.scene.add(place.root);
    if (place.play !== false || place.nell) {
      this.scene.add(this.nell.root);
      const s = place.spawn ?? { x: 0, z: 0, yaw: 0 };
      this.nell.position.set(s.x, this.place.ground(s.x, s.z), s.z);
      this.nell.root.rotation.y = this.nell.yaw = s.yaw;
      this.yaw = s.yaw + Math.PI;
      this.pitch = -0.1;
    }
    this.sky.shadows(this.level.shadow, place.shadowSpan ?? 16);
    this.sky.sun.shadow.normalBias = place.bias ?? 0.05;
    this.placeCamera(1, true);
    try {
      return await module.script(this, this.place) ?? null;
    } catch (e) {
      if (e !== CANCEL) throw e;
      return null;
    } finally { if (token === this.token) this.leave(); }
  }

  leave() {
    this.token++;
    const tasks = this.tasks;
    this.tasks = [];
    tasks.forEach((k) => k.reject(CANCEL));
    this.asks.forEach((reject) => reject(CANCEL));
    this.asks.clear();
    this.ui.endLine?.();
    this.ui.picker?.abort();
    this.ui.closePanel();
    this.ui.$.panel.className = '';
    this.ui.hush(); this.ui.pull(null); this.ui.ring(null); this.ui.sign(null); this.ui.thermo(null); this.ui.$.eyes.style.opacity = 0; this.ui.bars(false); this.ui.goal(''); this.ui.use(null); this.ui.marker(null); this.ui.direction(null); this.ui.recorder(null); this.ui.photoFrame(null); this.ui.oldPhoto(null); this.ui.keys([]); this.ui.card(''); this.ui.skip(null); this.ui.clearEchoes();
    this.busy = 0; this.cineN = 0; this.shot_ = null; this.recording = false; this.shooting = false; this.goal_ = null; this.onSkip = null; this.actors = {}; this.spot = null; this.running = false; this.quitting = false;
    if (this.nell) Object.assign(this.nell, { scripted: false, want: 'stand', crouch: false, lookAt: null, speed: 0, talking: 0, kick: undefined, glide: 0 });
    this.ride = null; this.camD = undefined; this.withHarness = false; this.withFins = false;
    this.nell?.hold(null);
    this.nell?.body.rotation.set(0, 0, 0);
    this.nell?.body.position.set(0, 0, 0);
    if (this.nell) this.nell.root.visible = true;
    this.vel.set(0, 0, 0);
    if (this.place) { this.nell?.root.removeFromParent(); disposeTree(this.place.root); this.place = null; }
    this.audio.loopRain(0);
    this.audio.crackle(0);
    this.audio.motor(0);
    this.audio.trunk(0);
    this.audio.stopSong();
  }

  until(fn) {
    return new Promise((resolve, reject) => {
      const token = this.token;
      this.tasks.push({ fn, resolve, reject, token });
    });
  }

  wait(sec) { let t = 0; return this.until((dt) => (t += dt) >= sec); }

  /** Attend une promesse de l'interface, et s'interrompt si la scène a changé. */
  ask(promise) {
    const token = this.token;
    return new Promise((resolve, reject) => {
      this.asks.add(reject); // quitter la scène libère aussi ce qui n'arrivera jamais
      promise.then((r) => (token === this.token ? resolve(r) : reject(CANCEL)), reject).finally(() => this.asks.delete(reject));
    });
  }

  async fade(v, sec = 1, color) { this.ui.fade(v, sec, color); await this.wait(sec); }

  // ------------------------------------------------------------ récit
  goal(text, hint = '', pos = null) {
    this.goal_ = { text, hint, pos };
    this.hinted = 0;
    this.ui.goal(text, '');
  }

  hint() {
    if (!this.goal_?.text) return;
    this.hinted = 12;
    this.ui.goal(this.goal_.text, this.goal_.hint);
    this.audio.fx('paper');
  }

  think(key) {
    const p = this.ask(this.ui.line({ who: 'Nell', text: THOUGHTS[key] ?? key, think: true })).then(() => { if (!this.ui.endLine) this.ui.hush(); });
    p.catch(() => {}); // souvent lancée sans être attendue
    return p;
  }

  cine(on) {
    this.busy += on ? 1 : -1;
    this.cineN = (this.cineN ?? 0) + (on ? 1 : -1);
    this.ui.bars(this.cineN > 0);
    if (on) { this.ui.use(null); this.stopTools(); } else if (!this.cineN) this.shot_ = null;
  }

  stopTools() { if (this.recording) this.record(false); if (this.shooting) this.photo(false); this.nell.speed = 0; this.vel.set(0, 0, 0); }

  /** Lance une action du joueur sans laisser passer les autres. */
  async useSpot(s) {
    this.busy++;
    this.ui.use(null);
    this.nell.speed = 0;
    this.vel.set(0, 0, 0);
    const token = this.token;
    try { await s.run(s); } catch (e) { if (e !== CANCEL) throw e; } finally { if (token === this.token) this.busy = Math.max(0, this.busy - 1); }
  }

  async say(id, { phone = false, stay = false, on } = {}) {
    const graph = TALKS[id];
    const other = Object.values(graph).map((n) => (n.who === 'Nell' ? null : this.actors[n.who])).find(Boolean);
    this.cine(true);
    const { nell } = this;
    const sat = this.ride || nell.want === 'sit' ? nell.want : null;
    if (phone) { nell.want = sat ? 'sitphone' : 'phone'; nell.hold('phone'); }
    if (other) {
      if (!stay) this.stand(other);
      nell.face(other.position); other.face(nell.position);
      other.lookAt = nell.head(); nell.lookAt = other.head();
    }
    this.side = Math.random() < 0.5 ? 1 : -1;
    const talk = new Talk(graph, this.state);
    const speak = async (who, text) => {
      const h = who === 'Nell' ? nell : this.actors[who];
      const box = this.place.lineShot?.(id, talk.id) || (who.startsWith('Voix') && this.place.voiceShot);
      if (box) this.shot(...box); else this.frameTalk(h ?? nell, h === nell || !h ? other : nell);
      if (h) { h.talking = 99; if (!phone && h.want === 'stand') h.want = 'talk'; }
      await this.ask(this.ui.line({ who, text }));
      if (h) { h.talking = 0.15; if (h.want === 'talk') h.want = 'stand'; }
    };
    while (talk.node) {
      const n = talk.node;
      await on?.(talk.id, n);
      await speak(n.who, n.text);
      if (!n.choices) { talk.next(); continue; }
      this.ui.hush();
      this.frameTalk(nell, other);
      const i = await this.ask(this.ui.choose(n.choices, { quote: n.text, weight: n.choices.some((c) => c.fx?.decision) }));
      const c = n.choices[i];
      if (c.go) await speak('Nell', c.text);
      talk.next(i);
    }
    this.ui.hush();
    if (phone) { nell.want = sat ?? 'stand'; nell.hold(null); }
    if (other) { other.lookAt = null; nell.lookAt = null; }
    this.cine(false);
    if (other) this.yaw = nell.root.rotation.y + Math.PI + 0.25 * this.side;
  }

  /** Place Nell à bonne distance pour parler. */
  stand(other) {
    const p = this.nell.position;
    v1.subVectors(p, other.position).setY(0);
    const d = v1.length() || 1;
    const want = Math.min(1.9, Math.max(1.35, d));
    if (Math.abs(want - d) < 0.05) return;
    v1.multiplyScalar(want / d).add(other.position);
    if (this.blocked(v1.x, v1.z, 0.3)) return;
    p.set(v1.x, this.place.ground(v1.x, v1.z), v1.z);
  }

  clear(a, b) {
    for (let i = 1; i <= 8; i++) {
      v2.lerpVectors(a, b, i / 8);
      if (this.inside(v2)) return false;
    }
    return true;
  }

  inside(p) {
    if (p.y < this.place.ground(p.x, p.z) + 0.2 || this.place.wall?.(p)) return true;
    if (this.place.seeThrough) return false;
    return this.place.solids.some((s) => (s.h ?? 0) > 1.2 && this.hit(s, p.x, p.z, 0.12) && p.y < (s.top ??= this.place.ground(s.x, s.z) + s.h));
  }

  /** Cadre de dialogue : par-dessus l'épaule, ou portrait si le personnage est seul. */
  frameTalk(who, other) {
    const a = who.head();
    const from = V(0, 0, 0);
    this.takeN = (this.takeN ?? 0) + 1;
    for (const side of [this.side, -this.side]) {
      if (other) {
        const b = other.head();
        const dir = b.clone().sub(a).setY(0).normalize();
        const perp = V(dir.z, 0, -dir.x).multiplyScalar(side);
        from.copy(b).addScaledVector(dir, 0.72).addScaledVector(perp, 0.6);
        from.y = Math.max(a.y, b.y) + 0.1;
        this.lookOff = perp.multiplyScalar(-0.1);
      } else {
        const y = who.root.rotation.y + side * [0.5, 0.85, 0.3][this.takeN % 3];
        const d = [1.5, 1.9, 1.15][this.takeN % 3];
        from.set(a.x + Math.sin(y) * d, a.y + 0.03, a.z + Math.cos(y) * d);
        this.lookOff = V(0, -0.05, 0);
      }
      if (this.clear(a.clone().lerp(from, 0.25), from)) break;
    }
    const look = a.clone().add(this.lookOff).add(V(0, -0.06, 0));
    this.shot(from, look, { to: from.clone().addScaledVector(V(from.z - a.z, 0, a.x - from.x).normalize(), 0.1), time: 9, fov: 34 });
  }

  /** Plan de caméra mis en scène. */
  shot(from, look, { to, lookTo, time = 6, fov = 46, ease = true } = {}) {
    this.shot_ = { from: from.clone(), look: look.clone(), to: (to ?? from).clone(), lookTo: (lookTo ?? look).clone(), time, fov, t: 0, ease };
  }

  async walk(h, path, { speed = 1.35, stop = 0.15, stopIf } = {}) {
    const [x, z] = path[0];
    let i = 0;
    const q = path.length > 1 ? path : [[x, z]];
    await this.until((dt) => {
      if (stopIf?.()) { h.speed = 0; return true; }
      const [tx, tz] = q[i];
      const p = h.position;
      const dx = tx - p.x;
      const dz = tz - p.z;
      const d = Math.hypot(dx, dz);
      if (d < stop) { i++; if (i >= q.length) { h.speed = 0; return true; } return false; }
      const st = Math.min(d, speed * dt);
      p.x += (dx / d) * st;
      p.z += (dz / d) * st;
      p.y = this.place.ground(p.x, p.z);
      h.yaw = Math.atan2(dx, dz);
      h.speed = speed;
      return false;
    });
  }

  // ------------------------------------------------------------ menus en jeu
  async pause() {
    if (this.ui.panelDone || this.paused || !this.place?.play) return;
    this.paused = true;
    this.audio.paused = true;
    this.audio.volumes();
    this.unlock();
    let r = await this.ui.pause({ onChange: () => this.quality(), scene: this.state.scene });
    if (r === 'book') { await this.ui.notebook(this.state); r = 'resume'; }
    this.paused = false;
    this.audio.paused = false;
    this.audio.volumes();
    this.last = performance.now();
    if (r === 'quit') { this.leave(); return; }
    this.lock();
  }

  async notebook(tab) {
    this.audio.start();
    this.stopTools();
    this.busy++;
    this.unlock();
    const was = this.ride ? this.nell.want : 'stand';
    this.nell.want = 'read';
    this.nell.hold('book');
    const token = this.token;
    await this.ui.notebook(this.state, tab);
    if (token !== this.token) return;
    this.nell.want = was;
    this.nell.hold(null);
    this.busy--;
    this.lock();
  }

  // ------------------------------------------------------------ enregistreur
  /** Tourne le filtre de Vola (0 à 1). */
  tune(d) { const f = this.place.filter; const was = f.at; f.at = Math.min(1, Math.max(0, f.at + d)); if (Math.floor(was * 24) !== Math.floor(f.at * 24)) this.audio.fx('tick'); }

  record(on = !this.recording) {
    if (on && this.shooting) this.photo(false);
    this.recording = on;
    this.audio.fx(on ? 'rec' : 'recoff');
    this.nell.want = this.ride ? (on ? 'sitrecord' : 'paddle') : on ? 'record' : 'stand';
    this.nell.hold(on ? 'recorder' : null);
    if (!on) { this.ui.recorder(null); this.place.mics?.forEach((m) => { m.take.reset(); m.kept = 0; }); }
  }

  updateRecorder(dt) {
    const { mics } = this.place;
    this.turned = Math.max(0, (this.turned ?? 0) - dt * 3);
    this.noise = noiseOf({ speed: this.nell.speed, crouch: this.nell.crouch, turning: this.turned });
    this.noiseSoft = (this.noiseSoft ?? 0) + (this.noise - (this.noiseSoft ?? 0)) * Math.min(1, dt * 7);
    const F = this.place.filter;
    if (F) {
      if (this.recording && !this.busy) this.tune(((this.keys.has('ArrowRight') ? 1 : 0) - (this.keys.has('ArrowLeft') ? 1 : 0)) * dt * 0.24);
      F.clear = tuning(F.at, F.target);
    }
    if (!mics) return;
    let best = null;
    for (const m of mics) {
      m.dist = Math.hypot(m.pos.x - this.nell.position.x, m.pos.z - this.nell.position.z);
      m.reach = m.take.reach(m.dist);
      const score = (this.state.sounds[m.id] ? 0 : 1) + (m.sounding ? 2 : 0) + m.reach;
      if ((m.reach > 0 || m.sounding) && (!best || score > best.score)) best = { m, score };
    }
    const cue = !this.busy && this.opt.direction && mics.filter((m) => m.sounding && (!m.filter || (this.recording && F.clear > 0.5)) && !this.state.sounds[m.id] && (m.reach > 0.05 || m.loud)).sort((a, b) => b.reach - a.reach)[0];
    if (cue) {
      const a = Math.atan2(cue.pos.x - this.nell.position.x, cue.pos.z - this.nell.position.z);
      this.ui.direction({ angle: this.yaw + Math.PI - a, text: cue.name });
    } else this.ui.direction(null);
    if (!this.recording) return;
    for (const m of mics) {
      if (this.state.sounds[m.id] !== undefined) continue;
      if (m.sounding) m.kept = (m.kept ?? 0) + dt;
      const r = m.take.feed(dt, { sounding: m.sounding, dist: m.dist, noise: this.noise, tuned: m.filter ? F.clear : 1 });
      if (r) { const kept = m.kept; m.kept = 0; this.taken(m, r, kept); }
    }
    const m = best?.m;
    const off = m?.filter && F.clear < 0.5;
    const hot = m?.sounding && m.reach > 0.05 && !off;
    const level = Math.min(1, 0.04 + Math.random() * 0.05 + (hot ? m.reach * (0.45 + 0.5 * Math.abs(Math.sin(this.t * 9 + Math.sin(this.t * 23)))) : 0) + this.noise * Math.random() * 0.5);
    let tip = 'Rien de près. Écoute, et suis la flèche quand un son arrive.';
    if (off) tip = F.clear > 0.05 ? 'Quelque chose chante, là-dessous. Encore un peu.' : 'Que des moteurs. Tourne le filtre : molette, ou flèches gauche et droite.';
    else if (this.noise > 0.3) tip = 'On n’entend que tes pas. Arrête-toi.';
    else if (m && this.state.sounds[m.id] !== undefined) tip = 'Ce son-là, tu l’as déjà.';
    else if (m && m.reach < 0.5 && m.reach > 0) tip = 'C’est faible. Approche encore un peu, puis ne bouge plus.';
    else if (hot) tip = 'Ça enregistre. Ne bouge plus.';
    else if (m?.reach >= 0.5) tip = 'Tu es bien placé. Reste immobile, ça va venir.';
    this.ui.recorder({ level, noise: this.noiseSoft, sounding: hot && this.noise < 0.3, name: m && m.reach > 0 && !off ? m.name : '', tip, filter: F ?? null });
  }

  taken(m, r, kept) {
    if (m.dist > m.take.far * 1.4) return;
    if (kept < (m.len ?? 1) * 0.6 && r.ok) { this.ui.toast('Presque', 'Tu as commencé en cours de route. Laisse tourner, le son reviendra.', 'bad'); return; }
    if (!r.ok) {
      this.audio.fx('bad');
      const [a, b] = { loin: ['Trop loin', 'On devine le son, pas plus. Rapproche-toi.'], filtre: ['Mal réglé', 'Les moteurs passent encore. Tourne le filtre jusqu’à n’entendre que le chant.'], bruit: ['Prise brouillée', 'Tes pas couvrent le son. Attends sans bouger, il reviendra.'] }[r.why];
      this.ui.toast(a, b, 'bad');
      return;
    }
    this.state.sounds[m.id] = Number(r.quality.toFixed(2));
    this.audio.fx('good');
    this.ui.toast(SOUNDS[m.id][0], `Prise ${describe(r.quality)}, rangée dans le carnet.`);
    this.record(false);
    this.save();
  }

  // ------------------------------------------------------------ photo
  photo(on = !this.shooting) {
    if (on && this.recording) this.record(false);
    this.shooting = on;
    this.zoom = 48;
    this.nell.root.visible = !on;
    if (!this.ride) this.nell.want = 'stand';
    if (on) { if (!this.ride) this.pitch = 0; } else { this.ui.photoFrame(null); if (!this.ride) this.pitch = -0.1; }
    this.audio.fx('tick');
  }

  aimed() {
    const dir = this.camera.getWorldDirection(v1);
    let best = null;
    for (const s of this.place.subjects ?? []) {
      const p = s.pos();
      if (!p) continue;
      v2.subVectors(p, this.camera.position);
      const d = v2.length();
      const a = Math.acos(Math.min(1, v2.normalize().dot(dir)));
      if (d < (s.range ?? 30) && a < THREE.MathUtils.degToRad(this.zoom) * 0.32 && (!best || a < best.a)) best = { s, a };
    }
    return best?.s ?? null;
  }

  async shoot() {
    const s = this.subject;
    this.audio.fx('shutter');
    if (s?.refuse?.()) { this.think(s.refuse()); return; }
    this.ui.flash();
    const src = await new Promise((r) => { this.snap = r; });
    const text = s?.text ?? this.place.view ?? 'En chemin';
    const { photos } = this.state;
    if (photos.length >= 9) photos.splice(photos.findIndex((p) => p.id !== 'indri'), 1);
    photos.push({ src, text, id: s?.id ?? 'vue' });
    if (s?.fx) this.apply(s.fx);
    this.ui.toast('Photo gardée', text);
    this.audio.fx('paper');
    s?.after?.();
  }

  // ------------------------------------------------------------ physique
  hit(s, x, z, r) {
    if (s.r) return Math.hypot(x - s.x, z - s.z) < s.r + r;
    const c = Math.cos(s.ry ?? 0);
    const n = Math.sin(s.ry ?? 0);
    const dx = x - s.x;
    const dz = z - s.z;
    return Math.abs(dx * c - dz * n) < s.w / 2 + r && Math.abs(dx * n + dz * c) < s.d / 2 + r;
  }

  blocked(x, z, r = 0.26) { return this.place.solids.some((s) => this.hit(s, x, z, r)) || this.place.humans.some((h) => h.solid !== false && Math.hypot(h.position.x - x, h.position.z - z) < 0.3 + r) || Boolean(this.place.outside?.(x, z)); }

  push(p) {
    for (const s of this.place.solids) {
      const r = 0.26;
      if (!this.hit(s, p.x, p.z, r)) continue;
      const dx = p.x - s.x;
      const dz = p.z - s.z;
      if (s.r) { const d = Math.hypot(dx, dz) || 1; const k = (s.r + r) / d; p.x = s.x + dx * k; p.z = s.z + dz * k; continue; }
      const c = Math.cos(s.ry ?? 0);
      const n = Math.sin(s.ry ?? 0);
      let lx = dx * c - dz * n;
      let lz = dx * n + dz * c;
      const ox = s.w / 2 + r - Math.abs(lx);
      const oz = s.d / 2 + r - Math.abs(lz);
      if (ox < oz) lx += Math.sign(lx || 1) * ox; else lz += Math.sign(lz || 1) * oz;
      p.x = s.x + lx * c + lz * n;
      p.z = s.z - lx * n + lz * c;
    }
    for (const h of this.place.humans) {
      if (h.solid === false) continue;
      const dx = p.x - h.position.x;
      const dz = p.z - h.position.z;
      const d = Math.hypot(dx, dz) || 1;
      if (d < 0.55) { p.x = h.position.x + (dx / d) * 0.55; p.z = h.position.z + (dz / d) * 0.55; }
    }
    this.place.keep?.(p);
  }

  movePlayer(dt) {
    if (this.ride) { this.ride.step(dt); return; }
    const n = this.nell;
    let x = 0;
    let z = 0;
    if (!this.busy && this.place.play) {
      const K = this.keys;
      if (this.act('forward') || K.has('ArrowUp')) z -= 1;
      if (this.act('back') || K.has('ArrowDown')) z += 1;
      const free = !(this.recording && this.place.filter); // les flèches règlent alors le filtre
      if (this.act('left') || (free && K.has('ArrowLeft'))) x -= 1;
      if (this.act('right') || (free && K.has('ArrowRight'))) x += 1;
      if (this.auto_) [x, z] = this.auto_(); // robot de test
    } else if (this.busy) { if (!n.scripted) { n.speed *= Math.exp(-dt * 12); } return; }
    const len = Math.hypot(x, z);
    const run = (this.opt.run === 'toggle' ? this.running : this.act('run')) && !this.recording && !this.shooting && this.place.run !== false;
    if (run && n.crouch && len) n.crouch = false;
    const top = n.crouch ? 1 : this.recording || this.shooting ? 1.15 : run ? 4.7 : this.place.pace ?? 2.15;
    const c = Math.cos(this.yaw);
    const s = Math.sin(this.yaw);
    v1.set(0, 0, 0);
    if (len) v1.set((x * c + z * s) / len, 0, (-x * s + z * c) / len).multiplyScalar(top);
    this.vel.lerp(v1, 1 - Math.exp(-dt * (len ? 9 : 13)));
    const p = n.position;
    const ox = p.x;
    const oz = p.z;
    p.addScaledVector(this.vel, dt);
    this.push(p);
    p.y = this.place.ground(p.x, p.z);
    n.speed = Math.hypot(p.x - ox, p.z - oz) / Math.max(dt, 1e-4);
    if (n.speed < 0.08) n.speed = 0;
    if (len) n.yaw = Math.atan2(v1.x, v1.z);
    if (this.shooting) n.yaw = this.yaw + Math.PI;
    const foot = Math.floor(n.walk / Math.PI);
    if (foot !== this.foot && n.speed > 0.3) this.audio.fx(this.place.step?.(p) ?? 'step');
    this.foot = foot;
  }

  // ------------------------------------------------------------ caméra
  placeCamera(dt, now = false) {
    const cam = this.camera;
    let fov = this.opt.fov;
    const pos = v2;
    let k = 1 - Math.exp(-dt * 14);
    const want = this.want ??= V(0, 0, 0);
    if (this.shot_) {
      const s = this.shot_;
      s.t += dt;
      const u = Math.min(1, s.t / s.time);
      const e = s.ease ? smooth(0, 1, u) : u;
      pos.lerpVectors(s.from, s.to, e);
      want.lerpVectors(s.look, s.lookTo, e);
      fov = s.fov;
      k = 1;
      now = true;
    } else if (this.nell && this.place) {
      const p = this.nell.position;
      const R = this.ride;
      const eye = R ? R.eye ?? 1.75 : (this.nell.crouch ? 1.05 : 1.52) * (this.shooting ? 1.02 : 1);
      const cy = Math.cos(this.pitch);
      const dir = v1.set(-Math.sin(this.yaw) * cy, Math.sin(this.pitch), -Math.cos(this.yaw) * cy);
      if (this.shooting) {
        pos.set(p.x, p.y + eye, p.z);
        R?.cam?.(pos);
        want.copy(pos).add(dir);
        fov = this.zoom;
        now = true;
      } else {
        const pivot = want.set(p.x + Math.cos(this.yaw) * (R ? 0 : 0.38), p.y + eye, p.z - Math.sin(this.yaw) * (R ? 0 : 0.38));
        const far = R ? R.dist ?? 5.6 : this.place.camDist ?? 3.1;
        let d = far;
        for (let t = 0.3; t <= far; t += 0.2) {
          pos.copy(pivot).addScaledVector(dir, -t);
          if (this.inside(pos)) { d = Math.max(0.5, t - 0.3); break; }
        }
        this.camD = now ? d : (this.camD ?? d) + (d - (this.camD ?? d)) * (d < (this.camD ?? d) ? Math.min(1, dt * 18) : Math.min(1, dt * 3));
        pos.copy(pivot).addScaledVector(dir, -this.camD);
        if (this.place.ceil) pos.y = Math.min(pos.y, p.y + this.place.ceil);
        R?.cam?.(pos);
        want.addScaledVector(dir, 4);
        this.nell.root.visible = this.camD > 0.75;
      }
    } else return;
    if (now) { cam.position.copy(pos); this.look.copy(want); } else { cam.position.lerp(pos, k); this.look.lerp(want, k); }
    cam.up.copy(UP);
    cam.lookAt(this.look);
    this.fov = now && this.shot_ ? fov : this.fov + (fov - this.fov) * Math.min(1, dt * 8);
    if (Math.abs(cam.fov - this.fov) > 0.01) { cam.fov = this.fov; cam.updateProjectionMatrix(); }
  }

  screen(p, margin = 60) {
    v1.copy(p).applyMatrix4(this.camera.matrixWorldInverse);
    const behind = v1.z > -0.05;
    v1.applyMatrix4(this.camera.projectionMatrix);
    let x = v1.x;
    let y = v1.y;
    if (behind) { x = -x; y = -Math.abs(y) - 1; }
    const W = innerWidth;
    const H = innerHeight;
    const out = behind || Math.abs(x) > 1 - margin / W * 2 || Math.abs(y) > 1 - margin / H * 2;
    let sx = (x * 0.5 + 0.5) * W;
    let sy = (-y * 0.5 + 0.5) * H;
    let angle = 0;
    if (out) {
      const dx = sx - W / 2;
      const dy = sy - H / 2;
      angle = Math.atan2(dy, dx);
      const s = Math.min((W / 2 - margin) / Math.abs(dx || 1), (H / 2 - margin) / Math.abs(dy || 1));
      sx = W / 2 + dx * s;
      sy = H / 2 + dy * s;
    }
    return { x: sx, y: sy, edge: out, angle, behind };
  }

  updateSpots() {
    if (this.busy || this.shooting || !this.place.play) { this.spot = null; this.ui.use(null); return; }
    const p = this.nell.position;
    let best = null;
    const f = this.camera.getWorldDirection(v2).setY(0).normalize().clone();
    for (const s of this.place.spots) {
      if (s.if && !s.if()) continue;
      const dx = s.pos.x - p.x;
      const dz = s.pos.z - p.z;
      const d = Math.hypot(dx, dz);
      if (d > (s.r ?? 1.6) || (s.dy && Math.abs(s.pos.y - p.y) > s.dy)) continue;
      const facing = d < 0.5 ? 1 : (dx * f.x + dz * f.z) / d;
      if (facing < -0.2) continue;
      const score = d - facing * 1.3;
      if (!best || score < best.score) best = { s, score };
    }
    this.spot = best?.s ?? null;
    if (!this.spot) { this.ui.use(null); return; }
    const q = this.screen(this.spot.pos, 90);
    this.ui.use(this.spot, Math.min(innerWidth - 240, Math.max(20, q.x)), q.y);
  }

  updateGoal(dt) {
    const g = this.goal_;
    if (this.hinted > 0) { this.hinted -= dt; if (this.hinted <= 0 && g) this.ui.goal(g.text, ''); }
    const pos = g?.pos ? (typeof g.pos === 'function' ? g.pos() : g.pos) : null;
    const show = pos && !this.busy && !this.shooting && !this.recording && (this.opt.guide === 'guided' || (this.hinted > 0 && this.opt.guide !== 'none'));
    if (!show) { this.ui.marker(null); return; }
    const q = this.screen(pos, 70);
    q.dist = Math.hypot(pos.x - this.nell.position.x, pos.z - this.nell.position.z);
    if (q.edge) q.y = Math.min(q.y, innerHeight - 130);
    this.ui.marker(q.dist < 1.6 || (this.spot && q.dist < 2.5) ? null : q);
  }

  // ------------------------------------------------------------ boucle
  step(dt) {
    this.t += dt;
    wind.uTime.value += dt;
    if (!this.place) return;
    for (const k of [...this.tasks]) {
      if (k.token !== this.token) continue;
      let done;
      try { done = k.fn(dt); } catch (e) { this.tasks = this.tasks.filter((x) => x !== k); k.reject(e); continue; }
      if (done) { this.tasks = this.tasks.filter((x) => x !== k); k.resolve(done); }
    }
    if (!this.place) return;
    if (this.state && this.place.play) this.state.seconds += dt;
    if (this.nell?.root.parent) { this.movePlayer(dt); this.nell.update(dt); }
    for (const h of this.place.humans) h.update(dt);
    this.place.update?.(dt, this.t);
    this.audio.update(dt);
  }

  frame(now) {
    const ms = now - this.last;
    this.last = now;
    if (this.paused || !this.place) return;
    this.adapt(ms);
    const dt = Math.min(0.05, ms / 1000);
    for (let i = 0; i < this.speed; i++) this.step(dt);
    if (!this.place) return;
    this.placeCamera(dt);
    this.place.eyes?.(this.camera);
    this.camera.updateMatrixWorld();
    if (this.nell?.root.parent && this.place.play) {
      this.updateRecorder(dt * this.speed);
      this.updateSpots();
      this.updateGoal(dt);
      if (this.shooting) {
        this.subject = this.aimed();
        this.ui.photoFrame({ subject: this.subject, text: this.subject?.text ?? '' });
      }
      const m = this.place.mics;
      const K = this.busy ? this.place.keysHud ?? [] : [...(this.debug || document.pointerLockElement ? [] : [['Clic', 'regarder autour']]), ...(this.place.onUse && !this.spot ? [['use', this.place.useLabel ?? 'claquer la langue']] : []), ['book', 'carnet'], ['hint', 'indice'], ...(m ? [['record', this.recording ? 'ranger l’enregistreur' : 'enregistreur'], ['crouch', this.nell.crouch ? 'se relever' : 's’accroupir']] : []), ...(this.place.camera !== false ? [['photo', 'photo']] : [])];
      this.ui.keys(this.ride && !this.busy ? this.ride.keysHud?.() ?? [['forward', 'avancer'], ['left', ''], ['right', 'tourner'], ['use', 'klaxon'], ['Espace', this.ride.auto ? 'reprendre le guidon' : 'conduite facile'], ['hint', 'indice']] : K);
    }
    this.sky.update(dt, this.shot_ && this.place.shadowOnShot !== false ? v1.copy(this.shot_.look).setY(this.nell?.position.y ?? 0) : this.nell?.position ?? this.look);
    this.audio.listen(this.camera.position, this.camera.getWorldDirection(v1));
    this.odd = (this.odd ?? 0) + 1;
    if (this.levelName !== 'low' || this.odd % 2 === 0) this.renderer.shadowMap.needsUpdate = true;
    if (this.post) this.composer.render(dt); else this.renderer.render(this.scene, this.camera);
    if (this.snap) {
      const c = document.createElement('canvas');
      c.width = 360;
      c.height = 240;
      const { width: W, height: H } = this.canvas;
      const w = Math.min(W * 0.82, H * 0.82 * 1.5);
      c.getContext('2d').drawImage(this.canvas, (W - w) / 2, (H - w / 1.5) / 2, w, w / 1.5, 0, 0, 360, 240);
      this.snap(c.toDataURL('image/jpeg', 0.8));
      this.snap = null;
    }
  }
}
