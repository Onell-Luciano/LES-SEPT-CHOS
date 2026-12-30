import test from 'node:test';
import assert from 'node:assert/strict';
import { fresh, apply, bond, save, load } from '../src/core/state.js';
import { Talk } from '../src/core/talk.js';
import { Take, noiseOf, tuning } from '../src/core/recorder.js';
import { TALKS, THOUGHTS } from '../src/content/dialogues.js';
import { cold, TRAIL, TRAIL_ORDER } from '../src/content/chapitre2.js';
import { closed, PODS, BINS, SMELLS, CLAUSES, BUNDLES, FAMILIES } from '../src/content/chapitre3.js';
import { closed4, CRABS, NOTCH, ROUTE, TIDE, levelAt, passable } from '../src/content/chapitre4.js';
import { closed5, drift, OLD, PLANKS, RELAY, SHEET } from '../src/content/chapitre5.js';
import { closed6, bestMouth, BOARDS, FORKS, LEDGER, RUBBLE, SONG, told } from '../src/content/chapitre6.js';
import { buoyed, closed7, MOORS, QUIZ, SIGNS, SWING } from '../src/content/chapitre7.js';
import { seabed } from '../src/world/reef.js';
import { RELAYS, STATIONS } from '../src/content/stations.js';
import { PEOPLE, CLUES, SOUNDS, SPECIES } from '../src/content/notebook.js';

const clone = (s) => structuredClone(s);

/** Joue toutes les branches possibles d'un dialogue à partir d'un état. */
function explore(id, state, visit = () => {}) {
  const ends = [];
  const walk = (path, seen) => {
    const s = clone(state);
    const talk = new Talk(TALKS[id], s);
    for (const c of path) talk.next(c);
    if (!talk.node) { ends.push(s); return; }
    visit(talk.id, talk.node);
    assert.ok(seen < 40, `${id} tourne en rond`);
    const n = talk.node.choices?.length ?? 1;
    assert.ok(n > 0, `${id}.${talk.id} : aucun choix disponible`);
    for (let c = 0; c < n; c++) walk([...path, c], seen + 1);
  };
  walk([], 0);
  return ends;
}
const variants = [
  {}, { nenyTalked: true, ate: true }, { bedMade: true, heardNoro: true, jacket: true, water: true }, { tone: 'sceptique' },
  { scared: true }, { station: 'public' }, { station: 'public', photo: 'public', repaired: true }, { station: 'zone', photo: 'guide', debt: 'gift' },
  { station: 'zone', photo: 'public' }, { cut: 'guess' }, { cut: 'guess', accused: true }, { accused: true, tRandria: true, cut: 'guess' },
  { tRandria: true, tSolo: true, coco: true, crate: 'accuse', credit: 'name' }, { crate: 'quiet', credit: 'quay' }, { crate: 'meet' }, { guarded: true }, { station: 'local', photo: 'nolocation', debt: 'lalao' },
  { restless: true, sortMiss: 2, contract: 'exclusive', tale: 'stolen', lost: 1 }, { sortMiss: 6, contract: 'exclusive', repaired3: true, tale: 'kept', lost: 7 }, { contract: 'refuse', lost: 2 }, { contract: 'collective' },
  { fame: 'crowd', repaired5: true, contract: 'exclusive' }, { fame: 'crowd', repaired5: false, contract: 'collective' }, { fame: 'locked', repaired5: true }, { fame: 'locked', repaired5: false }, { fame: 'shared' },
  { slack4: 'late', birds: 'fled', crabMiss: 2, channel: 'open', place4: 'exact', unheard: 'tovo', frag4: 'half' }, { channel: 'block', place4: 'vague', unheard: 'zaina', repaired4: true, frag4: 'whole' }, { channel: 'study', place4: 'asked', unheard: 'lanto' }, { channel: 'open', repaired4: false, unheard: 'nirina' },
  { path: 'short', repaired6: true, heart: 'name' }, { path: 'short', repaired6: false, heart: 'kept' }, { path: 'long', heart: 'number' }, { path: 'bridge', heart: 'name' },
  { miss7: true }, { thumb7: true, reef7: 'open', dera7: 'knock' }, { reef7: 'open', repaired7: true, gift3: true, dera7: 'reef' }, { reef7: 'refuse', dera7: 'quiet' }, { reef7: 'refuse', repaired7: true }, { reef7: 'share', place4: 'vague', channel: 'study' },
].map((flags) => ({ ...fresh(), flags }));

