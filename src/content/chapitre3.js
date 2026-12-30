// Chapitre 3, SAVA : « Le parfum des jours patients ». Même format que dialogues.js.
const did = (s, id) => s.flags[id];
/** Hery garde ses distances tant que l'affiche n'a pas été réparée. */
export const closed = (s) => did(s, 'contract') === 'exclusive' && !did(s, 'repaired3');

export const TALKS3 = {
  // --- la vanilleraie
  heryMeet: {
    start: {
      who: 'Hery', fx: { met: 'hery' }, text: 'Ah, te voilà. Tu es en retard.',
      choices: [
        { tone: 'Direct', text: 'Le bateau a pris son temps. La piste aussi.', go: 'late' },
        { tone: 'Drôle', text: 'En retard sur quoi ? On n’avait pas rendez-vous.', fx: { trust: { hery: 1 } }, go: 'late' },
      ],
    },
    late: { who: 'Hery', text: 'En retard sur elle. Cette fleur s’ouvre ce matin. À midi, c’est fini. Elle n’attend pas les bateaux.', go: 'known' },
    known: { who: 'Hery', text: (s) => (did(s, 'crate') === 'accuse' ? 'Je sais qui tu es. Solo, du port, a épousé ma cousine. Antalaha et Toamasina, c’est un seul quai avec de l’eau au milieu.' : did(s, 'photo') === 'public' ? 'Je sais qui tu es. L’indri de la télé. Ici, tu ne trouveras rien d’aussi rapide à photographier.' : 'Je sais qui tu es. Le quai de Toamasina a téléphoné. Ils disent que tu demandes avant de toucher. On va voir.'), go: 'pod' },
    pod: { who: 'Nell', text: 'J’ai trouvé cette gousse dans une caisse, avec un mot : « La suite sent bon. »', go: 'smell' },
    smell: {
      who: 'Hery', text: 'Hmm. Cuir, pruneau, un peu de fumée. Affinée en malle, longtemps. Elle est de chez nous. Qui te l’a donnée ?',
      choices: [
        { tone: 'Prudent', text: 'Quelqu’un qui signe d’une seule lettre.', go: 'hurry' },
        { tone: 'Direct', text: 'Dera, je crois. Vous le connaissez ?', go: 'hurry' },
      ],
    },
    hurry: { who: 'Hery', text: 'Je connais beaucoup de gens. Surtout des gens pressés. Montre-moi d’abord que tu n’en es pas un.', go: 'sit' },
    sit: { who: 'Hery', text: 'Mets-toi là. Regarde ce bouton. Et ne fais rien. C’est le plus difficile, tu verras.' },
  },
  heryWait: {
    start: { go: (s) => (did(s, 'restless') ? 'fidget' : 'still') },
    still: { who: 'Hery', fx: { trust: { hery: 1 } }, text: 'Pas un geste. Le dernier monsieur de la télé a tenu quarante secondes. Il a demandé s’il y avait un bouton.', go: 'bee' },
    fidget: { who: 'Hery', text: 'Tu as remué comme une poule sur une marche. Mais tu es resté. Disons que c’est un début.', go: 'bee' },
    bee: { who: 'Hery', fx: { species: 'vanille' }, text: 'La vanille vient du Mexique. Là-bas, des abeilles s’en occupent. Ici, aucune bête ne sait faire. Alors l’abeille, c’est nous.', go: 'edmond' },
    edmond: { who: 'Hery', text: 'Le geste, c’est Edmond Albius qui l’a trouvé, à La Réunion, en 1841. Il avait douze ans et il était esclave. Des fortunes entières tiennent dans son pouce. Pas la sienne.', go: 'how' },
    how: { who: 'Hery', text: 'Tu écartes, tu soulèves la languette, tu presses. Une épine, un pouce. Cinq fleurs sont ouvertes dans la rangée. Vas-y, doucement.' },
  },
  heryFlowers: {
    start: { who: 'Hery', text: 'Cinq. Pendant ce temps, ma fille en a fait soixante. Mais les tiennes sont bien pressées.', go: 'more' },
    more: {
      who: 'Hery', text: 'Regarde cette liane-là. Il lui reste trente boutons. On les fait tous ?',
      choices: [
        { tone: 'Généreux', text: 'Tous ! Ils ne durent qu’un matin.', go: 'all' },
        { tone: 'Curieux', text: 'Combien peut-elle en porter ?', fx: { trust: { hery: 1 } }, go: 'right' },
      ],
    },
    all: { who: 'Hery', text: 'Et elle te donnera cinquante gousses maigres, puis elle mourra de fatigue. Seize ou dix-huit, pas plus. Le reste, on le laisse tomber exprès.', go: 'nine' },
    right: { who: 'Hery', text: 'Ça, c’est une question de paysan. Seize, dix-huit. Au-delà, elle donne tout ce qu’elle a, et elle s’épuise.', go: 'nine' },
    nine: { who: 'Hery', text: 'Maintenant, tu comptes neuf mois. Une gousse mûre a la pointe qui jaunit. Avant, on peut la cueillir, bien sûr. Elle ne sent rien.', go: 'thief' },
    thief: { who: 'Hery', text: 'Certains la cueillent quand même. La nuit, on vole, alors les gens se pressent. Et quand tout le monde se presse, tout le monde y perd.', go: 'go' },
    go: { who: 'Hery', text: 'Voilà pour le temps court. Descends avec moi à la cour. Il reste le long, et le très long.' },
  },
  zaly: {
    start: { who: 'Zaly', fx: { met: 'zaly' }, text: 'Il t’a fait le coup de la fleur ? Il le fait à tout le monde. Au facteur aussi.', go: 'b' },
    b: { who: 'Zaly', text: 'Les bons jours, je fais huit cents fleurs. Le soir, quand je ferme les yeux, j’en vois encore. Elles me disent : « et moi ? »' },
  },

  // --- la cour, le temps long
  scald: {
    start: { who: 'Hery', text: 'Ici, c’est le temps long. Voilà les dernières vertes de la saison, des retardataires. J’ai de la tendresse pour elles.', go: 'heat' },
    heat: { who: 'Hery', text: 'L’eau entre soixante-trois et soixante-cinq degrés. Trois minutes. Trop froide, la gousse croit qu’elle vit encore. Trop chaude, elle cuit, et on mange de la compote.', go: 'you' },
    you: { who: 'Hery', text: 'Tu nourris le feu, je tiens le panier. Comme ça, si on rate, c’est toi.' },
  },
  sweat: {
    start: { who: 'Hery', text: 'Maintenant, les couvertures. Deux jours au chaud, serrées les unes contre les autres. Elles transpirent, elles brunissent. Comme nous dans le taxi-brousse.', go: 'sun' },
    sun: { who: 'Hery', text: 'Ensuite quelques matinées de soleil, puis l’ombre, puis la malle. Des mois. Six kilos de vertes donnent un kilo de noires.', go: 'price' },
    price: { who: 'Hery', text: 'Les gens regardent le prix du kilo. Personne ne demande où sont passés les cinq autres.', go: 'go' },
    go: { who: 'Hery', text: 'Va voir Perline, à la grande table. Le très long, c’est elle.' },
  },
  perline: {
    start: { go: (s) => (did(s, 'credit') === 'name' ? 'wary' : 'warm') },
    wary: { who: 'Perline', fx: { met: 'perline' }, text: 'C’est toi qui ajoutes des noms là où on n’en veut pas ? Le quai nous l’a dit. Ici, tu tries. Tu ne notes rien.', go: 'look' },
    warm: { who: 'Perline', fx: { met: 'perline', trust: { perline: 1 } }, text: 'Le quai de Toamasina dit du bien de toi. Le quai ne dit du bien de personne. Assieds-toi, que je voie ça.', go: 'look' },
    look: { who: 'Perline', text: 'Souple et noire, c’est la première. Rousse et sèche, c’est la rouge. Ouverte au bout, c’est la fendue. Abîmée, on coupe.', go: 'white' },
    white: { who: 'Perline', text: 'Et ne te trompe pas de blanc. Le blanc qui brille, c’est le givre : elle est si bonne qu’elle fait des étoiles. Le blanc qui dort, c’est du moisi.' },
  },
  sorted: {
    start: { go: (s) => ((did(s, 'sortMiss') ?? 0) === 0 ? 'none' : did(s, 'sortMiss') < 4 ? 'few' : 'many') },
    none: { who: 'Perline', fx: { trust: { perline: 1 } }, text: 'Aucune erreur. Tu es sûr que tu n’es pas de la famille ?', go: 'hands' },
    few: { who: 'Perline', text: 'Tu t’es trompé, et tu as regardé pourquoi. Le premier jour, j’en ai raté vingt. On m’a gardée pour ma cuisine.', go: 'hands' },
    many: { who: 'Perline', text: 'Bon. On va dire que tu as d’autres qualités. Ce n’est pas grave, une gousse attend toujours qu’on la regarde mieux.', go: 'hands' },
    hands: { who: 'Perline', text: 'Avant de partir, une gousse passe cent fois entre des mains. Alors chaque famille met son nœud sur ses bottes. Le mien fait deux tours. On sait qui a travaillé.', fx: { clue: 'knots' } },
  },
  arrival: {
    start: { go: (s) => (s.met.includes('aina') ? 'again' : 'first') },
    again: { who: 'Aina', text: 'Nell ! Enfin en vrai. Au téléphone, je t’imaginais plus grand. Je te présente quelqu’un.', go: 'claire' },
    first: { who: 'Aina', fx: { met: 'aina' }, text: 'Nell ? Aina, je produis des documentaires. Noro m’a parlé de tes échos. Je te présente quelqu’un.', go: 'claire' },
    claire: { who: 'Mme Vasseur', fx: { met: 'vasseur' }, text: 'Claire Vasseur. J’achète de la vanille pour une maison de desserts, en Europe. Pardon pour mes chaussures, on m’avait dit « un petit chemin ».', go: 'offer' },
    offer: { who: 'Mme Vasseur', text: 'Je propose une avance à la coopérative, versée cette semaine. En échange, elle nous réserve son histoire : les images, les voix, les méthodes.', go: 'film' },
    film: { who: 'Aina', text: 'Un film, Nell. La SAVA sur tous les écrans, et tes sons dedans. Les gens sauront enfin d’où vient ce qu’ils mangent.', go: 'hery' },
    hery: { who: 'Hery', text: 'Une année, la verte a perdu la moitié de son prix d’une récolte à l’autre. Alors quand on me dit « avance », j’écoute.', go: 'you' },
    you: {
      who: 'Hery', text: 'Mais on répond ce soir, tous ensemble. Toi aussi, Nell : ton réseau est dans le papier.',
      choices: [
        { tone: 'Enthousiaste', text: 'Un film, ça peut changer beaucoup de choses.', fx: { trust: { aina: 1 } }, go: 'glad' },
        { tone: 'Prudent', text: 'Je peux voir le contrat ?', fx: { trust: { hery: 1 } }, go: 'paper' },
      ],
    },
    glad: { who: 'Aina', text: 'Voilà ! C’est exactement ce que je dis. Je t’apporte le contrat ce soir, il est très clair.', go: 'wait' },
    paper: { who: 'Aina', text: 'Bien sûr, ce soir. Quatre pages. Il est très clair. Enfin, il est clair quand on va vite.', go: 'wait' },
    wait: { who: 'Hery', text: 'En attendant, madame, venez donc vous asseoir. Il y a une fleur que j’aimerais vous montrer.' },
  },

  // --- une odeur dans le carnet
  page: {
    start: { who: 'Perline', text: 'Tu cherches Dera. Ne fais pas cette tête, Hery m’a fait sentir ta gousse.', go: 'table' },
    table: { who: 'Perline', text: 'Il a passé trois mois à cette table, l’an dernier. Il triait très mal. Mais il écoutait bien.', go: 'gave' },
    gave: { who: 'Perline', text: 'Il a laissé une page. « Pour quelqu’un qui a le nez patient. » Je n’arrive pas à lire son écriture. On dirait qu’une fourmi est tombée dans l’encre.', go: 'read' },
    read: { who: 'Nell', fx: { clue: 'page3' }, text: '« Le girofle d’abord. Ensuite, le café. Ensuite, plus rien du tout. C’est là que j’écoute. »', go: 'jars' },
    jars: { who: 'Perline', text: 'Voilà trois pots. Ferme les yeux et dis-moi d’où ça vient. Si ton nez ne connaît pas la cour, il ne trouvera rien dans la cour.' },
  },
  nose: {
    start: { who: 'Perline', text: 'Bon nez. Maintenant, écoute-moi : dehors, une odeur, ça marche avec le vent. Arrête-toi, ferme les yeux, et elle viendra te chercher.' },
  },
  station3: {
    start: { who: 'Voix de Dera', fx: { world: { network: 1 } }, text: 'Si vous m’entendez, vous avez cherché l’endroit qui ne sent rien, dans un village qui sent tout. Bravo. Personne ne cherche ça.', go: 'why' },
    why: { who: 'Voix de Dera', text: 'J’ai fermé les stations. On nous avait confié des voix, et d’autres s’en sont servis pour vendre. J’ai cru protéger tout le monde. J’ai surtout décidé à leur place.', go: 'hands' },
    hands: { who: 'Voix de Dera', text: 'Celle-ci attend le bruit d’une table. Pas un chant. Des mains. Demandez-leur d’abord. Si c’est non, laissez la boîte vide : c’est une réponse.', go: 'sea' },
    sea: { who: 'Voix de Dera', fx: { clue: 'seaHour' }, text: 'La suivante est chez quelqu’un qui connaît l’heure de la mer. Je ne dis pas son nom. Je n’ai pas demandé.', go: 'nell' },
    nell: { who: 'Nell', fx: { clue: 'dera2' }, text: 'C’est bien Dera. Il a une voix de monsieur qui a rangé ses regrets par ordre alphabétique.' },
  },
  askTable: {
    start: { who: 'Nell', text: 'Perline ? Je peux enregistrer la table ? Juste le bruit du tri.', go: 'yes' },
    yes: {
      who: 'Perline', text: 'Les mains, oui. Les visages, non. Les noms, non. Et quand je commence à raconter, tu ranges ta machine.',
      choices: [
        { tone: 'Respectueux', text: 'Les mains, et rien d’autre.', fx: { trust: { perline: 1 }, consent: { table: 'les mains seulement' } }, go: 'go' },
        { tone: 'Curieux', text: 'Pourquoi pas l’histoire ?', fx: { consent: { table: 'les mains seulement' } }, go: 'why' },
      ],
    },
    why: { who: 'Perline', text: 'Parce qu’elle est à ceux qui restent jusqu’au bout. Ta machine, elle s’en va avec toi.', go: 'go' },
    go: { who: 'Perline', text: 'Approche-toi, et ne remue pas. Les filles, on travaille. Oui, comme d’habitude, Odile. Pas mieux que d’habitude.' },
  },
  tale: {
    start: { who: 'Perline', text: 'Bon. La nuit où la rivière a emporté le séchoir, j’avais vingt ans, et ma mère m’avait dit : surtout, ne…', go: 'red' },
    red: {
      who: 'Nell', text: 'La table entière s’est penchée pour écouter. L’enregistreur est encore dans ma main.',
      choices: [
        { tone: 'Tenir parole', text: 'Je le range dans le sac, et j’écoute comme les autres.', fx: { flags: { tale: 'kept' }, trust: { perline: 2 }, decision: ['tale', 'J’ai rangé l’enregistreur quand Perline a commencé à raconter.'] }, go: 'kept' },
        { tone: 'Garder une trace', text: 'Je le rallume sous la table. C’est trop beau pour se perdre.', fx: { flags: { tale: 'stolen' }, trust: { perline: -2 }, world: { autonomy: -1 }, decision: ['tale', 'J’ai enregistré l’histoire de Perline sous la table, alors qu’elle avait dit non.'] }, go: 'stolen' },
      ],
    },
    kept: { who: 'Perline', text: '…et au matin, les couvertures étaient dans les arbres, comme des drapeaux. On a ri. Ensuite, on a pleuré. Ensuite, on a cherché une échelle.' },
    stolen: { who: 'Perline', text: '…et au matin, voilà, il n’y avait plus de séchoir. C’est tout. C’est une histoire courte, ce soir.' },
  },

  // --- le contrat, à la lampe
  rivo: {
    start: { who: 'Rivo', fx: { met: 'rivo', flags: { opRivo: true } }, text: 'Moi, je veux qu’on nous voie. Quand un client demande d’où vient la gousse, c’est le collecteur qui répond. Nous, on n’est même pas dans la phrase.', go: 'b' },
    b: { who: 'Rivo', text: 'J’ai une page, avec mes photos. Trois cents abonnés, dont ma tante deux fois. Si c’est exclusif, je dois la fermer ?' },
  },
  perlineOp: {
    start: { who: 'Perline', fx: { flags: { opPerline: true } }, text: 'Mon visage, je l’ai déjà donné une fois. Il a vendu du yaourt pendant deux ans. Je n’ai jamais goûté ce yaourt.', go: 'b' },
    b: { who: 'Perline', text: 'Qu’ils filment mes mains. Elles, ça leur plaît, qu’on les regarde.' },
  },
  heryOp: {
    start: { who: 'Hery', fx: { flags: { opHery: true } }, text: 'L’avance, c’est le toit du séchoir. Sans elle, c’est quatre saisons d’économies. Et la pluie ne lit pas les contrats.', go: 'b' },
    b: { who: 'Hery', text: 'Je suis fier de ce qu’on fait ici. J’aimerais que ça se sache. J’aimerais aussi que ça reste à nous. Je n’ai pas encore trouvé la phrase qui dit les deux.' },
  },
  vasseurOp: {
    start: {
      who: 'Mme Vasseur', fx: { flags: { opVasseur: true } }, text: 'Je ne suis pas venue prendre quoi que ce soit, vous savez. Ma direction veut de l’exclusif, parce que ça rassure.',
      choices: [
        { tone: 'Direct', text: 'Ça rassure qui ?', go: 'who' },
        { tone: 'Conciliant', text: 'Et sans exclusivité, c’est possible ?', fx: { trust: { vasseur: 1 } }, go: 'without' },
      ],
    },
    who: { who: 'Mme Vasseur', text: '…Des gens qui n’ont jamais vu une fleur de vanille. Moi, depuis cet après-midi, j’en ai vu une. Pendant une heure.', go: 'without' },
    without: { who: 'Mme Vasseur', text: 'Sans exclusivité, ce serait moins d’argent, et des semaines de discussion. Mais non, ce n’est pas impossible.' },
  },
  ainaOp: {
    start: { who: 'Aina', fx: { flags: { opAina: true } }, text: 'Alors, tu l’as lu ? Il est bien, non ?', go: 'three' },
    three: { who: 'Nell', text: 'Article cinq. Ils gardent les images pour toujours, même si la coopérative arrête.', go: 'oh' },
    oh: { who: 'Aina', fx: { trust: { aina: 1 } }, text: 'Pour toujours ? Attends, montre. …Celle-là, je l’ai lue trop vite. Je voulais tellement que ça se fasse.' },
  },
  vote: {
    start: { who: 'Hery', text: 'Bon. Tout le monde a parlé, sauf toi. La coopérative vote, mais tes sons sont dans ce papier : tu signes aussi. Qu’est-ce que tu nous conseilles ?', go: 'pick' },
    pick: {
      who: 'Hery', text: 'Prends ton temps. Enfin, prends-en un peu. Le café refroidit.',
      choices: [
        { tone: 'Signer', text: 'On signe. L’argent est là maintenant, et tout le monde vous verra.', fx: { flags: { contract: 'exclusive' }, trust: { hery: -1, perline: -2, rivo: -1, aina: 1, vasseur: 1 }, world: { visibility: 2, autonomy: -2 }, decision: ['vanille', 'À Antalaha, j’ai conseillé de signer le contrat exclusif.'] }, go: 'a' },
        { tone: 'Refuser', text: 'On ne signe rien. Votre histoire reste ici.', fx: { flags: { contract: 'refuse' }, trust: { perline: 1, aina: -1, vasseur: -1 }, world: { autonomy: 1, visibility: -1 }, decision: ['vanille', 'À Antalaha, j’ai conseillé de refuser le contrat, et l’argent avec.'] }, go: 'b' },
        { tone: 'Négocier', text: 'On propose autre chose : pas d’exclusivité, et chacun valide ses images.', fx: { flags: { contract: 'collective' }, trust: { hery: 1, perline: 1, rivo: 1, aina: 1 }, world: { autonomy: 2, network: 1 }, decision: ['vanille', 'À Antalaha, j’ai proposé un accord sans exclusivité, où chacun valide ses images.'] }, go: 'c' },
      ],
    },
    a: { who: 'Hery', text: 'Dix mains levées, six baissées. C’est signé. Merci pour le toit, madame.', go: 'a2' },
    a2: { who: 'Perline', text: 'Je vais me coucher. Bonne nuit à ceux qui sont encore à nous.' },
    b: { who: 'Mme Vasseur', text: 'Je comprends. Enfin, je vais dire à Paris que je comprends. Votre café était excellent.', go: 'b2' },
    b2: { who: 'Hery', text: 'Pas de film, pas d’avance. Le toit, on le refera autrement. Lentement. On sait faire, lentement.' },
    c: {
      who: 'Mme Vasseur', text: 'Sans exclusivité, je n’ai plus le même budget. Il me faut quelque chose à défendre devant eux.',
      choices: [
        { tone: 'Concret', text: 'Moins d’argent, mais payé à chaque saison. Pas une seule fois.', fx: { trust: { hery: 1 } }, go: 'c2' },
        { tone: 'Franc', text: 'Dites-leur qu’un film où les gens ont dit oui, ça se voit à l’image.', fx: { trust: { vasseur: 1 } }, go: 'c2' },
      ],
    },
    c2: { who: 'Perline', text: 'Et si je dis oui aujourd’hui, je peux dire non demain ?', go: 'c3' },
    c3: { who: 'Aina', text: 'Oui. À chaque image. C’est moi qui viendrai vous les montrer. Avec un cahier, et beaucoup de temps.', go: 'c4' },
    c4: { who: 'Hery', text: 'Il est onze heures, et on en est à l’article deux. Qui refait du café ?' },
  },

  // --- cinq semaines plus tard
  moon: {
    start: { go: (s) => ({ exclusive: 'a', refuse: 'b', collective: 'c' })[did(s, 'contract')] ?? 'c' },
    a: { who: 'Hery', text: 'Tu as vu l’affiche ? Perline avait dit : mes mains. Ils ont pris ses mains. Et puis son visage, parce que c’était permis. Article trois.', go: 'a2' },
    a2: {
      who: 'Hery', text: 'Quatre familles ont repris leurs bottes. Rivo a fermé sa page. Le toit est neuf, remarque. Il abrite moins de monde.',
      choices: [
        { tone: 'Sincère', text: 'J’ai poussé à signer. J’appelle Aina et Mme Vasseur maintenant, devant vous, pour tout rouvrir.', fx: { flags: { repaired3: true }, trust: { hery: 2, perline: 1, aina: 1 }, world: { autonomy: 1, visibility: -1 }, after: ['vanille', 'Perline s’est retrouvée en affiche sans avoir dit oui. J’ai rappelé tout le monde : l’affiche est décrochée, et le contrat se rediscute.'] }, go: 'a3' },
        { tone: 'Direct', text: 'Le toit est neuf. C’est ce que vous vouliez.', fx: { flags: { repaired3: false }, trust: { hery: -2 }, after: ['vanille', 'Le toit est neuf. Quatre familles sont parties, et Hery ne me dit plus que bonjour.'] }, go: 'a4' },
      ],
    },
    a3: { who: 'Hery', text: 'L’affiche, ça se décroche. Les gens, c’est plus long à raccrocher. Heureusement, le long, c’est notre métier.' },
    a4: { who: 'Hery', text: 'Oui. Je le voulais. Je ne savais pas que je ne voulais pas seulement ça.' },
    b: { who: 'Hery', text: 'Pas d’affiche, pas de film. Et un demi-toit. La banque a dit non.', fx: { after: ['vanille', 'L’avance est perdue. Les voisins ont refait la moitié du toit, à la main, chacun son tour.'] }, go: 'b2' },
    b2: {
      who: 'Hery', text: 'Alors les voisins sont venus. Ici, ça s’appelle le valin-tànana : aujourd’hui mon toit, demain le tien. Ça va moins vite qu’un virement.',
      choices: [
        { tone: 'Chaleureux', text: 'Il reste une place à l’échelle ?', fx: { trust: { hery: 1 } }, go: 'b3' },
        { tone: 'Sincère', text: 'Refuser, c’était mon idée. Dites-moi quoi porter.', fx: { trust: { hery: 1, perline: 1 } }, go: 'b3' },
      ],
    },
    b3: { who: 'Hery', text: 'Toi, sur une échelle ? Je t’ai vu avec une fleur. Tu porteras les claies.' },
    c: { who: 'Hery', text: 'Cinq semaines pour écrire trois pages. Mme Vasseur trouvait ça long. Moi, j’étais presque essoufflé.', fx: { after: ['vanille', 'L’accord a pris cinq semaines. Chacun garde ses images, et la première saison a payé un relais radio pour toutes les vallées.'] }, go: 'c2' },
    c2: { who: 'Hery', text: 'Perline a validé ses mains et refusé quatorze photos. Elle a adoré. Elle demande s’il n’y en a pas d’autres à refuser.', go: 'c3' },
    c3: { who: 'Hery', text: 'Et là-haut, c’est le relais. Rivo annonce la pluie, les prix, et les chèvres perdues.' },
  },
  cloud: {
    start: { go: (s) => (did(s, 'contract') === 'collective' ? 'radio' : 'sky') },
    radio: { who: 'Rivo', text: 'Nell ! Le relais du nord annonce un grain sur nous. J’ai prévenu toute la vallée, ils arrivent ! Les claies, vite !' },
    sky: { who: 'Hery', text: 'Tourne-toi. Tu vois la ligne grise, sur les collines ? C’est un grain. Tout ce qui reste au soleil est perdu. Les claies, vite !' },
  },
  rainEnd: {
    start: { go: (s) => ((did(s, 'lost') ?? 0) === 0 ? 'all' : did(s, 'lost') < 4 ? 'some' : 'much') },
    all: { who: 'Hery', text: 'Tout est rentré. Tout ! Regarde cette pluie : elle est vexée.', go: 'who' },
    some: { who: 'Hery', text: (s) => `Il en manque ${did(s, 'lost') === 1 ? 'une' : did(s, 'lost')}. On les séchera quand même, elles finiront en poudre. Le reste est sauvé.`, go: 'who' },
    much: { who: 'Hery', text: (s) => `${did(s, 'lost')} claies sous l’eau. Trois mois de travail, chacune. …Bon. On a sauvé les autres.`, go: 'who' },
    who: { who: 'Hery', text: (s) => ({ exclusive: did(s, 'repaired3') ? 'Deux familles sont revenues en courant. Elles étaient fâchées, mais elles couraient.' : 'L’an dernier, on était quinze à porter. J’ai compté. Aujourd’hui, on n’était pas quinze.', refuse: 'Tu as vu ? Personne n’a demandé à qui étaient les claies.', collective: 'Un quart d’heure d’avance, grâce à une antenne et à Rivo. L’an dernier, on courait déjà mouillés.' })[did(s, 'contract')] ?? 'Merci d’avoir porté.' },
  },
  crate3: {
    start: { who: 'Perline', text: 'Nell, viens voir. Cette caisse part ce soir avec Donat, le collecteur. Étiquette : « rouge ». Regarde le nœud.', go: 'knot' },
    knot: { who: 'Nell', text: 'Deux tours. C’est votre nœud. Et ces gousses sont noires.', go: 'price' },
    price: {
      who: 'Perline', text: (s) => (did(s, 'crate') === 'accuse' ? 'De la première, vendue au prix de la seconde. Quelqu’un s’est trompé, ou quelqu’un a très bien compté. Toi, les étiquettes fausses, tu connais.' : 'De la première, vendue au prix de la seconde. Quelqu’un s’est trompé. Ou quelqu’un a très bien compté.'),
      choices: [
        { tone: 'Accuser', text: 'Donat ! Vous comptiez partir avec ça ?', fx: { flags: { crate3: 'accuse' }, trust: { hery: -1, rivo: -1 }, world: { autonomy: -1 }, decision: ['caisse3', 'J’ai accusé le collecteur devant toute la cour, pour une caisse mal étiquetée.'] }, go: 'a' },
        { tone: 'Aider', text: 'On reprend les nœuds un par un, avec le cahier. On saura.', fx: { flags: { crate3: 'trace' }, trust: { hery: 1, perline: 1 }, world: { autonomy: 1 }, decision: ['caisse3', 'J’ai repris les nœuds un par un avec Perline, pour savoir d’où venait chaque botte.'] }, go: 'b' },
        { tone: 'S’effacer', text: 'C’est votre caisse. Vous savez mieux que moi.', fx: { flags: { crate3: 'leave' }, world: { autonomy: 1 }, decision: ['caisse3', 'J’ai laissé la coopérative régler seule l’histoire de la caisse.'] }, go: 'c' },
      ],
    },
    a: { who: 'Donat', fx: { met: 'donat' }, text: 'Moi ? J’achète ce qui est écrit. Demandez plutôt à celui qui a écrit.', go: 'a2' },
    a2: { who: 'Rivo', text: '…C’est moi. J’ai recopié trop vite, hier soir. Donat n’a rien fait.', go: 'a3' },
    a3: { who: 'Hery', fx: { after: ['caisse3', 'C’était une erreur de copie. Donat a repris la route vexé, et il paiera au plus juste, cette saison.'] }, text: 'Voilà. Tu viens de traiter un homme de voleur devant la moitié du village. L’étiquette est corrigée. Lui, il s’en souviendra.' },
    b: { who: 'Perline', text: 'Enfin quelqu’un qui aime les cahiers. Je te lis le registre, tu regardes les nœuds.' },
    c: { who: 'Perline', fx: { after: ['caisse3', 'Perline et Rivo ont corrigé l’étiquette eux-mêmes. Ils l’auraient fait sans moi, et ils me l’ont dit gentiment.'] }, text: 'Bien. On s’en occupe. …Tu pouvais aussi demander si on voulait un coup de main. Mais quelqu’un qui recule, c’est rare. Je prends.' },
  },
  traced: {
    start: { who: 'Perline', fx: { after: ['caisse3', 'Rivo avait recopié trop vite. Chaque botte a retrouvé sa famille, et le registre a maintenant une page de nœuds.'] }, text: 'Voilà : Rivo a recopié deux lignes à l’envers. Pas de voleur. Un garçon fatigué, et un cahier trop petit.', go: 'b' },
    b: { who: 'Perline', text: 'On va dessiner les nœuds dans le registre. Comme ça, même celui qui ne lit pas pourra vérifier. Même Hery sans ses lunettes.' },
  },
  bye3: {
    start: { go: (s) => (did(s, 'tale') === 'stolen' ? 'red' : 'end') },
    red: {
      who: 'Perline', text: 'Le soir de la table, j’ai vu ton voyant rouge. Alors j’ai changé la fin. Ce que tu as gardé, c’est une histoire fausse.',
      choices: [
        { tone: 'Effacer', text: 'Je l’efface. Là, devant vous.', fx: { flags: { taleErased: true }, trust: { perline: 2 }, after: ['tale', 'Perline avait vu le voyant rouge, et changé la fin. J’ai effacé la bande devant elle.'] }, go: 'erased' },
        { tone: 'Garder', text: 'Même fausse, elle est belle. Je la garde.', fx: { flags: { taleErased: false }, trust: { perline: -1 }, after: ['tale', 'Perline avait vu le voyant rouge. J’ai une bande avec une histoire fausse, et je n’aurai pas la vraie.'] }, go: 'keptIt' },
      ],
    },
    erased: { who: 'Perline', text: 'Bien. La prochaine fois, je te raconterai pour l’échelle. C’est là que ça devient drôle.' },
    keptIt: { who: 'Perline', text: 'Garde. Tu l’écouteras en te demandant ce qui manque. Moi, je le sais.' },
    end: { who: 'Perline', fx: { after: ['tale', 'Perline m’a raconté la fin : l’échelle, la chèvre et le maire. Je ne l’ai notée nulle part. Je m’en souviens.'] }, text: 'Je t’ai raconté l’histoire jusqu’à la chèvre. Reviens, il y a une suite avec le maire. Et n’apporte pas ta machine.' },
  },
  heryBye: {
    start: { go: (s) => (closed(s) ? 'shut' : 'road') },
    shut: { who: 'Hery', text: 'Dera ? Oui, je sais où il est allé. Demande donc à ton contrat, il a sûrement un article là-dessus.', go: 'shut2' },
    shut2: { who: 'Nell', text: 'Il ne me dira rien. Il me reste la phrase de la boîte : quelqu’un qui connaît l’heure de la mer.' },
    road: { who: 'Hery', fx: { clue: 'deraPath' }, text: 'Dera est repassé en mars. Trois jours, sans dire un mot, sauf merci. Puis il est parti dans l’ouest, dans la mangrove, chez une femme qui s’appelle Fara.', go: 'road2' },
    road2: { who: 'Hery', text: 'Elle fait attendre les bateaux. Tu vas lui plaire.', go: (s) => (did(s, 'contract') === 'collective' ? 'gift' : 'pod') },
    gift: { who: 'Hery', fx: { flags: { gift3: true }, world: { network: 1 } }, text: 'Et emporte ça : vingt mètres de câble et une antenne de rechange. La coopérative a voté. Quinze voix pour, et une chèvre qui s’est abstenue.', go: 'pod' },
    pod: { who: 'Hery', text: 'Tiens. Une de tes cinq fleurs a pris. Reviens dans huit mois, on la cueillera ensemble. Pas dans sept.' },
  },
  ripple: {
    start: { go: (s) => (did(s, 'contract') === 'exclusive' ? 'bako' : 'fara') },
    bako: { who: 'Bako (message)', text: (s) => (did(s, 'repaired3') ? 'C’est Bako. Le quai a vu l’affiche, et puis il a vu qu’on la décrochait. Ils te confient encore les colis. Mais ils les comptent.' : 'C’est Bako. Le quai a vu l’affiche. Le colis de Noro reste chez nous jusqu’à ce que tu viennes t’expliquer. Je te le dis gentiment.'), go: 'fara' },
    fara: { who: 'Fara (message)', fx: { met: 'fara' }, text: (s) => (closed(s) ? 'Fara, de la mangrove. Noro m’a donné ton numéro, elle avait l’air ennuyée. Je n’aime pas les affiches. Viens quand même, on verra.' : 'Fara, de la mangrove. On me dit que tu sais attendre. Tout le monde dit ça avant de rencontrer la marée.'), go: 'end' },
    end: { who: 'Fara (message)', text: 'Elle descend à quatre heures dix. Sois là à quatre heures. Elle n’attend personne, et moi non plus.' },
  },
};

