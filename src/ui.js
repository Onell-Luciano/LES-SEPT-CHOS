import { PEOPLE, CLUES, SOUNDS, SPECIES, COAST, PLACES } from './content/notebook.js';
import { STATIONS, RELAYS } from './content/stations.js';
import { SIGNS } from './content/chapitre7.js';
import { handSVG } from './signs.js';
import { bond, load, erase, SLOTS } from './core/state.js';
import { describe } from './core/recorder.js';
import { GROUPS, ACTIONS, keyName, saveOptions } from './options.js';

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const SCENES = { home: 'Tana, à la maison', street: 'Tana, dans la rue', road: 'Sur la route de l’Est', forest: 'Forêt de l’Est', later: 'Trois semaines plus tard', dusk: 'Tana, le soir', end: 'Chapitre 2, Toamasina', arrive: 'Arrivée à Toamasina', quay: 'Sur le quai de Toamasina', downpour: 'L’averse à Toamasina', night: 'La nuit au port', tendays: 'Dix jours plus tard', end2: 'Chapitre 3, SAVA', grove: 'La vanilleraie, à l’aube', yard: 'La cour, le temps long', trace: 'Une odeur dans le carnet', lamps: 'Le contrat, à la lampe', moons: 'Cinq semaines plus tard', end3: 'Chapitre 4, la mangrove', ebb: 'La mangrove, quatre heures du matin', mud: 'Le fond de la mer', flood: 'Le vieux chenal, la nuit', palaver: 'Sous le tamarinier', spring: 'La plus basse mer de l’année', end4: 'Chapitre 5, Menabe', dust: 'Menabe, la piste rouge', giants: 'Trois géants', hollow: 'Le géant creux', sheet: 'La veillée chez Ravo', shoots: 'Les premières pluies', end5: 'Chapitre 6, les Tsingy', gate: 'Au pied des Tsingy', maze: 'Le labyrinthe de pierre', crack: 'La fente', heights: 'Tout en haut des lames', chamber: 'La chambre de pierre', reply: 'Trois semaines plus tard, chez Vony', end6: 'Chapitre 7, Nosy Be', cove: 'Nosy Be, sur la plage', blues: 'La route bleue', reef: 'Sous l’eau, au récif', silence: 'À bord du « Silence »', nightsea: 'Le récif, la nuit', sails: 'L’aube, à la voile', moorings: 'Deux mois plus tard, la baie', end7: 'Chapitre 7 terminé' };

/** Les sept barres du jeu : une onde, une par écho. */
export const waveMark = (cls = '') => `<svg class="mark ${cls}" viewBox="0 0 140 48" aria-hidden="true">${[10, 22, 38, 16, 46, 26, 12].map((h, i) => `<rect x="${i * 20 + 7}" y="${24 - h / 2}" width="5" height="${h}" rx="2.5" style="--i:${i}"/>`).join('')}</svg>`;

export class UI {
  constructor(opt, audio) {
    this.opt = opt;
    this.audio = audio;
    this.root = document.getElementById('ui');
    this.root.innerHTML = `
      <div id="vignette"></div>
      <div id="bars"><i></i><i></i></div>
      <div id="eyes"></div>
      <div id="hud">
        <div id="goal"><span class="pin"></span><p></p><small></small></div>
        <div id="marker"><b></b><span></span></div>
        <div id="use"><kbd></kbd><span></span></div>
        <div id="dir"><svg viewBox="0 0 40 40"><path d="M20 4 L31 26 L20 20 L9 26 Z"/></svg><span></span></div>
        <div id="rec">
          <header><i></i><b>Enregistreur</b><span></span></header>
          <canvas width="520" height="110"></canvas>
          <div class="dial"><u></u><b></b><span></span></div>
          <div class="meter"><label>Ton bruit</label><div><em></em></div></div>
          <p></p>
        </div>
        <div id="keys"></div>
      </div>
      <div id="caps"></div>
      <div id="toast"></div>
      <div id="photo"><i class="a"></i><i class="b"></i><i class="c"></i><i class="d"></i><p></p><small></small></div>
      <div id="echoes"></div>
      <div id="talk"><div class="who"></div><div class="text"></div><div class="more">▾</div></div>
      <div id="choices"></div>
      <div id="pull"><i></i><b></b><kbd></kbd><p></p></div>
      <div id="ring"><i></i><kbd></kbd><p></p></div>
      <div id="sign"><b></b><div></div><p></p></div>
      <div id="thermo"><div class="tube"><u></u><i></i></div><b></b><p></p><div class="time"><em></em></div></div>
      <div id="old"><figure><img alt="La vieille photo de Haja"><i></i></figure><p></p><small></small></div>
      <div id="flash"></div>
      <div id="fade"></div>
      <div id="card"></div>
      <div id="panel"></div>
      <div id="skip"></div>`;
    this.$ = Object.fromEntries([...this.root.querySelectorAll('[id]')].map((e) => [e.id, e]));
    this.shown = {};
    this.rx = this.$.rec.querySelector('canvas').getContext('2d');
    this.levels = new Array(104).fill(0);
    this.applyOptions();
  }

  applyOptions() {
    const s = document.documentElement.style;
    s.setProperty('--ui', this.opt.uiSize);
    s.setProperty('--sub', this.opt.subSize);
    document.body.classList.toggle('contrast', this.opt.contrast);
  }

  on(id, v) { if (this.shown[id] !== v) { this.shown[id] = v; this.$[id].classList.toggle('on', Boolean(v)); } }
  html(id, sel, v) {
    const k = `${id}${sel}`;
    if (this.shown[k] === v) return;
    this.shown[k] = v;
    (sel ? this.$[id].querySelector(sel) : this.$[id]).innerHTML = v;
  }