test('tous les dialogues se terminent et toutes les répliques sont atteignables', () => {
  for (const id of Object.keys(TALKS)) {
    const seen = new Set();
    const states = [...variants, { ...fresh(), met: ['aina'] }, { ...fresh(), sounds: { drop: 1 } }, { ...fresh(), sounds: { drop: 1, bamboo: 1 } }, { ...fresh(), sounds: { drop: 1, bamboo: 1, indri: 1 } }];
    for (const s of states) {
      explore(id, s, (node, n) => {
        seen.add(node);
        assert.ok(n.who && n.text.length > 2, `${id}.${node} est vide`);
        assert.ok(n.text.length < 260, `${id}.${node} est trop long`);
        assert.ok(!n.choices || n.choices.length <= 4);
      });
    }
    for (const [k, n] of Object.entries(TALKS[id])) if (n.text) assert.ok(seen.has(k), `${id}.${k} n’est jamais joué`);
  }
});

test('le carnet connaît tout ce que l’histoire lui donne', () => {
  for (const g of Object.values(TALKS)) for (const n of Object.values(g)) {
    for (const x of [n, ...(n.choices ?? [])]) {
      if (typeof x.fx === 'function' || !x.fx) continue;
      if (x.fx.met) assert.ok(PEOPLE[x.fx.met], x.fx.met);
      if (x.fx.clue) assert.ok(CLUES[x.fx.clue], x.fx.clue);
      if (x.fx.species) assert.ok(SPECIES[x.fx.species], x.fx.species);
    }
  }
  assert.ok(Object.values(THOUGHTS).every((x) => x.length > 5));
});

test('le choix de la station a trois retombées différentes, immédiates puis différées', () => {
  const after = new Set();
  const noro = new Set();
  for (const end of explore('stationVoice', fresh())) {
    assert.ok(['public', 'zone', 'local'].includes(end.flags.station));
    for (const s of explore('later', end)) {
      const d = s.decisions.find((x) => x.id === 'station');
      assert.ok(d.after, 'la conséquence doit apparaître dans le carnet');
      after.add(d.after);
      explore('dusk', s, (id, n) => id === 'station' && noro.add(n.text));
    }
  }
  assert.equal(after.size, 4); // publié puis réparé, publié et assumé, zone, local
  assert.equal(noro.size, 4);
});

test('une erreur se répare', () => {
  const s = { ...fresh(), flags: { station: 'public' }, trust: { tsiory: -2 }, decisions: [{ id: 'station', text: '', after: '' }] };
  const trust = explore('later', s).map((e) => e.trust.tsiory);
  assert.ok(Math.max(...trust) >= 0 && Math.min(...trust) === -2);
});

test('la photo publiée a des conséquences même si la station est restée secrète', () => {
  const s = apply({ ...fresh(), flags: { station: 'local', photo: 'public' } }, { decision: ['photo', 'x'] });
  for (const e of explore('later', s)) assert.ok(e.decisions[0].after);
});

test('enregistreur : le calme et la distance comptent, la patience suffit', () => {
  const run = (noise, dist, wide) => {
    const t = new Take({ near: 5, far: 15, wide });
    for (let i = 0; i < 60; i++) assert.equal(t.feed(1 / 60, { sounding: true, dist, noise }), null);
    return t.feed(1 / 60, { sounding: false, dist, noise });
  };
  assert.ok(run(0, 3).ok && run(0, 3).quality > 0.99);
  assert.ok(!run(1, 3).ok);
  assert.equal(run(0, 14).why, 'loin');
  assert.ok(!run(0, 10).ok && run(0, 10, true).ok);
  assert.equal(new Take({ near: 1, far: 2 }).feed(1, { sounding: false, dist: 0, noise: 0 }), null);
  assert.ok(noiseOf({ speed: 5 }) > noiseOf({ speed: 2 }) && noiseOf({ speed: 2 }) > noiseOf({ speed: 2, crouch: true }));
  assert.equal(noiseOf({ speed: 0 }), 0);
});

