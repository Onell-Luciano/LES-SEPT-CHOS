// Les gestes des chapitres 3 à 7 : trier, lire entre les lignes, reconnaître un nœud, lire l'eau. Aucun chronomètre, aucun échec définitif.
import { BINS, BUNDLES, CLAUSES, FAMILIES, PODS } from './content/chapitre3.js';
import { SHEET } from './content/chapitre5.js';
import { LEDGER, told } from './content/chapitre6.js';
import { QUIZ, SIGNS } from './content/chapitre7.js';
import { handSVG } from './signs.js';
import { NOTCH, ROUTE, TIDE, levelAt, passable } from './content/chapitre4.js';

const digit = (e) => Number(/^(Digit|Numpad)([1-9])$/.exec(e.code)?.[2] ?? 0);
const later = (ms) => new Promise((r) => setTimeout(r, ms));

function open(ui, cls) {
  const p = ui.$.panel;
  p.className = `on geste ${cls}`;
  return { p, close: () => { ui.panelKey = null; p.className = ''; p.innerHTML = ''; } };
}

/** Une gousse dessinée : longueur, couleur, éclat, fente, givre ou moisi. */
export function podSVG({ len, tone, split, white }) {
  const x0 = 60;
  const x1 = x0 + 620 * len;
  const [a, b, c] = tone === 'black' ? ['#1d100b', '#3b2117', '#8a5f48'] : ['#6b2f1c', '#97492c', '#c37a4f'];
  const end = split ? x1 - 95 : x1;
  const Y = (x) => 92 + Math.sin(((x - x0) / 680) * 2.6) * -26;
  const line = (from, to, dy = 0) => { let d = ''; for (let i = 0; i <= 16; i++) { const x = from + ((to - from) * i) / 16; d += `${i ? 'L' : 'M'}${x.toFixed(1)} ${(Y(x) + dy).toFixed(1)}`; } return d; };
  const hook = `M${x0} ${Y(x0)} C${x0 - 26} ${Y(x0) + 2} ${x0 - 40} ${Y(x0) - 14} ${x0 - 34} ${Y(x0) - 34}`;
  let spots = '';
  for (let i = 0; i < 26; i++) {
    const x = x0 + 70 + ((i * 137.5) % (end - x0 - 130));
    const y = Y(x) + ((i * 7) % 17) - 9;
    if (white === 'mould' && i < 11) spots += `<ellipse cx="${x}" cy="${y}" rx="${9 + (i % 4) * 4}" ry="${6 + (i % 3) * 2}" fill="#cfd3c2" opacity=".72" filter="url(#soft)"/>`;
    if (white === 'frost') spots += `<g class="star" style="--i:${i}" transform="translate(${x} ${y}) rotate(${i * 31})" stroke="#fdfdff" stroke-width="1.5" stroke-linecap="round"><path d="M-7 0H7M0 -7V7M-4 -4L4 4"/></g>`;
  }
  const wrinkle = tone === 'red' ? [-6, 0, 6].map((d) => `<path d="${line(x0 + 30, end - 20, d)}" stroke="#4c1f12" stroke-width="1.6" opacity=".6" stroke-dasharray="26 9 40 14"/>`).join('') : `<path d="${line(x0 + 20, end - 14, -6)}" stroke="${c}" stroke-width="4" opacity=".75"/><path d="${line(x0 + 60, end - 120, -7)}" stroke="#e9cdb6" stroke-width="1.8" opacity=".7"/>`;
  const tips = split ? `<path d="M${end - 4} ${Y(end)}Q${end + 45} ${Y(end) - 5} ${x1} ${Y(end) - 32}M${end - 4} ${Y(end)}Q${end + 45} ${Y(end) + 6} ${x1 - 6} ${Y(end) + 30}" stroke="${b}" stroke-width="12"/><path d="M${end} ${Y(end)}Q${end + 45} ${Y(end) - 1} ${x1 - 8} ${Y(end) - 25}M${end} ${Y(end)}Q${end + 45} ${Y(end) + 2} ${x1 - 14} ${Y(end) + 23}" stroke="#d8b46a" stroke-width="4"/>` : '';
  return `<svg viewBox="0 0 740 170" class="pod"><defs><filter id="soft"><feGaussianBlur stdDeviation="3"/></filter></defs><g fill="none" stroke-linecap="round"><path d="${line(x0, end, 10)}" stroke="#3a2412" stroke-width="26" opacity=".22"/><path d="${hook}" stroke="${a}" stroke-width="13"/><path d="${line(x0, end)}" stroke="${a}" stroke-width="27"/><path d="${line(x0, end, -3)}" stroke="${b}" stroke-width="17"/>${tips}${wrinkle}</g>${spots}</svg>`;
}

