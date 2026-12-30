// Chapitre 6, les Tsingy : « Le passage étroit ». Même format que dialogues.js.
// La cinquième station VATO est ici, dans la pierre. Elle ne garde pas une chanson : elle garde les promesses.
import { closed5 } from './chapitre5.js';

const did = (s, id) => s.flags[id];
const path = (s) => did(s, 'path') ?? 'long';
/** Toky ne guide plus quelqu'un qui n'a pas écouté, tant que rien n'a été réparé. */
export const closed6 = (s) => did(s, 'path') === 'short' && !did(s, 'repaired6');

export const TALKS6 = {
  // --- au pied du mur
  tokyMeet: {
    start: { go: (s) => (closed5(s) ? 'cold' : 'warm') },
    cold: { who: 'Toky', fx: { met: 'toky' }, text: 'Nell. Saholy m’a prévenu. Elle a dit : « Il écoute. Souvent après. » Dans la pierre, je préfère avant.', go: 'word' },
    warm: { who: 'Toky', fx: { met: 'toky', trust: { toky: 1 } }, text: 'Nell. Saholy m’a dit : « Il écoute. » C’est rare, chez quelqu’un qui arrive avec un micro.', go: 'word' },
    word: {
      who: 'Toky', text: 'Tu sais ce que ça veut dire, « tsingy » ?',
      choices: [
        { tone: 'Au hasard', text: 'Un endroit très pointu ?', go: 'mean' },
        { tone: 'Honnête', text: 'Non. Racontez-moi.', fx: { trust: { toky: 1 } }, go: 'mean' },
      ],
    },
    mean: { who: 'Toky', text: 'Là où on ne marche pas pieds nus. J’ai quand même vu arriver un monsieur, l’an dernier, avec une seule sandale.', go: 'left' },
    left: { who: 'Nell', text: '…La gauche ?', go: 'shoes' },
    shoes: { who: 'Toky', fx: { clue: 'leftSandal' }, text: 'La gauche. Je lui ai prêté des chaussures. Il me les a rendues cirées, avec un mot d’excuse dedans. Il est resté trois jours dans la pierre. Il est ressorti plus petit.', go: 'parcel' },
    parcel: { who: 'Toky', text: 'Et ça, c’est arrivé pour toi, de Tana, par le taxi-brousse. Le chauffeur l’a gardé sur ses genoux. Ça sent la mangue.', go: 'key' },
    key: { who: 'Nell', fx: { flags: { key6: true }, clue: 'key6' }, text: 'C’est la clé de la pièce du fond. Et un mot de ma mère : « L’armoire penche. Mange. »', go: 'rules' },
    rules: { who: 'Toky', text: 'Trois règles. Tu restes attaché. Tu touches la pierre avant de t’appuyer dessus. Et quand je dis non, on en discute après, en bas. Va voir Mirana, elle t’équipe.' },
  },
  miranaMeet: {
    start: { who: 'Mirana', fx: { met: 'mirana' }, text: 'Mirana, apprentie guide. Depuis quatre ans. Il dit que je suis presque prête. Il le dit depuis trois ans.', go: 'belt' },
    belt: {
      who: 'Mirana', text: 'Lève les bras. Voilà. Deux longes : la bleue, la rouge. Tu en déplaces une, puis l’autre. Jamais les deux dans le vide.',
      choices: [
        { tone: 'Curieux', text: 'C’est toi qui entretiens les câbles ?', fx: { trust: { mirana: 1 } }, go: 'cables' },
        { tone: 'Nerveux', text: 'Il y a beaucoup de vide ?', go: 'void' },
      ],
    },
    cables: { who: 'Mirana', text: 'Tous. Après chaque saison des pluies. Je les connais par leur prénom. Celui-là, c’est Bruno, il grince.' },
    void: { who: 'Mirana', text: 'Trente mètres, par endroits. Après, on arrête de compter. Ça n’apprend plus rien. Et si un câble grince, c’est Bruno. Il est solide, il aime juste qu’on le sache.' },
  },
  hello: {
    start: { who: 'Toky', text: 'Avant d’entrer, on se présente. Claque la langue, une fois, en face du mur. Et surtout, tais-toi après.' },
  },
  answered: {
    start: { who: 'Toky', text: 'Elle t’a répondu tout de suite : elle est tout près. Retiens ça. Ce qui répond vite est bouché. Ce qui répond tard est long.', go: 'none' },
    none: { who: 'Nell', text: 'Et si rien ne répond ?', go: 'sky' },
    sky: { who: 'Toky', text: 'Alors il n’y a plus de pierre. Il y a un trou. Tu n’y mets pas le pied, et tu ne me demandes pas comment je le sais.', go: 'pluie' },
    pluie: { who: 'Toky', text: 'Les pluies ont déplacé mes repères. Aujourd’hui, on y va à l’oreille. C’est toi, l’homme des sons, non ? Passe devant.' },
  },

  // --- le choix
  fissure: {
    start: { who: 'Toky', text: 'Voilà le nœud. À gauche, la fente. Vingt minutes, et on y est. Mais elle a bougé pendant les pluies, je ne l’aime plus.', go: 'long' },
    long: { who: 'Toky', text: 'Par en haut, trois heures. Du câble, du vide, et un endroit pour s’asseoir. Moi, je prends par en haut.', go: 'night' },
    night: { who: 'Mirana', text: 'La nuit tombe dans trois heures et demie.', go: 'pick' },
    pick: {
      who: 'Toky', text: 'Je t’ai dit ce que je ferais. À toi de dire ce que tu fais.',
      choices: [
        { tone: 'Vite', text: 'Par la fente. On y sera avant la nuit.', fx: { flags: { path: 'short' }, trust: { toky: -2, mirana: -1 }, world: { integrity: -1 }, decision: ['passage', 'Dans les Tsingy, j’ai pris la fente fragile pour gagner deux heures. Toky avait dit ce qu’il en pensait.'] }, go: 'a' },
        { tone: 'Patient', text: 'Par en haut, avec vous. La fente a l’air fatiguée.', fx: { flags: { path: 'long' }, trust: { toky: 2 }, world: { integrity: 1 }, decision: ['passage', 'Dans les Tsingy, j’ai suivi Toky par le long chemin, et laissé la fente tranquille.'] }, go: 'b' },
        { tone: 'Curieux', text: 'Il n’y a pas un troisième chemin ?', fx: { flags: { path: 'bridge' }, trust: { toky: 1, mirana: 2 }, world: { autonomy: 1 }, decision: ['passage', 'Dans les Tsingy, j’ai demandé s’il existait un troisième chemin. Il existait. Il lui manquait trois planches.'] }, go: 'c' },
      ],
    },
    a: { who: 'Toky', text: 'Bien. Alors je passe devant, et tu fais exactement ce que je fais. Mirana, tu gardes l’entrée. Au moins un de nous aura été raisonnable.' },
    b: { who: 'Toky', text: 'Elle est fatiguée, oui. Elle tient debout depuis plus longtemps que tout le monde ici. Viens, c’est l’heure où la lumière est bonne.' },
    c: { who: 'Mirana', text: 'Il y a la vieille passerelle.', go: 'c2' },
    c2: { who: 'Toky', text: 'Elle est fermée.', go: 'c3' },
    c3: { who: 'Mirana', text: 'Elle est fermée parce que personne ne l’a vérifiée. J’ai demandé onze fois. J’ai même les planches.', go: 'c4' },
    c4: { who: 'Toky', text: '…Vérifiez. Je tiens la corde. Et s’il y en a une seule qui vous déplaît, on rentre, et je ne veux pas entendre soupirer.' },
  },

  // --- la fente
  crackIn: {
    start: { who: 'Toky', text: 'Tu avances quand elle se tait. Si elle craque, tu ne bouges plus. Tu ne respires même plus, si tu sais faire.' },
  },
  crackFall: {
    start: { who: 'Toky', text: 'Rien de cassé ? Toi, je veux dire.', go: 'mic' },
    mic: { who: 'Nell', text: 'Non. Mais la bonnette du micro est dessous. Et la moitié du câble.', go: 'below' },
    below: { who: 'Toky', text: 'Le passage aussi, est dessous. Les sifakas descendaient boire par là. Ils feront le tour. C’est long, le tour, avec un petit sur le dos.', go: 'door' },
    door: { who: 'Toky', text: 'Je t’emmène jusqu’à la porte. Après, tu iras sans moi. Je ne guide pas quelqu’un qui m’écoute seulement quand il a peur.' },
  },

  // --- par en haut
  ledge: {
    start: { who: 'Toky', text: 'Ici, on ne lâche jamais le câble. À chaque piton : la bleue, puis la rouge. Et tu regardes tes pieds. La vue sera encore là dans cinq minutes.' },
  },
  view: {
    start: { who: 'Toky', text: 'Assieds-toi. C’est gratuit, et c’est la meilleure heure.', go: 'sifaka' },
    sifaka: { who: 'Toky', fx: { species: 'sifaka' }, text: 'Regarde en face, sur les pointes. Des sifakas. Ils sautent là-dessus toute la journée, pieds nus. Personne ne leur a expliqué le mot.', go: 'wire' },
    wire: { who: 'Nell', text: 'Il y a un fil, là-bas. Il va de pic en pic.', go: 'south' },
    south: { who: 'Toky', fx: { clue: 'southWire', trust: { toky: 1 } }, text: 'Le fil de VATO. Il part vers le sud. Ma mère dit qu’avant, il chantait. Il ne chante plus. Ou alors, c’est le sud qui ne répond pas.', go: 'why' },
    why: {
      who: 'Toky', text: 'Tu as trois heures dans les jambes, et tu n’as pas demandé une seule fois si on arrivait bientôt.',
      choices: [
        { tone: 'Drôle', text: 'Je l’ai pensé très fort.', go: 'loud' },
        { tone: 'Simple', text: 'Ici, je ne sais pas où regarder.', fx: { trust: { toky: 1 } }, go: 'where' },
      ],
    },
    loud: { who: 'Toky', text: 'Je sais. J’entends les gens penser. C’est l’écho.' },
    where: { who: 'Toky', text: 'Regarde petit. Tu vois l’herbe, dans la fissure ? Elle a trouvé trois grains de terre en deux siècles. Elle est très fière.' },
  },
  planks: {
    start: { who: 'Mirana', text: 'Tu toques sur chaque planche. Une bonne planche, ça chante. Une pourrie, ça fait « tok ». Comme quelqu’un qui s’excuse.', go: 'mark' },
    mark: { who: 'Mirana', text: 'Trois planches neuves, pas une de plus : je les ai montées sur mon dos. Alors on ne se trompe pas.' },
  },
  bridged: {
    start: { who: 'Toky', text: 'Les boulons de gauche ?', go: 'yes' },
    yes: { who: 'Mirana', text: 'Serrés. Et j’ai doublé le hauban du fond. Il était tout seul, depuis le début.', go: 'four' },
    four: { who: 'Toky', text: '…Je passe ici depuis vingt ans, et je n’avais pas vu qu’il était tout seul.', go: 'lead' },
    lead: { who: 'Toky', fx: { trust: { mirana: 1 }, flags: { guide6: true } }, text: 'Demain, le groupe de huit heures, c’est toi qui l’ouvres. Ne dis rien. Si tu dis quelque chose, je change d’avis.', go: 'quiet' },
    quiet: { who: 'Nell', text: 'Elle n’a rien dit. Elle a traversé toute la passerelle en souriant avec les épaules.' },
  },

  // --- la chambre
  dark: {
    start: { go: (s) => (path(s) === 'short' ? 'alone' : 'both') },
    both: { who: 'Toky', fx: { species: 'roussette' }, text: 'Éteins ta lampe. Elles dorment, là-haut, et la lumière leur fait mal. Pour voir, tu fais comme elles : tu claques la langue, et tu regardes avec les oreilles.', go: 'after' },
    after: { who: 'Toky', text: 'Doucement. Et jamais deux fois de suite : tu effacerais la réponse. Je suis derrière toi.' },
    alone: { who: 'Toky', fx: { species: 'roussette' }, text: 'Je m’arrête ici. Éteins ta lampe : elles dorment, là-haut, et elles ne t’ont rien fait. Tu claques la langue, comme elles, et tu écoutes. Toi.' },
  },
  lockStone: {
    start: { who: 'Nell', text: 'Un mot, gravé au-dessus de la serrure : « Elle parle la première. Laisse-la finir. »', go: 'key' },
    key: { who: 'Nell', text: 'La clé de la pièce du fond tourne sans forcer. Vingt-cinq ans sous une armoire, et elle tourne.' },
  },
  register: {
    start: { who: 'Voix de Dera', fx: { world: { network: 1 }, clue: 'station5' }, text: 'Si vous m’entendez, vous avez attendu que la pierre ait fini. C’était tout le mécanisme. Presque personne n’y arrive. On répond toujours trop tôt.', go: 'vato' },
    vato: { who: 'Voix de Dera', text: 'Vato, c’est la pierre. Nous l’avions choisie parce qu’elle garde. J’ai mis longtemps à comprendre qu’on l’avait surtout choisie parce qu’elle rend.', go: 'book' },
    book: { who: 'Voix de Dera', fx: { clue: 'register' }, text: 'Ici, pas de chanson. Quatre cent douze personnes nous ont prêté une voix. Une tablette par personne. Et sur chaque tablette, ce que nous avons promis.', go: 'true' },
    true: { who: 'Voix de Dera', text: 'J’ai fermé les stations parce que des promesses avaient été cassées. Ce que je n’ai dit à personne, c’est que j’avais cessé de les relire. C’est moi qui les ai cassées en premier.', go: 'one' },
    one: { go: (s) => (path(s) === 'short' ? 'half' : 'vony') },
    vony: { who: 'Voix de Vony', fx: { clue: 'vonyVoice' }, text: 'Numéro un. Vony. C’est moi qui monte leurs batteries sur ma tête, alors je siffle. Vous pourrez le faire entendre le jour où quelqu’un me le rapportera. Et je veux qu’il ait mangé avant.', go: 'line' },
    half: { who: 'Voix de Vony', fx: { clue: 'vonyHalf' }, text: 'Numéro un. Vony. C’est moi qui monte leurs… alors je sif… le jour où quelqu’un…', go: 'cut' },
    cut: { who: 'Nell', text: 'Le câble. Celui qui est resté sous les pierres. Sa voix passait dedans.', go: 'line' },
    line: { who: 'Voix de Dera', text: 'Maintenant, relisez-les à ma place, voulez-vous ? Et cherchez la ligne 287. Elle attend quelqu’un depuis vingt-cinq ans.' },
  },
  heart: {
    start: { who: 'Nell', text: '« 287. Un cœur, à sept mois. Pièce du fond, Tana. Accord de la mère. » Et dans la dernière colonne : « À redemander à l’intéressé, quand il saura répondre. »', go: 'me' },
    me: { who: 'Nell', fx: { clue: 'line287' }, text: 'C’est moi.', go: 'dera' },
    dera: { who: 'Voix de Dera', text: 'J’ai noté votre adresse au dos d’une photo, pour ne pas oublier de vous poser la question. Puis j’ai oublié la photo. Je vous la pose maintenant, avec du retard. Est-ce que vous nous le prêtez ?', go: 'pick' },
    pick: {
      who: 'Nell', text: 'Ça fait des mois que je demande aux gens s’ils veulent bien. C’est la première fois qu’on me le demande à moi.',
      choices: [
        { tone: 'Avec mon nom', text: 'Oui. Et on peut écrire « Nell » en face.', fx: { flags: { heart: 'name' }, consent: { heart: 'oui' }, world: { visibility: 1 }, decision: ['coeur', 'On m’a demandé si on pouvait garder le bruit de mon cœur. J’ai dit oui, avec mon nom.'] }, go: 'a' },
        { tone: 'Sans mon nom', text: 'Oui. Mais laissez le numéro, pas le nom.', fx: { flags: { heart: 'number' }, consent: { heart: 'anonyme' }, world: { integrity: 1 }, decision: ['coeur', 'On m’a demandé si on pouvait garder le bruit de mon cœur. J’ai dit oui, et j’ai laissé seulement le numéro.'] }, go: 'b' },
        { tone: 'Non', text: 'Non. Celui-là, je le garde.', fx: { flags: { heart: 'kept' }, consent: { heart: 'non' }, world: { autonomy: 1 }, decision: ['coeur', 'On m’a demandé si on pouvait garder le bruit de mon cœur. J’ai dit non. On ne m’a pas demandé pourquoi.'] }, go: 'c' },
      ],
    },
    a: { who: 'Nell', text: 'J’écris mon nom dans la case. Mon écriture tremble. Quatre lettres, et je m’y reprends à deux fois.', go: 'end' },
    b: { who: 'Nell', text: 'Je laisse « 287 ». C’est un joli numéro. Il ne dit rien à personne, et moi, je sais.', go: 'end' },
    c: { who: 'Nell', text: 'Je retourne la tablette, côté lisse. Elle reste à sa place. Il y a juste un silence à la ligne 287.', go: 'end' },
    end: { go: (s) => (path(s) === 'short' ? 'solo' : 'chosen') },
    solo: { who: 'Nell', text: 'Je croyais que le signal m’avait choisi. En fait, je suis dans une liste. Quatre cent onze personnes attendent qu’on leur demande, elles aussi.' },
    chosen: { who: 'Toky', text: 'Alors c’est toi, l’élu ?', go: 'num' },
    num: { who: 'Nell', text: 'Je suis le 287.', go: 'less' },
    less: { who: 'Toky', text: 'C’est mieux. Il y a moins de travail. Enfin, il y en a quatre cent onze autres, à qui il faut aller demander.' },
  },

  // --- trois semaines plus tard
  weeks: {
    start: { go: (s) => ({ short: 'a', long: 'b', bridge: 'c' })[path(s)] },
    a: { who: 'Toky', text: 'La fente est fermée. Les sifakas font le tour : deux heures, avec les petits accrochés. Une femelle a essayé de passer quand même. Elle est restée devant les pierres un bon moment.', go: 'a2' },
    a2: {
      who: 'Toky', text: 'Je ne te raconte pas ça pour que tu baisses la tête. Je te le raconte parce que tu y étais.',
      choices: [
        { tone: 'Sincère', text: 'On peut dégager un passage pour eux ? Je porte les pierres.', fx: { flags: { repaired6: true }, trust: { toky: 2, mirana: 1 }, world: { integrity: 1 }, after: ['passage', 'La fente s’est refermée derrière moi. On a rouvert une petite porte, pierre par pierre. Pas pour nous : pour les sifakas.'] }, go: 'a3' },
        { tone: 'Direct', text: 'On a quand même trouvé le registre.', fx: { flags: { repaired6: false }, trust: { toky: -2 }, after: ['passage', 'On a trouvé le registre deux heures plus tôt. La fente est fermée, et les sifakas font le tour.'] }, go: 'a4' },
      ],
    },
    a3: { who: 'Toky', text: 'Pas toutes. Il y en a qui portent les autres. Tu toqueras avant de tirer. Tu vois, tu apprends dans le mauvais ordre, mais tu apprends.' },
    a4: { who: 'Toky', text: 'Oui. Il attendait depuis vingt-cinq ans. Il n’était pas à deux heures près. Va voir ma mère, elle t’attend. Elle, elle t’attend.' },
    b: { who: 'Toky', fx: { after: ['passage', 'La fente n’a pas bougé. Une classe est montée s’asseoir au belvédère. Onze secondes de silence : c’est un record.'] }, text: 'La fente est tranquille. J’ai emmené une classe à l’endroit où on s’assoit. Trente-deux enfants. Ils se sont tus onze secondes. C’est un record, je l’ai noté.', go: 'b2' },
    b2: { who: 'Toky', text: 'Et le registre est au sec. On lit une tablette par soir, avec ceux du village. On retrouve des gens. Va voir ma mère. Elle a mis une robe.' },
    c: { who: 'Mirana', fx: { after: ['passage', 'La vieille passerelle a rouvert. C’est Mirana qui fait passer les groupes. Toky ferme la marche, il dit que c’est pour la vue.'] }, text: 'Quarante-deux personnes sur ma passerelle, et quarante-deux de l’autre côté. J’ai compté deux fois. Toky a traversé en dernier, les yeux fermés. Il dit que c’était le soleil.', go: 'c2' },
    c2: { who: 'Mirana', text: 'Il m’a donné son sifflet. Il a dit « c’est un prêt ». Il a gravé mon nom dessus. Va voir Vony, elle a mis une robe exprès.' },
  },
  vony: {
    start: { who: 'Vony', fx: { met: 'vony' }, text: 'C’est toi qui as trouvé ma tablette ? Tu as mangé ?', go: 'ate' },
    ate: {
      who: 'Vony', text: 'Attention, je vois tout. J’ai élevé Toky, il mentait très mal.',
      choices: [
        { tone: 'Franc', text: 'Un biscuit. Ce matin.', fx: { trust: { vony: 1 } }, go: 'eat' },
        { tone: 'Poli', text: 'Oui, oui, merci.', go: 'lie' },
      ],
    },
    eat: { who: 'Vony', text: 'Un biscuit, ce n’est pas manger, c’est patienter. Tiens. Du riz, et du poisson du fleuve. On parlera quand le bol sera vide.', go: 'then' },
    lie: { who: 'Vony', text: '…Le même « oui, oui » que Toky. Tiens. Du riz, et du poisson du fleuve. On parlera quand le bol sera vide.', go: 'then' },
    then: { who: 'Vony', fx: { clue: 'vonyStory' }, text: 'J’ai porté cette station là-haut, morceau par morceau, sur ma tête. Le grand poli voulait m’enregistrer. J’ai dit : « Moi ? Je ne sais que siffler. » Il a répondu : « Alors ce sera le numéro un. »', go: 'gone' },
    gone: { who: 'Vony', text: 'Après, ils sont partis. Il m’avait promis de revenir me la faire entendre. L’an dernier, il est venu jusqu’à la porte. Il a laissé des chaussures cirées, et il n’a pas osé frapper.', go: 'play' },
    play: { who: 'Vony', text: 'Alors c’est toi qui la rapportes. Fais-la entendre là-bas, devant le mur. C’est à elle que je sifflais, moi. Pas à la machine.' },
  },
  whistled: {
    start: { go: (s) => (path(s) !== 'short' ? 'whole' : did(s, 'repaired6') ? 'mend' : 'miss') },
    whole: { who: 'Vony', fx: { trust: { vony: 1 } }, text: 'J’avais trente-deux ans. Écoute-moi ça. J’avais du souffle, et une batterie sur la tête.', go: 'free' },
    free: { who: 'Vony', text: 'Voilà. Quelqu’un me l’a rapportée, et il avait mangé. Tu peux la faire entendre à qui tu veux, maintenant. C’était ça, le marché.' },
    mend: { who: 'Vony', fx: { trust: { vony: 1 } }, text: 'Il manque la fin. C’était la meilleure partie. …Bon. Pousse-toi, je vais la refaire.', go: 'again' },
    again: { who: 'Nell', text: 'Elle a sifflé la fin. Un peu plus bas, un peu plus lentement. Vingt-cinq ans de différence, et pas une fausse note. La pierre a répondu aux deux.', go: 'both' },
    both: { who: 'Vony', text: 'Voilà. Maintenant elle est entière. Tu peux la faire entendre à qui tu veux. Quelqu’un me l’a rapportée, et il avait mangé.' },
    miss: { who: 'Vony', text: 'Il manque la fin. …Ce n’est pas grave. Je la connais. Mais je croyais que je l’entendrais.', go: 'miss2' },
    miss2: { who: 'Nell', text: 'Elle n’a rien reproché à personne. Elle a repris le bol. Je l’ai suivie des yeux jusqu’à la porte.' },
  },
  ripple6: {
    start: { who: 'Neny (appel)', text: 'Nell ! L’armoire penche, et ta tante dit que c’est un style. Alors ? Elle ouvrait quoi, ma clé ?', go: 'heart' },
    heart: { who: 'Nell', text: 'Neny. Il y a vingt-cinq ans, tu as laissé Dera enregistrer un cœur.', go: 'oh' },
    oh: { who: 'Neny (appel)', text: '…Tu avais le hoquet. Pendant une heure. Ils ont recommencé quatre fois. Le grand poli a dit : « On lui demandera quand il sera grand. » J’ai dit : « Bon courage, il ne répond déjà pas. »', go: 'so' },
    so: { go: (s) => ({ name: 'a', number: 'b', kept: 'c' })[did(s, 'heart')] ?? 'b' },
    a: { who: 'Neny (appel)', fx: { after: ['coeur', 'Ma mère a appelé trois voisines. Mon cœur, avec mon nom. Elle veut l’entendre à Noël, avec toute la famille. J’ai peut-être répondu trop vite.'] }, text: 'Et tu as dit oui ? Avec ton nom ? Attends, je le dis à la voisine. …Elle pleure. Elle pleure pour tout, mais quand même.', go: 'sea' },
    b: { who: 'Neny (appel)', fx: { after: ['coeur', 'Ma mère a compris tout de suite. « 287. » Elle l’a écrit sur le frigo, sans rien expliquer à personne.'] }, text: 'Un numéro ? 287. …C’est bien. C’est à toi de choisir qui sait. Moi, je sais. Je vais l’écrire sur le frigo, sans expliquer.', go: 'sea' },
    c: { who: 'Neny (appel)', fx: { after: ['coeur', 'J’ai dit non, et ma mère a dit : « Enfin quelqu’un de cette famille qui sait le dire. » La ligne 287 est un silence, et il est à moi.'] }, text: 'Tu as dit non ? Très bien. Enfin quelqu’un de cette famille qui sait le dire. Moi, je l’ai entendu en direct. Ça me suffit.', go: 'sea' },
    sea: { who: 'Mamy (message)', fx: { met: 'mamy', clue: 'nosy' }, text: 'Mamy, marin à Nosy Be. Toky dit que tu écoutes ce qui ne répond pas. J’ai un micro sous l’eau, posé par ta VATO. Depuis mars, il ne dit plus rien. Sous l’eau, ça fait beaucoup de silence.' },
  },
};

