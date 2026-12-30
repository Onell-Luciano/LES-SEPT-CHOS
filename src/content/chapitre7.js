// Chapitre 7, Nosy Be : « Le bleu qui n'appartient à personne ». Même format que dialogues.js.
// Pas de station ici : un relais secondaire, posé sous l'eau. Il entend, il passe, il ne garde rien.
import { cold } from './chapitre2.js';
import { closed } from './chapitre3.js';
import { closed5 } from './chapitre5.js';
import { closed6 } from './chapitre6.js';

const did = (s, id) => s.flags[id];
const reef = (s) => did(s, 'reef7') ?? 'share';
/** L'association ne prête plus son récif à quelqu'un qui a parlé à sa place, tant que rien n'a été réparé. */
export const closed7 = (s) => ['open', 'refuse'].includes(did(s, 'reef7')) && !did(s, 'repaired7');
/** Des bouées sont posées : par le plan partagé, ou parce que Nell est revenu dessus. */
export const buoyed = (s) => reef(s) === 'share' || Boolean(did(s, 'repaired7'));

export const TALKS7 = {
  // --- la plage
  mamyMeet: {
    start: { go: (s) => (closed6(s) ? 'cold' : 'warm') },
    cold: { who: 'Mamy', fx: { met: 'mamy' }, text: 'Nell. Toky m’a parlé de toi. Il a dit : « Il est arrivé vite. » Il ne souriait pas. Sur l’eau, arriver vite, ça veut souvent dire arriver mouillé.', go: 'when' },
    warm: { who: 'Mamy', fx: { met: 'mamy', trust: { mamy: 1 } }, text: 'Nell ! Toky m’a dit : « Il pose des questions, et il attend les réponses. » C’est rare. Je t’attendais. Enfin, j’attendais surtout le vent.', go: 'when' },
    when: { who: 'Nell', text: 'Votre message date de mai. On est en août.', go: 'wind' },
    wind: { who: 'Mamy', text: 'En mai, le vent n’était pas d’accord. Il a été d’accord hier.', go: 'relay' },
    relay: { who: 'Mamy', text: 'Un relais, ça ne garde rien, ça passe. Le mien ne passe plus rien depuis mars. J’ai changé le fil. J’ai changé la pile. J’ai changé le casque. Rien.', go: 'ask' },
    ask: { who: 'Nell', text: 'Il s’est passé quoi, en mars ?', go: 'dodge' },
    dodge: {
      who: 'Mamy', text: 'Du gros temps. Tu as déjà fait de la voile ?',
      choices: [
        { tone: 'Insister', text: 'Et à part le gros temps ?', go: 'push' },
        { tone: 'Répondre', text: 'Non. De la pirogue, un peu. Je pagaie en zigzag.', fx: { trust: { mamy: 1 } }, go: 'sit' },
      ],
    },
    push: { who: 'Mamy', text: 'À part le gros temps, il a fait mauvais.', go: 'two' },
    sit: { who: 'Mamy', text: 'Le zigzag, c’est la voile. Tu as déjà la moitié du métier. L’autre moitié, c’est de faire croire que c’était voulu.', go: 'two' },
    two: { who: 'Mamy', text: 'Avant de partir, deux personnes. Zaliha, à la table aux poissons : sans son oui, on ne va nulle part. Et Tiana, près des masques. Elle va t’apprendre à te taire.' },
  },
  zalihaMeet: {
    start: { go: (s) => (did(s, 'place4') === 'exact' ? 'known' : 'hi') },
    known: { who: 'Zaliha', fx: { met: 'zaliha' }, text: 'Nell. Celui qui a donné l’endroit des crabes ? Deux bateaux, une nuit, et des terriers vides. Ces histoires-là voyagent. Plus vite que les crabes.', go: 'book' },
    hi: { who: 'Zaliha', fx: { met: 'zaliha' }, text: 'Zaliha. Je préside l’association du récif. Présider, ici, ça veut dire compter les poissons et réclamer des chaises.', go: 'book' },
    book: { who: 'Zaliha', text: 'Trois ans de comptes, carré par carré. Et à la dernière page, un plan : quatre bouées, pour que les bateaux s’attachent au lieu de jeter l’ancre. Il ne manque que les bouées.', go: 'rule' },
    rule: {
      who: 'Zaliha', text: 'Tu peux plonger avec Tiana. Une condition : tu n’écris pas où. Ni dans ton carnet, ni dans ton téléphone.',
      choices: [
        { tone: 'Simple', text: 'D’accord. Je n’écris pas où.', fx: { trust: { zaliha: 1 } }, go: 'ok' },
        { tone: 'Curieux', text: 'Même si c’est pour le protéger ?', go: 'map' },
      ],
    },
    map: { who: 'Zaliha', text: 'Surtout si c’est pour le protéger. La dernière fois qu’on nous a mis sur une jolie carte, il a fallu refaire la jetée. Elle n’était pas prévue pour autant de gens qui nous aiment.', go: 'ok' },
    ok: { who: 'Zaliha', fx: { flags: { zal7: true } }, text: 'Alors va. Et si tu croises un poisson-perroquet avec la queue abîmée, dis-lui que je l’ai compté deux fois. Je suis désolée.' },
  },
  tianaMeet: {
    start: { who: 'Tiana', fx: { met: 'tiana' }, text: 'Bonjour-c’est-moi-Tiana-je-t’emmène-l’eau-est-bonne-tu-as-mangé-pas-trop-j’espère-le-masque-tu-craches-dedans-c’est-normal-tout-le-monde-fait-ça.', go: 'mask' },
    mask: { who: 'Nell', text: '…J’ai compris « masque ».', go: 'good' },
    good: { who: 'Tiana', text: 'C’est-déjà-très-bien-d’habitude-ils-comprennent-« bonjour ».', go: 'mute' },
    mute: { who: 'Tiana', text: 'Sous l’eau, on ne parle pas. J’adore. On n’a que quatre signes, et ça suffit pour tout. Regarde mes mains. Je ralentis, promis.' },
  },
  signsDone: {
    start: { go: (s) => (did(s, 'thumb7') ? 'thumb' : did(s, 'miss7') ? 'again' : 'neat') },
    thumb: { who: 'Tiana', text: 'Retiens-bien. Le rond : tout va bien. Le pouce : on remonte. Si tu lèves le pouce parce que tu es content, je te remonte. Content ou pas.', go: 'gear' },
    again: { who: 'Tiana', text: 'Tu t’es trompé ici, sur le sable. C’est fait pour ça, le sable.', go: 'gear' },
    neat: { who: 'Tiana', fx: { trust: { tiana: 1 } }, text: 'Pas une erreur ! D’habitude, ils lèvent le pouce parce qu’ils sont contents, et moi je les remonte. Ils sont moins contents.', go: 'gear' },
    gear: { who: 'Tiana', fx: { flags: { signs7: true } }, text: 'Tiens-masque-tuba-palmes. Les-palmes-tu-les-mets-dans-l’eau-pas-ici. Pas-ici ! …Trop tard. Marche en arrière, c’est moins triste.' },
  },
  depart7: {
    start: { who: 'Mamy', text: 'Tout le monde a dit oui ? Alors on y va. Moi, je tiens la voile. Toi, tu tiens la barre, et tu regardes l’eau.', go: 'worry' },
    worry: { who: 'Nell', text: 'Et si je me trompe ?', go: 'mine' },
    mine: { who: 'Mamy', text: 'Tu ne casseras rien : je relève la barre avant. T’inquiéter, c’est mon travail. Le tien, c’est de regarder.' },
  },

  // --- lire l'eau
  colors7: {
    start: { who: 'Mamy', text: 'Ici, l’eau dit tout, si on la regarde. Bleu foncé, avec des vagues longues : c’est profond. On passe.', go: 'sand' },
    sand: { who: 'Mamy', text: 'Clair et lisse, avec des rides au fond : du sable. On passe doucement, et on salue son ombre.', go: 'brown' },
    brown: { who: 'Mamy', text: 'Brun, avec des petites vagues qui cassent : du corail, juste dessous. On ne passe pas. Jamais. Même pour une photo.' },
  },
  readCoral: {
    start: {
      who: 'Mamy', text: 'Tout droit, là. Des taches, et l’eau qui frise. C’est quoi ?',
      choices: [
        { tone: 'Profond', text: 'Du bleu. On passe.', go: 'no' },
        { tone: 'Sable', text: 'Du sable. On passe doucement.', go: 'no' },
        { tone: 'Corail', text: 'Du corail. On fait le tour.', fx: { trust: { mamy: 1 } }, go: 'yes' },
      ],
    },
    no: { who: 'Mamy', text: 'Regarde les vagues, pas seulement la couleur. Des petites, qui cassent : elles se cognent à quelque chose. C’est du corail. On fait le tour.' },
    yes: { who: 'Mamy', text: 'Voilà. Il y a une passe : un trou bleu dans le brun. Il y a toujours une passe. Il faut juste ne pas être pressé.' },
  },
  readDeep: {
    start: {
      who: 'Mamy', text: 'Et à droite ? Foncé, avec de grandes vagues lentes.',
      choices: [
        { tone: 'Profond', text: 'C’est profond. On peut y aller.', fx: { trust: { mamy: 1 } }, go: 'yes' },
        { tone: 'Corail', text: 'C’est du corail ?', go: 'no' },
        { tone: 'Nuage', text: 'C’est l’ombre d’un nuage ?', go: 'cloud' },
      ],
    },
    yes: { who: 'Mamy', text: 'On peut y aller. Mon père disait : « Le bleu n’est à personne. C’est pour ça qu’il faut demander à tout le monde. »' },
    no: { who: 'Mamy', text: 'Le corail fait friser l’eau. Là, les vagues sont longues, elles ont toute la place. C’est profond. On y va.' },
    cloud: { who: 'Mamy', text: 'Bonne question ! Une ombre de nuage, ça se promène. Celle-là ne bouge pas : c’est du profond. Tu viens de te méfier. C’est la moitié de la navigation.' },
  },
  yachts7: {
    start: { who: 'Nell', text: 'Ça fait beaucoup de bateaux.', go: 'count' },
    count: { who: 'Mamy', text: 'Neuf. L’an dernier, cinq. Le petit blanc, c’est un médecin, il soigne les gens des îles le mardi. Le vert, ce sont des Belges. Ils sont perdus depuis juin. Ils sont très contents.', go: 'big' },
    big: { who: 'Nell', text: 'Et le grand bleu, qui ronfle ?', go: 'name' },
    name: { who: 'Mamy', text: 'C’est un voilier. Il s’appelle « Silence ».' },
  },
  near7: {
    start: { who: 'Mamy', text: 'On y est.', go: 'how' },
    how: { who: 'Nell', text: 'Comment vous savez ? Il n’y a rien, ici.', go: 'just' },
    just: { who: 'Mamy', text: '…Justement.' },
  },

  // --- sous l'eau
  brief7: {
    start: { who: 'Mamy', text: 'Un en haut, un en bas. Toujours. Moi, je reste en haut, le casque sur les oreilles. Tu remontes avant d’en avoir envie, pas après.', go: 'touch' },
    touch: { who: 'Tiana', text: 'On-ne-touche-rien-on-ne-marche-sur-rien-si-tu-es-fatigué-tu-fais-la-planche. Voilà. À partir de maintenant, je me tais.', go: 'glad' },
    glad: { who: 'Mamy', text: 'C’est mon moment préféré.' },
  },
  circle7: {
    start: { who: 'Nell', text: 'Votre micro marche. J’ai toqué dessus, et vous avez répondu.', go: 'mast' },
    mast: { who: 'Mamy', text: 'J’ai entendu. Il y a le petit fil, jusqu’à ma bouée : celui-là va bien. …Bon. Viens près du mât. Regarde d’en haut.', go: 'round' },
    round: { who: 'Nell', text: 'C’est un rond. Un rond presque parfait, au milieu du brun.', go: 'rope' },
    rope: { who: 'Mamy', text: 'Une ancre, ça ne tient pas en place. Ça tient par un bout. Le reste tourne avec le vent. Comme ça.', go: 'chain' },
    chain: { who: 'Mamy', text: 'Au bout de l’ancre, il y a la chaîne. Elle traîne au fond, et elle tourne aussi. Toute la nuit. Dessous, il y avait des coraux plus vieux que mon grand-père.', go: 'wire' },
    wire: { who: 'Mamy', text: 'Elle a aussi coupé le gros fil, celui qui partait vers le large. Le relais entend toujours. Mais il n’a plus rien à entendre, et plus personne à qui le dire.', go: 'who' },
    who: { who: 'Nell', text: 'Quel bateau ?', go: 'mine' },
    mine: {
      who: 'Mamy', fx: { clue: 'circle7' }, text: 'En mars, cette année, pendant le gros temps. Des gens cherchaient un abri. Je les ai guidés jusqu’ici. C’était si beau, je n’ai pas pensé à ce qu’il y avait dessous.',
      choices: [
        { tone: 'Doux', text: 'Vous les avez mis à l’abri.', fx: { trust: { mamy: 1 } }, go: 'them' },
        { tone: 'Direct', text: 'Pourquoi vous ne me l’avez pas dit ?', go: 'pile' },
      ],
    },
    them: { who: 'Mamy', text: 'Oui. Eux.', go: 'eleven' },
    pile: { who: 'Mamy', text: 'Parce que j’espérais que c’était la pile.', go: 'eleven' },
    eleven: { who: 'Tiana', text: 'Il-en-a-changé-onze.', go: 'invite' },
    invite: { who: 'Mamy', text: 'Le « Silence » nous fait signe. Son propriétaire veut parler du récif. J’ai demandé à Zaliha de venir. Elle a demandé s’il y aurait des chaises.' },
  },

  // --- à bord du « Silence »
  aboard7: {
    start: { who: 'Rado', fx: { met: 'rado' }, text: 'BIENVENUE ! RADO !', go: 'what' },
    what: { who: 'Nell', text: 'PARDON ?', go: 'loud' },
    loud: { who: 'Rado', text: 'RADO ! NE FAITES PAS ATTENTION AU BRUIT, C’EST LE GROUPE ÉLECTROGÈNE ! J’EN VENDAIS ! J’AI GARDÉ LE MEILLEUR !', go: 'name' },
    name: { who: 'Nell', text: 'ET LE BATEAU S’APPELLE « SILENCE » ?', go: 'wife' },
    wife: { who: 'Rado', text: 'C’est ma femme qui a choisi. Elle est morte il y a quatre ans. Depuis, sans le moteur, je ne dors pas. Je l’entends trop, le nom du bateau.', go: 'chairs' },
    chairs: { who: 'Zaliha', text: 'IL Y A DES BANQUETTES. C’EST PRESQUE DES CHAISES.', go: 'ask' },
    ask: {
      who: 'Nell', text: 'Quelque chose vibre sous mes pieds. Dessous, il y a des gens qui essaient de s’entendre. Enfin, des crevettes.',
      choices: [
        { tone: 'Demander', text: 'ON PEUT L’ÉTEINDRE ? CINQ MINUTES ?', fx: { trust: { rado: 1 } }, go: 'button' },
        { tone: 'Expliquer', text: 'JE VOUDRAIS VOUS FAIRE ÉCOUTER QUELQUE CHOSE. MAIS IL FAUT RIEN.', go: 'button' },
      ],
    },
    button: { who: 'Rado', text: 'L’ÉTEINDRE ? …Le gros bouton. À l’arrière. Personne n’a jamais appuyé dessus. Je préfère ne pas regarder.' },
  },
  hush7: {
    start: { who: 'Rado', text: '…C’est quoi, ce bruit ?', go: 'first' },
    first: { who: 'Nell', text: 'C’est rien. C’est la première fois, c’est tout.', go: 'floor' },
    floor: { who: 'Zaliha', text: 'Non. Il y a quelque chose. En dessous. Posez l’oreille sur le pont, vous allez voir. Enfin, non : vous n’allez rien voir.' },
  },
  hull7: {
    start: { who: 'Rado', text: 'Ça grésille. On dirait du riz, quand on verse l’eau.', go: 'reef' },
    reef: { who: 'Zaliha', text: 'C’est le récif. Des milliers de crevettes grandes comme mon ongle. Elles sont là depuis le début. C’est vous qui parliez.', go: 'two' },
    two: { who: 'Zaliha', text: 'Le moteur couvre ceux qui restent : ça, c’est réglé, bravo. Mais là-bas, dans le rond, la chaîne a cassé le corail. Moteur ou pas, il n’y a plus personne pour faire du bruit.', go: 'she' },
    she: { who: 'Rado', text: 'Elle disait toujours : « Un jour, tu vas l’éteindre, et tu entendras. » Je croyais qu’elle parlait d’elle.' },
  },
  offer7: {
    start: { who: 'Rado', text: 'Je veux aider. Vraiment. Un bateau de surveillance, avec un moteur neuf, la semaine prochaine. Je signe ce soir.', go: 'but' },
    but: { who: 'Rado', text: 'En échange, le « Silence » garde sa place ici, avec quelques amis. Et on filme le récif, la nuit. Une grande diffusion. Les gens protègent ce qu’ils ont vu, non ?', go: 'echo' },
    echo: { go: (s) => (did(s, 'fame') === 'crowd' ? 'crowd' : did(s, 'contract') ? 'clause' : 'zal') },
    crowd: { who: 'Nell', text: 'Les baobabs aussi, dix millions de gens les avaient vus. Ils ont surtout protégé leur place de parking.', go: 'zal' },
    clause: { who: 'Nell', text: 'J’ai déjà lu cette phrase. C’était sur un contrat, dans un village qui sentait la vanille. Elle avait l’air gentille aussi.', go: 'zal' },
    zal: { who: 'Zaliha', text: 'Moi, je demande deux choses. Que l’endroit ne soit sur aucune carte. Et mes quatre bouées. Dans cet ordre.', go: 'mamy' },
    mamy: { who: 'Mamy', text: 'Moi, je guide les bateaux. C’est à moi de leur dire non. J’aurais dû commencer plus tôt.', go: 'pick' },
    pick: {
      who: 'Zaliha', text: 'Nell. Tu ne décides pas pour nous. Mais tu es le seul à avoir écouté des deux côtés, aujourd’hui. Tu soutiens qui ?',
      choices: [
        { tone: 'Rado', text: 'Acceptez. Une surveillance la semaine prochaine, c’est mieux qu’un plan parfait dans trois ans.', fx: { flags: { reef7: 'open' }, trust: { rado: 2, zaliha: -2 }, world: { visibility: 1, autonomy: -1 }, decision: ['recif', 'À Nosy Be, j’ai poussé l’association à accepter l’argent de Rado, avec ses conditions. Le bateau de surveillance arrivait la semaine suivante.'] }, go: 'a' },
        { tone: 'Les bouées', text: 'Le plan de Zaliha. Rado paie les bouées, elle écrit les règles, et personne n’a de place réservée.', fx: { flags: { reef7: 'share' }, trust: { zaliha: 2, mamy: 1, rado: -1 }, world: { autonomy: 1 }, decision: ['recif', 'À Nosy Be, j’ai soutenu le plan de Zaliha : des bouées payées par Rado, et aucune place réservée. Ce serait long.'] }, go: 'b' },
        { tone: 'Personne', text: 'Refusez. Ce récif a déjà assez de gens qui l’aiment en bateau.', fx: { flags: { reef7: 'refuse' }, trust: { zaliha: 1, rado: -2 }, world: { integrity: 1, visibility: -1 }, decision: ['recif', 'À Nosy Be, j’ai dit de refuser l’argent de Rado et les bateaux avec. La baie est restée tranquille.'] }, go: 'c' },
      ],
    },
    a: { who: 'Zaliha', text: '…On va dire oui. Le bateau, on en a besoin. Tu écoutes bien sous l’eau, Nell. Au-dessus, il te manque encore un tuba.', go: 'night' },
    b: { who: 'Rado', text: 'Donc je paie, et je fais la queue comme tout le monde.', go: 'b2' },
    b2: { who: 'Zaliha', text: 'Oui. Mais vous aurez une chaise.', go: 'night' },
    c: { who: 'Rado', text: 'Je comprends. …Non, je ne comprends pas. Mais je range mon stylo.', go: 'c2' },
    c2: { who: 'Zaliha', text: 'Merci, Nell. Voilà une bonne chose de faite. Maintenant, il faut que je trouve un moteur pour la barque.', go: 'night' },
    night: { who: 'Mamy', text: 'En attendant, il y a un fil à recoudre, au fond. Et ça se fait la nuit. C’est la nuit que les petits rentrent.' },
  },

  // --- la nuit
  noro7: {
    start: { go: (s) => (cold(s) ? 'cold' : did(s, 'place4') === 'vague' ? 'where' : 'warm') },
    cold: { who: 'Noro (appel)', text: 'Nell. Je t’aide parce que c’est un fil, et que les fils ne m’ont rien fait.', go: 'net' },
    where: { who: 'Noro (appel)', text: 'Cette fois, tu me dis où tu es ?', go: 'sea' },
    sea: { who: 'Nell', text: 'Sur l’eau.', go: 'less' },
    less: { who: 'Noro (appel)', text: '…Bon. Ça élimine Antananarivo.', go: 'net' },
    warm: { who: 'Noro (appel)', text: 'J’ai regardé ton schéma. Tu dessines comme un médecin écrit. Mais j’ai compris.', go: 'net' },
    net: { who: 'Noro (appel)', text: 'Un réseau, c’est têtu. Quand le chemin court ne répond pas, il essaie tous les autres. Même le plus long. Même par la mer. Ton relais, c’est le dernier essai de la liste.', go: 'cable' },
    cable: { go: (s) => (did(s, 'gift3') ? 'gift' : 'tele') },
    gift: { who: 'Nell', text: 'J’ai du câble. Vingt mètres. C’est Hery qui me l’avait donné, dans la SAVA. Il avait dit : « On ne sait jamais. » Il savait.', go: 'join' },
    tele: { who: 'Mamy', text: 'J’ai du câble. C’était celui de ma télévision. De toute façon, elle ne montrait que des gens qui parlent.', go: 'join' },
    join: { who: 'Noro (appel)', text: 'Alors un bout sur l’oreille, un bout sur la bouche, et tu me rappelles. Et tu ne plonges pas avec le téléphone. Je le dis parce que je te connais.' },
  },
  plan7: {
    start: { go: (s) => (did(s, 'station') === 'public' || did(s, 'photo') === 'public' ? 'gone' : 'rule') },
    gone: { who: 'Nell', text: 'Attendez. Dans l’Est, des gens ont passé un chant sur leur téléphone, pour faire venir les indris. Les indris sont partis.', go: 'live' },
    rule: { who: 'Nell', text: 'Attendez. Dans l’Est, Tsiory n’avait qu’une règle : « Tu ne provoques rien. » Et là, on va passer un son à des poissons.', go: 'live' },
    live: { who: 'Zaliha', text: 'Tu fais bien de demander. Ici, ce n’est pas un enregistrement. C’est le récif d’à côté, en direct. Les petits poissons rentrent la nuit, et ils se guident beaucoup à l’oreille.', go: 'pass' },
    pass: { who: 'Zaliha', text: 'Au-dessus du rond, ils n’entendent rien. Alors ils passent. On leur met le son des voisins, c’est tout. Et le jour où le rond fait son propre bruit, on coupe.', go: 'vote' },
    vote: { who: 'Zaliha', text: 'L’association a voté. Neuf oui, un non. Le non, c’est mon oncle. Il vote non à tout, c’est sa façon d’être là.', go: 'ear' },
    ear: { who: 'Tiana', text: 'Le-gros-fil-du-large-je-l’ai-recousu-cet-après-midi. Reste-le-tien. L’oreille-côté-vivant. La-bouche-côté-vide. Toi, tu portes le fil. Moi, je tiens la bobine. Et tu nages lentement : les petits ont peur des gens pressés.' },
  },
  live7: {
    start: { who: 'Nell', text: 'Le haut-parleur de Mamy est gros comme une boîte de sardines. Il crache, il siffle. Et puis quelqu’un respire.', go: 'six' },
    six: { who: 'Dera (en direct)', text: 'La six ? …Ici Dera. Comme hier.', go: 'tape' },
    tape: { who: 'Nell', text: 'Dans le Menabe, quelqu’un avait laissé une bande dans l’arbre. Ici, il n’y a pas de bande. Il n’y a qu’un fil, et la mer.', go: 'cold' },
    cold: { who: 'Dera (en direct)', text: 'Vous ne répondez pas. Je sais. J’appelle quand même. …Il fait froid, ici. J’ai mis deux pulls.', go: 'if' },
    if: {
      who: 'Dera (en direct)', text: 'Bon. La phrase habituelle. Si vous m’ent…',
      choices: [
        { tone: 'Toquer', text: '(Deux coups, sur la coque. Doucement.)', fx: { flags: { dera7: 'knock' } }, go: 'a' },
        { tone: 'Faire entendre', text: '(Je plonge le micro du côté vivant, et je le laisse écouter.)', fx: { flags: { dera7: 'reef' } }, go: 'b' },
        { tone: 'Rester', text: '(Je ne fais rien. Je reste là, et je respire.)', fx: { flags: { dera7: 'quiet' } }, go: 'c' },
      ],
    },
    a: { who: 'Dera (en direct)', text: '…Deux coups. Il y a quelqu’un. Moi aussi, je frappais deux fois. Ensuite, je partais avant qu’on ouvre.', go: 'who' },
    b: { who: 'Dera (en direct)', text: '…Il pleut, chez vous ? Non. Attendez. C’est un récif. Je l’avais oublié, celui-là. …Quelqu’un me le fait écouter.', go: 'who' },
    c: { who: 'Dera (en direct)', text: '…C’est drôle. D’habitude, quand personne ne répond, c’est vide. Là, ça respire.', go: 'who' },
    who: { who: 'Dera (en direct)', fx: { clue: 'live7' }, text: 'Ne me dites pas qui. Je n’ai rien préparé. D’habitude, je parle à des machines. C’est plus facile, elles ne sont pas déçues.', go: 'why' },
    why: { who: 'Dera (en direct)', text: 'La six s’est tue avant toutes les autres. Je n’ai jamais su pourquoi. Je dis tous les soirs que j’irai voir. Je l’ai encore dit hier.', go: 'whale' },
    // la phrase entière, que Dera redira plus tard : « Si vous arrivez là-bas avant moi, ne la réparez pas. »
    whale: { who: 'Dera (en direct)', fx: { clue: 'cut7', species: 'baleine' }, text: 'Si vous arrivez là-bas avant moi… [une baleine chante] …la réparez…', go: 'gone' },
    gone: { who: 'Nell', text: 'Et puis plus rien. La baleine a pris un mot, ou deux, au milieu de sa phrase. On ne sait pas lesquels.' },
  },
  told7: {
    start: { who: 'Nell', text: 'Noro. Ça passe. Et je l’ai entendu. En direct.', go: 'who' },
    who: { who: 'Noro (appel)', text: 'Qui ?', go: 'him' },
    him: { who: 'Nell', text: 'Dera. Il a respiré. Il a mis deux pulls. Il parlait à la six.', go: 'rec' },
    rec: { who: 'Noro (appel)', text: '…Tu as enregistré ?', go: 'no' },
    no: { who: 'Nell', fx: { flags: { told7: true } }, text: 'Non. Il aurait fallu lui demander.', go: (s) => (cold(s) ? 'cold' : 'warm') },
    cold: { who: 'Noro (appel)', fx: { trust: { noro: 1 } }, text: '…C’est exactement ce que tu n’aurais pas dit, avant. Je note l’heure.', go: 'exists' },
    warm: { who: 'Noro (appel)', fx: { trust: { noro: 1 } }, text: '…Ça m’énerve. Mais bien. Très bien, même. Ça m’énerve.', go: 'exists' },
    exists: { who: 'Noro (appel)', text: 'Donc la six existe. Il l’appelle tous les soirs, et depuis mars, son appel tombait dans un fil coupé. Ça fait cinq mois qu’il parle à un poisson.' },
  },

  // --- l'aube
  dawn7: {
    start: { go: (s) => (reef(s) === 'refuse' ? 'low' : 'high') },
    high: { who: 'Rado', text: 'Je n’ai pas dormi. Je n’ai pas rallumé non plus. …Les voiles ? Elles sont d’origine. Jamais servi.', go: 'never' },
    never: { who: 'Mamy', text: 'Vingt ans de bateau, et personne ne lui a jamais demandé s’il savait nager. Nell, prends cette corde. Tire quand je le dis.' },
    low: { who: 'Mamy', text: 'Rado nous a fait passer du café. Il n’est pas fâché, il est vexé. C’est plus long, mais ça se soigne.', go: 'sail' },
    sail: { who: 'Mamy', text: 'Le vent se lève. C’est le meilleur, celui-là : il n’a encore servi à personne. Prends la corde. Tire quand je le dis.' },
  },

  // --- deux mois plus tard
  months7: {
    start: { go: (s) => ({ open: 'a', refuse: 'b', share: 'c' })[reef(s)] },
    a: { who: 'Mamy', text: 'Quatorze bateaux. Le bateau de surveillance est arrivé tout de suite, avec son moteur neuf. Il surveille très bien. Il surveille quatorze ancres.', go: 'a2' },
    a2: { who: 'Mamy', text: 'Il y a un deuxième rond. Zaliha a rendu la clé du local. Elle a dit : « Je compte les poissons. Pas les bateaux. »', go: 'a3' },
    a3: {
      who: 'Mamy', text: 'Moi, je n’ai rien dit. J’aurais bien aimé que ce soit quelqu’un d’autre qui commence.',
      choices: [
        { tone: 'Sincère', text: 'Alors je commence. On reprend son plan. Je vais le dire à Rado, et m’excuser auprès d’elle.', fx: { flags: { repaired7: true }, trust: { zaliha: 2, mamy: 1 }, world: { autonomy: 1 }, after: ['recif', 'Il y avait quatorze ancres et un deuxième rond. On est revenus au plan de Zaliha : des bouées, et plus de place réservée. Elle a repris la clé du local.'] }, go: 'a4' },
        { tone: 'Direct', text: 'On a quand même un bateau de surveillance.', fx: { flags: { repaired7: false }, trust: { zaliha: -1, mamy: -1 }, after: ['recif', 'Le bateau de surveillance fait sa ronde entre quatorze ancres. Il y a un deuxième rond. Zaliha a rendu la clé du local.'] }, go: 'a5' },
      ],
    },
    a4: { who: 'Mamy', text: 'Rado a dit oui avant la fin de ta phrase. Il dort mieux, il dit. Zaliha a dit : « J’ai déjà les bouées. Je les ai commandées le lendemain, par principe. »' },
    a5: { who: 'Mamy', text: 'Oui. Il est très beau. Il fait un bruit de bateau.' },
    b: { who: 'Zaliha', text: 'Regarde-moi cette baie. Personne. On dort bien. Les bateaux sont partis jeter l’ancre derrière l’îlot.', go: 'b2' },
    b2: { who: 'Zaliha', text: 'Derrière l’îlot aussi, il y a du corail. Je le sais, je l’ai compté. Et ma barque est toujours sur le sable : pas de moteur, pas de ronde.', go: 'b3' },
    b3: {
      who: 'Zaliha', text: 'J’ai dit merci trop vite, l’autre soir. Refuser, c’était bien. Mais après, il fallait un « et ». Il était dans mon cahier depuis trois ans, et ce soir-là, je ne l’ai pas rouvert.',
      choices: [
        { tone: 'Sincère', text: 'On le rouvre ? Vos bouées, vos règles. Je viens avec vous le poser devant Rado.', fx: { flags: { repaired7: true }, trust: { zaliha: 1, rado: 2 }, world: { autonomy: 1 }, after: ['recif', 'Les bateaux chassés d’ici avaient jeté l’ancre ailleurs. Rado a payé les bouées sans rien demander, sauf une chaise.'] }, go: 'b4' },
        { tone: 'Ferme', text: 'Au moins, ici, c’est propre.', fx: { flags: { repaired7: false }, trust: { zaliha: -1 }, after: ['recif', 'La baie est vide, et la barque de Zaliha aussi. Les bateaux ont jeté l’ancre derrière l’îlot, sur un autre corail.'] }, go: 'b5' },
      ],
    },
    b4: { who: 'Zaliha', text: 'Il a dit oui. Sans condition. …Si, une : il veut une chaise. Une chaise, je peux négocier.' },
    b5: { who: 'Zaliha', text: 'Oui. C’est propre. Comme une assiette, quand il n’y a rien dedans.' },
    c: { who: 'Zaliha', fx: { after: ['recif', 'Deux mois de papiers, et quatre bouées. Le « Silence » fait la queue comme tout le monde. Le mardi, il emmène l’infirmière et l’école, à la voile.'] }, text: 'Deux mois de papiers. Onze signatures, dont celle de mon oncle, il a signé « non ». Et quatre bouées, là, sur le sable. C’est pour ce matin.', go: 'c2' },
    c2: { who: 'Mamy', text: 'J’ai perdu deux clients. Ceux qui jetaient l’ancre en téléphonant. Rado râle déjà : il a payé, et il fera la queue. Il a demandé à quelle heure elle commence, pour arriver en avance.', go: 'c3' },
    c3: { who: 'Zaliha', text: 'Et le mardi, le « Silence » emmène l’infirmière et l’école. À la voile. Les enfants adorent. L’infirmière est malade.' },
  },
  buoys7: {
    start: { who: 'Zaliha', text: 'Une bouée, ça retient le bateau par le nez. Le reste tourne avec le vent. Donc on ne regarde pas la bouée. On regarde le rond autour.', go: 'how' },
    how: { who: 'Mamy', text: 'Tu choisis l’endroit, et moi je fais le tour. Si on touche du brun, on recommence. Une bouée, ça se déplace. Un corail, non.' },
  },
  laid7: {
    start: { who: 'Zaliha', text: 'Trois. La quatrième, on la garde pour le gros temps. Pour ceux qui cherchent un abri et qui n’ont pas le choix.', go: 'mamy' },
    mamy: { who: 'Mamy', text: '…Celle-là, c’est moi qui la garde.' },
  },
  listen7: {
    start: { go: (s) => (buoyed(s) ? 'some' : 'none') },
    some: { who: 'Mamy', text: 'Tiens, mets le casque. C’est le rond. Écoute bien, il ne faut pas le rater.', go: 'three' },
    three: { who: 'Nell', text: 'Tac. …Tac tac. …Tac.', go: 'four' },
    four: { who: 'Mamy', text: 'Quatre crevettes. Le corail, ce sera long, plus long que moi. Mais il y a quelqu’un qui a emménagé.' },
    none: { who: 'Mamy', text: 'Tiens, mets le casque. C’est le rond.', go: 'zero' },
    zero: { who: 'Nell', text: 'Il n’y a rien.', go: 'know' },
    know: { who: 'Mamy', text: 'Non. Mais avant, je croyais que c’était la pile. Maintenant, je sais ce que j’écoute.' },
  },
  ripple7: {
    start: { go: (s) => (closed(s) ? 'zaly' : 'hery') },
    hery: { who: 'Hery (message)', text: 'Nell, c’est Hery. Ta fleur a pris. J’ai cueilli la gousse sans toi. Elle est en malle, dans la laine. Elle, au moins, elle sait attendre.', go: 'sah' },
    zaly: { who: 'Zaly (message)', text: 'C’est Zaly. Ta fleur a pris, celle que tu as faite avec tes gros doigts. Papa a cueilli la gousse. Il a dit de ne pas te le dire. Voilà, je ne te l’ai pas dit.', go: 'sah' },
    sah: { go: (s) => (closed5(s) ? 'far' : 'near') },
    far: { who: 'Saholy (message)', text: 'Nell, c’est Saholy. J’ai hésité à t’appeler. Et puis je me suis dit que c’était peut-être le bon endroit pour toi : là-bas, il n’y a rien à prendre.', go: 'south' },
    near: { who: 'Saholy (message)', text: 'Nell, c’est Saholy. Je descends dans le Sud, chez des amis. Je leur rapporte des photos. Il reste une place dans la voiture, entre deux bidons.', go: 'south' },
    south: { who: 'Saholy (message)', fx: { clue: 'south7' }, text: 'Ils ont une machine à toi, je crois. Une vieille. Elle ne répond pas. Quand j’ai demandé si elle était cassée, tout le monde a regardé ailleurs. Viens. Mais viens doucement.' },
  },
};

