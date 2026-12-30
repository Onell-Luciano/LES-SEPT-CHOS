// Chapitre 4, la mangrove : « Là où la terre et la mer négocient ». Même format que dialogues.js.
import { closed } from './chapitre3.js';

const did = (s, id) => s.flags[id];
/** Fara garde ses distances tant que la décision prise à sa place n'a pas été reprise avec tout le monde. */
export const closed4 = (s) => ['open', 'block'].includes(did(s, 'channel')) && !did(s, 'repaired4');
const SHELL = ['tovo', 'zaina', 'lanto', 'nirina'];
const NAMES = { tovo: 'Tovo', zaina: 'Zaïna', lanto: 'Lanto', nirina: 'Nirina' };
const heard = (s) => SHELL.filter((k) => did(s, `h_${k}`));
const pass = (s) => (heard(s).length >= 3 ? 'water' : 'shell');

export const TALKS4 = {
  // --- quatre heures du matin
  faraMeet: {
    start: { go: (s) => (closed(s) ? 'cold' : did(s, 'contract') === 'collective' ? 'warm' : 'plain') },
    cold: { who: 'Fara', fx: { met: 'fara' }, text: 'Quatre heures. Tu es à l’heure. L’affiche de la SAVA est arrivée avant toi. On en parlera plus tard, elle n’attend pas.', go: 'look' },
    warm: { who: 'Fara', fx: { met: 'fara', trust: { fara: 1 } }, text: 'Quatre heures. Hery m’a prévenue : « Il demande avant de toucher. » On verra si ça marche aussi avec les crabes.', go: 'look' },
    plain: { who: 'Fara', fx: { met: 'fara' }, text: 'Quatre heures. Bien. La plupart des gens arrivent à la demie, et ils me demandent où est passée l’eau.', go: 'look' },
    look: {
      who: 'Fara', text: 'Fara. C’est moi qui connais l’heure. Et toi, tu cherches quelqu’un, ou quelque chose ?',
      choices: [
        { tone: 'Direct', text: 'Dera. On m’a dit qu’il était venu ici.', go: 'dera' },
        { tone: 'Patient', text: 'Les deux. Mais on peut commencer par l’eau.', fx: { trust: { fara: 1 } }, go: 'pole' },
      ],
    },
    dera: { who: 'Fara', text: 'Il est venu. Il est reparti avec une marée. Laquelle, je te le dirai quand tu sauras en lire une.', go: 'pole' },
    pole: { who: 'Fara', text: 'Approche. Le pieu, là, avec les encoches. En bas, les crabes. Au milieu, ma pirogue. En haut, ma cuisine. Il vaut mieux savoir où elle s’arrête.', go: 'leaf' },
    leaf: { who: 'Fara', text: 'Et la feuille, sur l’eau. Elle monte encore vers le village. Bientôt, elle ne saura plus. Quand elle hésite, dis-le-moi. Ni avant, ni après.' },
  },
  tideRead: {
    start: { go: (s) => (did(s, 'slack4') === 'late' ? 'late' : 'sharp') },
    sharp: { who: 'Fara', fx: { trust: { fara: 1 } }, text: 'Quatre heures dix. Tu l’as vue tout seul. Ma nièce a mis un an. Bon, elle avait trois ans.', go: 'moon' },
    late: { who: 'Fara', text: 'Elle est déjà partie. Ce n’est pas grave. Elle a l’habitude qu’on la regarde de dos.', go: 'moon' },
    moon: { who: 'Fara', text: 'Deux fois par jour, elle monte. Deux fois, elle s’en va. Et chaque jour cinquante minutes plus tard, parce qu’elle suit la lune, et que la lune traîne.', go: 'boat' },
    boat: { who: 'Fara', text: 'On prend ma pirogue. Toi derrière, tu pagaies. Moi devant, je critique.' },
  },

  // --- au fil du courant
  nursery: {
    start: { who: 'Fara', fx: { species: 'paletuvier' }, text: 'Plante ta pagaie. Regarde entre les racines, là où l’eau est claire.', go: 'small' },
    small: { who: 'Fara', text: 'Des crevettes. Des poissons gros comme un ongle. Les grands vivent en mer, mais ils ont tous commencé ici, là où les gros ne passent pas.', go: 'school' },
    school: { who: 'Fara', fx: { clue: 'nursery' }, text: 'Les gens disent « des racines ». Moi, je dis « une école ». Et la porte est petite exprès.' },
  },
  roostBefore: {
    start: { who: 'Fara', text: 'Au prochain coude, il y a un dortoir. Des aigrettes. Si elles s’envolent maintenant, elles dépensent leur petit déjeuner avant de l’avoir mangé.', go: 'how' },
    how: { who: 'Fara', text: 'Alors tu prends ton élan ici, et ensuite plus un coup de pagaie. Laisse-la te porter. Elle connaît la route.' },
  },
  roostAfter: {
    start: { go: (s) => (did(s, 'birds') === 'fled' ? 'fled' : 'calm') },
    calm: { who: 'Fara', fx: { clue: 'roost', species: 'aigrette', trust: { fara: 1 } }, text: 'Pas une seule. Elles t’ont pris pour un tronc. Ici, c’est un compliment.' },
    fled: { who: 'Fara', fx: { clue: 'roost', species: 'aigrette' }, text: 'Voilà. Trente oiseaux debout à cause d’un bout de bois. Maintenant, imagine un moteur.' },
  },
  stakes: {
    start: { who: 'Nell', text: 'Il y a des piquets orange dans la vase. Avec des numéros.', go: 'what' },
    what: {
      who: 'Fara', text: 'Vingt-deux mètres de large. Un ponton, des vedettes, un bar. Ils veulent ouvrir le chenal tout droit, jusqu’au village.',
      choices: [
        { tone: 'Direct', text: 'Et vous êtes contre.', go: 'against' },
        { tone: 'Curieux', text: 'Et vous, qu’est-ce que vous en pensez ?', fx: { trust: { fara: 1 } }, go: 'think' },
      ],
    },
    against: { who: 'Fara', text: 'J’ai dit ça ? Je n’ai encore rien dit. Tu es comme les journalistes : tu finis les phrases des autres, et tu te trompes de fin.', go: 'hmm' },
    think: { who: 'Fara', text: 'Enfin une vraie question. J’en pense que trente familles vivent ici, et qu’on leur a montré un dessin. Pas posé une question. Montré un dessin.', go: 'hmm' },
    hmm: { who: 'Fara', fx: { clue: 'stakes' }, text: 'Tovo veut de la glace. Ma nièce veut une école plus grande. Et les crabes ne votent pas. Voilà où on en est.' },
  },
  aground: {
    start: { who: 'Fara', text: 'Tu sens ? On ne flotte presque plus. Elle nous pose ici, poliment.', go: 'out' },
    out: { who: 'Fara', text: 'Descends. Elle est partie faire un tour, et elle a laissé toutes ses affaires dehors.' },
  },

  // --- le fond de la mer
  mudRule: {
    start: { who: 'Fara', text: 'La vase, ça se lit. Claire, avec des rides : elle porte. Sombre et lisse : elle mange. Pas les gens. Seulement leur dignité.', go: 'zaina' },
    zaina: { who: 'Fara', text: 'Zaïna est là-bas, avec son crochet. Demande-lui comment on prend un crabe sans perdre un doigt. Et écoute les autres, tant que c’est sec. On se parle mieux au fond.' },
  },
  zaina: {
    start: { who: 'Zaïna', fx: { met: 'zaina' }, text: 'C’est toi, l’homme des sons ? Parle doucement. Il t’écoute.', go: 'hole' },
    hole: { who: 'Zaïna', text: 'Le crabe habite au bout du trou. Tu glisses le crochet, et tu attends. S’il tremble, tu attends. S’il tire, tu tires. Avant, il se vexe, et il sort par la cave.', go: 'rule' },
    rule: { who: 'Zaïna', text: 'Ensuite, tu le retournes et tu le mesures. Onze centimètres, c’est l’encoche. Plus petit, il retourne grandir. Une mère avec ses œufs, on la repose. Même énorme. Surtout énorme.' },
  },
  crabsDone: {
    start: { go: (s) => ((did(s, 'crabMiss') ?? 0) === 0 ? 'none' : 'some') },
    none: { who: 'Zaïna', fx: { trust: { zaina: 1 } }, text: 'Quatre trous, quatre fois juste. Tu as des mains de vieille dame. C’est ce que j’ai de plus gentil.', go: 'one' },
    some: { who: 'Zaïna', text: 'Tu t’es trompé, et tu l’as remis. Le crabe ne t’en veut pas. Il ne t’aimait déjà pas avant.', go: 'one' },
    one: {
      who: 'Zaïna', text: 'Un seul pour la marmite, sur quatre.',
      choices: [
        { tone: 'Surpris', text: 'C’est peu.', go: 'little' },
        { tone: 'Attentif', text: 'Donc il en reste trois pour demain.', fx: { trust: { zaina: 1 } }, go: 'right' },
      ],
    },
    little: { who: 'Zaïna', text: 'C’est peu, et c’est tous les jours. Les années où on a tout gardé, on a eu beaucoup, une fois.', go: 'edge' },
    right: { who: 'Zaïna', text: 'Trois, et leurs enfants. Tu comptes comme quelqu’un d’ici.', go: 'edge' },
    edge: { who: 'Zaïna', fx: { flags: { opZaina: true }, species: 'crabe' }, text: 'Leur chenal, je n’ai rien contre les visiteurs. Mais une vedette fait des vagues, et les vagues mangent le bord. Et le bord, c’est mes trous. J’ai élevé cinq enfants avec ces trous-là.' },
  },
  tovo: {
    start: { who: 'Tovo', fx: { met: 'tovo' }, text: 'Pose ta main là-dessus. C’est de la glace. Enfin, c’était. Elle fond en quatre heures, et le marché est à cinq.', go: 'price' },
    price: {
      who: 'Tovo', fx: { flags: { opTovo: true } }, text: 'Avec un vrai chenal, un bateau vient chercher le poisson ici, frais. Je le vends trois fois plus cher. Fara dit « le projet ». Moi, je dis « l’école de ma fille ».',
      choices: [
        { tone: 'Attentif', text: 'Vous avez pu le leur expliquer ?', fx: { trust: { tovo: 1 } }, go: 'told' },
        { tone: 'Direct', text: 'Et les racines ?', go: 'roots' },
      ],
    },
    told: { who: 'Tovo', text: 'À qui ? Lanto me parle de visiteurs. Zaïna me parle de crabes. Personne ne m’a encore parlé de poisson.' },
    roots: { who: 'Tovo', text: 'Je pêche ici depuis mes huit ans, je sais ce qu’elles valent. Mais une racine n’a jamais payé un cahier.' },
  },
  lanto: {
    start: { who: 'Lanto', fx: { met: 'lanto' }, text: 'Attention au piquet douze ! Pardon. Lanto, je dirige le projet. Ces bottes ont coûté très cher, et elles sont pleines d’eau.', go: 'job' },
    job: {
      who: 'Lanto', fx: { flags: { opLanto: true } }, text: 'Vingt visiteurs par jour, dix emplois, une pompe. J’ai grandi dans un village comme celui-ci. On l’a quitté parce qu’il n’y avait rien. Alors je construis quelque chose.',
      choices: [
        { tone: 'Technique', text: 'Vous avez mesuré les courants ?', fx: { trust: { lanto: 1 } }, go: 'flow' },
        { tone: 'Franc', text: 'Vous en avez parlé avec Zaïna ?', go: 'zaina' },
      ],
    },
    flow: { who: 'Lanto', text: 'Pendant deux jours. En saison sèche. L’étude complète est dans la phase trois. Je sais. La phase trois est après les travaux. Je sais.' },
    zaina: { who: 'Lanto', text: 'J’ai laissé une brochure. …Elle a emballé un crabe dedans. J’ai trouvé ça assez clair.' },
  },
  nirina: {
    start: { who: 'Nirina', fx: { met: 'nirina' }, text: 'Tu vas perdre une sandale. Tout le monde en perd une. J’en ai onze. Que des gauches.', go: 'old' },
    old: { who: 'Nirina', fx: { clue: 'sandal' }, text: 'Sauf le vieux monsieur. Lui, c’était la droite. Il ne disait rien, il allait la nuit au vieux chenal, et il écoutait l’eau. Moi aussi je l’écoute, mais elle répète.' },
  },
  turning: {
    start: { who: 'Fara', text: 'Arrêtez-vous. Écoutez. …Rien ? Justement. Elle a fini son tour. Elle revient, et elle ne passe pas par devant.', go: 'go' },
    go: { who: 'Fara', text: 'À la pirogue. Suis les rides claires, et ne discute pas avec la vase.' },
  },

  // --- le vieux chenal, la nuit
  page4: {
    start: { who: 'Fara', text: 'Tiens. Il a laissé ça chez moi. « Pour quelqu’un qui aura perdu une sandale. » Je me suis dit que ça viendrait vite.', go: 'read' },
    read: { who: 'Nell', fx: { clue: 'page4' }, text: '« Le vieux chenal a une marche au fond, et une branche au-dessus. Trop tôt, tu touches. Trop tard, tu te baisses. »', go: 'hour' },
    hour: { who: 'Fara', text: 'C’est bien lui. Il aurait pu écrire une heure. Regarde mon tableau, et trouve-la.' },
  },
  hourOk: {
    start: { who: 'Fara', text: (s) => `${did(s, 'hour4') ?? 'Dix-neuf heures vingt'}. Tu as compris la marche, et la branche. On a juste le temps de manger ton crabe.` },
  },
  oldMouth: {
    start: { who: 'Fara', text: 'À partir d’ici, je ne guide plus. Je n’y vais plus depuis des années, et les branches ont bougé.', go: 'leaves' },
    leaves: { who: 'Fara', text: 'Mais elle, elle sait. Elle remplit ce qui est ouvert. À chaque fourche, regarde où partent les feuilles, et suis-les. Là où elles tournent en rond, c’est fermé.' },
  },
  glow: {
    start: { who: 'Nell', text: 'Fara. L’eau s’allume.', go: 'why' },
    why: { who: 'Fara', fx: { species: 'plancton' }, text: 'C’est vivant. Tellement petit que ça n’a pas de nom de famille. Quand on le dérange, il s’éclaire. Chez les gens, c’est plus rare.' },
  },
  station4: {
    start: { who: 'Voix de Dera', fx: { world: { network: 1 } }, text: 'Si vous m’entendez, vous êtes venu avec l’eau, et pas contre elle. Donc quelqu’un d’ici vous a emmené. C’était la vraie serrure.', go: 'stop' },
    stop: { who: 'Voix de Dera', text: 'Cette station n’attend pas un bruit. Elle attend un arrêt. À la pleine mer, les crevettes claquent de partout, et puis l’eau ne va plus nulle part. Ça dure peu. Prenez ça.', go: 'mast' },
    mast: { who: 'Voix de Dera', fx: { clue: 'fragment' }, text: 'Il manque un morceau à cette archive. La grande houle a couché le mât, et la boîte est au fond du chenal. Je ne suis jamais allé la chercher. J’ai prétendu que c’était la marée.', go: 'sorry' },
    sorry: { who: 'Voix de Dera', text: 'Et si Fara est avec vous : pardon pour le mât. Et pour le reste.', go: 'fara' },
    fara: { who: 'Fara', text: '…Il est resté trois semaines chez moi. Il aurait pu le dire en face. On a parlé de la pluie.' },
  },
  slackDone: {
    start: { who: 'Fara', text: 'C’est drôle. Trente ans que je l’entends s’arrêter, et je n’avais jamais écouté le bruit que ça ne fait pas.' },
  },
  coords: {
    start: { who: 'Noro (message)', text: 'Nell, je capte la quatrième ! Elle est faible. Envoie-moi sa position exacte, je la raccroche au réseau cette nuit, et je la mets dans l’archive.', go: 'pick' },
    pick: {
      who: 'Noro (message)', text: 'Nell ? Tu réfléchis, là. Je t’entends réfléchir.',
      choices: [
        { tone: 'Efficace', text: 'Je t’envoie le point exact. Comme ça, on ne la perdra plus.', fx: { flags: { place4: 'exact' }, trust: { noro: 1, fara: -1 }, world: { network: 1, autonomy: -1, visibility: 1 }, decision: ['lieu4', 'J’ai mis la position exacte de la station de la mangrove dans l’archive.'] }, go: 'exact' },
        { tone: 'Prudent', text: 'Quelque part dans l’ouest. C’est tout ce que je donne.', fx: { flags: { place4: 'vague' }, trust: { noro: -1 }, world: { autonomy: 1 }, decision: ['lieu4', 'J’ai refusé de donner la position de la station, même à Noro.'] }, go: 'vague' },
        { tone: 'Demander', text: 'Attends. Je demande à la personne qui habite ici.', fx: { flags: { place4: 'asked' }, trust: { fara: 2, noro: 1 }, world: { autonomy: 1, network: 1 }, decision: ['lieu4', 'J’ai demandé à Fara ce qu’on pouvait dire de l’endroit.'] }, go: 'asked' },
      ],
    },
    exact: { who: 'Noro (message)', text: 'Reçu, au mètre près. C’est du beau travail. …Fara est d’accord, hein ?', go: 'exact2' },
    exact2: { who: 'Fara', text: 'Fara n’a rien dit. Personne ne lui a rien demandé.' },
    vague: { who: 'Noro (message)', text: 'Avec « quelque part », je ne répare rien, Nell. Bon. Tu as sûrement une raison. J’aurais aimé l’entendre.' },
    asked: { who: 'Fara', text: 'Donne-lui le quartier, pas la porte. Elle, elle répare. Mais le nom d’ici, personne ne l’écrit.', go: 'asked2' },
    asked2: { who: 'Noro (message)', text: 'Le quartier me suffit. Et dites-lui que c’est la première fois qu’on me répond quelque chose d’aussi clair.' },
  },

  // --- sous le tamarinier
  palaver: {
    start: { who: 'Fara', text: 'Assieds-toi. Ici, qui tient le coquillage parle. Les autres gardent leurs bonnes idées au chaud.', go: 'time' },
    time: { who: 'Fara', text: 'On a jusqu’à ce que l’eau touche la grosse racine. Après, on décide. Toi, tu n’es de la famille de personne : c’est toi qui fais passer le coquillage.', go: 'shell' },
    shell: {
      who: 'Nell', text: (s) => ['Le coquillage est dans ma main. Quatre personnes me regardent, et l’eau aussi.', 'L’eau a pris une main de sable. À qui le tour ?', 'Il reste un tour. Un seul, et deux personnes.'][heard(s).length] ?? 'À qui le tour ?',
      choices: SHELL.map((k) => ({ tone: NAMES[k], text: k === 'nirina' ? 'Nirina, à toi.' : `${NAMES[k]}, à vous.`, if: (s) => !did(s, `h_${k}`), go: k })),
    },
    tovo: { who: 'Tovo', fx: { flags: { h_tovo: true }, trust: { tovo: 1 } }, text: 'Cette nuit, j’ai jeté onze kilos de poisson. Onze. La glace avait fondu avant le pont. Pour moi, un chenal, ce n’est pas du tourisme. C’est un frigo.', go: pass },
    zaina: { who: 'Zaïna', fx: { flags: { h_zaina: true }, trust: { zaina: 1 } }, text: 'J’ai planté un bâton au bord, l’an dernier. Il est dans l’eau. Aujourd’hui, il passe trois moteurs par semaine. Faites-en vingt par jour, et je n’aurai même plus où planter le bâton.', go: pass },
    lanto: { who: 'Lanto', fx: { flags: { h_lanto: true }, trust: { lanto: 1 } }, text: 'Deux cents mètres de racines, dix emplois, une pompe. Le financement part ailleurs dans trois mois. Je ne menace personne. Je lis le calendrier à voix haute.', go: pass },
    nirina: { who: 'Nirina', fx: { flags: { h_nirina: true }, trust: { nirina: 1 } }, text: 'Et les petits poissons, on les met où ? Ils sont dans les racines du milieu. Je les ai comptés. À mille, j’ai arrêté, c’était l’heure du goûter.', go: pass },
    water: { who: 'Fara', fx: (s) => ({ flags: { unheard: SHELL.find((k) => !did(s, `h_${k}`)) } }), text: (s) => `Stop. L’eau touche la racine. ${NAMES[SHELL.find((k) => !did(s, `h_${k}`))] ?? 'Quelqu’un'} n’a pas parlé. On s’en souviendra, et toi aussi.`, go: 'ask' },
    ask: {
      who: 'Fara', text: 'La décision est à nous. Mais tu as pagayé là-dedans, tu y as laissé une sandale. Alors on t’écoute. Qu’est-ce que tu dirais ?',
      choices: [
        { tone: 'Ouvrir', text: 'Ouvrez-le. Il faut du travail maintenant, pas dans dix ans.', fx: { flags: { channel: 'open' }, trust: { tovo: 2, lanto: 1, fara: -1, zaina: -2 }, world: { integrity: -2, visibility: 1, autonomy: -1 }, decision: ['chenal', 'J’ai soutenu l’ouverture rapide du chenal de la mangrove.'] }, go: 'a' },
        { tone: 'Bloquer', text: 'N’y touchez pas. Il faut arrêter le projet, ce soir.', fx: { flags: { channel: 'block' }, trust: { zaina: 1, tovo: -2, lanto: -1, fara: -1 }, world: { integrity: 1, autonomy: -2 }, decision: ['chenal', 'J’ai demandé qu’on arrête le projet de chenal, sans attendre.'] }, go: 'b' },
        { tone: 'Mesurer', text: 'Mesurez d’abord, vous-mêmes. Ensuite un passage étroit, et des endroits où personne n’entre.', fx: { flags: { channel: 'study' }, trust: { fara: 2, zaina: 1, lanto: 1 }, world: { integrity: 1, autonomy: 2 }, decision: ['chenal', 'J’ai proposé qu’on mesure d’abord, ensemble, puis un passage étroit.'] }, go: 'c' },
      ],
    },
    a: { who: 'Lanto', text: 'Les machines peuvent être là lundi. Merci. Vraiment. Je ne pensais pas que ça irait si vite.', go: 'a2' },
    a2: { who: 'Zaïna', text: 'Lundi. Moi, lundi, j’avais prévu d’avoir encore un bord.' },
    b: { who: 'Tovo', text: 'N’y touchez pas. C’est facile à dire, quand on dîne ailleurs demain.', go: 'b2' },
    b2: { who: 'Fara', text: 'Tu as peut-être raison pour les racines. Et tu viens de décider à la place de trente familles. Ça fait deux choses.' },
    c: {
      who: 'Lanto', text: 'Une étude, c’est six mois. Mon financement n’aime pas les six mois.',
      choices: [
        { tone: 'Concret', text: 'Et si Tovo mesure le courant, et Zaïna le bord ? Eux, ils y sont tous les jours.', fx: { trust: { tovo: 1 } }, go: 'c2' },
        { tone: 'Drôle', text: 'Vos bottes non plus n’aimaient pas la vase. Elles s’y font.', fx: { trust: { lanto: 1 } }, go: 'c2' },
      ],
    },
    c2: { who: 'Fara', text: 'Elle met six heures à se décider. Lanto, tu peux bien nous donner une lune. On compte, tu notes.', go: 'c3' },
    c3: { who: 'Fara', text: 'Et maintenant, le dessin. Le vrai, cette fois. Nell, prends le charbon. Montre par où on passe, et par où on ne passe pas.' },
  },
  drawn: {
    start: { who: 'Tovo', text: 'Étroit, tordu, et on coupe le moteur au milieu. C’est le plus mauvais chenal que j’aie jamais vu. …Le bateau de glace passe. Je signe.' },
  },

  // --- la plus basse mer de l'année
  spring: {
    start: { go: (s) => ({ open: 'a', block: 'b', study: 'c' })[did(s, 'channel')] ?? 'c' },
    a: { who: 'Fara', text: 'Vingt vedettes par jour. Tovo vend de la glace, et même des glaces. Le dortoir est vide depuis la première semaine.', go: 'a2' },
    a2: {
      who: 'Fara', text: 'Et le bord recule. Zaïna plante un bâton chaque matin. Ce matin, elle a planté le septième.',
      choices: [
        { tone: 'Sincère', text: 'J’ai parlé trop vite, l’autre jour. Qui faut-il réunir pour ralentir tout ça ?', fx: { flags: { repaired4: true }, trust: { fara: 2, zaina: 1 }, world: { autonomy: 1, integrity: 1 }, after: ['chenal', 'Le dortoir s’est vidé et le bord a reculé. J’ai demandé qu’on se réunisse : moteurs coupés au coude, et deux passages par marée.'] }, go: 'a3' },
        { tone: 'Direct', text: 'Il y a du travail, maintenant. C’était le but.', fx: { flags: { repaired4: false }, trust: { fara: -2, tovo: 1 }, after: ['chenal', 'Il y a du travail, et vingt vedettes par jour. Le dortoir est vide. Fara ne me propose plus le raccourci.'] }, go: 'a4' },
      ],
    },
    a3: { who: 'Fara', text: 'Tout le monde. Même Lanto, il ne dort plus. Ça ne rendra pas le bord. Mais ça lui laissera le temps d’y penser.', go: 'left' },
    a4: { who: 'Fara', text: 'Oui. Il y a du travail. Le premier, ce sera de ramasser ce qui tombe.', go: 'left' },
    b: { who: 'Fara', text: 'Rien n’a bougé. Ni les oiseaux, ni les trous, ni les dettes de Tovo.', go: 'b2' },
    b2: {
      who: 'Fara', text: 'Il a mis sa pirogue en vente. Pour les racines, tu avais raison. Mais tu as parlé, et tu es parti. C’est à moi qu’il fait la tête.',
      choices: [
        { tone: 'Sincère', text: 'J’ai décidé à votre place. Je peux aller le lui dire ?', fx: { flags: { repaired4: true }, trust: { fara: 2, tovo: 2 }, world: { autonomy: 1 }, after: ['chenal', 'Rien n’a bougé, et Tovo vendait sa pirogue. Je suis allé m’excuser. Ils reparlent d’un petit passage, entre eux cette fois.'] }, go: 'b3' },
        { tone: 'Ferme', text: 'C’était la seule façon de protéger l’endroit.', fx: { flags: { repaired4: false }, trust: { fara: -2 }, after: ['chenal', 'Les racines sont intactes. Tovo a vendu sa pirogue, et Fara dit que j’ai protégé l’endroit de ses habitants.'] }, go: 'b4' },
      ],
    },
    b3: { who: 'Fara', text: 'Vas-y après la marée. Et ne parle pas trop. Il n’a pas besoin d’une solution. Il a besoin qu’on lui en demande une.', go: 'left' },
    b4: { who: 'Fara', text: 'Tu l’as protégé de nous, alors. C’est original. On n’y avait pas pensé.', go: 'left' },
    c: { who: 'Fara', text: 'Une lune entière à compter. Tovo a mesuré le courant, Zaïna le bord, et Lanto s’est acheté de vraies bottes. Percées. Comme les nôtres.', go: 'c2' },
    c2: { who: 'Fara', fx: { after: ['chenal', 'Ils ont mesuré pendant une lune. Un passage étroit, six bateaux par marée, moteur coupé au dortoir. Personne n’est tout à fait content, et tout le monde est encore là.'] }, text: 'Six bateaux par marée, moteur coupé au dortoir. Personne n’est tout à fait content. C’est comme ça que je sais que c’est juste.', go: 'left' },
    left: { who: 'Fara', text: (s) => ({ tovo: 'Tovo te fait dire qu’il avait quelque chose à dire, sous l’arbre. Il l’a dit à tout le village depuis. Sans toi.', zaina: 'Zaïna n’a pas eu le coquillage, l’autre jour. Depuis, elle s’en est trouvé un. Plus gros. On l’entend de la mer.', lanto: 'Lanto n’a pas pu parler, sous l’arbre. Il a écrit douze pages. Je les lis le soir. Ça m’endort très bien.', nirina: 'Nirina n’a pas eu le coquillage. Elle a écrit sur le mur de l’école : « Trois grands ont parlé. Zéro question sur les poissons. »' })[did(s, 'unheard')] ?? 'Et sous l’arbre, on a laissé une place vide. Quelqu’un s’y assoit toujours.', go: 'place' },
    place: { go: (s) => ({ exact: 'exact', vague: 'vague' })[did(s, 'place4')] ?? 'asked' },
    exact: { who: 'Fara', fx: { after: ['lieu4', 'Deux bateaux inconnus sont venus la nuit, droit sur le vieux chenal. Ils ont tout pris, sans rien mesurer. Noro a retiré le point.'] }, text: 'Et deux bateaux sont venus, la nuit, droit sur le vieux chenal. Ils ont vidé tous les trous, sans rien mesurer. Ils avaient l’endroit au mètre près.', go: 'low' },
    vague: { who: 'Fara', fx: { after: ['lieu4', 'La station est restée muette une lune entière. Noro a fini par appeler Fara elle-même, et elles se sont arrangées sans moi.'] }, text: 'Ton amie Noro m’a appelée. Elle voulait réparer, tu n’avais rien voulu dire. On s’est arrangées toutes les deux. Tu vois, on sait parler.', go: 'low' },
    asked: { who: 'Fara', fx: { after: ['lieu4', 'Le quartier, pas la porte. La station chante de nouveau, et personne d’inconnu n’est venu.'] }, text: 'La station chante de nouveau. Et personne n’est venu fouiller. Le quartier, pas la porte. C’est tout ce qu’il fallait.', go: 'low' },
    low: { who: 'Fara', text: 'Bon. Aujourd’hui, elle descend plus bas que le reste de l’année. Le chenal est une route, pendant une heure. Le morceau de Dera est au troisième coude, sous le mât couché. Viens.' },
  },
  crew: {
    start: { go: (s) => (did(s, 'channel') === 'study' ? 'five' : did(s, 'repaired4') ? 'three' : 'two') },
    five: { who: 'Tovo', text: 'On est cinq, on a une corde, et elle remonte dans dix minutes. Au signal de Zaïna, tout le monde ensemble !' },
    three: { who: 'Fara', text: 'Trois, c’est peu. Mais ceux-là sont venus. Au signal, ensemble. Elle remonte déjà.' },
    two: { who: 'Nirina', text: 'Il n’y a que nous. Tante Fara a dit qu’elle regardait la mer. Je tire fort, tu sais. Au signal !' },
  },
  tape4: {
    start: { go: (s) => (did(s, 'frag4') === 'half' ? 'half' : 'whole') },
    whole: { who: 'Voix enregistrée', text: '« Si on publie tout, on les trahit. Si on enferme tout, on les trahit aussi. » « Alors, on leur demande. » « À qui ? » « À tous. »', go: 'whole2' },
    whole2: { who: 'Voix enregistrée', text: '« Ça prendrait des années. » « Et alors, Dera ? Tu as un bateau à prendre ? »', go: 'who' },
    who: { who: 'Nell', text: 'La deuxième voix. C’est vous.', go: 'fara' },
    fara: { who: 'Fara', fx: { clue: 'faraVoice', trust: { fara: 1 } }, text: 'J’avais vingt-six ans. Le mois d’après, il a fermé les sept stations sans rien demander à personne. Et le pire, c’est que j’avais raison. C’est très agaçant, d’avoir raison dans la vase.' },
    half: { who: 'Voix enregistrée', text: '« Si on publie tout, on les trahit. Si on enferme tout, on les trahit aussi. » « Alors, on leur dem… »', go: 'cut' },
    cut: { who: 'Nell', fx: { clue: 'halfVoice' }, text: 'La suite est restée dans l’eau. Une femme parlait. J’ai l’impression de connaître cette voix.' },
  },
  bye4: {
    start: { go: (s) => (closed4(s) ? 'shut' : 'open') },
    shut: { who: 'Fara', text: 'La suite, je la connais. Je te la dirai peut-être, un jour où tu ne seras pas pressé d’avoir raison.', go: 'shut2' },
    shut2: { who: 'Fara', text: 'Il attend toujours l’étale pour partir. C’est maintenant. Retourne-toi.' },
    open: { who: 'Fara', text: 'Tu voulais savoir avec quelle marée il était parti. Aucune. Il attend toujours l’étale. C’est maintenant. Retourne-toi.' },
  },
  ripple4: {
    start: { go: (s) => (closed4(s) ? 'noro' : 'saholy') },
    noro: { who: 'Noro (message)', text: 'Nell, j’ai fouillé les vieux carnets toute seule. Il y a quelque chose de VATO dans le Menabe. La cinquième station, peut-être. Et la prochaine fois, laisse-moi t’aider avant de décider.', go: 'saholy' },
    saholy: { who: 'Saholy (message)', fx: { met: 'saholy', clue: 'giants' }, text: 'Bonjour Nell. Saholy, à Morondava. J’ai une vieille photo : trois baobabs, et la même cicatrice sur les trois. Une adresse au dos, signée « D ». C’est la tienne.', go: 'end' },
    end: { who: 'Saholy (message)', text: 'Venez quand vous voulez. Eux, ils ont mille ans. Moi, j’ai jusqu’à jeudi.' },
  },
};