/** Les quatre signes de Tiana : d'abord regarder, ensuite s'en servir. Renvoie la première erreur, ou null. */
export async function learnSigns(ui) {
  const { p, close } = open(ui, 'signs');
  const ids = Object.keys(SIGNS);
  const grid = (cls = {}) => ids.map((id, i) => `<button data-n="${i}" class="${cls[id] ?? ''}"><kbd>${i + 1}</kbd>${handSVG(id)}<b>${SIGNS[id].is}</b><small>${SIGNS[id].how}</small></button>`).join('');
  p.innerHTML = `<div class="board"><header><h2>Quatre signes, pas un de plus</h2></header><p class="says">Regarde-les bien. Attention au pouce : il ne veut pas dire « super ».</p><div class="four">${grid()}</div><footer><button class="done">J’ai regardé <kbd>Entrée</kbd></button></footer></div>`;
  await new Promise((r) => { ui.panelKey = (e) => { if (['Enter', 'Space', 'NumpadEnter'].includes(e.code)) r(); }; p.querySelector('.done').onclick = r; });
  let first = null;
  for (const [n, q] of QUIZ.entries()) {
    let says = q.ask;
    const cls = {};
    for (;;) {
      p.innerHTML = `<div class="board"><header><h2>Réponds avec les mains</h2><b>${n + 1} / ${QUIZ.length}</b></header><p class="says">${says}</p><div class="four">${grid(cls)}</div></div>`;
      const i = await new Promise((r) => { ui.panelKey = (e) => { const d = digit(e); if (d >= 1 && d <= 4) r(d - 1); }; p.querySelectorAll('[data-n]').forEach((b) => { b.onclick = () => r(Number(b.dataset.n)); }); });
      ui.panelKey = () => {};
      const id = ids[i];
      if (id === q.ok) { cls[id] = 'ok'; p.querySelector(`[data-n="${i}"]`).classList.add('ok'); p.querySelector('.says').textContent = ['Tiana sourit avec les deux mains.', 'Tiana la voit. Elle te fait un rond.', 'Vous remontez, tranquillement.'][n]; ui.audio.fx('good'); await later(1500); break; }
      first ??= id;
      cls[id] = 'bad';
      ui.audio.fx('bad');
      says = `${q.no[id]} Essaie encore.`;
    }
  }
  close();
  return first;
}

/** Trier huit gousses avec Perline. Renvoie le nombre d'hésitations. */
export async function sortPods(ui, pods = PODS) {
  const { p, close } = open(ui, 'sort');
  let miss = 0;
  const count = [0, 0, 0, 0];
  for (const [n, pod] of pods.entries()) {
    let tip = n ? 'Et celle-ci ?' : 'Regarde la couleur, le bout, et le blanc.';
    let bad = 0;
    let dirty = false;
    for (;;) {
      p.innerHTML = `<div class="board"><header><h2>La table de Perline</h2><b>${n + 1} / ${pods.length}</b></header>
        <div class="cloth ${bad ? 'no' : 'new'}">${podSVG(pod)}<i class="ruler"></i></div>
        <p class="says">${tip}</p>
        <div class="bins">${BINS.map(([t, s], i) => `<button data-n="${i + 1}" class="${bad === i + 1 ? 'bad' : ''}"><kbd>${i + 1}</kbd><b>${t}</b><small>${s}</small><u>${'<i></i>'.repeat(count[i])}</u></button>`).join('')}</div></div>`;
      const pick = await new Promise((r) => { ui.panelKey = (e) => { const d = digit(e); if (d >= 1 && d <= 4) r(d); }; p.querySelectorAll('[data-n]').forEach((b) => { b.onclick = () => r(Number(b.dataset.n)); }); });
      ui.panelKey = () => {};
      if (pick !== pod.bin) {
        if (!dirty) miss++;
        dirty = true;
        bad = pick;
        ui.audio.fx('bad');
        tip = pod.white === 'mould' ? 'Regarde ce blanc. Il brille, ou il dort ?' : pod.white === 'frost' ? 'Ce blanc-là brille. Ce n’est pas un défaut, c’est une médaille.' : pod.split ? 'Regarde le bout. Il est ouvert ou fermé ?' : pod.tone === 'red' ? 'Regarde la couleur. Elle tire sur le roux, non ?' : 'Elle est noire, souple et fermée. Qu’est-ce que tu lui reproches ?';
        continue;
      }
      count[pick - 1]++;
      ui.audio.fx('pod');
      p.querySelector('.says').textContent = pod.note;
      p.querySelector('.cloth').className = 'cloth out';
      p.querySelector(`[data-n="${pick}"]`).classList.add('ok');
      await later(1500);
      break;
    }
  }
  ui.audio.fx('good');
  await later(500);
  close();
  return miss;
}

