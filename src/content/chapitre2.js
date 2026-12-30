// Chapitre 2, Toamasina : « La chanson du quai ». Même format que dialogues.js.
const t = (s, k) => s.trust[k] ?? 0;
const did = (s, id) => s.flags[id];
/** Noro garde ses distances si Nell a publié la station sans revenir sur ses pas. */
export const cold = (s) => t(s, 'noro') < 0 || (did(s, 'station') === 'public' && !did(s, 'repaired'));
const exposed = (s) => did(s, 'station') === 'public' || did(s, 'photo') === 'public';

export const TALKS2 = {
  bakoMeet: {
    start: {
      who: 'Bako', fx: { met: 'bako' }, text: 'Bajaj ! Bajaj ? Toi, tu as la tête de quelqu’un qui va au port.',
      choices: [
        { tone: 'Direct', text: 'Au port, oui. Au quai des caboteurs.', go: 'wrist' },
        { tone: 'Drôle', text: 'Et c’est quoi, une tête qui va au port ?', fx: { trust: { bako: 1 } }, go: 'face' },
      ],
    },
    face: { who: 'Bako', text: 'Fatiguée, et persuadée d’être en retard.', go: 'wrist' },
    wrist: {
      who: 'Bako', text: 'Petit problème. Je me suis tordu le poignet en portant un frigo. Mon cousin devait conduire. Mon cousin dort. Tu sais tenir un guidon ?',
      choices: [
        { tone: 'Confiant', text: 'Montez derrière. Je vous emmène.', fx: { trust: { bako: 1 } }, go: 'yes' },
        { tone: 'Sceptique', text: 'Je sais tenir un vélo.', go: 'bike' },
      ],
    },
    yes: { who: 'Bako', text: 'Écoutez-le ! C’est mon bajaj, et c’est lui qui m’emmène.', go: 'deal' },
    bike: { who: 'Bako', text: 'C’est pareil, avec un toit et une roue de plus.', go: 'deal' },
    deal: { who: 'Bako', text: 'Je te guide, tu ne renverses personne, et la course est gratuite. Les gens d’ici ont le droit de traverser. Même quand ils ne traversent pas.', fx: { flags: { c2: 'drive' } } },
  },

  // --- 8.2, « Le message coupé »
  cutMessage: {
    start: { go: (s) => (cold(s) ? 'cold' : 'warm') },
    cold: { who: 'Noro (message)', text: 'C’est Noro. La caisse porte le numéro V-2. C’est tout ce que je t’envoie. Je n’ai pas digéré l’histoire de la forêt, alors pour le reste, débrouille-toi.', fx: { flags: { cut: 'cold' } } },
    warm: { who: 'Noro (message)', text: 'Nell, j’ai trouvé une trace de la caisse. Numéro V-2. Et sur le registre du hangar, la personne qui a signé, c’est Sol…', go: 'what' },
    what: {
      who: 'Nell', text: 'Coupé. Plus de réseau. « Sol… » qui ? Et signé quoi ?',
      choices: [
        { tone: 'Patient', text: 'J’attends la suite avant de me faire une idée.', fx: { flags: { cut: 'wait' }, trust: { noro: 1 } }, go: 'wait' },
        { tone: 'Chaleureux', text: 'Bako, vous connaissez du monde au hangar ?', fx: { flags: { cut: 'ask' }, trust: { bako: 1 } }, go: 'ask' },
        { tone: 'Impatient', text: 'Pas besoin de la suite. J’ai le coupable.', fx: { flags: { cut: 'guess' } }, go: 'guess' },
      ],
    },
    wait: { who: 'Bako', text: 'Le réseau revient près de la grue. En général. Quand la grue est d’accord.' },
    ask: { who: 'Bako', text: 'Un Sol quelque chose ? Solo. Il signe tout ce qu’on lui tend, le pauvre. Ça ne dit pas qui s’est trompé.' },
    guess: { who: 'Bako', text: 'Le coupable de quoi ? Tu as entendu une moitié de prénom.' },
  },
  cutEnd: {
    start: { who: 'Noro (message)', text: '…o. Mais il n’a fait que signer. L’étiquette a été refaite ce jour-là, il y a deux écritures. Demande-lui pourquoi, pas s’il est coupable.' },
  },

  randria: {
    start: { go: (s) => (did(s, 'tRandria') ? 'again' : 'hello') },
    hello: {
      who: 'Randria', fx: { met: 'randria' }, text: 'On ne se promène pas sur un quai. Vous cherchez quelqu’un, ou des ennuis ?',
      choices: [
        { tone: 'Prudent', text: 'Une caisse. Numéro V-2. Je peux attendre que vous ayez un moment.', fx: { trust: { randria: 1 } }, go: 'wait' },
        { tone: 'Direct', text: 'Une caisse a disparu chez vous. V-2.', go: 'proud' },
      ],
    },
    wait: { who: 'Randria', text: 'Un moment, ici, ça n’existe pas. Mais vous avez demandé poliment.', go: 'list' },
    proud: { who: 'Randria', text: 'Rien ne disparaît chez moi. Les choses changent de place.', go: 'list' },
    list: { who: 'Randria', text: 'V-2… Entrée au hangar mardi. Sortie : aucune. Expéditeur : une lettre. « D ». Voilà un monsieur économe.', fx: { clue: 'sender' }, go: 'boat' },
    boat: { who: 'Randria', text: 'Le caboteur Soavina part ce soir pour Antalaha. Ce qui est chargé est chargé. Voyez avec Solo, il était au hangar mardi.', fx: { flags: { tRandria: true } } },
    again: { who: 'Randria', text: 'Le bateau part ce soir. Avec ou sans votre caisse.' },
  },
  solo: {
    start: { go: (s) => {
      if (did(s, 'tSolo')) return 'again';
      if (did(s, 'cut') === 'guess' && !did(s, 'accused')) return 'accuse';
      if (did(s, 'accused') && !did(s, 'tRandria')) return 'closed';
      return did(s, 'accused') ? 'second' : 'hello';
    } },
    accuse: { who: 'Nell', text: 'C’est vous, Solo ? Vous avez perdu ma caisse. J’ai votre signature.', fx: { met: 'solo', flags: { accused: true }, trust: { solo: -2 } }, go: 'hurt' },
    hurt: { who: 'Solo', text: 'Ma signature, elle est sur quarante caisses par jour. Bonjour, au fait. Va voir le chef, si tu sais déjà tout.' },
    closed: { who: 'Solo', text: 'J’ai du travail. Le chef est là-bas, près du bureau.' },
    second: {
      who: 'Solo', text: 'Encore toi.',
      choices: [
        { tone: 'Sincère', text: 'Je vous ai accusé sur une moitié de message. Je suis désolé.', fx: { trust: { solo: 2 } }, go: 'story' },
        { tone: 'Direct', text: 'Dites-moi seulement ce qui s’est passé mardi.', go: 'story' },
      ],
    },
    hello: {
      who: 'Solo', fx: { met: 'solo' }, text: 'V-2 ? Pourquoi tout le monde s’intéresse à cette caisse ? Elle ne ferme même pas bien.',
      choices: [
        { tone: 'Chaleureux', text: 'Vous étiez là mardi. Je voudrais juste comprendre sa journée.', fx: { trust: { solo: 1 } }, go: 'story' },
        { tone: 'Direct', text: 'C’est vous qui avez signé le registre.', go: 'sign' },
      ],
    },
    sign: { who: 'Solo', text: 'Je signe tout. Si je lis avant de signer, le bateau part sans moi.', go: 'story' },
    story: { who: 'Solo', text: 'Mardi, il tombait des cordes. Un bajaj me dépose une caisse trempée. Je la rentre au hangar, avec le lot d’Antalaha, parce que c’était le seul coin sec.', go: 'label' },
    label: {
      who: 'Solo', text: 'Et l’étiquette… bon. Le papier avait bu la moitié de la mer. J’ai fait au mieux.',
      choices: [
        { tone: 'Prudent', text: 'Vous en avez écrit une autre ?', fx: { trust: { solo: 1 } }, go: 'other' },
        { tone: 'Conciliant', text: 'Je ne suis pas venu chercher un coupable.', fx: { trust: { solo: 1 } }, go: 'other' },
      ],
    },
    other: { who: 'Solo', text: 'Le bureau était fermé, le bateau attendait la liste. J’ai recopié la destination des voisines. N’en parle pas trop fort, s’il te plaît.', fx: { flags: { tSolo: true }, clue: 'label' } },
    again: { who: 'Solo', text: 'Je t’ai dit ce que je sais. Le reste, demande à celui qui l’a portée.' },
  },
  bakoCrate: {
    start: { who: 'Bako', text: 'Alors, elle ressemble à quoi, cette caisse ?', go: 'desc' },
    desc: { who: 'Nell', text: 'Grise, une poignée cassée. Arrivée mardi, en bajaj, sous la pluie.', go: 'oh' },
    oh: { who: 'Bako', text: '…Avec un bruit de casserole dedans ? Mais c’est moi qui l’ai portée !', go: 'route' },
    route: { who: 'Bako', text: 'Mardi, de chez Vola jusqu’au hangar. Vola répare tout ce qui a un fil. Et ma bâche a un trou, juste au-dessus des bagages. Oh. Oh non, l’étiquette.', fx: { flags: { tBako: true }, clue: 'rain' }, go: 'go' },
    go: { who: 'Bako', text: 'On va chez Vola. La rue du bas est bouchée par un camion, il faut faire le tour par le grand banian. Et regarde ce ciel : dépêche-toi doucement.' },
  },
  vola: {
    start: { who: 'Vola', fx: { met: 'vola' }, text: (s) => (exposed(s)
      ? 'Nell. J’ai lu ce qui est arrivé dans l’Est, avec ton information en première page. Tu comptes faire pareil avec mon atelier ?'
      : 'Nell ? Tsiory m’a parlé de toi. Il a dit : « il marche fort, mais il écoute ». De sa part, c’est une médaille.'), go: (s) => (exposed(s) ? 'guard' : 'open') },
    guard: {
      who: 'Vola', text: 'Je te demande ça gentiment. J’ai une clé de douze dans la main, mais je te le demande gentiment.',
      choices: [
        { tone: 'Sincère', text: 'Non. Je n’avais pas mesuré. Rien ne sortira d’ici sans votre accord.', fx: { trust: { vola: 1 } }, go: 'open' },
        { tone: 'Direct', text: 'Je voulais que ça serve. Je le pense encore.', fx: { trust: { vola: -1 } }, go: 'dry' },
      ],
    },
    dry: { who: 'Vola', text: 'Au moins, tu ne mens pas. Je te dirai le nécessaire. Le reste, tu le mériteras.', go: 'open' },
    open: { who: 'Vola', text: 'La caisse, on l’a déposée lundi, au bureau des taxis-brousse. Sans nom. Un mot : « Réparez l’alimentation. Gardez-la au port. Quelqu’un la demandera. »', go: 'sing' },
    sing: { who: 'Vola', text: 'Je l’ai réparée. Et elle s’est mise à chanter. Tout bas, derrière les parasites. J’ai arrêté le ventilateur pour l’entendre.', fx: { flags: { tVola: true }, clue: 'module' }, go: 'filter' },
    filter: { who: 'Vola', text: 'Ton enregistreur entend tout. Au port, tout, c’est trop. Prends ce filtre : tu tournes, et le reste se tait.', fx: { flags: { filter: true } } },
  },
  soa: {
    start: { go: (s) => (did(s, 'coco') ? 'again' : 'hello') },
    hello: {
      who: 'Mme Soa', fx: { met: 'soa' }, text: (s) => (did(s, 'photo') === 'public' ? 'Je te connais ! L’indri de la télé, c’est toi. Mon fils voulait y aller le lendemain. Avec un tambour.' : 'Assieds-toi sous l’arbre, il fait plus frais. Une noix de coco ? Des sambos ?'),
      choices: [
        { tone: 'Chaleureux', text: 'Une noix de coco, s’il vous plaît. Et des sambos.', fx: { flags: { coco: true }, trust: { soa: 1 } }, go: 'eat' },
        { tone: 'Prudent', text: 'Une autre fois. On m’attend.', go: 'no' },
      ],
    },
    eat: { who: 'Mme Soa', text: 'Voilà. Le port, tu sais, avant, on l’entendait d’ici. Les hommes chantaient pour lever les charges. Maintenant, c’est la grue qui chante, et elle chante faux.', fx: { clue: 'song' } },
    no: { who: 'Mme Soa', text: 'Personne n’attend jamais autant qu’on le croit.' },
    again: { who: 'Mme Soa', text: 'Le banian était là avant la ville. Il restera après la facture.' },
  },
  tojo: {
    start: { who: 'Tojo', fx: { met: 'tojo', flags: { tojo: true } }, text: 'Tu conduis le bajaj de Bako ? Elle ne le prête même pas à son cousin.', go: 'b' },
    b: {
      who: 'Tojo', text: 'Si tu cherches un truc au port, regarde par terre. Les gens regardent toujours les étiquettes.',
      choices: [
        { tone: 'Chaleureux', text: 'Bon conseil. Tu travailles au port ?', go: 'work' },
        { tone: 'Drôle', text: 'Et toi, tu regardes quoi ?', go: 'work' },
      ],
    },
    work: { who: 'Tojo', text: 'Je vais à l’école. Le port, c’est juste sur le chemin. Si on fait un détour.' },
  },

  // --- le choix
  decide2: {
    start: { who: 'Bako', text: 'Donc : j’ai mouillé l’étiquette, Solo l’a refaite de travers, et ton appareil part pour Antalaha ce soir. On est une belle équipe.', go: 'think' },
    think: {
      who: 'Bako', text: 'Le chef est là. Solo aussi. Qu’est-ce que tu fais ?',
      choices: [
        { tone: 'Accuser', text: 'Je dis au chef, devant tout le monde, que Solo a changé l’étiquette.', fx: { flags: { crate: 'accuse' }, trust: { solo: -3, bako: -1, randria: 1 }, world: { autonomy: -1 }, decision: ['crate', 'À Toamasina, j’ai dénoncé Solo devant tout le quai.'] }, go: 'a' },
        { tone: 'Rester discret', text: 'Je retrouve la caisse sans bruit. Personne n’a besoin d’être humilié.', fx: { flags: { crate: 'quiet' }, trust: { solo: 1 }, decision: ['crate', 'À Toamasina, j’ai repris la caisse sans rien dire à personne.'] }, go: 'b' },
        { tone: 'Réunir', text: 'On se met autour d’une table. Cinq minutes, tous ensemble.', fx: { flags: { crate: 'meet' }, trust: { solo: 1, bako: 1, vola: 1 }, world: { autonomy: 1, network: 1 }, decision: ['crate', 'À Toamasina, j’ai demandé une réunion avec tous ceux qui avaient touché la caisse.'] }, go: 'c' },
      ],
    },
    a: { who: 'Bako', text: 'Tout le quai va entendre. Tu en es sûr ? …D’accord. C’est ta voix.' },
    b: { who: 'Bako', text: 'Alors on attend la nuit. Je connais le gardien. Enfin, je connais surtout son chien.' },
    c: { who: 'Bako', text: 'Cinq minutes, au port, ça veut dire une heure. Je vais chercher Vola. Et des sambos.' },
  },
  accuse2: {
    start: { who: 'Nell', text: 'La caisse V-2 est dans le lot d’Antalaha. Solo a refait l’étiquette, et il ne l’a dit à personne.', go: 'r' },
    r: { who: 'Randria', text: 'Solo. C’est vrai ?', go: 's' },
    s: { who: 'Solo', text: 'Il pleuvait dans le hangar. Le bureau était fermé. J’avais quarante caisses et un feutre. Je l’ai dit à quelqu’un. Je l’ai dit à lui.', go: 'r2' },
    r2: { who: 'Randria', text: 'Rentre chez toi, Solo. On en parlera lundi. Et vous, la caisse est au bout de la travée quatre. Prenez-la, et laissez mon quai travailler.', go: 'n' },
    n: { who: 'Nell', text: 'Il n’a pas crié. J’aurais préféré qu’il crie.' },
  },
  meet2: {
    start: { who: 'Randria', text: 'Je n’aime pas les réunions. Parlez.', go: 's' },
    s: { who: 'Solo', text: 'L’étiquette, c’est moi. Elle était illisible, et le bureau était fermé.', go: 'b' },
    b: { who: 'Bako', text: 'Illisible, c’est moi. Ma bâche a un trou.', go: 'v' },
    v: { who: 'Vola', text: 'Et moi, j’ai écrit une adresse importante au stylo, sur du papier, en saison des pluies. Bravo, Vola.', go: 'r' },
    r: {
      who: 'Randria', text: '…Le toit du hangar, je l’ai signalé en mars. Et en avril. Bon. Personne n’a volé cette caisse. Tout le monde l’a un peu perdue.',
      choices: [
        { tone: 'Conciliant', text: 'Alors tout le monde peut un peu la chercher ?', fx: { trust: { randria: 1 } }, go: 'end' },
        { tone: 'Drôle', text: 'C’est la première caisse perdue en équipe.', fx: { trust: { bako: 1 } }, go: 'end' },
      ],
    },
    end: { who: 'Solo', text: 'Elle est quelque part entre la travée deux et la travée cinq. On t’éclaire. Toi, tu as l’oreille.' },
  },
  guard: {
    start: { go: (s) => (did(s, 'guarded') ? 'again' : 'first') },
    first: { who: 'Gardien', text: 'Eh ! Le port est fermé. …Ah. C’est toi, l’ami de Bako ? Je ne t’ai pas vu. Recommence, mais mieux.' },
    again: { who: 'Gardien', text: 'Je ne t’ai toujours pas vu. Mon chien non plus. Ça commence à faire beaucoup.' },
  },
  freq: {
    start: { go: (s) => (cold(s) ? 'cold' : 'warm') },
    warm: { who: 'Noro', text: 'Je te capte mal, mais je te capte. L’ancien canal du port est dans le bas du filtre, vers deux cent vingt. Je t’ai mis un repère.' },
    cold: { who: 'Nell', text: 'Elle ne répond pas. D’habitude, c’est elle qui trouve la fréquence. Bon. Je vais chercher tout seul, d’un bout à l’autre.' },
  },
  moduleVoice: {
    start: { who: 'Voix enregistrée', fx: { world: { network: 1 } }, text: 'Ici, le quai. On nous a demandé un son de la ville. On n’a pas de cloche. On a une chanson.', go: 'b' },
    b: { who: 'Voix enregistrée', text: 'Elle servait à lever ensemble. Si un seul la chante, la charge ne bouge pas.', go: 'c' },
    c: { who: 'Voix enregistrée', text: 'Faites-la entendre, si vous voulez. Mais dites qu’elle est au quai. Pas à moi.', fx: { clue: 'quaySong' }, go: 'two' },
    two: { who: 'Nell', text: '« V-2 ». V comme VATO, 2 comme deuxième. La station du quai n’a pas disparu : quelqu’un l’a démontée, et rangée dans une caisse.', go: 'tape' },
    tape: {
      who: 'Nell', text: 'Il y a un nom au crayon, sur la bobine. Celui du chanteur, sans doute.',
      choices: [
        { tone: 'Respecter', text: 'Je note : « Chanson du quai ». Et rien d’autre.', fx: { consent: { quaySong: 'collectif' }, flags: { credit: 'quay' }, trust: { vola: 1 }, decision: ['song', 'J’ai noté la chanson au nom du quai, comme demandé.'] }, go: 'note' },
        { tone: 'Compléter', text: 'J’ajoute son nom. Une archive doit être précise.', fx: { consent: { quaySong: 'nommé sans accord' }, flags: { credit: 'name' }, trust: { vola: -1 }, world: { visibility: 1, autonomy: -1 }, decision: ['song', 'J’ai ajouté le nom du chanteur, qui avait demandé le contraire.'] }, go: 'note' },
      ],
    },
    note: { who: 'Nell', text: 'Et au fond de la caisse, une enveloppe. « Pour la personne qui aura demandé avant d’ouvrir. La suite sent bon. D. »', fx: { clue: 'envelope' }, go: 'smell' },
    smell: { who: 'Nell', text: 'Une gousse noire, souple, brillante. De la vanille.' },
  },

  // --- dix jours plus tard
  week: {
    start: { go: (s) => ({ accuse: 'a', quiet: 'b', meet: 'c' })[did(s, 'crate')] ?? 'c' },
    a: { who: 'Solo', text: 'Tiens. La voix du quai.', go: 'a2' },
    a2: {
      who: 'Solo', text: 'Le chef m’a dit « lundi ». Lundi, il a dit « lundi prochain ». En attendant, je vends le poisson de ma sœur. Je le vends mal.',
      choices: [
        { tone: 'Sincère', text: 'J’ai raconté la moitié de l’histoire. Je vais raconter l’autre au chef, devant tout le monde.', fx: { flags: { repaired2: true }, trust: { solo: 2 }, world: { autonomy: 1 }, after: ['crate', 'Solo a perdu sa place. J’ai raconté au chef la pluie, le toit et le bureau fermé. Il reprend lundi, mais il ne m’a pas encore pardonné.'] }, go: 'a3' },
        { tone: 'Direct', text: 'L’étiquette était fausse quand même.', fx: { flags: { repaired2: false }, after: ['crate', 'Solo a perdu sa place. Il vend du poisson à l’entrée du port et ne veut plus me parler.'] }, go: 'a4' },
      ],
    },
    a3: { who: 'Solo', text: 'Dis-le aussi fort que la première fois. Après, on verra. Je ne te promets rien.' },
    a4: { who: 'Solo', text: 'Oui. Et le toit fuit toujours. Bonne route, Nell.' },
    b: { who: 'Bako', text: 'Tu tombes bien. Rebelote. Une caisse de médicaments est partie pour Antalaha à la place d’un moteur.', go: 'b2' },
    b2: {
      who: 'Bako', text: 'Même hangar, même pluie, même feutre. Personne n’avait dit qu’il y avait un problème. Nous non plus.',
      choices: [
        { tone: 'Sincère', text: 'J’aurais dû parler. Je vais voir le chef : le toit, les étiquettes. Pas de nom.', fx: { flags: { repaired2: true }, trust: { bako: 1, randria: 1 }, world: { network: 1 }, after: ['crate', 'Une deuxième caisse s’est perdue, parce que je n’avais rien dit. J’ai fini par parler du toit au chef, sans citer personne.'] }, go: 'b3' },
        { tone: 'Direct', text: 'Au moins, la première fois, personne n’a été puni.', fx: { flags: { repaired2: false }, after: ['crate', 'Personne n’a été puni. Le toit fuit toujours, et une caisse de médicaments s’est perdue à son tour.'] }, go: 'b4' },
      ],
    },
    b3: { who: 'Bako', text: 'Voilà. Discret et muet, ce n’est pas pareil.' },
    b4: { who: 'Bako', text: 'C’est vrai. Sauf la dame qui attendait ses médicaments.' },
    c: { who: 'Solo', text: 'Regarde-moi ça. Des étiquettes en plastique, un vrai marqueur, et une bâche sur le toit. On a mis un an à la demander et une heure à l’avoir.', fx: { after: ['crate', 'Le hangar a une bâche, des étiquettes solides, et le quai fait passer les colis du réseau.'] }, go: 'c2' },
    c2: { who: 'Solo', text: 'Si toi ou tes amis avez quelque chose à faire voyager, demande le quai. Pas moi. Le quai.', go: 'c3' },
    c3: { who: 'Solo', text: 'Et tends l’oreille. Vola leur a fait écouter la bande.' },
  },
  jetty: {
    start: { who: 'Bako', text: (s) => (did(s, 'crate') === 'accuse' && !did(s, 'repaired2') ? 'Mon poignet va mieux. Je peux conduire toute seule, maintenant. Je dis ça comme ça.' : 'Mon poignet va mieux. Mais tu peux garder le guidon jusqu’au bateau, si tu veux.'), go: 'song' },
    song: { who: 'Bako', text: (s) => (did(s, 'credit') === 'name' ? 'La famille du chanteur a appelé Vola. Ils ont vu son nom. Ils ne sont pas fâchés. Ils sont gênés, et c’est pire.' : 'Vola dit que tu as noté la chanson au nom du quai. Depuis, trois hommes jurent que c’est leur grand-père.'), fx: (s) => ({ after: ['song', did(s, 'credit') === 'name' ? 'La famille du chanteur a été gênée de voir son nom circuler.' : 'Tout le quai se reconnaît dans la chanson.'] }), go: 'noro' },
    noro: { who: 'Noro', text: (s) => (cold(s) ? 'C’est moi. Je n’appelle pas pour me réconcilier. J’ai écouté la bande. …D’accord, un peu pour me réconcilier.' : 'Je l’ai passée en boucle au labo. Mon chef a demandé qui chantait. J’ai dit : « un quai ».'), fx: (s) => ({ trust: { noro: cold(s) ? 2 : 0 } }), go: 'd' },
    d: { who: 'Noro', text: 'Ton « D. », je crois savoir. Il y avait un Dera, chez VATO. Il gardait les archives. On m’a dit qu’il était parti sans laisser d’adresse. Il a laissé une vanille, c’est déjà ça.', fx: { clue: 'dera' }, go: 'aina' },
    aina: { who: 'Noro', text: (s) => (s.met.includes('aina') ? 'Et Aina t’a encore écrit. Elle parle d’une coopérative de vanille, dans la SAVA, et d’un contrat. Lis-le deux fois.' : 'La vanille, c’est la SAVA. Plus au nord. Il y a là-bas une coopérative qui travaillait avec eux.'), go: 'end' },
    end: { who: 'Nell', text: 'Le Soavina part pour Antalaha. Cette fois, je sais ce qu’il y a dans la caisse. C’est moi.' },
  },
};

