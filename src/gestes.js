// Les gestes du chapitre 3 : trier, lire entre les lignes, reconnaître un nœud. Aucun chronomètre, aucun échec définitif.
import { BINS, BUNDLES, CLAUSES, FAMILIES, PODS } from './content/chapitre3.js';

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

// ------------------------------------------------------------ chapitre 4 : la mer, les crabes, le chenal
export const measureCrab = () => {};
export const drawChannel = () => {};
export const tideClock = () => {};