/** Lire le contrat une deuxième fois : trouver les trois phrases qui retirent quelque chose. */
export async function readContract(ui) {
  const { p, close } = open(ui, 'paper');
  const traps = CLAUSES.filter((c) => c.trap).length;
  const seen = new Set();
  await new Promise((resolve) => {
    const found = () => [...seen].filter((i) => CLAUSES[i].trap).length;
    const draw = (last = -1) => {
      const f = found();
      p.innerHTML = `<div class="contract"><header><small>Entre la Société et la Coopérative</small><h2>Contrat d’image</h2><p>Première lecture : tout va bien. Deuxième lecture : trouve les trois phrases qui retirent quelque chose aux gens.</p></header>
        <ol>${CLAUSES.map((c, i) => `<li class="${seen.has(i) ? (c.trap ? 'trap' : 'fine') : ''} ${i === last ? 'last' : ''}"><button data-n="${i}">${c.text}</button>${seen.has(i) ? `<em>${c.note}</em>` : ''}</li>`).join('')}</ol>
        <footer><span>${'<i class="on"></i>'.repeat(f)}${'<i></i>'.repeat(traps - f)}</span>${f === traps ? '<button class="done">Reposer le papier <kbd>Entrée</kbd></button>' : '<small>Clique sur une phrase, ou tape son numéro.</small>'}</footer></div>`;
      p.querySelectorAll('[data-n]').forEach((b) => { b.onclick = () => look(Number(b.dataset.n)); });
      const d = p.querySelector('.done');
      if (d) d.onclick = resolve;
    };
    const look = (i) => {
      if (!CLAUSES[i] || seen.has(i)) return;
      seen.add(i);
      ui.audio.fx(CLAUSES[i].trap ? 'ok' : 'paper');
      draw(i);
    };
    ui.panelKey = (e) => { const d = digit(e); if (d) look(d - 1); else if (['Enter', 'Space'].includes(e.code) && found() === traps) resolve(); };
    ui.audio.fx('paper');
    draw();
  });
  ui.audio.fx('paper');
  close();
}

/** Le nœud de chaque famille, dessiné. */
export function knotSVG(n) {
  const S = 'stroke="#e9cf92" stroke-width="7" stroke-linecap="round" fill="none"';
  const band = (x) => `<path d="M${x} 24Q${x + 7} 50 ${x} 76" ${S}/>`;
  const k = [band(74) + band(90), `<path d="M66 26L100 74M100 26L66 74" ${S}/>`, `${band(82)}<path d="M84 30C60 2 104 -6 88 28" ${S}/><path d="M84 30L66 14M88 28L108 16" ${S}/>`, band(66) + band(82) + band(98)][n - 1];
  return `<svg viewBox="0 -8 164 108"><g stroke-linecap="round" fill="none"><path d="M18 58H146" stroke="#2b1610" stroke-width="34"/><path d="M14 44H150" stroke="#432519" stroke-width="13"/><path d="M20 38H144" stroke="#8a5f48" stroke-width="3" opacity=".7"/></g>${k}</svg>`;
}

/** Rendre chaque botte de la caisse à sa famille. */
export async function matchKnots(ui) {
  const { p, close } = open(ui, 'knots');
  const done = [];
  let tip = 'Regarde le nœud, puis cherche le même dans le registre.';
  let bad = 0;
  while (done.length < BUNDLES.length) {
    const n = done.length;
    p.innerHTML = `<div class="board"><header><h2>Le registre des nœuds</h2><b>Botte ${n + 1} / ${BUNDLES.length}</b></header>
      <div class="cloth ${bad ? 'no' : 'new'}">${knotSVG(BUNDLES[n])}</div><p class="says">${tip}</p>
      <div class="bins">${FAMILIES.map(([f, d], i) => `<button data-n="${i + 1}" class="${bad === i + 1 ? 'bad' : ''}"><kbd>${i + 1}</kbd><b>${f}</b>${knotSVG(i + 1)}<small>${d}</small><u>${'<i></i>'.repeat(done.filter((x) => x === i + 1).length)}</u></button>`).join('')}</div></div>`;
    const pick = await new Promise((r) => { ui.panelKey = (e) => { const d = digit(e); if (d >= 1 && d <= 4) r(d); }; p.querySelectorAll('[data-n]').forEach((b) => { b.onclick = () => r(Number(b.dataset.n)); }); });
    ui.panelKey = () => {};
    if (pick !== BUNDLES[n]) { bad = pick; ui.audio.fx('bad'); tip = `Non, ${FAMILIES[pick - 1][0]} fait ${FAMILIES[pick - 1][1]}. Compte encore.`; continue; }
    bad = 0;
    done.push(pick);
    ui.audio.fx('raffia');
    p.querySelector(`[data-n="${pick}"]`).classList.add('ok');
    tip = ['Une. Écrite « rouge », et elle est noire.', 'Deux. Celle-là est bien notée.', 'Trois. Une ligne trop haut dans le cahier.', 'Quatre. Et voilà l’autre ligne.', ''][n];
    await later(900);
  }
  ui.audio.fx('good');
  close();
}

// ------------------------------------------------------------ chapitre 4 : l'heure, le crabe, le chenal
export const clock = (h) => `${Math.floor(h)} h ${String(Math.round((h % 1) * 60)).padStart(2, '0')}`;