test('sauvegarde : aller-retour, mémoire pleine, fichier abîmé', () => {
  const box = new Map();
  const store = { getItem: (k) => box.get(k) ?? null, setItem: (k, v) => { if (v.length > 5000) throw Error('plein'); box.set(k, v); }, removeItem: (k) => box.delete(k) };
  const s = apply(fresh(), { flags: { station: 'zone' }, trust: { noro: 2 } });
  assert.ok(save(1, s, store));
  assert.equal(load(1, store).flags.station, 'zone');
  s.photos = ['x'.repeat(9000)];
  assert.ok(save(1, s, store));
  assert.deepEqual(load(1, store).photos, []);
  box.set('sept-echos-2', '{abîmé');
  assert.equal(load(2, store), null);
  assert.equal(load(3, store), null);
  assert.notEqual(bond(s, 'noro'), bond(fresh(), 'noro'));
});

test('chapitre 2 : chaque façon de reprendre la caisse laisse une trace, et les torts se réparent', () => {
  const after = new Set();
  for (const end of explore('decide2', fresh())) {
    assert.ok(['accuse', 'quiet', 'meet'].includes(end.flags.crate));
    for (const s of explore('week', end)) after.add(s.decisions.find((d) => d.id === 'crate').after);
  }
  assert.equal(after.size, 5); // dénoncé et caché : réparé ou non ; réunion
  assert.ok(![...after].includes(''));
});

test('chapitre 2 : ce que Nell a fait dans l’Est change l’accueil à Toamasina', () => {
  const first = (id, flags) => { let text; explore(id, { ...fresh(), flags }, (k, n) => { text ??= n.text; }); return text; };
  assert.notEqual(first('cutMessage', { station: 'public' }), first('cutMessage', { station: 'zone' }));
  assert.notEqual(first('vola', { station: 'public' }), first('vola', { station: 'local' }));
  assert.ok(cold({ ...fresh(), flags: { station: 'public' } }) && !cold({ ...fresh(), flags: { station: 'public', repaired: true } }));
});

test('chapitre 2 : une accusation trop rapide ferme une porte, sans bloquer l’enquête', () => {
  let states = [{ ...fresh(), flags: { cut: 'guess' } }];
  states = states.flatMap((s) => explore('solo', s));
  assert.ok(states.every((s) => !s.flags.tSolo && s.trust.solo < 0));
  states = states.flatMap((s) => explore('randria', s)).flatMap((s) => explore('solo', s));
  assert.ok(states.every((s) => s.flags.tSolo));
  assert.deepEqual([...TRAIL_ORDER].sort(), Object.keys(TRAIL).sort());
});

test('le filtre : mal réglé, la prise échoue même tout près et sans bruit', () => {
  const run = (tuned) => { const k = new Take({ near: 5, far: 15 }); for (let i = 0; i < 60; i++) k.feed(1 / 60, { sounding: true, dist: 2, noise: 0, tuned }); return k.feed(1 / 60, { sounding: false, dist: 2, noise: 0, tuned }); };
  assert.ok(run(tuning(0.3, 0.3)).ok && run(tuning(0.36, 0.3)).ok);
  assert.equal(run(tuning(0.6, 0.3)).why, 'filtre');
});

test('chapitre 3 : le contrat a des retombées différentes, et la confiance de Hery se répare', () => {
  const after = new Set();
  for (const end of explore('vote', fresh())) {
    assert.ok(['exclusive', 'refuse', 'collective'].includes(end.flags.contract));
    for (const s of explore('moon', end)) {
      after.add(s.decisions.find((d) => d.id === 'vanille').after);
      for (const b of explore('heryBye', s)) assert.equal(b.clues.includes('deraPath'), !closed(s)); // l'indice retenu
      for (const r of explore('ripple', s)) assert.ok(r.met.includes('fara')); // mais la route reste ouverte
    }
  }
  assert.equal(after.size, 4);
  assert.ok(![...after].includes(''));
});

test('chapitre 3 : chaque décision reçoit une suite', () => {
  for (const s of explore('tale', fresh())) for (const e of explore('bye3', s)) assert.ok(e.decisions[0].after);
  for (const s of explore('crate3', fresh())) for (const e of s.flags.crate3 === 'trace' ? explore('traced', s) : [s]) assert.ok(e.decisions[0].after);
});