/** Le tri : ce qu'on voit, et le bon panier (1 noire, 2 rouge, 3 fendue, 4 à couper). */
export const BINS = [['Noire', 'souple, brillante'], ['Rouge', 'rousse, sèche'], ['Fendue', 'ouverte au bout'], ['À couper', 'moisie, abîmée']];
export const PODS = [
  { len: 0.94, tone: 'black', bin: 1, note: 'Grasse, souple, presque noire. La première.' },
  { len: 0.72, tone: 'red', bin: 2, note: 'Elle a séché trop vite. Rouge, bonne pour l’extrait.' },
  { len: 0.86, tone: 'black', split: true, bin: 3, note: 'Cueillie un peu tard, elle s’est ouverte. Fendue.' },
  { len: 0.8, tone: 'black', white: 'mould', bin: 4, note: 'Du blanc qui dort. On coupe, sinon toute la botte y passe.' },
  { len: 0.98, tone: 'black', white: 'frost', bin: 1, note: 'Du blanc qui brille : le givre. La plus belle de la table.' },
  { len: 0.9, tone: 'red', split: true, bin: 3, note: 'Rousse, mais ouverte. L’ouverture passe avant la couleur.' },
  { len: 0.64, tone: 'red', bin: 2, note: 'Courte et rousse. Rouge.' },
  { len: 0.92, tone: 'red', white: 'mould', bin: 4, note: 'Encore un blanc qui dort. On coupe.' },
];