  key(a) { return keyName(this.opt.keys[a]); }

  // ------------------------------------------------------------ jeu
  goal(text, hint = '') {
    if (text !== this.goalText) { this.goalText = text; this.$.goal.classList.remove('new'); void this.$.goal.offsetWidth; this.$.goal.classList.add('new'); }
    this.html('goal', 'p', esc(text ?? ''));
    this.html('goal', 'small', esc(hint));
    this.on('goal', Boolean(text));
  }

  use(spot, x, y) {
    this.on('use', Boolean(spot));
    if (!spot) return;
    this.html('use', 'kbd', this.key('use'));
    this.html('use', 'span', esc(typeof spot.label === 'function' ? spot.label() : spot.label));
    this.$.use.style.transform = `translate(${Math.round(x)}px,${Math.round(y)}px)`;
  }

  marker(m) {
    this.on('marker', Boolean(m));
    if (!m) return;
    this.$.marker.style.transform = `translate(${m.x.toFixed(1)}px,${m.y.toFixed(1)}px)`;
    this.$.marker.classList.toggle('edge', m.edge);
    this.$.marker.firstElementChild.style.transform = m.edge ? `rotate(${m.angle.toFixed(2)}rad)` : '';
    this.html('marker', 'span', m.dist > 4 ? `${Math.round(m.dist)} m` : '');
  }

  direction(d) {
    this.on('dir', Boolean(d));
    if (!d) return;
    this.$.dir.querySelector('svg').style.transform = `rotate(${d.angle.toFixed(2)}rad)`;
    this.html('dir', 'span', esc(d.text));
  }

  keys(list) { this.html('keys', '', list.map(([a, t]) => `<span><kbd>${esc(a.length > 1 && ACTIONS[a] ? this.key(a) : a)}</kbd>${esc(t)}</span>`).join('')); this.on('keys', list.length); }

  caption(text) {
    if (!this.opt.captions || this.lastCap === text) return;
    this.lastCap = text;
    const e = document.createElement('p');
    e.textContent = `[ ${text} ]`;
    this.$.caps.append(e);
    while (this.$.caps.children.length > 3) this.$.caps.firstChild.remove();
    setTimeout(() => { e.classList.add('out'); setTimeout(() => e.remove(), 500); if (this.lastCap === text) this.lastCap = null; }, 3600);
  }

  toast(title, text = '', icon = 'carnet') {
    const e = document.createElement('div');
    e.innerHTML = `<b>${esc(title)}</b>${text ? `<span>${esc(text)}</span>` : ''}`;
    e.className = icon;
    this.$.toast.append(e);
    while (this.$.toast.children.length > 3) this.$.toast.firstChild.remove();
    setTimeout(() => { e.classList.add('out'); setTimeout(() => e.remove(), 600); }, 4600);
  }

  recorder(r) {
    this.on('rec', Boolean(r));
    if (!r) return;
    const c = this.rx;
    this.levels.push(r.level);
    this.levels.shift();
    c.clearRect(0, 0, 520, 110);
    this.levels.forEach((v, i) => {
      const h = 3 + v * 98;
      c.fillStyle = v > 0.32 && r.sounding ? '#ffb648' : '#f6ead2';
      c.globalAlpha = 0.25 + (i / 104) * 0.75;
      c.fillRect(i * 5, 55 - h / 2, 2.6, h);
    });
    c.globalAlpha = 1;
    this.$.rec.querySelector('em').style.width = `${Math.round(r.noise * 100)}%`;
    this.$.rec.classList.toggle('loud', r.noise > 0.3);
    const f = r.filter;
    this.$.rec.classList.toggle('filter', Boolean(f));
    if (f) {
      this.$.rec.querySelector('.dial b').style.left = `${(f.at * 100).toFixed(1)}%`;
      this.$.rec.querySelector('.dial u').style.cssText = f.mark ? `left:${f.target * 100}%` : 'display:none';
      this.html('rec', '.dial span', `${Math.round(140 + f.at * 320)} Hz`);
    }
    this.html('rec', 'header span', esc(r.name ?? ''));
    this.html('rec', 'p', esc(r.tip));
  }

  photoFrame(p) {
    this.on('photo', Boolean(p));
    document.body.classList.toggle('framing', Boolean(p));
    if (!p) return;
    this.html('photo', 'p', esc(p.text));
    this.html('photo', 'small', `<kbd>Clic</kbd> photographier <kbd>Molette</kbd> zoom <kbd>${this.key('photo')}</kbd> ranger`);
    this.$.photo.classList.toggle('lock', Boolean(p.subject));
  }

  /** Repère de l'effort commun : l'anneau se referme sur le bon moment. */
  pull(k, text, hit) {
    this.on('pull', k !== null);
    if (k === null) return;
    this.$.pull.style.setProperty('--k', k.toFixed(3));
    this.$.pull.classList.toggle('hit', Boolean(hit));
    this.html('pull', 'kbd', this.key('use'));
    this.html('pull', 'p', esc(text));
  }