export const THOUGHTS7 = {
  bay7: 'Du bleu, du vert, du blanc, du brun. On dirait que quelqu’un a renversé une boîte de peinture, et que personne n’a osé essuyer.',
  fish7: 'Des poissons rangés par taille, comme pour une photo de classe. Le plus petit a l’air de savoir quelque chose.',
  board7: '« RÉCIF : ON REGARDE, ON NE MARCHE PAS. » Et dessous : « Les chaises de l’association sont comptées. »',
  boat7: 'Une barque de surveillance sans moteur. Sur le côté, on a peint : « ON VOUS VOIT ». C’est surtout un espoir.',
  dugout7: 'Une pirogue retournée. Dessous, un chat, et deux sandales qui ne se connaissent pas.',
  crackle7: 'Je connais ce bruit. À la mangrove, il s’arrêtait une minute. Ici, il ne s’arrête pas. C’est comme nager dans une poêle, mais en très joli.',
  parrot7: 'Un poisson-perroquet. Il croque le corail, il digère, et derrière lui il neige. C’est donc ça, le sable.',
  clown7: 'Deux poissons-clowns me chargent. Ils font la taille de ma main. Je recule.',
  turtle7: 'Elle broute. Elle a des yeux de dame qui a élevé beaucoup d’enfants. Je reste loin, et je lui laisse le chemin de la surface.',
  breath7: 'Elle est montée, elle a pris une seule bouffée d’air, et elle est redescendue. Aucun mot de trop.',
  fade7: 'Les étincelles s’espacent. Le corail devient gris. Je baisse la voix, et je ne parlais pas.',
  empty7: 'Encore un endroit où il n’y a rien. À force, je commence à avoir le métier.',
  heartName7: 'Il y a un seul bruit, ici. C’est mon cœur. Celui-là, il est signé.',
  heartNum7: 'Il y a un seul bruit, ici. C’est mon cœur. 287.',
  heartKept7: 'Il y a un seul bruit, ici. C’est mon cœur. Celui-là n’est dans aucune archive.',
  mic7: 'Le micro. Une boule de cuivre, une plaque VATO, une petite lampe qui clignote. Il va très bien. Il écoute de toutes ses forces.',
  works7: 'Deux coups sur la coque, là-haut. Mamy m’a entendu. Le micro marche. C’est le récif qui ne dit plus rien.',
  glow7: 'Je l’avais vu de la pirogue, chez Fara. Je n’avais jamais été dedans. Quand je bouge les bras, j’ai des ailes.',
  small7: 'Ils sont transparents, grands comme un ongle. Ils arrivent du large, et ils cherchent une adresse.',
  fast7: 'J’ai nagé trop vite. Ils ont filé. Ils reviennent déjà, ils ne sont pas rancuniers.',
  closedRaised: 'La dernière fois, il avait levé la main, de l’autre côté de l’eau. Je ne savais pas quoi en faire. Je l’ai gardée.',
  closedTurned: 'La dernière fois, il m’avait tourné le dos, de l’autre côté de l’eau. Ce soir, il ne savait pas que c’était moi.',
  wall7: 'À six ans, je croyais que l’horizon était un mur. Ce matin, il s’est poussé.',
  masts7: 'Quatorze bateaux. De loin, on dirait une forêt. De près, on entend les moteurs des frigos.',
  bare7: 'Pas un mât. La barque de l’association est tirée sur le sable. Il y a déjà une poule dedans.',
  buoys7t: 'Quatre bouées jaunes sur le sable. Quelqu’un a dessiné un sourire sur la plus petite.',
};