/** Les trois pots de Perline. Rien à savoir par cœur : tout est dans les images que l'odeur appelle. */
export const SMELLS = [
  { id: 'clou', color: '#7a2f1c', words: ['Ça pique', 'La langue s’endort', 'Le dentiste, au coin de la rue', 'Un petit clou'], ask: 'Une odeur qui pique et qui endort. D’où vient-elle ?', list: ['Du bois qui brûle sous la cuve', 'Des boutons bruns qui sèchent sur la natte', 'Des couvertures de laine'], ok: 1, yes: 'Le girofle. Des boutons de fleurs, cueillis avant de s’ouvrir.', no: 'Non. Celle-là pique, comme chez le dentiste.' },
  { id: 'cafe', color: '#4a2d18', words: ['Du pain grillé', 'Neny, six heures du matin', 'La terre après la pluie', 'Amer, puis doux'], ask: 'Une odeur du matin, grillée et un peu amère. D’où vient-elle ?', list: ['De la poêle noire, près des poules', 'Des feuilles du manguier', 'Du raphia mouillé'], ok: 0, yes: 'Le café. On le grille près du poulailler.', no: 'Non. Pense au matin, dans la cuisine de Neny.' },
  { id: 'vanille', color: '#8a5a1c', words: ['Un livre ancien', 'Du cuir, un pruneau', 'Un gâteau, mais loin', 'Quelqu’un que j’ai connu'], ask: 'Une odeur lente, qui a plusieurs étages. D’où vient-elle ?', list: ['Du puits', 'Des poules', 'De partout. De mes mains aussi'], ok: 2, yes: 'La vanille. Ici, on ne la sent même plus, tellement elle est là.', no: 'Non. Regarde tes doigts.' },
];

