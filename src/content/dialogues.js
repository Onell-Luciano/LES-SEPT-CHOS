import { TALKS2, THOUGHTS2 } from './chapitre2.js';
import { TALKS3, THOUGHTS3 } from './chapitre3.js';
import { TALKS4, THOUGHTS4 } from './chapitre4.js';
import { TALKS5, THOUGHTS5 } from './chapitre5.js';
import { TALKS6, THOUGHTS6 } from './chapitre6.js';
import { TALKS7, THOUGHTS7 } from './chapitre7.js';

// Tous les textes joués du chapitre 1. Un dialogue = un graphe de répliques (voir core/talk.js).
const t = (s, k) => s.trust[k] ?? 0;
const did = (s, id) => s.flags[id];

export const TALKS = {
  ...TALKS2,
  ...TALKS3,
  ...TALKS4,
  ...TALKS5,
  ...TALKS6,
  ...TALKS7,
  // ---------------------------------------------------------------- maison
  neny: {
    start: { go: (s) => (did(s, 'nenyTalked') ? 'again' : 'hello') },
    hello: {
      who: 'Neny', fx: { met: 'neny', flags: { nenyTalked: true } },
      text: (s) => (did(s, 'bedMade') ? 'Tu as fait ton lit ? Laisse-moi m’asseoir, je ne me sens pas bien.' : 'Ah, tu es debout. Je commençais à parler toute seule.'),
      choices: [
        { tone: 'Drôle', text: 'Je me lève tôt pour profiter de tes remarques.', fx: { trust: { neny: 1 } }, go: 'laugh' },
        { tone: 'Chaleureux', text: 'Tu as bien dormi, Neny ?', fx: { trust: { neny: 1 } }, go: 'sleep' },
        { tone: 'Direct', text: 'Je file, je suis déjà en retard.', go: 'late' },
      ],
    },
    laugh: { who: 'Neny', text: 'Profite vite. Dans dix minutes je fais payer.', go: 'road' },
    sleep: { who: 'Neny', text: 'Comme quelqu’un dont le voisin répare une moto à minuit. Ça va, va. Mange quelque chose.', go: 'road' },
    late: { who: 'Neny', text: 'En retard pour quoi ? Le taxi-be, lui, il attend toujours d’être plein.', go: 'road' },
    road: { who: 'Neny', text: 'Il a plu cette nuit, l’escalier glisse. Et regarde la route avant de regarder ton téléphone.' },
    again: { who: 'Neny', text: (s) => (did(s, 'ate') ? 'Vas-y, la ville ne va pas se réveiller sans toi. Enfin, si. Mais vas-y.' : 'Il reste du mofo gasy sur la table. Je dis ça, je ne dis rien.') },
  },
  keys: {
    start: { who: 'Neny', text: 'Nell ! Tes clés. Un jour je les vends au marché.', fx: { flags: { keys: true } } },
  },
  voicemail: {
    start: { who: 'Noro (message)', fx: { met: 'noro', flags: { heardNoro: true } }, text: 'Nell, c’est Noro. Rappelle-moi quand tu émerges. J’ai un truc bizarre sur une vieille fréquence, et tu es la seule personne que je peux réveiller sans m’excuser.', go: 'b' },
    b: { who: 'Noro (message)', text: 'Ce n’est sûrement rien. Mais si c’est quelque chose, je veux un témoin. Allez. Bois ton café.' },
  },

  // ---------------------------------------------------------------- rue
  vendor: {
    start: { go: (s) => (did(s, 'water') ? 'again' : 'hello') },
    hello: {
      who: 'Mme Lalao', fx: { met: 'lalao' }, text: 'Manao ahoana, Nell ! De l’eau fraîche ? Il va faire chaud avant midi.',
      choices: [
        { tone: 'Chaleureux', text: 'Manao ahoana ! Oui, une bouteille, s’il vous plaît.', fx: { flags: { water: true } }, go: 'change' },
        { tone: 'Prudent', text: 'Pas aujourd’hui, merci.', go: 'no' },
      ],
    },
    change: {
      who: 'Mme Lalao', text: 'Aïe, je n’ai pas la monnaie. Je te dois deux cents ariary.',
      choices: [
        { tone: 'Drôle', text: 'Je les note. Avec les intérêts.', fx: { flags: { debt: 'lalao' }, trust: { lalao: 1 } }, go: 'joke' },
        { tone: 'Conciliant', text: 'Gardez, ce n’est rien.', fx: { flags: { debt: 'gift' }, trust: { lalao: 1 } }, go: 'gift' },
      ],
    },
    joke: { who: 'Mme Lalao', text: 'Les intérêts ! Écoutez-le. Passe ce soir, on verra ce que dit ma banque.' },
    gift: { who: 'Mme Lalao', text: 'Non, non. Une dette est une dette. Tu reviendras, comme ça je sais que tu reviens.' },
    no: { who: 'Mme Lalao', text: 'Comme tu veux. Fais attention aux marches, elles sont mouillées.' },
    again: { who: 'Mme Lalao', text: 'Allez, file. Le taxi-be ne va pas t’attendre, lui.' },
  },
  oranges: {
    start: {
      who: 'Tahina', text: 'Mes oranges ! Attention, attention, elles descendent !',
      choices: [
        { tone: 'Chaleureux', text: 'Ne bouge pas, je les attrape.', fx: { flags: { helped: true }, trust: { tahina: 1 }, met: 'tahina' }, go: 'help' },
        { tone: 'Direct', text: 'Désolé, je suis vraiment pressé.', fx: { flags: { helped: false }, met: 'tahina' }, go: 'leave' },
      ],
    },
    help: { who: 'Tahina', text: 'Misaotra ! Celle-ci est un peu cabossée. Elle est pour toi, du coup.' },
    leave: { who: 'Tahina', text: 'Ça va, ça va. Elles connaissent le chemin mieux que moi.' },
  },
  call: {
    start: { who: 'Noro', fx: { met: 'noro' }, text: (s) => (did(s, 'heardNoro') ? 'Nell. Dis-moi que tu l’as entendu.' : 'Nell, c’est Noro. Dis-moi que tu l’as entendu.'), go: 'what' },
    what: {
      who: 'Noro', text: 'Sept sons, sept secondes. Je l’ai capté depuis Ankatso, et toi depuis ta rue. Ce n’était pas une radio locale.',
      choices: [
        { tone: 'Confiant', text: 'Je l’ai entendu. Je te crois, dis-moi ce qu’on fait.', fx: { trust: { noro: 2 }, flags: { tone: 'confiant' } }, go: 'trust' },
        { tone: 'Drôle', text: 'J’espérais que c’était mon café.', fx: { trust: { noro: 1 }, flags: { tone: 'drôle' } }, go: 'joke' },
        { tone: 'Sceptique', text: 'Une interférence. Ça arrive tous les jours, non ?', fx: { flags: { tone: 'sceptique' } }, go: 'doubt' },
        { tone: 'Impatient', text: 'J’ai tout sur mon téléphone. Je le poste maintenant ?', fx: { trust: { noro: -1 }, flags: { tone: 'impatient' } }, go: 'post' },
      ],
    },
    trust: { who: 'Noro', text: 'Merci. Franchement, je commençais à douter de mes propres oreilles.', go: 'ask' },
    joke: { who: 'Noro', text: 'Ton café parle de Madagascar en sept langues d’oiseaux ? Donne-moi la marque.', go: 'ask' },
    doubt: { who: 'Noro', text: 'Une interférence qui chante comme un indri ? Doute si tu veux, mais doute avec moi. J’ai besoin de quelqu’un qui vérifie.', go: 'ask' },
    post: { who: 'Noro', text: 'Non ! Nell, non. On ne sait même pas à qui sont ces voix.', go: 'ask' },
    ask: {
      who: 'Noro', text: 'Ne diffuse rien avant qu’on sache d’où ça vient. S’il te plaît.',
      choices: [
        { tone: 'Conciliant', text: 'Promis. Rien ne sort sans qu’on en parle.', fx: { trust: { noro: 1 }, flags: { promised: true }, decision: ['signal', 'J’ai promis à Noro de ne rien diffuser du signal.'] }, go: 'radio' },
        { tone: 'Direct', text: 'D’accord pour l’instant. Mais je veux comprendre pourquoi.', fx: { flags: { promised: 'later' }, decision: ['signal', 'J’ai gardé le signal pour moi, le temps de comprendre.'] }, go: 'why' },
      ],
    },
    why: { who: 'Noro', text: 'C’est juste. Moi aussi, je veux comprendre pourquoi.', go: 'radio' },
    radio: { who: 'Noro', text: 'La fréquence, je l’ai déjà vue sur un vieux poste. Va voir Ranaivo, le réparateur, en bas de ta rue. Il a récupéré du matériel cette semaine.' },
  },
  ranaivo: {
    start: { who: 'Ranaivo', fx: { met: 'ranaivo' }, text: 'Tu as entendu, toi aussi ? Mes sept postes se sont allumés ensemble. Trois d’entre eux n’ont pas de piles.', go: 'where' },
    where: {
      who: 'Ranaivo', text: 'On a vidé un ancien bâtiment de transmission lundi. J’ai rebranché une armoire pour voir. Juste pour voir…',
      choices: [
        { tone: 'Prudent', text: 'Elle est encore branchée ?', fx: { clue: 'relay', trust: { ranaivo: 1 } }, go: 'plug' },
        { tone: 'Direct', text: 'Il y avait autre chose dans cette armoire ?', go: 'book' },
        { tone: 'Chaleureux', text: 'Personne ne vous en voudra d’avoir voulu réparer.', fx: { trust: { ranaivo: 2 } }, go: 'thanks' },
      ],
    },
    plug: { who: 'Ranaivo', text: 'Elle s’est éteinte toute seule. Comme si elle avait dit ce qu’elle avait à dire.', go: 'book' },
    thanks: { who: 'Ranaivo', text: 'Hm. Dis-le à ma femme. Elle a eu peur pour le congélateur.', go: 'book' },
    book: { who: 'Ranaivo', text: 'Il y avait ça, coincé derrière les lampes. Un carnet. Je répare les radios, pas les histoires. Prends-le.', fx: { flags: { carnet: true }, clue: 'vato' } },
  },
  decide: {
    start: { who: 'Noro', text: (s) => (did(s, 'tone') === 'sceptique' ? 'Alors, monsieur l’interférence ?' : 'Alors ? Qu’est-ce qu’il y a dedans ?'), go: 'read' },
    read: { who: 'Nell', text: 'Un nom. VATO. Sept stations, dessinées à la main. La plupart des pages sont arrachées… il en reste une. Une forêt, à l’est.', go: 'eight' },
    eight: { who: 'Nell', text: 'Et une phrase dans la marge : « Le huitième n’a jamais été installé. »', go: 'noro' },
    noro: {
      who: 'Noro', fx: { clue: 'eighth' }, text: 'VATO… On m’en a parlé en formation, à voix basse. Je connais quelqu’un là-bas. Tsiory, un guide. Il ne t’attendra pas avec des réponses, je te préviens.',
      choices: [
        { tone: 'Chaleureux', text: 'Je pars demain. Tu restes à l’écoute ?', fx: { trust: { noro: 1 } }, go: 'yes' },
        { tone: 'Drôle', text: 'Une forêt, un inconnu, un carnet déchiré. Neny va adorer.', go: 'neny' },
      ],
    },
    yes: { who: 'Noro', text: 'Toujours. C’est à peu près mon métier.' },
    neny: { who: 'Noro', text: 'Dis-lui que c’est pour un travail sérieux. Et prends une veste, il pleut là-bas quand il en a envie.' },
  },

  // ---------------------------------------------------------------- forêt
  tsioryMeet: {
    start: { who: 'Tsiory', fx: { met: 'tsiory' }, text: 'C’est toi, l’ami de Noro ? Tu as fait plus de bruit sur trente mètres que le taxi-brousse.', go: 'how' },
    how: {
      who: 'Tsiory', text: 'Je suis Tsiory. Je guide ici. Qu’est-ce que tu cherches ?',
      choices: [
        { tone: 'Direct', text: 'Une station d’écoute. VATO.', go: 'vato' },
        { tone: 'Prudent', text: 'Je ne sais pas encore bien. J’espérais que vous m’aideriez à regarder.', fx: { trust: { tsiory: 1 } }, go: 'look' },
        { tone: 'Drôle', text: 'Mon souffle, d’abord. Il est resté sur la route.', fx: { trust: { tsiory: 1 } }, go: 'breath' },
      ],
    },
    vato: { who: 'Tsiory', text: 'Ce nom-là, je ne l’ai pas entendu depuis longtemps. Ma tante y travaillait. Elle disait : une oreille, pas un trésor.', go: 'station' },
    look: { who: 'Tsiory', text: 'Bonne réponse. Ceux qui savent déjà ce qu’ils cherchent marchent dessus sans le voir.', go: 'station' },
    breath: { who: 'Tsiory', text: 'Laisse-le arriver. On n’est pas pressés, et la forêt encore moins.', go: 'station' },
    station: {
      who: 'Tsiory', text: 'La station est plus haut, au bout du sentier. Elle ne s’ouvre pas avec une clé : elle attend trois sons d’ici. Une goutte dans la pierre. Le bambou dans le vent. Et le babakoto, l’indri, quand il chante au loin.', go: 'rule',
      fx: { flags: { mission: 'listen' }, clue: 'threeSounds' },
    },
    rule: { who: 'Tsiory', text: 'Une seule règle : tu ne provoques rien. Pas de cri, pas de course, pas de nourriture. Tu te tais, tu attends, et si ça vient, tu enregistres.', go: 'jacket' },
    jacket: { who: 'Tsiory', text: (s) => (did(s, 'jacket') ? 'Bien, la veste. Quelqu’un t’a prévenu.' : 'Pas de veste ? Tu vas faire connaissance avec la pluie, alors. Elle est gentille, mais elle insiste.') },
  },
  tsioryHint: {
    start: { go: (s) => {
      const n = Object.keys(s.sounds).length;
      if (did(s, 'scared') && !did(s, 'scaredTalk')) return 'scared';
      if (n >= 3) return 'ready';
      if (!s.sounds.drop) return 'drop';
      if (!s.sounds.bamboo) return 'bamboo';
      return 'indri';
    } },
    scared: { who: 'Tsiory', fx: { flags: { scaredTalk: true } }, text: 'Ils sont partis parce que tu es allé vers eux. Ce n’est pas grave, et ce n’est pas rien.', go: 'scared2' },
    scared2: {
      who: 'Tsiory', text: 'L’échec, ici, c’est juste une attente un peu plus longue.',
      choices: [
        { tone: 'Conciliant', text: 'Je voulais trop bien faire. Je vais attendre plus loin.', fx: { trust: { tsiory: 1 } }, go: 'wait' },
        { tone: 'Sceptique', text: 'S’ils ont peur de moi, on n’y arrivera jamais.', go: 'wait' },
      ],
    },
    wait: { who: 'Tsiory', text: 'Leur chant porte à plus d’un kilomètre. Tu n’as pas besoin d’être près. Tu as besoin d’être là.' },
    drop: { who: 'Tsiory', text: 'Suis le ruisseau jusqu’aux rochers. Il y a un creux où l’eau tombe goutte à goutte. Approche-toi, puis ne bouge plus.' },
    bamboo: { who: 'Tsiory', text: 'Le bambou ne parle que quand le vent passe. Va te mettre au milieu, et laisse le vent faire son travail.' },
    indri: { who: 'Tsiory', text: 'Pour l’indri, reste sur le sentier. Accroupis-toi si tu veux. Plus tu disparais, plus la forêt revient.' },
    ready: { who: 'Tsiory', text: 'Tu les as tous les trois ? Alors monte à la station. Je te rejoins là-haut.' },
  },
  portrait: {
    start: {
      who: 'Nell', text: 'Tsiory a la main posée sur un tronc, comme sur l’épaule d’un ami. Ça ferait une belle image.',
      choices: [
        { tone: 'Prudent', text: 'Je peux vous prendre en photo ? Vous pouvez dire non.', fx: { flags: { asked: true }, trust: { tsiory: 1 }, consent: { tsioryImage: 'oui' } }, go: 'yes' },
        { tone: 'Conciliant', text: 'Garder ce moment sans photo.', fx: { flags: { asked: 'none' } } },
      ],
    },
    yes: { who: 'Tsiory', text: 'Tu demandes, toi ? Alors oui. Mais mon meilleur profil est de l’autre côté.' },
  },
  chameleon: {
    start: { who: 'Nell', fx: { species: 'cameleon', flags: { chameleon: true } }, text: 'Un caméléon. Il me regarde d’un œil et surveille la branche de l’autre. Je crois que je suis la partie ennuyeuse.' },
  },
  stationArrive: {
    start: { who: 'Tsiory', text: 'La voilà. Vingt ans de mousse, et elle tient encore debout. Regarde, il y a des mots gravés sur le couvercle.', go: 'words' },
    words: { who: 'Nell', text: '« Commence sous la pierre. Monte avec le vent. Finis dans la canopée. »' },
  },
  stationWrong: {
    start: { who: 'Tsiory', text: 'Elle grésille. Pas cet ordre-là. Relis la gravure : elle part du sol, et elle monte.' },
  },
  stationVoice: {
    start: { who: 'Voix enregistrée', fx: { clue: 'voice', world: { network: 1 } }, text: 'Si vous entendez ceci, c’est que vous avez attendu. Merci.', go: 'b' },
    b: { who: 'Voix enregistrée', text: 'On dit que la forêt est silencieuse. Elle ne l’est jamais. C’est nous qui allons trop vite pour elle.', go: 'c' },
    c: { who: 'Voix enregistrée', text: 'Gardez ma voix si elle est utile. Pas mon nom. Il appartient à ceux qui me connaissent.', fx: { consent: { eastVoice: 'anonyme' } }, go: 'd' },
    d: {
      who: 'Tsiory', text: '…Je connais cette voix.',
      choices: [
        { tone: 'Chaleureux', text: 'Votre tante. Vous voulez un moment seul avec elle ?', fx: { trust: { tsiory: 2 }, flags: { auntRespect: true } }, go: 'moment' },
        { tone: 'Prudent', text: 'Vous n’êtes pas obligé de me dire qui c’est.', fx: { trust: { tsiory: 1 }, flags: { auntRespect: true } }, go: 'moment' },
        { tone: 'Direct', text: 'C’est qui ? Il faut que je le note.', fx: { trust: { tsiory: -1 } }, go: 'note' },
      ],
    },
    moment: { who: 'Tsiory', text: 'Non. Reste. C’est bien qu’on soit deux à l’entendre.', go: 'choice' },
    note: { who: 'Tsiory', text: 'Elle vient de te demander de ne pas le faire.', go: 'choice' },
    choice: {
      who: 'Tsiory', text: 'Et maintenant ? Noro va te demander ce qu’on fait de cette station. Des gens voudront savoir où elle est.',
      choices: [
        { tone: 'Tout partager', text: 'Je joins la position exacte à l’archive publique. Que ça serve.', fx: { flags: { station: 'public' }, world: { visibility: 2, integrity: -2, autonomy: -1 }, trust: { tsiory: -2, noro: -1 }, decision: ['station', 'J’ai publié la position exacte de la station de l’Est.'] }, go: 'a' },
        { tone: 'Partager en partie', text: 'Je partage le son, avec une zone approximative. Rien de plus.', fx: { flags: { station: 'zone' }, world: { visibility: 1, integrity: 1 }, trust: { tsiory: 1, noro: 1 }, decision: ['station', 'J’ai partagé le son de la station, sans son emplacement.'] }, go: 'b2' },
        { tone: 'Laisser décider', text: 'Ce n’est pas à moi de décider. C’est à vous, et aux gens d’ici.', fx: { flags: { station: 'local' }, world: { autonomy: 2, integrity: 1 }, trust: { tsiory: 2 }, decision: ['station', 'J’ai laissé Tsiory et les habitants décider de l’accès à la station.'] }, go: 'c2' },
      ],
    },
    a: { who: 'Tsiory', text: 'Tu crois bien faire. J’espère que les gens qui viendront liront jusqu’au bout.' },
    b2: { who: 'Tsiory', text: 'Le son peut voyager. Le sentier, lui, reste ici. Ça me va.' },
    c2: { who: 'Tsiory', text: 'Alors il faudra du temps. On se réunira, on discutera, on ne sera pas d’accord. Tu n’auras pas tout, et pas tout de suite. Mais tu pourras revenir.' },
  },
  aina: {
    start: { who: 'Aina', fx: { met: 'aina' }, text: 'Nell ? Aina, je produis des documentaires. Noro m’a dit deux mots de votre signal. Deux mots, c’est déjà trop peu ! Tu as une image de cet indri ?', go: 'ask' },
    ask: {
      who: 'Aina', text: 'Une photo, un lieu, et demain tout le pays parle de cette forêt. Imagine l’attention.',
      choices: [
        { tone: 'Enthousiaste', text: 'Je te l’envoie, avec le nom du sentier.', fx: { flags: { photo: 'public' }, trust: { aina: 2, tsiory: -1 }, world: { visibility: 2, integrity: -1 }, decision: ['photo', 'J’ai publié la photo de l’indri avec le nom du sentier.'] }, go: 'yes' },
        { tone: 'Prudent', text: 'L’image, oui. L’endroit, non.', fx: { flags: { photo: 'nolocation' }, trust: { aina: 1, tsiory: 1 }, world: { visibility: 1 }, decision: ['photo', 'J’ai donné la photo de l’indri, sans dire où elle a été prise.'] }, go: 'part' },
        { tone: 'Conciliant', text: 'Je la montre d’abord à Tsiory. On en reparle après.', fx: { flags: { photo: 'guide' }, trust: { tsiory: 2 }, world: { autonomy: 1 }, decision: ['photo', 'J’ai montré la photo à Tsiory avant toute diffusion.'] }, go: 'wait' },
      ],
    },
    yes: { who: 'Aina', text: 'Magnifique ! Tu as l’œil. Les gens vont adorer.' },
    part: { who: 'Aina', text: 'Sans lieu, c’est moins fort… mais c’est une belle image. Je ferai avec. On se reparle.' },
    wait: { who: 'Aina', text: 'Tu es prudent. J’ai connu des prudents qui ont raté le train. D’accord, j’attends.' },
  },

  // ---------------------------------------------------------------- trois semaines plus tard
  later: {
    start: { go: (s) => {
      if (did(s, 'station') === 'public' || did(s, 'photo') === 'public') return 'crowd';
      return did(s, 'station') === 'local' ? 'local' : 'zone';
    } },
    crowd: {
      who: 'Tsiory', text: (s) => (did(s, 'station') === 'public'
        ? 'J’ai vu ce que tu as publié. La position, au mètre près. Eux aussi, ils l’ont vue.'
        : 'J’ai vu la photo. Le nom du sentier était écrit en dessous. Ils cherchent tous le même arbre.'),
      go: 'crowd2',
    },
    crowd2: {
      who: 'Tsiory', text: 'Hier, un groupe a passé un chant d’indri sur un téléphone pour les faire venir. La famille s’est déplacée. Je ne sais pas encore où.',
      choices: [
        { tone: 'Sincère', text: 'C’est ma faute. Je retire l’information, et je viens t’aider à parler aux visiteurs.', fx: { flags: { repaired: true }, trust: { tsiory: 2 }, world: { integrity: 1, visibility: -1 }, after: null }, go: 'repair' },
        { tone: 'Direct', text: 'Des chercheurs m’ont écrit grâce à ça. Ce n’est pas que du mauvais.', fx: { flags: { repaired: false } }, go: 'grey' },
      ],
    },
    repair: { who: 'Tsiory', text: 'Retirer, ça n’efface pas. Mais venir, ça compte. Samedi, six heures. Et cette fois, marche doucement.', fx: (s) => ({ after: [did(s, 'station') === 'public' ? 'station' : 'photo', 'Des visiteurs sont venus sans guide et les indris se sont éloignés. J’ai reconnu mon erreur, je retourne aider Tsiory.'] }) },
    grey: { who: 'Tsiory', text: 'Non, pas que du mauvais. Mais c’est moi qui ramasse le reste. Penses-y.', fx: (s) => ({ after: [did(s, 'station') === 'public' ? 'station' : 'photo', 'Des chercheurs m’ont écrit. Des visiteurs sont aussi venus sans guide, et les indris se sont éloignés.'] }) },
    zone: { who: 'Tsiory', text: 'Une école de Moramanga a écouté ton enregistrement. Les enfants ont demandé où c’était. L’institutrice a répondu : « assez loin pour qu’on les laisse tranquilles ».', fx: { after: ['station', 'Une école écoute la forêt sans savoir où elle est. Le sentier est resté calme.'] }, go: 'zone2' },
    zone2: { who: 'Tsiory', text: 'Écoute. Ils sont revenus sur leur arbre.' },
    local: { who: 'Tsiory', text: 'On s’est réunis trois fois. On n’était pas d’accord, comme prévu. Mais regarde : un panneau, un horaire, et toujours un guide avec les visiteurs.', fx: { after: ['station', 'Les habitants ont ouvert un parcours d’écoute accompagné. C’est plus lent, et ça tient.'] }, go: 'local2' },
    local2: { who: 'Tsiory', text: 'Le collectif veut bien parler à ton réseau. À ses conditions. Et ils ont demandé si tu revenais.' },
  },
  dusk: {
    start: { who: 'Noro', text: (s) => (t(s, 'noro') >= 3 ? 'Je t’ai gardé la meilleure place. D’ici, on entend toute la ville.' : 'Te voilà. J’avais fini par croire que tu écoutais sans moi.'), go: 'lalao' },
    lalao: { who: 'Nell', text: (s) => ({ lalao: 'Mme Lalao m’a rendu mes deux cents ariary. Elle a gardé les intérêts.', gift: 'Mme Lalao m’a couru après avec deux cents ariary. J’ai perdu.' })[did(s, 'debt')] ?? 'La rue est plus bruyante que dans mon souvenir. Ou alors j’écoute mieux.', go: 'station' },
    station: {
      who: 'Noro', text: (s) => ({
        public: did(s, 'repaired') ? 'Tu as retiré la position. J’ai vu. Ce n’est pas facile à faire, ça, revenir sur ses pas.' : 'Tu as publié la position sans m’en parler. Les messages arrivent par centaines. Certains sont formidables. D’autres me font peur.',
        zone: 'J’ai préparé une version publique du son. Pas de lieu, pas de nom. On m’a dit que c’était la plus belle minute de la semaine.',
        local: 'Tsiory m’a appelée. Lui ! Le collectif veut son propre relais. Je n’ai presque pas eu à expliquer.',
      })[did(s, 'station')] ?? 'La station de l’Est répond à nouveau.', go: 'photo',
    },
    photo: { go: (s) => (did(s, 'photo') ? 'photo2' : 'voice') },
    photo2: { who: 'Noro', text: (s) => ({
      public: 'Et la photo de l’indri passe à la télé. Sans ton nom, sans contexte. Aina est ravie. Moi, un peu moins.',
      nolocation: 'La photo de l’indri tourne aussi. Personne ne sait où c’est, et ça rend les gens curieux au lieu de les rendre pressés.',
      guide: 'Tsiory a accroché ta photo chez lui. Il dit que tu as cadré l’arbre plus que l’animal. C’est un compliment, je crois.',
    })[did(s, 'photo')], go: 'voice' },
    voice: { who: 'Nell', text: 'La femme de l’enregistrement a demandé qu’on ne dise pas son nom. Je l’ai noté dans le carnet. Pas le nom. La demande.', go: 'signal' },
    signal: { who: 'Noro', text: 'Attends. Tais-toi une seconde. Là, dans le bruit de la ville… tu l’entends ?', go: 'next' },
    next: { who: 'Noro', text: 'Ça vient de la côte. Du port de Toamasina.' },
  },
};