  /** Anneau d'un geste lent. `lo`/`hi` : la zone dorée où relâcher. */
  ring(o) {
    this.on('ring', Boolean(o));
    if (!o) return;
    const e = this.$.ring;
    e.style.setProperty('--v', Math.min(1, o.v / (o.hi ? 1.14 : 1)).toFixed(3));
    e.style.setProperty('--lo', ((o.lo ?? 0) / 1.14).toFixed(3));
    e.style.setProperty('--hi', ((o.hi ?? 0) / 1.14).toFixed(3));
    e.dataset.state = o.state ?? '';
    e.classList.toggle('high', Boolean(o.high));
    e.classList.toggle('lung', Boolean(o.lung));
    e.dataset.v = o.v.toFixed(3);
    this.html('ring', 'kbd', o.lo ? this.key('use') : '');
    this.html('ring', 'p', esc(o.text));
  }

  /** La cuve : température, zone utile, temps passé dans la bonne eau. */
  /** Un signe de plongée, en grand, avec son sous-titre. */
  sign(id, who = '') {
    this.on('sign', Boolean(id));
    if (!id) return;
    this.html('sign', 'b', esc(who));
    this.html('sign', 'div', handSVG(id));
    this.html('sign', 'p', `[ ${esc(SIGNS[id].is.toLowerCase())} ]`);
  }

  /** Répondre avec les mains : quatre signes, une touche chacun. */
  hands(title) {
    const ids = Object.keys(SIGNS);
    const box = this.$.choices;
    box.innerHTML = `<h3>${esc(title)}</h3><div class="hands">${ids.map((id, i) => `<button data-i="${i}"><kbd>${i + 1}</kbd>${handSVG(id)}<span>${esc(SIGNS[id].is)}</span></button>`).join('')}</div>`;
    box.className = 'on handy';
    const btn = [...box.querySelectorAll('button')];
    let sel = -1;
    let acc = 0;
    const mark = (i) => { sel = Math.min(ids.length - 1, Math.max(0, i)); btn.forEach((b, k) => b.classList.toggle('sel', k === sel)); this.audio.fx('tick'); };
    return new Promise((resolve) => {
      const born = performance.now();
      const end = (i) => { if (performance.now() - born < 250) return; this.picker = null; box.className = ''; this.audio.fx('ok'); resolve(ids[i]); };
      this.picker = {
        key: (e) => {
          const n = /^(Digit|Numpad)([1-4])$/.exec(e.code)?.[2];
          if (n) end(n - 1);
          else if (['ArrowLeft', 'KeyA', this.opt.keys.left].includes(e.code)) mark(sel - 1);
          else if (['ArrowRight', 'KeyD', this.opt.keys.right].includes(e.code)) mark(sel + 1);
          else if (['Enter', 'Space', this.opt.keys.use].includes(e.code) && sel >= 0) end(sel);
        },
        move: (_, dx = 0) => { acc += dx; if (Math.abs(acc) > 60) { mark(sel < 0 ? (acc > 0 ? 0 : 3) : sel + Math.sign(acc)); acc = 0; } },
        click: () => sel >= 0 && end(sel),
        abort: () => { this.picker = null; box.className = ''; resolve(null); },
      };
      btn.forEach((b, i) => { b.onmouseenter = () => mark(i); b.onclick = (e) => { e.stopPropagation(); end(i); }; });
    });
  }

  thermo(o) {
    this.on('thermo', Boolean(o));
    if (!o) return;
    const e = this.$.thermo;
    const y = (t) => Math.min(100, Math.max(0, ((t - 45) / 30) * 100));
    e.dataset.t = o.t.toFixed(2);
    e.className = `on ${o.t > o.hi ? 'hot' : o.t < o.lo ? 'cold' : 'good'}`;
    e.querySelector('i').style.height = `${y(o.t)}%`;
    e.querySelector('u').style.cssText = `bottom:${y(o.lo)}%;height:${y(o.hi) - y(o.lo)}%`;
    this.html('thermo', 'b', `${o.t.toFixed(0)} °C`);
    this.html('thermo', 'p', esc(o.text));
    e.querySelector('em').style.width = `${Math.round(o.k * 100)}%`;
  }

  /** La vieille photo tenue devant soi. `near` : de 0 (loin du compte) à 1 (l'image et le pays se touchent). */
  oldPhoto(o) {
    this.on('old', Boolean(o));
    if (!o) return;
    const e = this.$.old;
    const img = e.querySelector('img');
    if (img.src !== o.src) img.src = o.src;
    e.style.setProperty('--near', o.near.toFixed(3));
    e.style.setProperty('--hold', (o.hold ?? 0).toFixed(3));
    e.style.setProperty('--dx', `${((1 - o.near) * (o.dx ?? 0)).toFixed(1)}px`);
    e.classList.toggle('fits', Boolean(o.fits));
    e.dataset.tip = o.tip ?? '';
    this.html('old', 'p', esc(o.text));
    this.html('old', 'small', o.keys ?? '');
  }

  flash() { if (this.opt.noflash) return; this.$.flash.classList.remove('go'); void this.$.flash.offsetWidth; this.$.flash.classList.add('go'); }
  bars(v) { this.on('bars', v); document.body.classList.toggle('cine', v); }
  fade(v, sec = 1, color = '#0d1412') { const f = this.$.fade; f.style.transition = `opacity ${sec}s ease`; f.style.background = color; f.style.opacity = v; }
  skip(text) { this.html('skip', '', text ? `<kbd>${text[0]}</kbd> ${esc(text[1])}` : ''); this.on('skip', Boolean(text)); }