/** Les crabes de Zaïna. L'œuf ne se voit que si on retourne la bête. */
export const CRABS = [
  { cm: 9.4, keep: false, note: 'Neuf et demi. Il repart grandir, et il te pince pour dire merci.' },
  { cm: 12.8, keep: true, note: 'Au-dessus de l’encoche, dur, sans œufs. Celui-là, c’est le dîner.' },
  { cm: 14.2, eggs: true, keep: false, note: 'Une mère, avec des milliers d’œufs. On la repose tout doucement, ouverture vers la mer.' },
  { cm: 11.8, soft: true, keep: false, note: 'La carapace plie : il vient de changer de peau. On le laisse tranquille, il est tout nu.' },
];
export const NOTCH = 11;

/** Le tableau de marée. Niveaux en mètres, heures décimales. */
export const TIDE = { from: 16, to: 23, start: 16.5, low: 16.67, period: 6.2, mid: -0.8, amp: 1.55, sill: -1.84, branch: 0.47, draft: 0.45, head: 1.35 };
export const levelAt = (h) => TIDE.mid - TIDE.amp * Math.cos((Math.PI * (h - TIDE.low)) / TIDE.period);
export const passable = (h) => { const y = levelAt(h); return y - TIDE.sill < TIDE.draft ? 'touch' : y + TIDE.head > TIDE.branch ? 'bump' : 'ok'; };