/** Le tableau de Fara : à quelle heure l'eau passe la marche sans cogner la branche ? Renvoie l'heure choisie. */
export async function tideClock(ui) {
  const { p, close } = open(ui, 'tide');
  const Y = (m) => 178 - m * 66;
  let h = TIDE.start;
  let said = '';
  const help = ui.opt.puzzle;
  p.innerHTML = `<div class="board"><header><h2>Le tableau de Fara</h2><b></b></header>
    <svg viewBox="0 0 760 372"><defs><clipPath id="tk"><rect width="760" height="372" rx="8"/></clipPath></defs><g clip-path="url(#tk)">
      <rect width="760" height="372" fill="#f3dfb4"/>
      <g class="boat"><path d="M286 -8Q380 58 474 -8Z" fill="#2f7f86"/><path d="M286 -8H474" stroke="#f1e3c4" stroke-width="7" stroke-linecap="round"/><g fill="#5a3322"><path d="M326 -8q2 -46 18 -46t18 46z" fill="#3f6b73"/><circle cx="344" cy="-68" r="14"/><path d="M398 -8q2 -46 18 -46t18 46z" fill="#c8472f"/><circle cx="416" cy="-68" r="14"/></g></g>
      <rect class="sea" width="760" height="400" fill="#2f7f86" opacity=".42"/><path class="line" d="M0 0H760" stroke="#fff6e0" stroke-width="3"/>
      <path d="M0 372V330C120 344 190 340 262 ${Y(TIDE.sill) + 18}Q380 ${Y(TIDE.sill) - 16} 498 ${Y(TIDE.sill) + 18}C570 340 650 344 760 330V372Z" fill="#7d6a55"/><text x="380" y="${Y(TIDE.sill) + 26}">la marche</text>
      <path d="M40 40C190 40 250 ${Y(TIDE.branch) - 8} 380 ${Y(TIDE.branch) - 8}S640 60 760 30" fill="none" stroke="#5a4a3b" stroke-width="15" stroke-linecap="round"/><g fill="#5f8a44">${[150, 210, 520, 580, 640].map((x, i) => `<ellipse cx="${x}" cy="${[36, 58, 92, 66, 44][i] + 26}" rx="26" ry="11" transform="rotate(${i * 23 - 30} ${x} 90)"/>`).join('')}</g><text x="380" y="${Y(TIDE.branch) - 24}">la branche</text>
    </g></svg>
    <div class="dial4"><button data-d="-1" aria-label="Plus tôt"><kbd>←</kbd></button><input type="range" min="${TIDE.from * 12}" max="${TIDE.to * 12}" step="1" aria-label="Heure"><button data-d="1" aria-label="Plus tard"><kbd>→</kbd></button></div>
    <p class="says"></p><button class="done">C’est l’heure <kbd>Entrée</kbd></button></div>`;
  const $ = (q) => p.querySelector(q);
  const draw = () => {
    const y = Y(levelAt(h));
    const ok = passable(h);
    $('header b').textContent = clock(h);
    $('.boat').setAttribute('transform', `translate(0 ${Math.min(y, Y(TIDE.sill) - 26).toFixed(1)})`);
    $('.sea').setAttribute('y', y); $('.line').setAttribute('transform', `translate(0 ${y})`);
    $('input').value = Math.round(h * 12);
    $('.board').dataset.ok = help ? ok : '';
    $('.says').textContent = said || (help ? { touch: 'Trop tôt : la coque touche la marche.', bump: 'Trop tard : les têtes cognent la branche.', ok: 'Là, elle passe. Dessous, et dessus.' }[ok] : 'Fais avancer l’heure. Il faut assez d’eau, mais pas trop.');
  };
  await new Promise((resolve) => {
    const move = (d) => { h = Math.min(TIDE.to, Math.max(TIDE.from, Math.round(h * 12 + d) / 12)); said = ''; ui.audio.fx('tick'); draw(); };
    const go = () => {
      const ok = passable(h);
      if (ok === 'ok') { resolve(); return; }
      ui.audio.fx('bad');
      said = ok === 'touch' ? `À ${clock(h)}, on racle. Fara : « Elle n’est pas encore rentrée. »` : `À ${clock(h)}, on se cogne. Fara : « Tu veux y laisser ta tête ? »`;
      draw();
    };
    p.querySelectorAll('[data-d]').forEach((b) => { b.onclick = () => move(Number(b.dataset.d)); });
    $('input').oninput = (e) => { h = Number(e.target.value) / 12; said = ''; draw(); };
    $('.done').onclick = go;
    ui.panelKey = (e) => {
      if (['ArrowLeft', 'KeyA'].includes(e.code)) { e.preventDefault(); move(e.shiftKey ? -6 : -1); } else if (['ArrowRight', 'KeyD'].includes(e.code)) { e.preventDefault(); move(e.shiftKey ? 6 : 1); } else if (['Enter', 'Space'].includes(e.code)) { e.preventDefault(); go(); }
    };
    draw();
  });
  ui.panelKey = () => {};
  ui.audio.fx('good');
  await later(700);
  close();
  return h;
}