/** Le contrat, à lire deux fois. `trap` : la phrase retire quelque chose aux gens. */
export const CLAUSES = [
  { text: '1. La Société verse une avance à la Coopérative sous huit jours.', note: 'Normal. C’est même la bonne nouvelle.' },
  { text: '2. La Coopérative réserve son histoire à la Société, à titre exclusif.', trap: true, note: 'Plus personne d’autre ne peut raconter. Même pas Rivo, sur sa page.' },
  { text: '3. Les images et les voix peuvent être utilisées sous toute forme.', trap: true, note: 'Toute forme : un film, une affiche, un pot de yaourt. Sans redemander.' },
  { text: '4. Le tournage ne gêne pas le travail de préparation.', note: 'Normal. Quelqu’un a pensé aux gens, là.' },
  { text: '5. Ces droits restent acquis après la fin du contrat.', trap: true, note: 'On peut arrêter le contrat. Les images, elles, ne s’arrêtent jamais.' },
  { text: '6. Le nom de la Coopérative figure au générique.', note: 'Normal. Et c’est la moindre des choses.' },
];

/** Les nœuds des familles. */
export const FAMILIES = [['Perline', 'deux tours'], ['Hery', 'une croix'], ['Odile', 'une boucle'], ['Rivo', 'trois tours']];
export const BUNDLES = [1, 3, 2, 4, 1]; // numéro de famille pour chaque botte de la caisse