test('chapitre 3 : les petits jeux ont toujours une bonne réponse', () => {
  assert.ok(PODS.every((p) => BINS[p.bin - 1] && p.note));
  assert.ok(PODS.some((p) => p.white === 'frost' && p.bin === 1) && PODS.some((p) => p.white === 'mould' && p.bin === 4));
  assert.ok(SMELLS.every((s) => s.list[s.ok] && s.words.length === 4));
  assert.equal(CLAUSES.filter((c) => c.trap).length, 3);
  assert.ok(BUNDLES.every((b) => FAMILIES[b - 1]));
});

test('chapitre 4 : trois tours de parole pour quatre personnes, et quelqu’un n’a pas été entendu', () => {
  const quiet = new Set();
  const ends = explore('palaver', fresh());
  for (const s of ends) {
    const spoke = ['tovo', 'zaina', 'lanto', 'nirina'].filter((k) => s.flags[`h_${k}`]);
    assert.equal(spoke.length, 3);
    assert.ok(!spoke.includes(s.flags.unheard));
    quiet.add(s.flags.unheard);
    assert.ok(['open', 'block', 'study'].includes(s.flags.channel));
  }
  assert.equal(quiet.size, 4);
});

test('chapitre 4 : chaque décision reçoit une suite, et décider à la place des autres se répare', () => {
  const after = new Set();
  const doors = new Set();
  const one = Object.values(Object.fromEntries(explore('palaver', fresh()).map((s) => [s.flags.channel, s])));
  assert.equal(one.length, 3);
  for (const a of one) for (const b of explore('coords', a)) for (const s of explore('spring', b)) {
    for (const id of ['chenal', 'lieu4']) assert.ok(s.decisions.find((d) => d.id === id).after, id);
    after.add(s.decisions.find((d) => d.id === 'chenal').after);
    doors.add(`${s.flags.channel}/${closed4(s)}`);
    for (const e of explore('ripple4', s)) assert.ok(e.clues.includes('giants') && e.met.includes('saholy')); // la route reste ouverte
  }
  assert.equal(after.size, 5);
  assert.deepEqual([...doors].sort(), ['block/false', 'block/true', 'open/false', 'open/true', 'study/false']);
});

test('chapitre 4 : l’heure du passage existe, les crabes suivent la règle, le dessin a une réponse', () => {
  const ok = [];
  for (let m = TIDE.from * 12; m <= TIDE.to * 12; m++) if (passable(m / 12) === 'ok') ok.push(m);
  assert.ok(ok.length >= 5 && ok.at(-1) - ok[0] === ok.length - 1, 'une seule fenêtre, assez large');
  assert.equal(passable(TIDE.start), 'touch');
  assert.equal(passable(TIDE.to), 'bump');
  assert.ok(levelAt(22.8) > levelAt(19) && levelAt(19) > levelAt(17));
  for (const c of CRABS) { assert.equal(c.keep, c.cm >= NOTCH && !c.eggs && !c.soft); assert.ok(c.note); }
  assert.equal(CRABS.filter((c) => c.keep).length, 1);
  assert.ok(ROUTE.every((q) => q.options[q.ok] && q.no && q.yes));
});

test('VATO : exactement sept stations, et les relais restent des relais', () => {
  assert.deepEqual(STATIONS.map((q) => q.n), [1, 2, 3, 4, 5, 6, 7]);
  assert.equal(new Set(STATIONS.map((q) => q.place)).size, 7);
  assert.ok(STATIONS.slice(0, 5).every((q) => q.name && q.look && q.lock && q.keeps && q.teller && q.trace));
  assert.ok(RELAYS.every((r) => !STATIONS.some((q) => q.place === r.place)));
  assert.ok(STATIONS.every((q) => !q.found(fresh())) && RELAYS.every((r) => !r.found(fresh())));
  // fini le chapitre 5 : le relais est noté, et le compte des stations n'a pas bougé
  const s = { ...fresh(), sounds: { voice: 1, quay: 1, slack: 1 }, clues: ['dera2'] };
  for (const e of explore('relayVoice', s)) {
    assert.equal(STATIONS.filter((q) => q.found(e)).length, 4);
    assert.ok(RELAYS.some((r) => r.place === 'Menabe' && r.found(e)));
  }
});

