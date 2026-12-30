// Chapitre 5, le Menabe : « Les géants n'ont pas besoin de parler ». Même format que dialogues.js.
// Ici, il n'y a pas de station : un relais secondaire, trois arbres, et des gens. Les sept stations restent sept.
import { closed4 } from './chapitre4.js';

const did = (s, id) => s.flags[id];
/** Saholy garde ses distances tant que les images n'ont pas été rediscutées avec les gens qui sont dessus. */
export const closed5 = (s) => ['crowd', 'locked'].includes(did(s, 'fame')) && !did(s, 'repaired5');

export const TALKS5 = {
  // --- Morondava, le départ
  saholyMeet: {
    start: { go: (s) => (closed4(s) ? 'cold' : 'warm') },
    cold: { who: 'Saholy', fx: { met: 'saholy' }, text: 'Nell. Fara m’a parlé de toi. Elle a dit : « Il rame bien. » Et ensuite elle n’a plus rien dit, ce qui est long, pour Fara.', go: 'photo' },
    warm: { who: 'Saholy', fx: { met: 'saholy', trust: { saholy: 1 } }, text: 'Nell. Fara dit que tu poses des questions avant de poser les pieds. Dans mon métier, c’est l’inverse. On va bien s’entendre.', go: 'photo' },
    photo: {
      who: 'Saholy', text: 'Voilà la photo. Trois baobabs, la même cicatrice sur les trois. Au dos, « D. », et une adresse à Tana. La tienne.',
      choices: [
        { tone: 'Inquiet', text: 'Je n’ai jamais donné mon adresse à ce monsieur.', go: 'odd' },
        { tone: 'Curieux', text: 'Qui a pris la photo ?', fx: { trust: { saholy: 1 } }, go: 'mother' },
      ],
    },
    odd: { who: 'Saholy', text: 'Moi non plus, je ne te connaissais pas. L’encre a vingt-cinq ans. À cette époque, ton adresse à toi, c’était un berceau.', go: 'mother' },
    mother: { who: 'Saholy', fx: { clue: 'haja' }, text: 'Ma mère. Haja. Elle photographiait tout, et puis un jour elle a rangé l’appareil. Elle ne m’a jamais dit pourquoi. J’aimerais savoir ce que ces arbres ont vu.', go: 'noro' },
    noro: { who: 'Nell', text: 'Noro pense que la cinquième station pourrait être par ici.', go: 'relay' },
    relay: { who: 'Saholy', text: 'Par ici, il y a des arbres, de la poussière et moi. Mais viens. Ravo part livrer des roues au village. Ses zébus nous emmènent.' },
  },
  ravoMeet: {
    start: { who: 'Ravo', fx: { met: 'ravo' }, text: 'Doucement avec la charrette, c’est moi qui l’ai faite. À gauche, Ministre. À droite, Samedi. Ministre supervise. Samedi travaille les autres jours.', go: 'how' },
    how: {
      who: 'Ravo', text: 'Tu tiens les rênes, tu restes sur le dur, entre les bandes de sable. S’ils s’arrêtent, tu les appelles. Gentiment. Ils sont vexés de naissance.',
      choices: [
        { tone: 'Honnête', text: 'Je n’ai jamais conduit de zébus.', fx: { trust: { ravo: 1 } }, go: 'never' },
        { tone: 'Assuré', text: 'J’ai conduit un bajaj à Toamasina.', go: 'bajaj' },
      ],
    },
    never: { who: 'Ravo', text: 'Eux, ils ont déjà conduit des débutants. Laisse-les faire, et prends l’air occupé.' },
    bajaj: { who: 'Ravo', text: 'C’est pareil. Sauf que le moteur a un avis.' },
  },
  empty: {
    start: { who: 'Saholy', text: 'Tu sais ce qu’on me commande, toute l’année ? La même image. Le soir, les arbres, la route. Et personne dedans.', go: 'move' },
    move: { who: 'Saholy', text: 'Il y a quarante familles, là-bas. À cinq heures, elles se poussent pour ne pas gêner. Elles ont l’habitude. Personne ne leur a demandé, elles ont juste compris.', go: 'nell' },
    nell: { who: 'Nell', text: 'J’ai cette carte postale sur mon frigo, à Tana.', go: 'fridge' },
    fridge: { who: 'Saholy', text: 'Tout le monde l’a. C’est peut-être ma mère qui l’a faite.' },
  },
  dustEnd: {
    start: { who: 'Ravo', text: 'Les voitures de dix-sept heures. Elles restent onze minutes. J’ai compté, un jour où je n’avais pas de clients.', go: 'bell' },
    bell: { who: 'Nell', text: 'Je ne voyais plus rien. J’ai suivi la clochette.', go: 'ear' },
    ear: { who: 'Ravo', text: 'C’est comme ça qu’on rentre, ici, à la saison sèche. Les yeux, c’est pour les gens du matin.' },
  },

  // --- les trois géants
  joela: {
    start: { who: 'Joela', fx: { met: 'joela' }, text: 'Assieds-toi, tu me caches le soleil. Toi aussi, tu es venu les voir ? Moi, quand j’étais petite, on ne les voyait pas.', go: 'why' },
    why: {
      who: 'Joela', text: 'Les géants. On savait qu’ils étaient là. Mais il y avait la forêt devant.',
      choices: [
        { tone: 'Surpris', text: 'Une forêt ? Ici ?', go: 'forest' },
        { tone: 'Attentif', text: 'Racontez-moi comment c’était.', fx: { trust: { joela: 1 } }, go: 'forest' },
      ],
    },
    forest: { who: 'Joela', fx: { clue: 'forestGone' }, text: 'Partout. On marchait à l’ombre jusqu’à la rivière. Et puis on a coupé, un champ après l’autre. Il fallait bien manger. Les géants, on les a laissés. On ne coupe pas quelqu’un qui te nourrit.', go: 'name' },
    name: { who: 'Joela', fx: { species: 'baobab' }, text: 'Tu sais comment on les appelle ? Renala. La mère de la forêt. Regarde-la, maintenant : une mère toute seule, au bord d’une route. Et les gens disent que c’est beau.' },
  },
  scars: {
    start: { who: 'Saholy', text: 'Le problème, c’est que des cicatrices, ils en ont tous. On prenait une bande d’écorce pour faire des cordes. L’arbre gardait la marque, et il continuait.', go: 'seven' },
    seven: { who: 'Saholy', text: 'Mais regarde celle de la photo. Ce n’est pas une bande. Ce sont sept traits.', go: 'how' },
    how: { who: 'Saholy', fx: { clue: 'sevenLines' }, text: 'Ma mère a laissé trois photos, prises depuis trois endroits. Tiens la première devant toi. Quand l’image et le paysage se touchent, tu es exactement où elle était.' },
  },
  then1: {
    start: { who: 'Nell', text: 'Ils étaient là. Quatre personnes, et un fil rouge accroché à l’arbre. Et une forêt entière autour, qui n’avait l’air de rien.', go: 'wire' },
    wire: { who: 'Saholy', text: 'Le fil partait par où ?', go: 'there' },
    there: { who: 'Nell', text: 'Par là. Vers le nord-ouest.', go: 'red' },
    red: { who: 'Saholy', text: 'Alors on le remet. J’ai du fil rouge, je m’en sers pour les étiquettes. Attache-le à la cicatrice, et marche dans la même direction.' },
  },
  then2: {
    start: { who: 'Nell', text: 'C’est Dera. Plus jeune, avec des cheveux. Il riait. Je ne savais pas qu’il en était capable.', go: 'fano' },
    fano: { who: 'Fano', fx: { met: 'fano' }, text: 'Vous avez vu le vingt-deux ? C’est celui-là. Je leur ai donné des numéros. Les touristes donnent des noms, et après ils oublient.', go: 'job' },
    job: {
      who: 'Fano', text: 'Ma mission, à cinq heures, c’est de sortir des photos. On me fait signe avec la main, comme ça. Je suis très bon.',
      choices: [
        { tone: 'Drôle', text: 'Et si tu restais dedans, pour voir ?', fx: { trust: { fano: 1 } }, go: 'stay' },
        { tone: 'Sérieux', text: 'Et toi, tu en penses quoi ?', fx: { trust: { fano: 1 } }, go: 'think' },
      ],
    },
    stay: { who: 'Fano', text: 'Ah non. Après, ils recommencent, et ça dure deux fois plus longtemps.' },
    think: { who: 'Fano', text: 'Que sur les photos, on dirait que l’arbre n’a pas d’enfants. Alors qu’il en a plein. C’est nous.' },
  },
  then3: {
    start: { who: 'Nell', text: 'Il y avait de la fumée, derrière. Et un trou de lumière dans la forêt. Ça commençait.', go: 'mother' },
    mother: { who: 'Saholy', text: 'Et elle ?', go: 'her' },
    her: { who: 'Nell', text: 'Votre mère était dans l’image, cette fois. Assise contre l’arbre. Quelqu’un d’autre tenait l’appareil.', go: 'quiet' },
    quiet: { who: 'Saholy', fx: { trust: { saholy: 1 } }, text: '…C’est la seule photo d’elle que j’aie. Je l’ai regardée pendant vingt ans. Je n’avais jamais pensé à la tenir debout, ici.' },
  },
  crossed: {
    start: { who: 'Saholy', text: 'Les trois fils se croisent là-bas. Dans les broussailles, où il n’y a rien.', go: 'nothing' },
    nothing: { who: 'Nell', text: 'J’ai appris à me méfier des endroits où il n’y a rien.' },
  },

  // --- le relais
  windRule: {
    start: { who: 'Saholy', text: 'Un géant mort. Il est tombé avant ma naissance, il ne reste que le bas. Il est creux.', go: 'planks' },
    planks: { who: 'Nell', text: 'On a fermé les trous avec des planches. Trois planches. Il y a sept traits sur chacune.', go: 'wind' },
    wind: { who: 'Saholy', text: 'Et là, écrit à la main : « Laissez entrer celui qui vient. » Il est bavard, ton Dera, mais seulement par écrit.' },
  },
  relayVoice: {
    start: { who: 'Voix de Dera', fx: { world: { network: 1 }, clue: 'relay5' }, text: 'Ne cherchez pas de pupitre. Ceci n’est pas une station. Il y en a sept, il n’y en aura jamais huit, et aucune n’est ici.', go: 'ear' },
    ear: { who: 'Voix de Dera', text: 'Ici, c’est un relais. Une oreille, posée entre deux. Les stations gardent les voix. Les relais, eux, ne gardent rien : ils passent. Les géants font ça depuis toujours.', go: 'haja' },
    haja: { who: 'Voix de Haja', text: 'C’est moi, Haja. J’ai fait une image, un soir, sans personne dedans. C’était plus beau. On l’a imprimée partout. Et depuis, les gens viennent chercher l’endroit où il n’y a personne.', go: 'push' },
    push: { who: 'Voix de Haja', text: 'Hier, un monsieur a demandé à ma fille de se pousser. Elle avait six ans. Elle s’est excusée. Alors j’ai rangé l’appareil.', go: 'next' },
    next: { who: 'Voix de Haja', fx: { clue: 'hajaVoice' }, text: 'La prochaine image, j’attendrai qu’on me dise où me mettre. Si quelqu’un trouve cette bande : ce n’est pas la faute des arbres.', go: 'five' },
    five: { who: 'Voix de Dera', fx: { clue: 'stone' }, text: 'La cinquième station est plus au nord, dans la pierre. Vous savez ce que veut dire VATO. Nous ne l’avions pas choisi au hasard.', go: 'saholy' },
    saholy: { who: 'Saholy', text: '…Je m’en souviens. Il avait un chapeau blanc. Je croyais que j’avais fait une bêtise.' },
  },
  duskEnd: {
    start: { who: 'Saholy', text: 'Je n’ai pas pris de photo. Tu as remarqué ?', go: 'nell' },
    nell: { who: 'Nell', text: 'J’ai remarqué que vous étiez dedans.', go: 'smell' },
    smell: { who: 'Saholy', text: 'Viens. Ravo a allumé le feu, et ça sent la pastèque aigre. C’est la fleur. Trente mètres de haut, et elle sent la pastèque.' },
  },

  // --- la veillée, chez Ravo
  fireRavo: {
    start: { who: 'Ravo', fx: { flags: { okRavo: true } }, text: 'Moi, je veux qu’on me voie ! Mon atelier, mon nom, et le numéro de téléphone en gros. Je fais des roues et de petits géants en bois mort. Personne ne le sait à plus de deux kilomètres.', go: 'dead' },
    dead: { who: 'Ravo', text: 'Mais écris bien « bois mort ». Si on m’en commande mille, je n’aurai pas mille arbres tombés. Et je ne veux pas avoir à choisir.' },
  },
  fireJoela: {
    start: { who: 'Joela', fx: { flags: { okJoela: true } }, text: 'Ma voix, tu peux. Mon histoire de forêt, il faut que ça circule, moi je ne circule plus beaucoup. Mais pas ma figure.', go: 'tree' },
    tree: { who: 'Joela', text: 'Et la photo de l’arbre creux, tu ne dis pas où c’est. La semaine d’après, il y aurait quelqu’un debout dessus. Ou dedans.' },
  },
  fireFano: {
    start: { who: 'Fano', fx: { flags: { okFano: true } }, text: 'Moi, je veux bien être sur la photo ! De face ! Avec le vingt-deux !', go: 'mum' },
    mum: { who: 'Ravo', text: 'Sa mère dit non pour le visage. Il a dix ans. De dos, elle dit oui.', go: 'back' },
    back: { who: 'Fano', text: 'De dos, d’accord. Mais avec mon chapeau. Pour qu’on sache que c’est moi, si on sait.' },
  },
  ainaCall: {
    start: { who: 'Aina (appel)', fx: { met: 'aina' }, text: (s) => (did(s, 'contract') === 'collective' ? 'Nell ! J’ai mon cahier, j’ai tout mon temps, j’ai appris. Bon, j’ai quand même un diffuseur en ligne qui, lui, n’en a pas.' : 'Nell ! Saholy m’a envoyé une image. Une seule. J’ai un diffuseur qui pleure dans mon bureau.'), go: 'offer' },
    offer: { who: 'Aina (appel)', text: 'Il veut l’allée au coucher du soleil, tes sons, et le point sur la carte. Dix millions de personnes. Il paie les tirages, le voyage, et un panneau tout neuf.', go: 'saholy' },
    saholy: { who: 'Saholy', text: 'Avant de répondre : la planche. Dix ans de photos, et je n’ai jamais demandé à personne ce que j’avais le droit d’en faire. Aide-moi à trier.' },
  },
  fame: {
    start: { who: 'Saholy', text: 'Voilà ce qu’on a le droit de montrer. Reste à savoir à qui, et comment.', go: 'pick' },
    pick: {
      who: 'Saholy', text: 'C’est ton archive autant que la mienne, maintenant. Alors ? Qu’est-ce qu’on dit à Aina ?',
      choices: [
        { tone: 'En grand', text: 'On dit oui. L’allée, les sons, le point sur la carte. Dix millions de personnes.', fx: { flags: { fame: 'crowd' }, trust: { aina: 1, ravo: 1, joela: -2, saholy: -1 }, world: { visibility: 2, integrity: -2, autonomy: -1 }, decision: ['geants', 'J’ai donné l’allée au monde entier, avec le point sur la carte.'] }, go: 'a' },
        { tone: 'Entre nous', text: 'On ne donne rien. Tout reste dans la boîte.', fx: { flags: { fame: 'locked' }, trust: { joela: 1, ravo: -2, aina: -1 }, world: { visibility: -1, integrity: 1, autonomy: -1 }, decision: ['geants', 'J’ai gardé les images des géants dans une boîte, toutes, même celles qui voulaient sortir.'] }, go: 'b' },
        { tone: 'Avec eux', text: 'On raconte l’histoire avec leurs noms à eux, et sans dire où sont les arbres fragiles.', fx: { flags: { fame: 'shared' }, trust: { saholy: 2, ravo: 1, joela: 1, fano: 1, aina: 1 }, world: { visibility: 1, integrity: 1, autonomy: 2 }, decision: ['geants', 'J’ai proposé une histoire avec les gens dedans, et sans l’adresse des arbres fragiles.'] }, go: 'c' },
      ],
    },
    a: { who: 'Aina (appel)', text: 'Dix millions ! Tu ne le regretteras pas. Enfin, je crois. Je t’envoie le montage demain.', go: 'a2' },
    a2: { who: 'Joela', text: 'Je vais déplacer ma chaise, alors.' },
    b: { who: 'Aina (appel)', text: 'Rien du tout ? Même pas les roues de Ravo ? …D’accord. Tu as sûrement une raison.', go: 'b2' },
    b2: { who: 'Ravo', text: 'Moi, on ne m’a pas demandé. Je voulais bien, moi.' },
    c: {
      who: 'Aina (appel)', text: 'Le diffuseur veut un arbre seul. Moi, j’ai une vieille dame, un charron et un enfant de dos. Vends-moi ça en une phrase.',
      choices: [
        { tone: 'Simple', text: '« L’arbre n’est pas seul. »', fx: { trust: { saholy: 1 } }, go: 'c2' },
        { tone: 'Franc', text: '« Des arbres, il en a déjà. Des gens qui disent oui, c’est plus rare. »', fx: { trust: { aina: 1 } }, go: 'c2' },
      ],
    },
    c2: { who: 'Aina (appel)', text: '…Je la prends. Il va me falloir cinq mois, et beaucoup de cafés.' },
  },

  // --- cinq mois plus tard, les premières pluies
  rains: {
    start: { go: (s) => ({ crowd: 'a', locked: 'b', shared: 'c' })[did(s, 'fame')] ?? 'c' },
    a: { who: 'Saholy', text: 'Quatre cents voitures par semaine. Ravo vend quarante petits baobabs par jour. Il n’y a plus de bois mort depuis août. Il ne m’a pas dit avec quoi il les fait.', go: 'a2' },
    a2: {
      who: 'Saholy', text: 'La terre est si tassée que l’eau ne rentre plus. Et Fano est payé, maintenant, pour sortir des photos.',
      choices: [
        { tone: 'Sincère', text: 'J’ai mis l’adresse. C’est à moi de l’enlever. J’appelle Aina, et on réunit tout le monde.', fx: { flags: { repaired5: true }, trust: { saholy: 2, joela: 1, aina: 1 }, world: { visibility: -1, integrity: 1, autonomy: 1 }, after: ['geants', 'Quatre cents voitures par semaine. J’ai fait retirer le point de la carte. Les voitures s’arrêtent maintenant avant les racines, et c’est le village qui guide.'] }, go: 'a3' },
        { tone: 'Direct', text: 'Tout le monde les connaît, maintenant. Et Ravo travaille.', fx: { flags: { repaired5: false }, trust: { saholy: -2, ravo: 1 }, after: ['geants', 'Tout le monde connaît les géants. La terre est dure comme une assiette, et Joela a mis sa chaise derrière la maison.'] }, go: 'a4' },
      ],
    },
    a3: { who: 'Saholy', text: 'Une carte, ça se corrige. La terre, il faudra l’attendre un peu. Eux, ils ont le temps. Prends une bêche.', go: 'plant' },
    a4: { who: 'Saholy', text: 'Oui. Il travaille. Il a mal aux mains, et il ne regarde plus les arbres. Prends une bêche.', go: 'plant' },
    b: { who: 'Saholy', text: 'Personne n’est venu. L’allée est belle, et propre. Ravo a fermé l’atelier. Il répare des motos à Morondava, il dort chez son cousin.', go: 'b2' },
    b2: {
      who: 'Saholy', text: 'Et mes photos sont dans une boîte, sous mon lit. Comme celles de ma mère. J’ai trouvé ça drôle, pendant une minute.',
      choices: [
        { tone: 'Sincère', text: 'Ravo avait dit oui, et j’ai répondu à sa place. On ouvre la boîte. On commence par lui.', fx: { flags: { repaired5: true }, trust: { saholy: 2, ravo: 2 }, world: { visibility: 1, autonomy: 1 }, after: ['geants', 'L’allée était restée belle, et l’atelier avait fermé. On a rouvert la boîte avec Ravo. Il a choisi ses photos lui-même. Il en a pris beaucoup.'] }, go: 'b3' },
        { tone: 'Ferme', text: 'Au moins, les arbres vont bien.', fx: { flags: { repaired5: false }, trust: { saholy: -2 }, after: ['geants', 'Les arbres vont bien. L’atelier de Ravo est fermé, et une deuxième boîte dort sous un lit.'] }, go: 'b4' },
      ],
    },
    b3: { who: 'Saholy', text: 'Il va vouloir le numéro de téléphone en gros. Très en gros. Prends une bêche, il revient ce matin.', go: 'plant' },
    b4: { who: 'Saholy', text: 'Ils vont bien. Ils ont toujours su se taire. C’est nous qui avions des choses à dire. Prends une bêche.', go: 'plant' },
    c: { who: 'Saholy', text: '« L’arbre n’est pas seul. » Le film dure onze minutes. Aina a coupé la musique et gardé Joela. Des gens écrivent pour demander la suite de l’histoire.', go: 'c2' },
    c2: { who: 'Saholy', fx: { after: ['geants', 'Le film montre des mains, un chapeau et une voix. Les visiteurs viennent en charrette, avec quelqu’un du village. Ravo a pris deux apprentis.'] }, text: 'Les visiteurs laissent la voiture au village, et finissent en charrette. Ministre a pris du poids. Il se croit célèbre. Prends une bêche.', go: 'plant' },
    plant: { who: 'Saholy', fx: { clue: 'young' }, text: 'Tu as vu ? Il n’y a que des vieux, ici. Les petits, on les broute, on les brûle, ou on marche dessus. Il a plu cette nuit. C’est le jour.', go: 'where' },
    where: { who: 'Saholy', text: 'Et pour savoir où les mettre, on a un plan. Ma mère l’a pris en photo il y a vingt-cinq ans.' },
  },
  helpers: {
    start: { go: (s) => (did(s, 'fame') === 'shared' ? 'many' : did(s, 'repaired5') ? 'some' : 'few') },
    many: { who: 'Fano', text: 'On est six ! J’ai amené toute l’école, sauf ceux qui dorment. Chacun a son arbre. Le mien, c’est le vingt-six. Il n’existe pas encore, mais il a déjà son numéro.' },
    some: { who: 'Ravo', text: 'Je prends la deuxième bêche. Je leur dois bien ça. Et j’ai fait des clôtures, contre les chèvres. En bois mort. Vérifie, si tu veux.' },
    few: { who: 'Fano', text: 'Il n’y a que moi. Les autres ont dit que c’était trop long, un arbre. J’ai dit que justement.' },
  },
  planted: {
    start: { who: 'Joela', text: 'Bien. Dans mille ans, ils seront présentables.', go: 'nell' },
    nell: { who: 'Nell', text: 'On ne les verra pas grands.', go: 'point' },
    point: { who: 'Joela', text: 'Moi non plus, petite, je ne voyais pas les géants. Il y avait la forêt devant. C’est exactement ça que je voudrais te laisser : une forêt devant.', go: 'photo' },
    photo: { go: (s) => (closed5(s) ? 'shut' : 'open') },
    shut: { who: 'Saholy', text: 'Je range l’appareil. Ce n’est pas contre toi. Enfin, si, un peu.' },
    open: { who: 'Saholy', text: 'Venez tous. Non, Fano, tu ne te pousses pas. C’est moi qui me pousse. Dites-moi où me mettre.' },
  },
  ripple5: {
    start: { who: 'Neny (appel)', text: 'Nell ! Tu manges ? …Bon. J’ai retrouvé ta vieille adresse, là, pour ta photo. Ce n’était pas toi. C’était la pièce du fond.', go: 'rent' },
    rent: { who: 'Neny (appel)', text: 'Avant ta naissance, je la louais à des gens de la radio. Ils payaient en retard, et en mangues. Il y avait un grand poli, qui triait très mal mes haricots. Un certain Dera.', go: 'why' },
    why: { who: 'Nell', text: 'Neny. Je te parle de VATO depuis des mois.', go: 'stone' },
    stone: { who: 'Neny (appel)', fx: { clue: 'backRoom' }, text: 'Eh bien oui, « vato », des cailloux. Je croyais que tu parlais de cailloux ! Tu aurais dit « les gens aux mangues », on aurait gagné du temps.', go: 'key' },
    key: { who: 'Neny (appel)', text: 'Ils ont laissé une caisse et une clé. Je m’en sers pour caler l’armoire. Tu veux que j’arrête de caler l’armoire ?', go: 'guide' },
    guide: { who: 'Toky (message)', fx: { met: 'toky', clue: 'tsingy' }, text: 'Toky, guide dans les Tsingy. Saholy m’envoie quelqu’un qui cherche une station dans la pierre. J’en ai, de la pierre. Apportez de bonnes chaussures, et pas trop de certitudes.' },
  },
};