export const THOUGHTS3 = {
  mist: 'La brume dort encore entre les rangées. Même les poules parlent bas.',
  old: 'Celle-ci s’est ouverte hier. Elle est déjà molle. Un jour de retard, et neuf mois de moins.',
  green: 'Des gousses vertes, en balai. J’en approche le nez. Rien. Une odeur d’herbe, et beaucoup de promesses.',
  fence: 'Une cloche au bout d’un fil. Pas pour les chèvres : pour les voleurs. On dort peu, ici, avant la récolte.',
  sea3: 'Tout en bas, la mer. Le Soavina est un grain de riz.',
  racks: 'Des milliers de gousses, rangées comme des phrases. Le soleil lit lentement.',
  blankets: 'Sous la laine, c’est chaud comme un ventre. Ça sent le pruneau et le vieux livre.',
  store: 'Des malles, du papier ciré, des bottes nouées au raphia. Des mois de patience, empilés.',
  hens: 'La poule brune me regarde comme si je lui devais de l’argent.',
  poster3: 'Perline, en grand, qui sourit. Elle avait dit : mes mains.',
  board: 'Des photos punaisées. Sous chacune, une signature, ou une croix. Quatorze sont barrées, avec beaucoup de plaisir.',
  ladder: 'La moitié du toit est neuve. L’autre moitié attend des voisins.',
};