/** Un crabe sur la planche de Zaïna, dessus ou dessous. */
export function crabSVG({ cm, eggs, soft }, belly, pressed) {
  const S = 33;
  const w = cm * S;
  const x0 = 76;
  const cx = x0 + w / 2;
  const cy = 128;
  const [a, b, c] = belly ? ['#e6dcc0', '#f4ecd6', '#c9bb98'] : soft ? ['#7f8a66', '#a3ad86', '#5d6a48'] : ['#4f5f3c', '#74814a', '#33402a'];
  const legs = [-1, 1].map((s) => [0, 1, 2, 3].map((i) => `<path d="M${cx + s * w * 0.4} ${cy + 8 + i * 11}q${s * w * 0.13} ${-8 + i * 9} ${s * w * 0.17} ${20 + i * 10}" stroke="${c}" stroke-width="9" fill="none" stroke-linecap="round"/>`).join('')).join('');
  const claws = [-1, 1].map((s) => `<g transform="translate(${cx + s * w * 0.33} ${cy - w * 0.2}) scale(${s * (w / 420)} ${w / 420})"><path d="M0 30C34 22 44 -6 34 -28" stroke="${a}" stroke-width="26" fill="none" stroke-linecap="round"/><path d="M14 -24C-6 -58 22 -92 40 -96C36 -78 38 -66 48 -54C54 -70 66 -82 76 -84C82 -52 62 -16 40 -14Z" fill="${belly ? '#efe2c4' : '#9a6a38'}" stroke="${c}" stroke-width="3"/></g>`).join('');
  const shell = `<path d="M${x0} ${cy}C${x0 + w * 0.06} ${cy - w * 0.2} ${cx - w * 0.2} ${cy - w * 0.27} ${cx} ${cy - w * 0.27}S${x0 + w * 0.94} ${cy - w * 0.2} ${x0 + w} ${cy}C${x0 + w * 0.9} ${cy + w * 0.17} ${cx + w * 0.2} ${cy + w * 0.27} ${cx} ${cy + w * 0.27}S${x0 + w * 0.1} ${cy + w * 0.17} ${x0} ${cy}Z" fill="${a}" stroke="${c}" stroke-width="4"/>`;
  let top = `<path d="M${cx - w * 0.3} ${cy - w * 0.12}Q${cx} ${cy - w * 0.24} ${cx + w * 0.3} ${cy - w * 0.12}" stroke="${b}" stroke-width="9" fill="none" stroke-linecap="round" opacity=".8"/><path d="M${cx - w * 0.12} ${cy}q${w * 0.05} ${w * 0.09} ${w * 0.12} ${w * 0.02}q${w * 0.07} ${w * 0.07} ${w * 0.12} ${-w * 0.02}" stroke="${c}" stroke-width="4" fill="none"/>${[-1, 1].map((s) => `<circle cx="${cx + s * w * 0.1}" cy="${cy - w * 0.28}" r="7" fill="#1b1b16"/>`).join('')}`;
  if (belly) {
    const fw = eggs ? 0.19 : 0.09;
    top = `${[0, 1, 2].map((i) => `<path d="M${cx - w * (0.36 - i * 0.05)} ${cy - w * 0.1 + i * w * 0.08}H${cx + w * (0.36 - i * 0.05)}" stroke="${c}" stroke-width="3" opacity=".7"/>`).join('')}<path d="M${cx - w * fw} ${cy + w * 0.24}Q${cx - w * fw} ${cy - w * 0.02} ${cx} ${cy - w * 0.08}Q${cx + w * fw} ${cy - w * 0.02} ${cx + w * fw} ${cy + w * 0.24}Z" fill="${b}" stroke="${c}" stroke-width="4"/>`;
    if (eggs) for (let i = 0; i < 90; i++) { const q = i * 2.4; const R = Math.sqrt(i / 90) * w * 0.21; top += `<circle cx="${(cx + Math.cos(q) * R).toFixed(1)}" cy="${(cy + w * 0.14 + Math.sin(q) * R * 0.62).toFixed(1)}" r="6.4" fill="${i % 3 ? '#ef9a3c' : '#f9bd5f'}" stroke="#c9702a" stroke-width="1"/>`; }
  }
  if (pressed) top += soft ? `<ellipse cx="${cx + w * 0.2}" cy="${cy + 4}" rx="34" ry="22" fill="${c}" opacity=".45"/><path d="M${cx + w * 0.2 - 30} ${cy - 14}q30 -13 60 0" stroke="${c}" stroke-width="4" fill="none"/><text x="${cx + w * 0.2}" y="${cy + 58}" class="press">ça plie</text>` : `<path d="M${cx + w * 0.2 - 16} ${cy - 22}l-9 -15M${cx + w * 0.2} ${cy - 27}v-18M${cx + w * 0.2 + 16} ${cy - 22}l9 -15" stroke="#f8ecce" stroke-width="5" stroke-linecap="round"/><text x="${cx + w * 0.2}" y="${cy + 58}" class="press">toc, toc</text>`;
  let rule = '';
  for (let i = 0; i <= 17; i++) rule += `<path d="M${x0 + i * S} 236v${i % 5 ? 12 : 20}" stroke="#5a3a20" stroke-width="2.5"/>${i % 5 ? '' : `<text x="${x0 + i * S}" y="276">${i}</text>`}`;
  const nx = x0 + NOTCH * S;
  return `<svg viewBox="0 -46 690 332"><g>${legs}${claws}${shell}${top}</g><path d="M${x0} 60V236M${x0 + w} 60V236" stroke="#7a2e22" stroke-width="2" stroke-dasharray="5 6" opacity=".75"/><rect x="58" y="236" width="600" height="46" rx="5" fill="#d9b377"/><g class="rule">${rule}</g><path d="M${nx - 13} 232h26l-13 22z" fill="#c8472f"/><text x="${nx}" y="277" class="notch">${NOTCH} cm</text></svg>`;
}