  /** Le bilan d'un chapitre : les quatre derniers choix, les plus anciens restent dans le carnet. */
  recap(decisions, words) {
    const old = decisions.length - 4;
    const lines = decisions.slice(-4).map((d) => `<li>${d.text}${d.after ? `<small>${d.after}</small>` : ''}</li>`).join('');
    const more = old > 0 ? `<em>${old === 1 ? 'Un choix plus ancien est dans ton carnet.' : `${old} choix plus anciens sont dans ton carnet.`}</em>` : '';
    this.card(`<h2>Ce que l’île a retenu</h2><ul>${lines}</ul>${more}<p>${words} D’autres choix auraient laissé d’autres traces.</p>`, 'end');
  }
  card(html, cls = '') {
    // en partant, le titre garde sa place : il s'efface sans glisser
    if (!html) { this.$.card.classList.remove('on'); return; }
    this.$.card.className = `on ${cls}`;
    this.$.card.innerHTML = html;
  }

  echoWord(i, text) {
    const e = document.createElement('p');
    const [x, y] = [[14, 27], [63, 25], [24, 68], [74, 60], [11, 48], [58, 77], [36, 13]][i];
    e.style.cssText = `left:${x}%;top:${y}%;--r:${((i * 37) % 9) - 4}deg`;
    e.textContent = text;
    this.$.echoes.append(e);
  }
  clearEchoes() { for (const e of [...this.$.echoes.children]) { e.classList.add('out'); setTimeout(() => e.remove(), 1500); } }

  // ------------------------------------------------------------ paroles
  /** Affiche une réplique ; se résout quand le joueur continue. */
  line({ who, text, think }) {
    this.endLine?.();
    const t = this.$.talk;
    this.thinking = Boolean(think);
    t.className = `on ${think ? 'think' : ''} ${who?.startsWith('Voix') ? 'voice' : ''}`;
    t.querySelector('.who').textContent = think ? '' : who;
    const box = t.querySelector('.text');
    box.innerHTML = text.split(' ').map((w) => `<span>${esc(w)}</span>`).join(' ');
    const words = [...box.children];
    let i = 0;
    let done = false;
    const speed = think ? 34 : 46;
    return new Promise((resolve) => {
      const all = () => { while (i < words.length) words[i++].classList.add('in'); done = true; t.classList.add('full'); this.auto = setTimeout(() => (this.opt.auto || think) && finish(), 1500 + text.length * (think ? 42 : 48)); };
      const tick = setInterval(() => {
        if (i >= words.length) { clearInterval(tick); if (!done) all(); return; }
        words[i].classList.add('in');
        if (!think && i % 2 === 0) this.audio.murmur(who);
        i++;
      }, speed);
      const finish = () => { clearInterval(tick); clearTimeout(this.auto); this.advance = null; this.endLine = null; this.thinking = false; resolve(); };
      this.advance = () => { if (!done) { clearInterval(tick); all(); } else { this.audio.fx('tick'); finish(); } };
      this.endLine = finish;
    });
  }

  hush() { this.$.talk.className = ''; }

  /** Liste de choix au clavier, à la souris ou avec la souris capturée. */
  choose(list, { title = '', quote = '', weight = false, cancel } = {}) {
    const box = this.$.choices;
    box.innerHTML = `${title ? `<h3>${esc(title)}</h3>` : ''}${quote ? `<blockquote>${esc(quote)}</blockquote>` : ''}${list.map((c, i) => `<button data-i="${i}"><kbd>${i + 1}</kbd>${c.tone ? `<em>${esc(c.tone)}</em>` : ''}<span>${esc(c.text)}</span></button>`).join('')}${weight ? '<p class="weight">L’île se souviendra de ce choix.</p>' : ''}`;
    box.className = 'on';
    const btn = [...box.querySelectorAll('button')];
    let sel = -1;
    const mark = (i) => { sel = (i + list.length) % list.length; btn.forEach((b, k) => b.classList.toggle('sel', k === sel)); this.audio.fx('tick'); };
    return new Promise((resolve) => {
      const born = performance.now();
      const end = (i) => { if (performance.now() - born < 250) return; this.picker = null; box.className = ''; this.audio.fx('ok'); resolve(i); };
      let acc = 0;
      this.picker = {
        key: (e) => {
          const n = /^(Digit|Numpad)([1-9])$/.exec(e.code)?.[2];
          if (n && n <= list.length) end(n - 1);
          else if (['ArrowDown', 'KeyS'].includes(e.code)) mark(sel + 1);
          else if (['ArrowUp', 'KeyW'].includes(e.code)) mark(sel < 0 ? -1 : sel - 1);
          else if (['Enter', 'Space', this.opt.keys.use].includes(e.code) && sel >= 0) end(sel);
          else if (e.code === 'Escape' && cancel !== undefined) end(cancel);
        },
        move: (dy) => { acc += dy; if (Math.abs(acc) > 38) { mark(sel < 0 ? (acc > 0 ? 0 : -1) : Math.min(list.length - 1, Math.max(0, sel + Math.sign(acc)))); acc = 0; } },
        click: () => sel >= 0 && end(sel),
        abort: () => { this.picker = null; box.className = ''; resolve(-1); },
      };
      btn.forEach((b, i) => { b.onmouseenter = () => mark(i); b.onclick = (e) => { e.stopPropagation(); end(i); }; });
    });
  }