/** Le trajet de la caisse, à remettre dans l'ordre d'après les témoignages. */
export const TRAIL = {
  hangar: ['Au hangar, l’étiquette est recopiée', 'Solo'],
  taxi: ['Déposée au bureau des taxis-brousse', 'Vola'],
  rain: ['En bajaj, sous la pluie', 'Bako'],
  dock: ['Rangée avec le lot d’Antalaha', 'le registre'],
  shop: ['Réparée à l’atelier', 'Vola'],
};
export const TRAIL_ORDER = ['taxi', 'shop', 'rain', 'hangar', 'dock'];

export const THOUGHTS2 = {
  sea: 'L’océan Indien. Je l’avais laissé là quand j’avais six ans. Il n’a pas bougé. Moi, un peu.',
  banyan: 'Un arbre, ou une petite foule d’arbres qui se tiennent par la main.',
  crates1: 'Des pièces de vélo. Silencieuses, au moins.',
  crates2: 'Du savon. Beaucoup de savon. Antalaha va sentir bon.',
  crates3: 'Des cahiers d’écolier. Ça, il faut vraiment que ça arrive.',
  crates4: 'Une odeur de poisson séché qui a une très forte personnalité.',
  crane: 'La grue tourne la tête comme un oiseau qui réfléchit.',
  boat: 'Le Soavina. Il a l’air plus fatigué que ses passagers.',
  nets: 'Des filets qui sèchent. Quelqu’un a réparé chaque trou, un nœud après l’autre.',
};