/** Mesurer, retourner, appuyer, puis décider. Renvoie le nombre d'erreurs (0 ou 1). */
export async function measureCrab(ui, crab, n = 0, total = 4) {
  const { p, close } = open(ui, 'crab');
  let miss = 0;
  let belly = false;
  let pressed = false;
  let turned = false;
  let felt = false;
  let bad = 0;
  let tip = n ? 'Et celui-là, qu’est-ce qu’on en fait ?' : 'La carapace doit dépasser l’encoche rouge. Et n’oublie pas de le retourner.';
  for (;;) {
    p.innerHTML = `<div class="board"><header><h2>La planche de Zaïna</h2><b>Crabe ${n + 1} / ${total}</b></header>
      <div class="cloth ${bad ? 'no' : ''}">${crabSVG(crab, belly, pressed)}</div><p class="says">${tip}</p>
      <div class="bins">${[[belly ? 'Remettre à l’endroit' : 'Retourner', turned ? 'vu' : 'regarder le ventre'], ['Appuyer', felt ? 'fait' : 'tâter la carapace'], ['Garder', 'pour la marmite'], ['Relâcher', 'dans son trou']].map(([t, s], i) => `<button data-n="${i + 1}" class="${bad === i + 1 ? 'bad' : ''} ${i > 1 ? 'end' : ''}"><kbd>${i + 1}</kbd><b>${t}</b><small>${s}</small></button>`).join('')}</div></div>`;
    const pick = await new Promise((r) => { ui.panelKey = (e) => { const d = digit(e); if (d >= 1 && d <= 4) r(d); }; p.querySelectorAll('[data-n]').forEach((b) => { b.onclick = () => r(Number(b.dataset.n)); }); });
    ui.panelKey = () => {};
    bad = 0;
    if (pick === 1) { belly = !belly; turned = true; pressed = false; ui.audio.fx('cloth'); tip = belly ? (crab.eggs ? 'Tout ce orange, ce sont des œufs. Des milliers.' : 'Un ventre lisse. Pas d’œufs.') : 'Il remue les pinces. Il n’a pas aimé.'; continue; }
    if (pick === 2) { pressed = true; felt = true; belly = false; ui.audio.fx(crab.soft ? 'cloth' : 'wood'); tip = crab.soft ? 'Elle s’enfonce sous le doigt. C’est une carapace toute neuve.' : 'Dure comme une assiette.'; continue; }
    if ((pick === 3) !== crab.keep) {
      miss = 1;
      bad = pick;
      ui.audio.fx('bad');
      tip = pick === 4 ? 'Zaïna : « Grand, dur, et sans œufs. Si tu le relâches, on mange la brochure ? »' : crab.eggs ? 'Zaïna retient ta main : « Et son ventre, tu l’as regardé ? »' : crab.soft ? 'Zaïna retient ta main : « Appuie d’abord. Il vient de changer de peau. »' : 'Zaïna retient ta main : « Regarde l’encoche. Il est devant, ou derrière ? »';
      continue;
    }
    ui.audio.fx('good');
    p.querySelector('.says').textContent = crab.note;
    p.querySelector('.cloth').className = 'cloth out';
    p.querySelector(`[data-n="${pick}"]`).classList.add('ok');
    await later(2100);
    close();
    return miss;
  }
}