export const THOUGHTS5 = {
  harbor: 'Morondava. Du sable dans les rues, des pirogues au bout, et tout le monde qui marche du côté de l’ombre.',
  wheels: 'Des roues en bois, toutes un peu différentes. Ravo dit que c’est fait exprès. Je n’ai pas insisté.',
  prints: 'Des traces de pas. Le pied gauche a une sandale. Le pied droit est nu. Je connais quelqu’un qui a perdu une sandale droite.',
  roots5: 'L’écorce est lisse, tiède, un peu rose. Je pose la main. On dirait un très gros animal qui réfléchit.',
  lilies: 'Une mare, des nénuphars, et les géants dedans, la tête en bas. Ils ont l’air de se reposer.',
  rice: 'Une rizière. Elle nourrit le village, et l’eau monte un peu plus près des racines chaque année. Personne n’a tort. C’est bien le problème.',
  pegs: 'Des chevilles de bois plantées dans le tronc, jusqu’en haut. Une échelle pour aller chercher les fruits. Je vais croire Joela sur parole.',
  workshop: 'L’atelier. Des copeaux partout, et une rangée de géants de dix centimètres qui sèchent, très dignes.',
  carved: 'Un baobab grand comme ma main. Il manque les fleurs. Ravo dit qu’il ne sait pas sculpter une odeur.',
  sand5: 'Le sable freine tout. Ministre me regarde comme si c’était mon idée.',
  crowd5: '« ARRÊT PHOTO : 11 MINUTES. » Il y a un minuteur.',
  bottle5: 'Une bouteille en plastique au pied d’un arbre de mille ans. Elle a de l’ambition : elle compte rester aussi longtemps que lui.',
  shut5: '« FERMÉ. VOIR MOTOS, MORONDAVA. » La peinture est plus récente que la poussière.',
  open5: '« RAVO, ROUES ET PETITS GÉANTS. BOIS MORT SEULEMENT. » Le numéro de téléphone est très gros.',
};