  // ------------------------------------------------------------ énigmes : remettre des cartes dans l'ordre
  puzzle(cards, answer, o = {}) {
    const N = answer.length;
    const T = {
      head: '« Commence sous la pierre.<br>Monte avec le vent.<br>Finis dans la canopée. »', sub: (c) => `prise ${c[1]}`,
      tip: 'Choisis les trois sons, dans l’ordre de la gravure.', bad: 'Elle grésille. Relis la gravure.', near: 'Elle grésille. Les sons bien placés sont en vert.', cls: '', ...o,
    };
    const p = this.$.panel;
    p.className = `on station ${T.cls}`;
    let order = [];
    let tries = 0;
    return new Promise((resolve) => {
      const draw = (state = '') => {
        p.innerHTML = `<div class="cover ${state}">
          <p class="engraved">${T.head}</p>
          <div class="slots">${answer.map((_, i) => i).map((i) => `<span class="${order[i] ? 'full' : ''} ${state === 'wrong' && this.opt.puzzle && order[i] === answer[i] ? 'right' : ''}"><i>${i + 1}</i>${order[i] ? esc(cards[order[i]][0]) : '· · ·'}</span>`).join('')}</div>
          <div class="tapes">${Object.entries(cards).map(([id, c], i) => `<button data-id="${id}" ${order.includes(id) ? 'disabled' : ''}><kbd>${i + 1}</kbd><b>${esc(c[0])}</b><small>${esc(T.sub(c))}</small></button>`).join('')}</div>
          <p class="tip">${state === 'wrong' ? (this.opt.puzzle ? T.near : T.bad) : T.tip}</p></div>`;
        p.querySelectorAll('[data-id]').forEach((b) => { b.onclick = () => put(b.dataset.id); });
      };
      const put = (id) => {
        if (order.length === N || order.includes(id)) return;
        order.push(id);
        this.audio.fx('tick');
        if (!o.head) this.onTape?.(id);
        draw();
        if (order.length < N) return;
        setTimeout(() => {
          if (order.every((x, i) => x === answer[i])) { draw('open'); this.audio.fx('good'); this.panelKey = null; setTimeout(() => { p.className = ''; resolve(tries); }, 1500); return; }
          tries++;
          this.audio.fx('crackle');
          draw('wrong');
          setTimeout(() => { order = []; draw(tries ? 'again' : ''); }, 2300);
        }, 700);
      };
      this.panelKey = (e) => { const n = /^(Digit|Numpad)([1-9])$/.exec(e.code)?.[2]; if (n && n <= N) put(Object.keys(cards)[n - 1]); };
      draw();
    });
  }

  // ------------------------------------------------------------ carnet
  notebook(state, tab = 'carte') {
    const p = this.$.panel;
    p.className = 'on book';
    this.audio.fx('paper');
    const TABS = { carte: 'Carte', gens: 'Rencontres', sons: 'Sons', photos: 'Photos', indices: 'Indices', choix: 'Choix', vivant: 'Atlas vivant' };
    const page = {
      carte: () => this.map(state),
      gens: () => (state.met.length ? state.met.map((k) => `<article><h4>${esc(PEOPLE[k][0])}</h4><p>${esc(PEOPLE[k][1])}</p>${['noro', 'tsiory', 'aina', 'ranaivo', 'bako', 'solo', 'vola', 'randria', 'hery', 'perline', 'rivo', 'fara', 'tovo', 'zaina', 'lanto', 'nirina', 'saholy', 'ravo', 'joela', 'fano', 'toky', 'mirana', 'vony', 'mamy', 'zaliha', 'tiana', 'rado'].includes(k) ? `<em>${esc(bond(state, k))}</em>` : ''}</article>`).join('') : '<p class="empty">Encore personne ce matin.</p>'),
      sons: () => (Object.keys(state.sounds).length ? Object.entries(state.sounds).map(([k, q]) => `<article class="tape"><button data-play="${k}" aria-label="Écouter">▶</button><div><h4>${esc(SOUNDS[k][0])}</h4><p>${esc(SOUNDS[k][1])}${q ? `, prise ${describe(q)}` : ''}</p></div></article>`).join('') : '<p class="empty">Le silence, pour l’instant.</p>'),
      photos: () => (state.photos.length ? `<div class="pics">${state.photos.map((f, i) => `<figure style="--r:${((i * 53) % 7) - 3}deg"><img src="${f.src}" alt="${esc(f.text)}"><figcaption>${esc(f.text)}</figcaption></figure>`).join('')}</div>` : '<p class="empty">Aucune photo. Rien ne presse.</p>'),
      indices: () => (state.clues.length ? state.clues.map((k) => `<article><p>${esc(CLUES[k])}</p></article>`).join('') : '<p class="empty">Rien d’étrange. Encore.</p>'),
      choix: () => (state.decisions.length ? state.decisions.map((d) => `<article><p>${esc(d.text)}</p>${d.after ? `<p class="after">↳ ${esc(d.after)}</p>` : '<p class="after wait">La suite n’est pas encore écrite.</p>'}</article>`).join('') : '<p class="empty">Je n’ai encore rien décidé d’important.</p>'),
      vivant: () => (state.species.length ? state.species.map((k) => `<article><h4>${esc(SPECIES[k][0])}</h4><p>${esc(SPECIES[k][1])}</p></article>`).join('') : '<p class="empty">Je n’ai encore rien vu de sauvage, à part les moineaux.</p>'),
    };
    const draw = (t) => {
      p.innerHTML = `<div class="sheet"><nav>${Object.entries(TABS).map(([k, v]) => `<button data-t="${k}" class="${k === t ? 'sel' : ''}">${v}</button>`).join('')}</nav><section class="p-${t}"><h2>${TABS[t]}</h2>${page[t]()}</section><button class="close" aria-label="Fermer">Fermer <kbd>${this.key('book')}</kbd></button></div>`;
      p.querySelectorAll('[data-t]').forEach((b) => { b.onclick = () => { this.audio.fx('paper'); draw(b.dataset.t); }; });
      p.querySelectorAll('[data-play]').forEach((b) => { b.onclick = () => this.onTape?.(b.dataset.play); });
      p.querySelector('.close').onclick = () => this.closePanel();
    };
    draw(tab);
    return this.panelOpen();
  }