/** Dessiner le passage au charbon : trois endroits, et quelqu'un du village qui connaît chacun. */
export async function drawChannel(ui) {
  const { p, close } = open(ui, 'route');
  // les morceaux de route : [mauvais, bon] pour chaque endroit
  const LEG = [
    ['M330 34C330 74 330 100 330 142', 'M330 34C372 60 398 92 330 142'],
    ['M330 142C300 190 226 196 232 250', 'M330 142C300 190 226 196 232 250'],
    ['M232 250C250 300 226 330 236 390', 'M232 250C290 292 362 322 372 390'],
  ];
  const good = [];
  let n = 0;
  let bad = '';
  let tip = '';
  const map = () => `<svg viewBox="0 0 620 410"><rect width="620" height="410" rx="10" fill="#efdcae"/>
    <path d="M330 0C326 70 384 90 330 142S214 186 232 250S352 316 318 410" fill="none" stroke="#a9c6b8" stroke-width="88" opacity=".85"/><path d="M190 410C210 330 250 330 310 330S420 340 440 410Z" fill="#a9c6b8" opacity=".85"/>
    <g stroke="#4a6b3c" stroke-width="3" fill="none" stroke-linecap="round">${Array.from({ length: 74 }, (_, i) => { const h = (k) => { const q = Math.sin(i * k) * 43758.5; return q - Math.floor(q); }; const x = 24 + h(12.9) * 572; const y = 26 + h(78.2) * 340; const cx = y < 142 ? 335 : y < 250 ? 335 - (y - 142) * 0.9 : 236 + (y - 250) * 0.7; return Math.abs(x - cx) < 74 || (y > 296 && x > 130 && x < 500) || (y > 180 && y < 262 && x > 110 && x < 250) || (y < 112 && x > 390 && x < 540) ? '' : `<path d="M${x.toFixed(0)} ${y.toFixed(0)}v-13m0 8q-8 2 -9 10m9 -10q8 2 9 10"/>`; }).join('')}</g>
    <g class="${n === 0 ? 'now' : ''}"><circle cx="330" cy="88" r="34" fill="#4a6b3c" opacity=".3"/>${[0, 1, 2, 3, 4].map((i) => `<path d="M${312 + i * 9} ${78 + (i % 2) * 16}q5 -5 10 0q-5 5 -10 0l-4 -3v6z" fill="#2f5a50"/>`).join('')}<text x="466" y="94">les petits poissons</text></g>
    <g class="${n === 1 ? 'now' : ''}">${[0, 1, 2, 3].map((i) => `<path d="M${150 + i * 15} ${206 + (i % 2) * 12}q6 -13 13 -3q-3 11 -13 3zm12 -4l3 -13" fill="#fffdf4" stroke="#5a4632" stroke-width="2"/>`).join('')}<text x="172" y="248">le dortoir</text></g>
    <g class="${n === 2 ? 'now' : ''}">${[0, 1, 2, 3].map((i) => `<circle cx="${206 + (i % 2) * 18}" cy="${320 + i * 17}" r="6" fill="#4a3626"/>`).join('')}<text x="164" y="366">les trous</text><path d="M346 338h62v40h-62zM346 351h62M346 364h62M362 338v40M378 338v40M394 338v40" stroke="#7a5a3a" stroke-width="2" fill="none"/><text x="446" y="366">les filets</text></g>
    <text x="330" y="22" class="big">le village</text><text x="312" y="404" class="big">la mer</text>
    ${good.map((d) => `<path d="${d}" class="coal"/>`).join('')}${bad ? `<path d="${bad}" class="coal no"/>` : ''}</svg>`;
  while (n < ROUTE.length) {
    const q = ROUTE[n];
    p.innerHTML = `<div class="board two"><header><h2>Le dessin, le vrai</h2><b>${n + 1} / ${ROUTE.length}</b></header><div class="wide">${map()}<div><h3>${q.name}</h3><p class="says">${tip || 'Par où on passe ?'}</p><div class="bins">${q.options.map((o, i) => `<button data-n="${i + 1}"><kbd>${i + 1}</kbd><b>${o}</b></button>`).join('')}</div></div></div></div>`;
    const pick = await new Promise((r) => { ui.panelKey = (e) => { const d = digit(e); if (d === 1 || d === 2) r(d); }; p.querySelectorAll('[data-n]').forEach((b) => { b.onclick = () => r(Number(b.dataset.n)); }); });
    ui.panelKey = () => {};
    const right = pick - 1 === q.ok;
    const d = LEG[n][right ? 1 : 0];
    if (!right) { bad = d; tip = q.no; ui.audio.fx('bad'); continue; }
    bad = '';
    tip = '';
    good.push(d);
    ui.audio.fx('pod');
    p.querySelector('.wide svg').outerHTML = map();
    p.querySelector('.says').textContent = q.yes;
    p.querySelector(`[data-n="${pick}"]`).classList.add('ok');
    await later(2300);
    n++;
  }
  ui.audio.fx('good');
  await later(500);
  close();
}

// ------------------------------------------------------------ chapitre 5 : la planche-contact
const PENCIL = {
  1: '<ellipse cx="60" cy="41" rx="52" ry="34" transform="rotate(-4 60 41)"/>',
  2: '<ellipse cx="60" cy="41" rx="52" ry="34" transform="rotate(-4 60 41)"/><path d="M18 71C42 64 78 76 104 66M20 75C46 69 76 79 102 71" class="hide"/>',
  3: '<path d="M14 10C46 34 76 50 108 74M106 8C78 30 44 52 12 75"/>',
};

/** Trier dix ans de photos : ce que chacun a permis. `pics` : une image par vue. Renvoie le nombre d'hésitations. */
export async function contactSheet(ui, pics) {
  const { p, close } = open(ui, 'contact');
  const done = {};
  let miss = 0;
  for (const [n, q] of SHEET.entries()) {
    let tip = '';
    let bad = 0;
    let dirty = false;
    for (;;) {
      p.innerHTML = `<div class="board"><header><h2>La planche-contact</h2><b>${n + 1} / ${SHEET.length}</b></header>
        <div class="film">${SHEET.map((s, i) => `<figure class="${i === n ? 'now' : ''} ${done[i] ? `m${done[i]}` : ''}"><img src="${pics[i]}" alt="${s.name}">${done[i] ? `<svg viewBox="0 0 120 82">${PENCIL[done[i]]}</svg>` : ''}<figcaption>${i + 21}</figcaption></figure>`).join('')}</div>
        <div class="ask"><h3>${q.name}</h3><p class="says ${bad ? 'no' : ''}">${tip || q.ask}</p>${tip ? `<small>${q.ask}</small>` : ''}</div>
        <div class="bins">${[['Montrer', 'telle quelle'], ['Montrer sans dire où', 'l’image, pas l’adresse'], ['Garder', 'elle reste dans la boîte']].map(([t, s], i) => `<button data-n="${i + 1}" class="${bad === i + 1 ? 'bad' : ''}"><kbd>${i + 1}</kbd><b>${t}</b><small>${s}</small></button>`).join('')}</div></div>`;
      const pick = await new Promise((r) => { ui.panelKey = (e) => { const d = digit(e); if (d >= 1 && d <= 3) r(d); }; p.querySelectorAll('[data-n]').forEach((b) => { b.onclick = () => r(Number(b.dataset.n)); }); });
      ui.panelKey = () => {};
      if (pick !== q.ok) {
        if (!dirty) miss++;
        dirty = true;
        bad = pick;
        tip = q.no;
        ui.audio.fx('bad');
        continue;
      }
      done[n] = pick;
      ui.audio.fx('pencil');
      const f = p.querySelector('.film .now');
      f.classList.add(`m${pick}`);
      f.insertAdjacentHTML('beforeend', `<svg class="draw" viewBox="0 0 120 82">${PENCIL[pick]}</svg>`);
      p.querySelector('.says').className = 'says';
      p.querySelector('.says').textContent = q.yes;
      p.querySelector(`[data-n="${pick}"]`).classList.add('ok');
      await later(1900);
      break;
    }
  }
  ui.audio.fx('good');
  await later(600);
  close();
  return miss;
}

