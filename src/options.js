// Toutes les options du jeu. Aucune n'enlève de contenu narratif.
const pct = (id, label, def, max = 1) => ({ id, label, type: 'range', min: 0, max, step: 0.05, def, fmt: (v) => `${Math.round(v * 100)} %` });
const on = (id, label, def, help) => ({ id, label, type: 'toggle', def, help });
const pick = (id, label, def, choices, help) => ({ id, label, type: 'pick', def, choices, help });

export const GROUPS = [
  ['Aide de jeu', [
    pick('guide', 'Repères de mission', 'guided', [['guided', 'Guidés'], ['light', 'Discrets'], ['none', 'Aucun']], 'Guidés : un repère montre où aller. Discrets : seulement l’objectif écrit.'),
    on('puzzle', 'Aide aux énigmes', true, 'La station indique ce qui est bien placé.'),
    on('wide', 'Prises de son plus faciles', false, 'L’enregistreur tolère plus de bruit et de distance.'),
    on('calm', 'Mode contemplatif', false, 'Personne ne te presse : la forêt chante plus souvent et rien ne s’enfuit.'),
    on('skipRoad', 'Passer les trajets', false),
    on('auto', 'Dialogues automatiques', false, 'Les répliques avancent seules. Les choix t’attendent toujours.'),
  ]],
  ['Image', [
    pick('quality', 'Qualité', 'auto', [['auto', 'Auto'], ['low', 'Légère'], ['medium', 'Moyenne'], ['high', 'Haute']]),
    { id: 'bright', label: 'Luminosité', type: 'range', min: 0.6, max: 1.6, step: 0.05, def: 1, fmt: (v) => `${Math.round(v * 100)} %` },
    { id: 'fov', label: 'Champ de vision', type: 'range', min: 45, max: 85, step: 1, def: 58, fmt: (v) => `${v}°` },
    pct('effects', 'Intensité des effets', 1),
    on('blur', 'Flou de mouvement', false),
    on('noflash', 'Réduire les flashs', false),
    on('contrast', 'Contraste des objets utilisables', false),
    { id: 'uiSize', label: 'Taille de l’interface', type: 'range', min: 0.8, max: 1.5, step: 0.05, def: 1, fmt: (v) => `${Math.round(v * 100)} %` },
    { id: 'subSize', label: 'Taille des sous-titres', type: 'range', min: 0.8, max: 1.8, step: 0.05, def: 1, fmt: (v) => `${Math.round(v * 100)} %` },
  ]],
  ['Son', [
    pct('vMaster', 'Volume général', 0.8), pct('vMusic', 'Musique', 0.6), pct('vAmbience', 'Ambiances', 0.7),
    pct('vDialogue', 'Dialogues', 0.4), pct('vEffects', 'Effets', 0.7), pct('vNature', 'Sons de la nature', 0.9),
    on('soft', 'Réduire les sons soudains', false),
    on('captions', 'Sous-titres des sons', true),
    on('direction', 'Direction des sons importants', true, 'Une flèche montre d’où vient le son.'),
  ]],
  ['Commandes', [
    { id: 'sens', label: 'Sensibilité de la caméra', type: 'range', min: 0.2, max: 2.5, step: 0.1, def: 1, fmt: (v) => v.toFixed(1) },
    on('invert', 'Inverser l’axe vertical', false),
    pick('run', 'Courir', 'hold', [['hold', 'Maintenir'], ['toggle', 'Basculer']]),
    on('aim', 'Aide à la visée photo', true, 'Le viseur s’adoucit autour des sujets.'),
  ]],
];

export const ACTIONS = {
  forward: ['Avancer', 'KeyW'], back: ['Reculer', 'KeyS'], left: ['Gauche', 'KeyA'], right: ['Droite', 'KeyD'],
  use: ['Interagir', 'KeyE'], run: ['Courir', 'ShiftLeft'], crouch: ['S’accroupir', 'KeyC'],
  record: ['Enregistreur', 'KeyR'], photo: ['Appareil photo', 'KeyF'], book: ['Carnet', 'Tab'], hint: ['Un indice', 'KeyH'],
};

const KEY = 'sept-echos-options';
const defaults = () => ({
  ...Object.fromEntries(GROUPS.flatMap(([, l]) => l).map((o) => [o.id, o.def])),
  keys: Object.fromEntries(Object.entries(ACTIONS).map(([k, v]) => [k, v[1]])),
});

export function loadOptions() {
  const d = defaults();
  try {
    const s = JSON.parse(localStorage.getItem(KEY)) ?? {};
    return { ...d, ...s, keys: { ...d.keys, ...s.keys } };
  } catch { return d; }
}
export function saveOptions(o) { try { localStorage.setItem(KEY, JSON.stringify(o)); } catch { /* stockage indisponible */ } }

let layout = null;
navigator.keyboard?.getLayoutMap?.().then((m) => { layout = m; }).catch(() => {});
const NAMES = { ShiftLeft: 'Maj', ShiftRight: 'Maj', Tab: 'Tab', Space: 'Espace', Escape: 'Échap', ControlLeft: 'Ctrl', AltLeft: 'Alt', Enter: 'Entrée', ArrowUp: '↑', ArrowDown: '↓', ArrowLeft: '←', ArrowRight: '→' };
/** Nom de la touche tel qu'il est imprimé sur le clavier du joueur (AZERTY compris). */
export function keyName(code) {
  return NAMES[code] ?? layout?.get(code)?.toUpperCase() ?? code.replace(/^(Key|Digit)/, '');
}
