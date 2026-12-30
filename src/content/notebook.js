// Contenu du carnet de Nell.
export const PEOPLE = {
  neny: ['Neny', 'Ma mère. Elle entend une porte s’ouvrir à trois rues d’ici.'],
  noro: ['Noro', 'Technicienne radio. Mon amie depuis le lycée. Elle écoute mieux que tout le monde et le fait savoir.'],
  lalao: ['Mme Lalao', 'Elle vend de l’eau et des nouvelles du quartier. Les nouvelles sont gratuites.'],
  tahina: ['Tahina', 'Ses oranges ont dévalé l’escalier avant lui.'],
  ranaivo: ['Ranaivo', 'Répare les radios. Il a rallumé une armoire « juste pour voir ».'],
  tsiory: ['Tsiory', 'Guide dans l’Est. Il ne donne pas les réponses, il montre où regarder.'],
  aina: ['Aina', 'Productrice. Elle raconte bien. Elle va vite.'],
  bako: ['Bako', 'Conduit un bajaj à Toamasina. Quand son poignet est d’accord.'],
  randria: ['Randria', 'Chef de quai. Il n’a jamais un moment, et il en trouve toujours un.'],
  solo: ['Solo', 'Manutentionnaire. Quarante caisses par jour, un seul feutre.'],
  vola: ['Vola', 'Répare tout ce qui a un fil. Elle a entendu la caisse chanter.'],
  soa: ['Mme Soa', 'Tient les tables sous le banian. Elle a connu le port quand il chantait.'],
  tojo: ['Tojo', 'Va à l’école par le port. C’est un détour.'],
};
export const CLUES = {
  relay: 'L’armoire de Ranaivo s’est éteinte seule après le signal. Une vieille synchronisation, déclenchée par le courant ?',
  vato: 'VATO : sept stations d’écoute installées par un collectif, il y a des années. Des pages manquent.',
  eighth: '« Le huitième n’a jamais été installé. » Pourquoi le noter ?',
  threeSounds: 'La station de l’Est attend trois sons de la forêt : une goutte dans la pierre, le bambou, un indri au loin.',
  sender: 'La caisse V-2 a été expédiée par une seule lettre : « D ».',
  label: 'Solo a recopié une mauvaise destination : l’étiquette était trempée, le bureau fermé.',
  rain: 'Bako a transporté la caisse mardi, sous la pluie. Sa bâche a un trou.',
  module: 'Le module VATO chante quand on le branche. Il devait rester au port jusqu’à ce que quelqu’un le demande.',
  song: 'Autrefois, on chantait au port pour lever les charges ensemble.',
  quaySong: 'Le chanteur demande qu’on dise que la chanson est au quai, pas à lui.',
  envelope: '« Pour la personne qui aura demandé avant d’ouvrir. » D. savait que quelqu’un viendrait.',
  dera: 'Dera gardait les archives de VATO. Est-ce lui qui a réveillé le réseau ?',
  voice: 'Une femme parle dans la station. Elle accepte qu’on garde sa voix, pas son nom.',
};
export const SOUNDS = {
  signal: ['Les sept secondes', 'Tana, un matin'],
  drop: ['Goutte dans la pierre', 'Forêt de l’Est'],
  bamboo: ['Bambou dans le vent', 'Forêt de l’Est'],
  indri: ['Chant d’indri, au loin', 'Forêt de l’Est'],
  voice: ['Voix de la station', 'Anonyme, à sa demande'],
  quay: ['La chanson du quai', 'Port de Toamasina'],
};
export const SPECIES = {
  indri: ['Indri (babakoto)', 'Le plus grand lémurien vivant. Presque pas de queue. Les familles chantent surtout le matin, et leur chant porte à plus d’un kilomètre. En danger critique d’extinction.'],
  ravinala: ['Ravinala, l’arbre du voyageur', 'Un éventail presque plat, haut comme une maison. Il pousse surtout dans l’Est et garde l’eau de pluie à la base de ses feuilles.'],
  sterne: ['Sterne', 'Un oiseau de mer fin et blanc, au vol nerveux. Elle pêche en plongeant, près des ports et des lagons.'],
  cameleon: ['Caméléon', 'Ses yeux bougent séparément. Madagascar abrite près de la moitié des espèces de caméléons du monde.'],
};
// Contour simplifié de l'île (longitude, latitude), pour la carte dessinée.
export const COAST = [
  [49.27, -11.95], [49.55, -12.6], [50.0, -13.36], [50.2, -14.4], [50.48, -15.27], [50.17, -15.98], [49.74, -15.43], [49.68, -16.2],
  [49.45, -17.2], [49.41, -18.15], [48.85, -19.8], [48.34, -21.23], [47.85, -22.8], [47.4, -24.1], [46.99, -25.03], [46.1, -25.2],
  [45.16, -25.6], [44.35, -25.25], [43.95, -24.5], [43.67, -23.35], [43.3, -22.3], [43.45, -21.4], [44.28, -20.28], [44.45, -19.4],
  [44.2, -18.6], [44.02, -17.9], [44.4, -16.9], [44.45, -16.2], [45.35, -16.05], [46.3, -15.75], [47.0, -15.3], [47.45, -14.7],
  [47.95, -13.75], [48.75, -13.2], [48.95, -12.5],
];
export const PLACES = { tana: ['Antananarivo', 47.52, -18.9], est: ['Forêt de l’Est', 48.45, -18.8], toamasina: ['Toamasina', 49.4, -18.15], sava: ['SAVA', 50.17, -14.27] };