/** Les quatre signes de plongée. `is` : ce qu'il veut dire ; `not` : ce qu'on croit. */
export const SIGNS = {
  ok: { is: 'Tout va bien', how: 'Le pouce et l’index font un rond.' },
  look: { is: 'Regarde', how: 'Deux doigts partent des yeux.' },
  slow: { is: 'Doucement', how: 'La main à plat, qui descend.' },
  up: { is: 'On remonte', how: 'Le pouce levé. Ça ne veut pas dire « super ».' },
};
/** Ce que Tiana demande, et ce qu'elle fait quand on se trompe. */
export const QUIZ = [
  { ask: 'Tiana te regarde, l’air inquiet. Tout va bien. Dis-le.', ok: 'ok', no: { up: 'Tiana t’attrape par le bras et te remonte jusqu’à la plage. Tu étais pourtant content.', slow: 'Tiana ralentit. Elle attend. Elle a l’air encore plus inquiet.', look: 'Tiana regarde. Il n’y a rien. Elle te regarde, toi.' } },
  { ask: 'Une tortue ! Tiana ne l’a pas vue.', ok: 'look', no: { ok: 'Tiana est contente que tout aille bien. La tortue s’en va.', up: 'Tiana te remonte. La tortue vous regarde partir.', slow: 'Tiana ralentit. La tortue aussi. Personne ne se voit.' } },
  { ask: 'Tu n’as presque plus d’air.', ok: 'up', no: { ok: '« Tout va bien », dit ta main. Ton visage dit autre chose.', look: 'Tiana regarde. C’est joli, en effet. Mais l’air ?', slow: 'Doucement, oui. Mais vers où ?' } },
];

/** Où poser les bouées, au troisième acte. `ok` : le bateau peut tourner sans toucher le corail. */
export const SWING = 8;
export const MOORS = [{ x: -46, z: 22 }, { x: -21, z: 30, ok: true }, { x: 18, z: -3, ok: true }, { x: 30, z: 14 }, { x: 50, z: 17, ok: true }];