export const THOUGHTS6 = {
  wall6: 'Un mur. Non : dix mille couteaux gris, debout, serrés les uns contre les autres. Le soleil n’en touche que les pointes.',
  pachy: 'Un tronc gonflé comme une bouteille, planté dans une fissure, sans un gramme de terre. Il a l’air de très bien le prendre.',
  bowl6: 'Un feu, une marmite, six bols. Quelqu’un ici compte les gens avant de cuisiner.',
  board6: '« TSINGY : GUIDE OBLIGATOIRE, BAUDRIER OBLIGATOIRE. » Et dessous, à la main : « Modestie conseillée. »',
  cul6: 'Cul-de-sac. Une fougère, trois gouttes d’eau, et un gecko qui me regarde comme si j’étais entré sans frapper.',
  dead2: 'Bouché. Il y a un petit tas de coquilles d’escargot, très bien rangées. Quelqu’un mange ici, et il est soigneux.',
  dead3: 'Quelqu’un a gravé « JULIEN 2009 » dans la pierre. Elle a mis des siècles à pousser. Il a mis cinq minutes. J’espère que Julien va bien, et qu’il y repense la nuit.',
  hole6: 'Le sol s’arrête. Il y a de l’air froid qui monte, et rien d’autre. C’est donc ça, une pierre qui ne répond pas.',
  twice: 'Elle a répondu deux fois. Une fois tout près, une fois très loin. Il y a une salle, là-bas.',
  tight: 'Je rentre le ventre. La pierre s’en fiche.',
  dust6: 'De la poussière, sur mon épaule. Elle vient de là-haut. Elle n’y était pas il y a une minute.',
  down6: 'Trente mètres. En bas, des arbres. D’ici, on dirait du persil.',
  swing: 'La passerelle bouge quand le vent passe. Si je m’arrête, elle se calme. Si je cours, elle s’énerve. Je connais des gens comme ça.',
  black: 'Je ne vois pas ma main. Mais quand le son part, tout s’allume une seconde. C’est comme se souvenir d’un endroit.',
  bats: 'Au-dessus de moi, des centaines de petits manteaux pliés. Ils respirent.',
  tooSoon: 'J’ai répondu trop tôt. La pierre parlait encore.',
  tablets: 'Quatre cent douze tablettes. Certaines ont un nom. Beaucoup n’ont qu’un mot : « demander ».',
  bridge6: 'La vieille passerelle. Quelqu’un a peint sur le poteau : « MIRANA A VÉRIFIÉ ».',
  shut6: 'Des pierres jusqu’en haut. Un peu de fourrure blanche accrochée à la plus haute.',
  porch6: 'La fente est toujours là, étroite, tranquille. Une petite corde devant, avec un écriteau : « Elle se repose. »',
};