  map(state) {
    const X = (lon) => (lon - 43) * 40 + 14;
    const Y = (lat) => (-11.7 - lat) * 42 + 10;
    const pts = COAST.map(([a, b]) => [X(a), Y(b)]);
    const d = pts.map(([x, y], i) => { const n = pts[(i + 1) % pts.length]; return `${i ? '' : `M${((x + pts.at(-1)[0]) / 2).toFixed(1)} ${((y + pts.at(-1)[1]) / 2).toFixed(1)}`}Q${x.toFixed(1)} ${y.toFixed(1)} ${((x + n[0]) / 2).toFixed(1)} ${((y + n[1]) / 2).toFixed(1)}`; }).join('');
    const gone = state.flags.carnet;
    const seven = ['cove', 'blues', 'reef', 'silence', 'nightsea', 'sails', 'moorings', 'end7'].includes(state.scene);
    const six = seven || ['gate', 'maze', 'crack', 'heights', 'chamber', 'reply', 'end6'].includes(state.scene);
    const five = six || ['dust', 'giants', 'hollow', 'sheet', 'shoots', 'end5'].includes(state.scene);
    const four = five || ['ebb', 'mud', 'flood', 'palaver', 'spring', 'end4'].includes(state.scene);
    const three = four || ['grove', 'yard', 'trace', 'lamps', 'moons', 'end3'].includes(state.scene);
    const two = three || ['arrive', 'quay', 'downpour', 'night', 'tendays', 'end2'].includes(state.scene);
    const east = two || ['road', 'forest', 'later', 'dusk', 'end'].includes(state.scene);
    const done = three || ['tendays', 'end2'].includes(state.scene);
    const west = four || state.scene === 'end3' || state.clues.includes('seaHour');
    const [px, py] = [X(PLACES.toamasina[1]), Y(PLACES.toamasina[2])];
    const [sx, sy] = [X(PLACES.sava[1]), Y(PLACES.sava[2])];
    const [T, E] = [PLACES.tana, PLACES.est];
    const at = (p) => [X(p[1]), Y(p[2])];
    const [tx, ty] = at(T);
    const [gx, gy] = at(PLACES.mangrove);
    const [ma, mb] = at(PLACES.menabe);
    const [ka, kb] = at(PLACES.tsingy);
    const [na, nb] = at(PLACES.nosybe);
    const [ex, ey] = at(E);
    return `<div class="map"><svg viewBox="0 0 330 610">
      <path d="${d}Z" class="isle"/><path d="M196 90 C190 200 178 300 160 420 S140 520 128 560" class="ridge"/>
      ${east || gone ? `<path d="M${tx} ${ty} Q${(tx + ex) / 2 + 6} ${ty - 15} ${ex} ${ey}" class="trail"/><circle cx="${ex}" cy="${ey}" r="6" class="${east ? 'been' : 'next'}"/><text x="${ex - 6}" y="${ey - 13}">Forêt de l’Est</text>` : ''}
      <circle cx="${tx}" cy="${ty}" r="6" class="been"/><text x="${tx - 8}" y="${ty + 5}" text-anchor="end">Tana</text>
      ${state.scene === 'end' || state.scene === 'dusk' ? `<circle cx="${X(49.4)}" cy="${Y(-18.15)}" r="6" class="next"/><text x="${X(49.4) - 4}" y="${Y(-18.15) + 24}" text-anchor="end">Toamasina ?</text>` : ''}
      ${two ? `<path d="M${ex} ${ey} Q${(ex + px) / 2 + 5} ${(ey + py) / 2 + 9} ${px} ${py}" class="trail"/><circle cx="${px}" cy="${py}" r="6" class="been"/><text x="${px - 9}" y="${py - 9}" text-anchor="end">Toamasina</text>` : ''}
      ${done ? `<path d="M${px} ${py} Q${sx + 14} ${(py + sy) / 2} ${sx} ${sy}" class="trail"/><circle cx="${sx}" cy="${sy}" r="6" class="${three ? 'been' : 'next'}"/><text x="${sx - 10}" y="${sy + 4}" text-anchor="end">SAVA${three ? '' : ' ?'}</text>` : ''}
      ${west ? `<circle cx="${X(46.3)}" cy="${Y(-15.85)}" r="6" class="${four ? 'been' : 'next'}"/><text x="${X(46.3) + 2}" y="${Y(-15.85) + 26}" text-anchor="middle">La mangrove${four ? '' : ' ?'}</text>` : ''}
      ${four ? `<path d="M${sx} ${sy} Q${(sx + X(46.3)) / 2} ${sy - 26} ${X(46.3)} ${Y(-15.85)}" class="trail"/>` : ''}
      ${five ? `<path d="M${gx} ${gy} Q${gx - 34} ${(gy + mb) / 2} ${ma} ${mb}" class="trail"/>` : ''}
      ${five || state.clues.includes('giants') ? `<circle cx="${ma}" cy="${mb}" r="6" class="${five ? 'been' : 'next'}"/><text x="${ma + 11}" y="${mb + 5}">Menabe${five ? '' : ' ?'}</text>` : ''}
      ${six ? `<path d="M${ma} ${mb} Q${ma + 34} ${(mb + kb) / 2} ${ka} ${kb}" class="trail"/>` : ''}
      ${six || state.clues.includes('tsingy') ? `<circle cx="${ka}" cy="${kb}" r="6" class="${six ? 'been' : 'next'}"/><text x="${ka + 11}" y="${kb + 5}">Tsingy${six ? '' : ' ?'}</text>` : ''}
      ${seven ? `<path d="M${ka} ${kb} Q${ka + 40} ${(kb + nb) / 2 + 10} ${na} ${nb}" class="trail"/>` : ''}
      ${seven || state.clues.includes('nosy') ? `<circle cx="${na}" cy="${nb}" r="6" class="${seven ? 'been' : 'next'}"/><text x="${na - 10}" y="${nb - 6}" text-anchor="end">Nosy Be${seven ? '' : ' ?'}</text>` : ''}
      </svg><div class="notes">${gone ? '<p>VATO, dessiné à la main : sept stations, pas une de plus.</p><p class="big">« Le huitième n’a jamais été installé. »</p>' + this.stations(state) : '<p>Trois punaises. Il y a de la place pour d’autres.</p>'}<p>${Object.keys(state.sounds).length ? `Sons gardés : ${Object.keys(state.sounds).length}` : ''}</p></div></div>`;
  }