/** La planche-contact : ce que chacun a permis. 1 montrer, 2 montrer sans dire où, 3 garder. */
export const SHEET = [
  { id: 'shop', name: 'Ravo devant ses roues', ask: 'Ravo : « Mon nom, mon atelier, le téléphone en gros. »', ok: 1, yes: 'Montrer. Il a dit oui trois fois, dont une en criant.', no: 'Ravo se lève : « Hé ! Moi, j’ai dit oui ! »' },
  { id: 'hollow', name: 'L’arbre creux', ask: 'Joela : « Tu ne dis pas où c’est. »', ok: 2, yes: 'L’image, sans l’endroit. L’arbre garde son silence.', no: 'Joela pose un doigt dessus : « L’image, tu peux. L’adresse, non. »' },
  { id: 'joela', name: 'Joela, de près', ask: 'Joela : « Ma voix, tu peux. Pas ma figure. »', ok: 3, yes: 'Garder. On aura sa voix, et elle porte plus loin.', no: 'Joela retourne la photo sans un mot. Elle avait dit : pas ma figure.' },
  { id: 'fano', name: 'Fano, de face', ask: 'Sa mère : « Pas le visage. De dos, oui. »', ok: 3, yes: 'Garder. Fano soupire. Il y en a une autre, de dos.', no: 'Ravo secoue la tête : « De face, sa mère a dit non. »' },
  { id: 'back', name: 'Fano de dos, avec son chapeau', ask: 'Fano : « Pour qu’on sache que c’est moi, si on sait. »', ok: 1, yes: 'Montrer. Il a déjà prévenu toute l’école.', no: 'Fano proteste : « Celle-là, tout le monde était d’accord ! »' },
  { id: 'alley', name: 'L’allée, le soir', ask: 'Tout le monde sait où c’est. C’est une route nationale.', ok: 1, yes: 'Montrer. Mais pour une fois, il y a quelqu’un dessus.', no: 'Saholy sourit : « L’allée ? Elle est sur ton frigo. On ne va pas la cacher. »' },
];

/** Les trois photos de Haja : d'où elles sont prises, l'arbre visé, et la direction du fil (vers le relais). */
export const RELAY = [-27, -70];
export const OLD = [
  { tree: [8.6, -8], from: [-5.6, 12.5], look: [6.6, 3.4, -8] },
  { tree: [-37, -34], from: [-22, -12.5], look: [-35.6, 3.3, -34] },
  { tree: [17, -57], from: [1.5, -40], look: [15.2, 3.2, -57] },
];
/** L'erreur, en degrés, entre la direction où l'on tire le fil et celle du relais. */
export const drift = (tree, x, z) => {
  const a = Math.atan2(x - tree[0], z - tree[1]) - Math.atan2(RELAY[0] - tree[0], RELAY[1] - tree[1]);
  return Math.abs(Math.atan2(Math.sin(a), Math.cos(a))) * (180 / Math.PI);
};
/** Les trois planches du géant creux. Le vent du soir vient de la mer, à l'ouest. */
export const PLANKS = [{ a: -Math.PI / 2, wind: true }, { a: Math.PI * 0.62 }, { a: 0.1 }];