/** Le labyrinthe : à chaque nœud, ce que la pierre répond. vite = bouché, tard = long, rien = le vide, deux = une salle au bout. */
export const FORKS = [
  { at: [0, -10], mouths: [{ to: [-4.4, -11.8], says: 'vite', delay: 0.5, side: 'À gauche' }, { to: [4, -13.6], says: 'tard', delay: 1.7, side: 'À droite', good: true }] },
  { at: [10, -30], mouths: [{ to: [5.4, -32.8], says: 'tard', delay: 1.8, side: 'À gauche', good: true }, { to: [10, -34.6], says: 'rien', side: 'En face' }, { to: [14.4, -31.6], says: 'vite', delay: 0.45, side: 'À droite' }] },
  { at: [-8, -44], mouths: [{ to: [-12.6, -44.8], says: 'tard', delay: 1.5, side: 'À gauche' }, { to: [-7.3, -48.4], says: 'deux', delay: 0.7, side: 'À droite', good: true }] },
];
/** La règle de Toky, pour vérifier qu'un seul chemin est bon à chaque nœud. */
export const bestMouth = (f) => { const rank = { deux: 3, tard: 2, vite: 1, rien: 0 }; return [...f.mouths].sort((a, b) => rank[b.says] - rank[a.says])[0]; };