/** Le dessin du passage : trois endroits, deux façons de passer. */
export const ROUTE = [
  { name: 'Près du village, les racines du milieu', who: 'nirina', options: ['Tout droit, par les racines', 'En faisant le tour, au large des racines'], ok: 1, no: 'Nirina pose ses deux mains sur la carte : « Là, c’est l’école. On n’entre pas dans l’école. »', yes: 'Le tour. Deux minutes de plus, et mille poissons de moins à déranger.' },
  { name: 'Au grand coude, le dortoir des aigrettes', who: 'fara', options: ['Moteur coupé, à la perche', 'Moteur au ralenti, sans s’arrêter'], ok: 0, no: 'Fara secoue la tête : « Tu les as vues dormir. Le ralenti, elles l’entendent aussi. »', yes: 'À la perche. Les visiteurs entendront enfin quelque chose.' },
  { name: 'À la sortie, entre les trous et les filets', who: 'zaina', options: ['Le long du bord, c’est le plus court', 'Par les filets de Tovo, à marée haute seulement'], ok: 1, no: 'Zaïna plante son crochet dans la carte, juste sur le bord. Il est planté droit.', yes: 'À marée haute, les filets sont sortis et le bord est sous l’eau. Tovo fait oui de la tête.' },
];

export const THOUGHTS4 = {
  pole: 'Cinq encoches. L’eau est à la quatrième, et la cuisine de Fara à la cinquième. Tout le monde ici dort avec un centimètre de confiance.',
  netsT: 'Les filets sèchent. Ils sentent le sel et la patience.',
  houses: 'Des maisons sur pilotis. On n’a pas construit contre la mer. On lui a laissé la place de passer dessous.',
  fiddlers: 'Des centaines de petits crabes me saluent d’une seule pince orange. Je réponds. Ils rentrent tous chez eux.',
  roots: 'À marée haute, c’était une forêt. À marée basse, ce sont des milliers de jambes.',
  wreck: 'Une vieille coque. Les huîtres ont signé le bail.',
  sandal: 'Ma sandale est restée en bas. Je la salue. Elle avait fait toute la route depuis Tana.',
  sink: 'La vase m’a pris jusqu’au mollet. Elle n’a rien demandé non plus.',
  dead0: 'Les feuilles tournent en rond. Une impasse, et un crabe au fond qui a l’air chez lui.',
  dead1: 'Fermé. L’eau hésite, les feuilles aussi. Demi-tour.',
  tamarind: 'Un tamarinier, et l’ombre de tout un village dessous. C’est ici que les choses se décident depuis avant les chaises.',
  model: 'Le dessin de Lanto. L’eau est bleue, les gens sourient, et il n’y a pas de vase.',
  bed4: 'Je marche au fond du chenal. Les racines sont plus hautes que moi. Il y a un mois, je passais là-haut, en pagayant.',
  tours: '« MANGROVE TOURS ». Une palme en plastique clouée sur une vraie.',
  sale: 'La pirogue de Tovo. « À VENDRE », écrit très petit. On dirait qu’elle espère ne pas être lue.',
  perches: 'Des perches avec un bouquet de feuilles au bout. Un virage, un bouquet. Personne n’a eu besoin d’orange.',
  quiet4: '« ICI ON COUPE LE MOTEUR. ELLES DORMENT. » La peinture a coulé. Nirina a signé.',
};