test('chapitre 5 : chaque réponse à Aina laisse sa trace, et les deux premières se réparent', () => {
  const after = new Set();
  const doors = new Set();
  for (const a of explore('fame', fresh())) for (const s of explore('rains', a)) {
    after.add(s.decisions.find((d) => d.id === 'geants').after);
    doors.add(`${s.flags.fame}/${closed5(s)}`);
    explore('planted', s);
    for (const e of explore('ripple5', s)) assert.ok(e.met.includes('toky') && e.clues.includes('tsingy') && e.clues.includes('backRoom')); // la route reste ouverte
  }
  assert.equal(after.size, 5);
  assert.ok(![...after].includes(''));
  assert.deepEqual([...doors].sort(), ['crowd/false', 'crowd/true', 'locked/false', 'locked/true', 'shared/false']);
});

test('chapitre 5 : les fils se croisent au relais, une seule planche prend le vent, la planche-contact a des réponses', () => {
  assert.equal(OLD.length, 3);
  for (const { tree, from, look } of OLD) {
    assert.ok(drift(tree, ...RELAY) < 1e-6);
    assert.ok(drift(tree, 2 * tree[0] - RELAY[0], 2 * tree[1] - RELAY[1]) > 170);
    assert.ok(Math.hypot(tree[0] - from[0], tree[1] - from[1]) > 14 && Math.hypot(look[0] - from[0], look[2] - from[1]) > 10);
  }
  assert.equal(PLANKS.filter((q) => q.wind).length, 1);
  assert.ok(SHEET.length === 6 && SHEET.every((q) => [1, 2, 3].includes(q.ok) && q.ask && q.yes && q.no));
  assert.deepEqual([...new Set(SHEET.map((q) => q.ok))].sort(), [1, 2, 3]);
  assert.ok(SOUNDS.giants);
});

test('chapitre 6 : trois chemins, trois suites, et la fente se rouvre un peu si on revient l’aider', () => {
  const after = new Set();
  const doors = new Set();
  const voices = new Set();
  for (const a of explore('fissure', fresh())) for (const b of explore('register', a)) {
    assert.ok(STATIONS[4].found(b) && b.clues.includes('register'));
    voices.add(`${a.flags.path}/${b.clues.includes('vonyVoice')}`);
    for (const s of explore('weeks', b)) {
      after.add(s.decisions.find((d) => d.id === 'passage').after);
      doors.add(`${s.flags.path}/${closed6(s)}`);
      explore('whistled', s);
      for (const e of explore('ripple6', s)) assert.ok(e.met.includes('mamy') && e.clues.includes('nosy')); // la route reste ouverte
    }
  }
  assert.equal(after.size, 4);
  assert.ok(![...after].includes('') && ![...after].includes(undefined));
  assert.deepEqual([...voices].sort(), ['bridge/true', 'long/true', 'short/false']); // le câble perdu, c'est la voix de Vony
  assert.deepEqual([...doors].sort(), ['bridge/false', 'long/false', 'short/false', 'short/true']);
});

test('chapitre 6 : Nell peut dire non, et chaque réponse a sa suite', () => {
  const after = new Set();
  for (const s of explore('heart', fresh())) {
    assert.ok(['oui', 'anonyme', 'non'].includes(s.consent.heart));
    for (const e of explore('ripple6', s)) after.add(e.decisions.find((d) => d.id === 'coeur').after);
  }
  assert.equal(after.size, 3);
  assert.ok(![...after].includes(''));
});

test('chapitre 6 : l’écho a toujours une bonne réponse, et le registre dit la vérité', () => {
  for (const f of FORKS) {
    assert.equal(f.mouths.filter((m) => m.good).length, 1);
    assert.ok(bestMouth(f).good);
    for (const m of f.mouths) assert.ok(m.says === 'rien' || m.delay > 0, m.says);
    for (const m of f.mouths) if (m.says === 'vite') assert.ok(m.delay < 0.6); else if (m.says === 'tard') assert.ok(m.delay > 1.3);
  }
  assert.equal(BOARDS.length, 11);
  assert.equal(BOARDS.filter((b) => !b).length, 3);
  assert.ok(SONG.every((v, i) => v.length >= 2 && v.every((n) => n >= 0 && n < 4) && (!i || v.length >= SONG[i - 1].length)));
  assert.equal(RUBBLE.filter((q) => q.ok).length, 3);
  assert.deepEqual(LEDGER.map((q) => q.n), [...LEDGER.map((q) => q.n)].sort((a, b) => a - b));
  assert.equal(LEDGER.filter((q) => q.me).length, 1);
  const good = { ...fresh(), flags: { station: 'zone', credit: 'quay', tale: 'kept', place4: 'vague', fame: 'shared' } };
  const bad = { ...fresh(), flags: { station: 'public', credit: 'name', tale: 'stolen', place4: 'exact', fame: 'crowd' } };
  for (const q of LEDGER) {
    assert.ok(q.kept(good) === null ? q.wait : q.kept(good) && q.yes, `${q.n}`);
    assert.ok(q.kept(bad) === null ? q.wait : !q.kept(bad) && q.no, `${q.n}`);
  }
});