  /** Les sept stations, et à part, les relais secondaires. */
  stations(state) {
    const relays = RELAYS.filter((r) => r.found(state));
    return `<ol class="seven">${STATIONS.map((q) => (q.found(state) ? `<li class="got"><b>${q.n}</b><span>${esc(q.name)}<small>${esc(q.place)}</small></span></li>` : `<li><b>${q.n}</b><span>?</span></li>`)).join('')}</ol>${relays.length ? `<p class="relays"><i></i>${relays.length > 1 ? 'Relais secondaires' : 'Relais secondaire'} : ${relays.map((r) => `${esc(r.name)} <small>(${esc(r.place)})</small>`).join(', ')}</p>` : ''}`;
  }

  panelOpen() { return new Promise((resolve) => { this.panelDone = resolve; }); }
  closePanel(v) {
    if (!this.panelDone) return;
    const r = this.panelDone;
    this.panelDone = null;
    this.panelKey = null;
    this.$.panel.className = '';
    this.$.panel.innerHTML = '';
    r(v);
  }

  // ------------------------------------------------------------ menus
  menu({ slot, onChange }) {
    const p = this.$.panel;
    const draw = (view = 'main') => {
      const saves = Array.from({ length: SLOTS }, (_, i) => load(i + 1));
      const last = saves.map((s, i) => [s, i + 1]).filter(([s]) => s && s.scene !== 'end7').sort((a, b) => b[0].date - a[0].date)[0];
      p.className = 'on title';
      const when = (s) => new Date(s.date).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' });
      const body = {
        main: () => `<div class="acts">
          ${last ? `<button data-a="continue" class="lead">Continuer <small>${esc(SCENES[last[0].scene])}</small></button>` : ''}
          <button data-a="new" class="${last ? '' : 'lead'}">Nouvelle histoire</button>
          ${saves.some(Boolean) ? '<button data-a="slots">Carnets</button>' : ''}
          <button data-a="options">Options</button><button data-a="how">Comment jouer</button></div>`,
        slots: () => `<h2>Tes carnets</h2><div class="slots3">${saves.map((s, i) => `<div>${s ? `<b>${esc(SCENES[s.scene])}</b><small>${when(s)}, ${Math.max(1, Math.round(s.seconds / 60))} min</small><button data-load="${i + 1}">Ouvrir</button><button data-del="${i + 1}" class="quiet">Effacer</button>` : `<b>Carnet vierge</b><small>Rien d’écrit</small><button data-new="${i + 1}">Commencer</button>`}</div>`).join('')}</div><button data-a="main" class="back">Retour</button>`,
        full: () => `<h2>Tes trois carnets sont pleins</h2><p>Choisis celui que tu veux recommencer. Son histoire sera remplacée.</p><div class="slots3">${saves.map((s, i) => `<div><b>${esc(SCENES[s?.scene] ?? 'Carnet vierge')}</b><small>${s ? when(s) : ''}</small><button data-new="${i + 1}">Remplacer</button></div>`).join('')}</div><button data-a="main" class="back">Retour</button>`,
        how: () => `${this.howTo()}<button data-a="main" class="back">Retour</button>`,
      };
      p.innerHTML = `<div class="front ${view}"><header>${waveMark()}<h1><small>Madagascar</small>Les Sept Échos</h1><p class="motto">Écoute avant de choisir.</p></header>${body[view]()}</div>`;
      const act = {
        continue: () => done({ slot: last[1], state: last[0] }),
        new: () => { const free = saves.findIndex((s) => !s); if (free < 0) draw('full'); else done({ slot: free + 1 }); },
        slots: () => draw('slots'), main: () => draw(), how: () => draw('how'),
        options: () => this.options(onChange, () => draw()),
      };
      p.querySelectorAll('[data-a]').forEach((b) => { b.onclick = () => { this.audio.fx('ok'); act[b.dataset.a](); }; });
      p.querySelectorAll('[data-load]').forEach((b) => { b.onclick = () => done({ slot: Number(b.dataset.load), state: saves[b.dataset.load - 1] }); });
      p.querySelectorAll('[data-new]').forEach((b) => { b.onclick = () => done({ slot: Number(b.dataset.new) }); });
      p.querySelectorAll('[data-del]').forEach((b) => { b.onclick = () => { if (b.dataset.sure) { erase(Number(b.dataset.del)); draw('slots'); } else { b.dataset.sure = 1; b.textContent = 'Vraiment effacer ?'; } }; });
    };
    let resolve;
    const done = (v) => { p.className = ''; p.innerHTML = ''; resolve(v); };
    draw();
    return new Promise((r) => { resolve = r; });
  }

