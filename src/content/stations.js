// La règle du monde : il y a exactement sept stations VATO. Une région n'en a pas forcément une.
// Tout le reste (armoire, oreille dans un arbre, micro sous l'eau) est un relais secondaire : il transmet, il ne garde rien.
const has = (id) => (s) => s.clues.includes(id);

/**
 * Les sept stations. `found` : ce qui prouve que Nell l'a trouvée. Tant que c'est faux, le carnet n'en montre que le numéro.
 * look : à quoi on la reconnaît ; lock : ce qu'elle attend ; keeps : ce qu'elle garde ; teller : qui en témoigne ; trace : la décision qui la suit.
 */
export const STATIONS = [
  { n: 1, name: 'La pierre moussue', place: 'Forêt de l’Est', look: 'Un pupitre de pierre et de métal, mangé par la mousse', lock: 'Trois sons, du sol à la canopée', keeps: 'Une voix qui ne veut pas de nom', teller: 'Tsiory', trace: 'station', found: (s) => s.sounds.voice !== undefined || Boolean(s.flags.station) },
  { n: 2, name: 'La station démontée', place: 'Quai de Toamasina', look: 'Une caisse grise marquée V-2', lock: 'Un filtre à régler, derrière les moteurs', keeps: 'La chanson du quai', teller: 'Vola et les dockers', trace: 'crate', found: (s) => s.sounds.quay !== undefined || Boolean(s.flags.credit) },
  { n: 3, name: 'La boîte qui ne sent rien', place: 'SAVA', look: 'Un coffret sans odeur, dans un village qui sent tout', lock: 'Une odeur à suivre jusqu’à son absence', keeps: 'Le bruit d’une table, avec accord', teller: 'Perline', trace: 'vanille', found: has('dera2') },
  { n: 4, name: 'Le mât dans l’eau', place: 'Quelque part dans l’ouest', look: 'Un mât sur pilotis, au bout du vieux chenal', lock: 'L’étale : quand l’eau ne va nulle part', keeps: 'Deux voix qui ne sont pas d’accord', teller: 'Fara', trace: 'chenal', found: (s) => s.sounds.slack !== undefined || has('fragment')(s) },
  { n: 5, name: 'Le registre de pierre', place: 'Tsingy', look: 'Quatre cent douze tablettes dans une grotte, et un fil de cuivre', lock: 'Quatre pierres qui chantent : répondre, mais seulement quand elles ont fini', keeps: 'Les promesses faites à ceux qui ont prêté leur voix', teller: 'Vony', trace: 'passage', found: has('station5') },
  { n: 6, place: 'Le Sud', lock: 'Se taire', found: has('station6') },
  { n: 7, place: 'Hautes Terres', lock: 'Une voix mal copiée', found: has('station7') },
];

/** Les relais secondaires. Ils ne comptent jamais parmi les sept. */
export const RELAYS = [
  { name: 'L’armoire de Ranaivo', place: 'Tana', found: has('relay') },
  { name: 'L’oreille du géant creux', place: 'Menabe', found: has('relay5') },
  { name: 'Le micro sous l’eau', place: 'Nosy Be', found: has('relay6') },
];
