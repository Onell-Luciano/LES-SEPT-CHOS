# Madagascar : les Sept Échos

Une aventure narrative en 3D dans le navigateur, avec three.js. On y joue Nell, un jeune homme d'Antananarivo qui capte un matin sept sons venus de toute l'île.

> Écoute avant de choisir.

L'histoire complète est décrite dans [la bible narrative](MADAGASCAR_LES_SEPT_ECHOS_BIBLE_NARRATIVE_V2.md). Ce dépôt contient les **chapitres 1, 2, 3 et 4**, jouables du début à la fin.

## Lancer le jeu

Il faut [Node.js](https://nodejs.org) 22.12 ou plus récent.

```
npm install
npm run dev
```

La page s'ouvre toute seule. `npm run build` prépare la version à publier dans `dist/`.

## Jouer

| Touche | Action |
| --- | --- |
| Z Q S D ou flèches, souris | marcher, regarder |
| E | parler, prendre, ouvrir, klaxonner en bajaj ; à maintenir puis relâcher pour les gestes de la vanille ; à presser en rythme pour tirer la corde |
| Espace | en bajaj : conduite facile |
| Molette ou flèches gauche et droite | régler le filtre de l'enregistreur (chapitre 2) |
| Maj, C | courir, s'accroupir |
| R | enregistreur |
| F | appareil photo |
| Tab | carnet |
| H | un indice |
| Échap | pause et options |

Les touches se changent dans Options, Commandes. La partie est sauvegardée automatiquement au début de chaque étape, sur trois carnets.

## Le chapitre 1

1. **La maison** : un réveil libre, rien n'est obligatoire.
2. **La rue** : le quartier, puis sept secondes inexpliquées.
3. **La route de l'Est** : le trajet, que l'on peut passer.
4. **La forêt** : enregistrer trois sons sans rien provoquer, puis ouvrir la station VATO.
5. **Trois semaines plus tard** : la même forêt, changée par tes choix.
6. **Le soir à Tana** : ce que l'île a retenu.

## Le chapitre 2 : la chanson du quai

1. **L'arrivée à Toamasina** : conduire le bajaj de Bako jusqu'au port, et recevoir un message coupé.
2. **Le quai** : retrouver qui a touché la caisse V-2, et comprendre au lieu d'accuser.
3. **L'averse** : le banian, la pluie sous les cocotiers, l'atelier de Vola, puis la route devenue miroir.
4. **La nuit au port** : dénoncer, rester discret ou réunir, puis trouver la caisse à l'oreille.
5. **Dix jours plus tard** : ce que le quai en a gardé, et le départ vers la SAVA.

Les choix du chapitre 1 changent l'accueil au chapitre 2. Une partie terminée au chapitre 1 continue avec « Continuer ».

## Le chapitre 3 : le parfum des jours patients

1. **La vanilleraie** : attendre qu'une fleur s'ouvre, puis en polliniser cinq à la main.
2. **La cour** : ébouillanter les gousses à la bonne température, les trier, et voir arriver un 4x4.
3. **La trace** : suivre les odeurs les yeux fermés jusqu'à l'endroit qui ne sent rien.
4. **Le contrat, à la lampe** : le lire deux fois, écouter cinq avis, puis conseiller la coopérative.
5. **Cinq semaines plus tard** : ce que ce conseil a changé, et l'orage à prendre de vitesse.

Le nombre de voisins qui viennent aider avant l'orage dépend du contrat. Une partie terminée au chapitre 2 continue avec « Continuer ».

Les gestes de la vanille suivent le [guide de la Banque mondiale sur la filière de la SAVA](https://documents1.worldbank.org/curated/en/099032424233017907/txt/P170274-9147ef41-0ea1-404f-8fe7-def8035a7296.txt). Les nœuds de raphia propres à chaque famille sont inventés pour le jeu.

## Le chapitre 4 : l'heure de la mer

1. **La marée descend** : pagayer dans le vieux chenal, sans réveiller les aigrettes ni manquer d'eau.
2. **La vase** : pêcher au crochet avec Zaïna, mesurer les crabes, et décider lesquels repartent.
3. **La marée monte** : choisir l'heure du passage, puis enregistrer l'étale près de la station.
4. **Le palabre** : faire circuler le coquillage. L'eau ne laisse le temps d'écouter que trois personnes sur quatre.
5. **Vingt-neuf jours plus tard** : ce que le chenal est devenu, et la boîte à sortir de la vase avant le retour de la mer.

Le nombre de personnes qui viennent tirer la corde dépend du palabre. Une partie terminée au chapitre 3 continue avec « Continuer ».

Ce qui est vrai : on relâche les crabes de moins de onze centimètres, les femelles qui portent des œufs et les crabes à carapace molle ([Mongabay](https://news.mongabay.com/2020/07/an-export-boom-threatens-to-put-madagascars-mud-crabs-in-hot-water/)). Sur la côte ouest, la mer monte et descend deux fois par jour, jusqu'à environ quatre mètres ([ODINAFRICA](https://fust.iode.org/sites/fust.iode.org/files/public/images/odinafrica/Chapter_7_10_Madagascar.pdf)). Le crépitement des crevettes claqueuses suit la marée ([Frontiers in Marine Science](https://www.frontiersin.org/articles/10.3389/fmars.2023.1029003/full)). Le silence complet à l'étale est inventé pour le jeu.

VATO et les Sept Échos sont une fiction. Ils ne représentent aucune tradition réelle.

## Dans le code

| Dossier | Contenu |
| --- | --- |
| `src/content` | tous les textes : dialogues, pensées, carnet |
| `src/core` | mémoire des choix, dialogues, enregistreur (sans 3D, testés par `npm test`) |
| `src/places` | un fichier par lieu : décor et mise en scène |
| `src/world` | personnages, animaux, plantes, ville, ciel |
| `src/game.js`, `src/ui.js`, `src/audio.js` | moteur, interface, son synthétisé |

Pour corriger une réplique, il suffit de modifier `src/content/dialogues.js` (chapitre 1), `src/content/chapitre2.js` (chapitre 2), `src/content/chapitre3.js` (chapitre 3) ou `src/content/chapitre4.js` (chapitre 4).
