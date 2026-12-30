// Mémoire narrative : ce que le monde retient de Nell. Aucune jauge n'est montrée au joueur.
export const SLOTS = 3;
const KEY = (n) => `sept-echos-${n}`;

export function fresh() {
  return {
    version: 1,
    scene: 'home',
    flags: {},
    trust: {}, // par personnage
    consent: {}, // voix, images, données : 'oui' | 'non' | 'anonyme'
    world: { integrity: 0, autonomy: 0, visibility: 0, network: 0 },
    sounds: {}, // id -> qualité 0..1
    species: [],
    photos: [],
    met: [],
    clues: [],
    decisions: [],
    look: { outfit: 'ville', hair: 'court', bag: '#b5562f' },
    seconds: 0,
  };
}

const once = (list, x) => { if (!list.includes(x)) list.push(x); };

/** Applique les effets d'une réplique ou d'un choix. */
export function apply(s, fx) {
  if (!fx) return s;
  for (const [k, v] of Object.entries(fx.trust ?? {})) s.trust[k] = (s.trust[k] ?? 0) + v;
  for (const [k, v] of Object.entries(fx.world ?? {})) s.world[k] += v;
  Object.assign(s.flags, fx.flags);
  Object.assign(s.consent, fx.consent);
  if (fx.met) once(s.met, fx.met);
  if (fx.clue) once(s.clues, fx.clue);
  if (fx.species) once(s.species, fx.species);
  if (fx.decision) {
    const [id, text] = fx.decision;
    s.decisions = s.decisions.filter((d) => d.id !== id);
    s.decisions.push({ id, text, after: '' });
  }
  if (fx.after) {
    const [id, text] = fx.after;
    const d = s.decisions.find((x) => x.id === id);
    if (d) d.after = text;
  }
  return s;
}

/** Relation décrite avec des mots, jamais avec un nombre. */
export function bond(s, who) {
  const t = s.trust[who] ?? 0;
  if (t <= -2) return 'La confiance est abîmée.';
  if (t < 0) return 'Il y a une distance entre nous.';
  if (t < 2) return who === 'noro' ? 'On se connaît assez pour se dire les choses.' : 'On apprend à se connaître.';
  if (t < 4) return 'Je crois qu’on peut compter l’un sur l’autre.';
  return 'Une vraie confiance.';
}

export function save(slot, s, store = globalThis.localStorage) {
  try {
    store.setItem(KEY(slot), JSON.stringify({ ...s, date: Date.now() }));
    return true;
  } catch {
    // mémoire pleine : on garde l'histoire, pas les images
    try {
      store.setItem(KEY(slot), JSON.stringify({ ...s, photos: [], date: Date.now() }));
      return true;
    } catch { return false; }
  }
}

export function load(slot, store = globalThis.localStorage) {
  try {
    const s = JSON.parse(store.getItem(KEY(slot)));
    if (s?.version !== 1) return null;
    const base = fresh();
    return { ...base, ...s, world: { ...base.world, ...s.world }, look: { ...base.look, ...s.look } };
  } catch { return null; }
}

export const erase = (slot, store = globalThis.localStorage) => store.removeItem(KEY(slot));