/** Les onze planches de la vieille passerelle : false = pourrie. */
export const BOARDS = [true, true, false, true, true, true, false, true, false, true, true];
/** Ce que chantent les quatre draperies de pierre. On répond quand elles ont fini. */
export const SONG = [[1, 3], [2, 0, 3], [0, 2, 1, 3]];
/** Les pierres de l'éboulis : celles qu'on peut tirer sonnent clair, les autres portent le tas. */
export const RUBBLE = [{ x: -0.9, y: 0.3, ok: false }, { x: 0.1, y: 0.35, ok: false }, { x: 0.95, y: 0.3, ok: true }, { x: -0.45, y: 1, ok: true }, { x: 0.5, y: 1.05, ok: true }];

/** Le visage de Perline sur l'affiche de l'acheteur, et personne pour la faire retirer. */
const poster = (s) => did(s, 'contract') === 'exclusive' && !did(s, 'repaired3');
/** Une ligne du registre peut dépendre de ce que Nell a fait. */
export const told = (x, s) => (typeof x === 'function' ? x(s) : x);
/** Le registre. `kept` dit si la promesse a été tenue, d'après ce que Nell a fait depuis le début. */
export const LEDGER = [
  { n: 1, who: 'Vony', what: 'Un sifflement, batterie sur la tête', vow: 'La faire entendre quand quelqu’un la lui rapportera', kept: () => null, wait: 'À faire. Elle habite au pied du mur.' },
  { n: 14, who: '(sans nom)', what: 'Une femme parle de la forêt de l’Est', vow: 'Garder la voix, jamais le nom', kept: (s) => did(s, 'station') !== 'public' || Boolean(did(s, 'repaired')), yes: 'Tenue. Personne ne sait qui elle est.', no: 'Fragile. Des gens cherchent l’endroit où elle parle.' },
  { n: 96, who: 'Le chanteur du quai', what: 'Une chanson pour lever les charges', vow: 'Dire qu’elle est au quai, pas à lui', kept: (s) => did(s, 'credit') !== 'name', yes: 'Tenue. La chanson est au quai.', no: 'Pas tenue. J’ai écrit son nom, et il avait dit non.' },
  { n: 131, who: 'La table de Perline', what: 'Des mains qui trient', vow: 'Les mains, et rien d’autre', kept: (s) => !poster(s) && (did(s, 'tale') !== 'stolen' || Boolean(did(s, 'taleErased'))), yes: (s) => (did(s, 'tale') === 'stolen' ? 'Réparée. J’avais gardé son histoire. Je l’ai effacée devant elle.' : 'Tenue. Des mains, et pas de noms.'), no: (s) => (poster(s) ? 'Pas tenue. Le son n’a gardé que des mains, mais son visage a fini sur une affiche.' : 'Pas tenue. L’enregistreur tournait encore pendant son histoire.') },
  { n: 188, who: 'Fara', what: 'Deux voix qui ne sont pas d’accord', vow: 'Demander aux gens d’ici avant de dire où', kept: (s) => did(s, 'place4') !== 'exact', yes: 'Tenue. On ne sait pas où, et c’est très bien.', no: 'Pas tenue. J’ai donné l’endroit exact. Noro a retiré le point, mais deux bateaux l’avaient déjà lu.' },
  { n: 233, who: 'Haja', what: 'Une photo sans personne dedans', vow: 'La prochaine fois, demander où se mettre', kept: (s) => (did(s, 'fame') === 'shared' ? true : Boolean(did(s, 'repaired5'))), yes: 'Tenue. C’est sa fille qui l’a tenue.', no: (s) => (did(s, 'fame') === 'locked' ? 'Pas encore. Les images sont restées dans une boîte, et personne n’a rien demandé.' : 'Pas encore. Il y a trop de monde sur la route, et personne n’a demandé où se mettre.') },
  { n: 287, who: '…', what: 'Un cœur, à sept mois. Pièce du fond, Tana', vow: 'À redemander à l’intéressé, quand il saura répondre', kept: () => null, wait: 'Personne ne lui a encore demandé.', me: true },
];