// ------------------------------------------------------------ chapitre 6 : le registre de pierre
/** Une tablette : des traits gravés, toujours les mêmes pour le même numéro. */
const slab = (n) => { let s = n * 7919; const next = () => { s = (s * 16807) % 2147483647; return s / 2147483647; }; return `<svg viewBox="0 0 64 84">${Array.from({ length: 6 }, (_, i) => { const y = 14 + i * 11.5; const w = 14 + next() * 30; return `<path d="M10 ${y}l${(w * 0.4).toFixed(1)} ${(next() * 3 - 1.5).toFixed(1)} ${(w * 0.6).toFixed(1)} ${(next() * 3 - 1.5).toFixed(1)}"/>`; }).join('')}</svg>`; };

/** Relire les promesses, une par une. La ligne 287 ne s'ouvre qu'à la fin. */
export async function register(ui, state) {
  const { p, close } = open(ui, 'stone');
  const seen = new Set();
  const last = LEDGER.findIndex((q) => q.me);
  let at = -1;
  let nudge = '';
  await new Promise((resolve) => {
    const draw = () => {
      const ready = seen.size >= LEDGER.length - 1;
      const q = LEDGER[at];
      const k = q?.kept(state);
      p.innerHTML = `<div class="board"><header><h2>Le registre de pierre</h2><b>${seen.size} / ${LEDGER.length}</b></header>
        <div class="shelf">${LEDGER.map((l, i) => { const v = seen.has(i) ? l.kept(state) : undefined; return `<button data-n="${i + 1}" class="${i === at ? 'now' : ''} ${v === true ? 'yes' : v === false ? 'no' : v === null ? 'wait' : ''} ${i === last ? (ready ? 'call' : 'shut') : ''}">${slab(l.n)}<b>${l.n}</b><kbd>${i + 1}</kbd></button>`; }).join('')}</div>
        <div class="line">${q ? `<h3>${q.n}. ${q.who}</h3><p>${q.what}</p><p class="vow"><small>Promis</small>${q.vow}</p><p class="now ${k === true ? 'yes' : k === false ? 'no' : 'wait'}"><small>Aujourd’hui</small>${k === null ? q.wait : told(k ? q.yes : q.no, state)}</p>` : '<h3>Quatre cent douze promesses</h3><p>Sept sont à portée de main. Prends-les une par une, et relis ce qui avait été promis.</p>'}</div>
        <footer>${seen.has(last) ? '<button class="done">Reposer la tablette <kbd>Entrée</kbd></button>' : `<small>${nudge || (ready ? 'Il en reste une : la ligne 287.' : 'Choisis une tablette : un clic, ou une touche de 1 à 7.')}</small>`}</footer></div>`;
      p.querySelectorAll('[data-n]').forEach((b) => { b.onclick = () => read(Number(b.dataset.n) - 1); });
      const d = p.querySelector('.done');
      if (d) d.onclick = () => resolve();
    };
    const read = (i) => {
      if (!LEDGER[i]) return;
      nudge = '';
      if (i === last && seen.size < LEDGER.length - 1) { nudge = 'Celle-là attend depuis vingt-cinq ans. Lis d’abord les autres, elles sont devant.'; ui.audio.fx('tick'); draw(); return; }
      at = i;
      seen.add(i);
      const k = LEDGER[i].kept(state);
      ui.audio.fx('stone');
      if (i === last) ui.audio.heart(8); else if (k === false) ui.audio.fx('bad'); else ui.audio.chime(i % 4, null, 0.12);
      draw();
    };
    ui.panelKey = (e) => {
      const d = digit(e);
      if (d) read(d - 1);
      else if (['ArrowRight', 'ArrowDown'].includes(e.code)) read(Math.min(LEDGER.length - 1, at + 1));
      else if (['ArrowLeft', 'ArrowUp'].includes(e.code)) read(Math.max(0, at - 1));
      else if (['Enter', 'Space', 'KeyE'].includes(e.code)) { if (seen.has(last)) resolve(); else read(LEDGER.findIndex((_, i) => !seen.has(i))); }
    };
    draw();
  });
  ui.audio.fx('stone');
  close();
}