  howTo() {
    const k = (a) => `<kbd>${esc(this.key(a))}</kbd>`;
    return `<h2>Comment jouer</h2><div class="how">
      <p>${k('forward')}${k('left')}${k('back')}${k('right')} <span>marcher, et la souris pour regarder</span></p>
      <p>${k('use')} <span>parler, prendre, ouvrir ce que tu regardes</span></p>
      <p>${k('run')} <span>courir</span> ${k('crouch')} <span>s’accroupir, plus silencieux</span></p>
      <p>${k('record')} <span>sortir l’enregistreur</span> ${k('photo')} <span>l’appareil photo</span></p>
      <p>${k('book')} <span>ouvrir le carnet</span> ${k('hint')} <span>demander un indice</span></p>
      <p><kbd>1</kbd><kbd>2</kbd><kbd>3</kbd> <span>répondre, ou la souris et un clic</span></p>
      <p><kbd>Échap</kbd> <span>pause</span></p></div>
      <p class="note">Il n’y a pas de mauvaise réponse et pas de chronomètre. En haut à gauche, l’objectif te dit toujours quoi faire.</p>`;
  }

  pause({ onChange, scene }) {
    const p = this.$.panel;
    const draw = (view = 'main') => {
      p.className = 'on pause';
      p.innerHTML = `<div class="front small"><header>${waveMark()}<h2>Pause</h2><p class="motto">${esc(SCENES[scene] ?? '')}</p></header>${view === 'how' ? `${this.howTo()}<button data-a="main" class="back">Retour</button>` : `<div class="acts"><button data-a="resume" class="lead">Reprendre</button><button data-a="book">Carnet</button><button data-a="options">Options</button><button data-a="how">Comment jouer</button><button data-a="quit">Menu principal <small>reprise au début de cette étape</small></button></div>`}</div>`;
      const act = { resume: () => this.closePanel('resume'), book: () => this.closePanel('book'), quit: () => this.closePanel('quit'), how: () => draw('how'), main: () => draw(), options: () => this.options(onChange, () => draw()) };
      p.querySelectorAll('[data-a]').forEach((b) => { b.onclick = () => { this.audio.fx('ok'); act[b.dataset.a](); }; });
    };
    draw();
    return this.panelOpen();
  }

  options(onChange, back) {
    const p = this.$.panel;
    const o = this.opt;
    let tab = 0;
    const done = () => { this.panelKey = null; saveOptions(o); back(); };
    const draw = () => {
      p.className = 'on options';
      const [, list] = GROUPS[tab];
      p.innerHTML = `<div class="sheet opts"><nav>${GROUPS.map(([t], i) => `<button data-t="${i}" class="${i === tab ? 'sel' : ''}">${t}</button>`).join('')}</nav><section><h2>${GROUPS[tab][0]}</h2>
        ${list.map((x) => `<div class="opt"><label for="o-${x.id}">${esc(x.label)}${x.help ? `<small>${esc(x.help)}</small>` : ''}</label>${
    x.type === 'range' ? `<span><input id="o-${x.id}" type="range" min="${x.min}" max="${x.max}" step="${x.step}" value="${o[x.id]}"><output>${x.fmt(o[x.id])}</output></span>`
      : x.type === 'toggle' ? `<button id="o-${x.id}" data-tog="${x.id}" class="tog ${o[x.id] ? 'yes' : ''}" role="switch" aria-checked="${o[x.id]}">${o[x.id] ? 'Oui' : 'Non'}</button>`
        : `<span class="seg">${x.choices.map(([v, t]) => `<button data-pick="${x.id}" data-v="${v}" class="${o[x.id] === v ? 'sel' : ''}">${t}</button>`).join('')}</span>`}</div>`).join('')}
        ${tab === 3 ? `<h3>Touches</h3><div class="binds">${Object.entries(ACTIONS).map(([a, [t]]) => `<div><span>${t}</span><button data-bind="${a}"><kbd>${esc(keyName(o.keys[a]))}</kbd></button></div>`).join('')}</div>` : ''}
        </section><button class="close">Terminé</button></div>`;
      const changed = () => { this.applyOptions(); this.audio.volumes(); saveOptions(o); onChange?.(); };
      p.querySelectorAll('[data-t]').forEach((b) => { b.onclick = () => { tab = Number(b.dataset.t); draw(); }; });
      p.querySelectorAll('input').forEach((e) => { e.oninput = () => { const x = list.find((q) => `o-${q.id}` === e.id); o[x.id] = Number(e.value); e.nextElementSibling.textContent = x.fmt(o[x.id]); changed(); }; });
      p.querySelectorAll('[data-tog]').forEach((b) => { b.onclick = () => { o[b.dataset.tog] = !o[b.dataset.tog]; changed(); draw(); }; });
      p.querySelectorAll('[data-pick]').forEach((b) => { b.onclick = () => { o[b.dataset.pick] = b.dataset.v; changed(); draw(); }; });
      p.querySelectorAll('[data-bind]').forEach((b) => {
        b.onclick = () => {
          b.innerHTML = '<kbd>appuie…</kbd>';
          this.panelKey = (e) => {
            this.panelKey = null;
            if (e.code !== 'Escape') {
              const other = Object.keys(o.keys).find((k) => o.keys[k] === e.code); // échange si la touche est prise
              if (other) o.keys[other] = o.keys[b.dataset.bind];
              o.keys[b.dataset.bind] = e.code;
              changed();
            }
            draw();
          };
        };
      });
      p.querySelector('.close').onclick = done;
    };
    draw();
  }
}