test('aucun chapitre n’écrase les textes d’un autre', async () => {
  const seen = new Map();
  for (const n of [2, 3, 4, 5, 6, 7]) {
    const m = await import(`../src/content/chapitre${n}.js`);
    for (const [kind, all] of [['TALKS', TALKS], ['THOUGHTS', THOUGHTS]]) for (const [id, v] of Object.entries(m[kind + n])) {
      assert.ok(!seen.has(kind + id), `${id} : chapitres ${seen.get(kind + id)} et ${n}`);
      assert.equal(all[id], v, `${id} est remplacé`);
      seen.set(kind + id, n);
    }
  }
});

test('chapitre 6 : le registre tient compte des réparations', () => {
  const line = (n, flags) => { const s = { ...fresh(), flags }; const q = LEDGER.find((l) => l.n === n); const k = q.kept(s); return [k, told(k ? q.yes : q.no, s)]; };
  assert.equal(line(131, { tale: 'kept', contract: 'exclusive', repaired3: false })[0], false);
  assert.match(line(131, { tale: 'kept', contract: 'exclusive', repaired3: false })[1], /affiche/);
  assert.match(line(131, { tale: 'stolen', taleErased: true })[1], /Réparée/);
  assert.match(line(233, { fame: 'locked' })[1], /boîte/);
  assert.match(line(233, { fame: 'crowd' })[1], /route/);
});

test('chapitre 7 : trois réponses à Rado, cinq suites, et les deux silences se réparent', () => {
  const after = new Set();
  const doors = new Set();
  for (const a of explore('offer7', fresh())) {
    assert.ok(a.decisions.some((d) => d.id === 'recif'));
    for (const s of explore('months7', a)) {
      after.add(s.decisions.find((d) => d.id === 'recif').after);
      doors.add(`${s.flags.reef7}/${closed7(s)}/${buoyed(s)}`);
      for (const e of explore('ripple7', s)) assert.ok(e.clues.includes('south7')); // la route du Sud reste ouverte
    }
  }
  assert.equal(after.size, 5);
  assert.ok(![...after].includes(''));
  assert.deepEqual([...doors].sort(), ['open/false/true', 'open/true/false', 'refuse/false/true', 'refuse/true/false', 'share/false/true']);
});

test('chapitre 7 : Dera en direct, la phrase coupée, et toujours cinq stations', () => {
  const ways = new Set();
  for (const s of explore('live7', { ...fresh(), clues: ['relay6'] })) {
    ways.add(s.flags.dera7);
    assert.ok(s.clues.includes('cut7') && s.clues.includes('live7'));
    assert.ok(RELAYS.find((r) => r.place === 'Nosy Be').found(s));
    assert.equal(STATIONS.filter((q) => q.found(s)).length, 0); // un relais n'est jamais compté parmi les sept
  }
  assert.equal(ways.size, 3);
  const heard = Object.values(TALKS.live7).map((n) => n.text).join(' ');
  assert.ok(!/ne la réparez pas/.test(heard)); // le mot perdu n'est écrit nulle part dans le jeu, pour l'instant
});

test('chapitre 7 : quatre signes, et trois bouées qui laissent le corail tranquille', () => {
  assert.equal(Object.keys(SIGNS).length, 4);
  for (const q of QUIZ) assert.deepEqual([q.ok, ...Object.keys(q.no)].sort(), Object.keys(SIGNS).sort());
  const touches = (m) => { for (let r = 0; r <= SWING; r++) for (let a = 0; a < 6.28; a += 0.087) if (seabed(m.x + Math.cos(a) * r, m.z + Math.sin(a) * r)[0] > -1.3) return true; return false; };
  for (const m of MOORS) assert.equal(touches(m), !m.ok, `${m.x}, ${m.z}`);
  assert.equal(MOORS.filter((m) => m.ok).length, 3);
});