// Ce que Nell pense en regardant les choses. Clé : objet ; valeur : pensée(s).
export const THOUGHTS = {
  ...THOUGHTS2,
  ...THOUGHTS3,
  ...THOUGHTS4,
  ...THOUGHTS5,
  ...THOUGHTS6,
  ...THOUGHTS7,
  photo: 'Neny, Dada et moi devant la mer. J’avais six ans et j’étais convaincu que l’horizon était un mur.',
  headset: 'Le casque de Noro. Elle dit qu’il est prêté. Ça fait quatre ans.',
  book: 'Un guide des oiseaux. J’en suis à la page douze. Depuis mars.',
  map: 'Madagascar. J’ai mis une punaise sur chaque endroit que je connais. Ça fait trois punaises.',
  plant: 'Elle a survécu à mes oublis. Je la respecte.',
  window: 'Les toits, la brume, les premières fumées. Tana se réveille par étages.',
  mirror: 'Bon. Ça ira. Ça va toujours.',
  bed: 'Voilà. Neny va croire que je suis malade.',
  coffee: 'Café noir, mofo gasy encore tiède. La journée peut commencer.',
  tea: 'Un thé au citron et un mofo gasy. Doucement, donc.',
  charge: 'Quatre-vingt-dix-huit pour cent. Je suis un adulte responsable.',
  weather: 'Nuageux ici. Pluie sur toute la côte est.',
  jacket: 'La veste de pluie. Au cas où.',
  keys: 'Mes clés. Sous le courrier, évidemment.',
  radio: 'Le vieux poste de la maison. Il capte trois stations, dont deux en même temps.',
  poster: '« Bal du quartier, samedi. » La date est passée. L’affiche s’accroche.',
  dog: 'Il dort en plein passage. Tout le monde le contourne. C’est lui qui a raison.',
  view: 'Des collines, des toits, des escaliers. On habite les uns au-dessus des autres, et on s’entend quand même.',
  stream: 'L’eau est froide et transparente. Je la laisse passer.',
  treefern: 'Des fougères hautes comme des arbres. Je me sens petit, et ça me fait du bien.',
};
