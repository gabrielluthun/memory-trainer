# ADR 0033 — Sources des contenus du lot 2 : cartes, mots, images

- Statut : accepté
- Date : 2026-11-25

## Contexte

Le lot 2 ajoute Cards, Images et Words. Il lui faut un jeu de 52 cartes, deux listes de noms concrets fréquents (RG05) et une banque d'images. Le repo est public et l'application en ligne : chaque contenu est diffusé publiquement et doit respecter les critères LIC01 à LIC07 ([statut RGPD](../../03-analyse-securite/rgpd.md#5-licences-des-contenus)).

## Options envisagées

**Cartes**

| Option | Points forts | Points faibles |
|---|---|---|
| **Jeu de Heratexx** (OpenGameArt, CC0, 52 SVG, 213 Ko) | Licence posée par l'auteur, très léger | Jeu en 4 couleurs |
| **Jeu de Byron Knoll** (OpenGameArt, « CC0 ») | Aspect classique | Déposé par un tiers qui dit l'avoir « trouvé sur internet » : contraire à LIC05 ; 8,6 Mo |
| **Jeux SVG-cards, Vector Playing Cards** | Aspect classique | LGPL : licence de code, mal adaptée à des images |
| **Cartes dessinées pour le projet** | Aucune licence tierce | Moins réaliste |

**Mots**

| Option | Points forts | Points faibles |
|---|---|---|
| **Français : Lexique 3.83** (CC BY-SA 4.0) | Catégorie grammaticale et fréquence de chaque mot | Partage à l'identique et citations obligatoires |
| **Anglais : wordfreq** (données CC BY-SA 4.0) **filtré par Open English WordNet** | Fréquences fiables ; WordNet repère les objets physiques | Deux sources à citer ; licence d'Open English WordNet à confirmer |
| **Anglais : notes de concrétude de Brysbaert** | Concrétude mesurée mot par mot | Aucune licence trouvée : contraire à LIC05 |

**Images**

| Option | Points forts | Points faibles |
|---|---|---|
| **Photos CC0 ou du domaine public**, d'institutions (Smithsonian Open Access, The Met, Art Institute of Chicago, NASA) puis d'Openverse et Wikimedia Commons | Vraies photos, licence simple | Tri à faire : qualité, doublons, cadrage, personnes reconnaissables |
| **Images générées par IA**, avec FLUX.1 [schnell] (Apache 2.0) sur le Mac du développeur | Sujets choisis, aucune personne réelle, format uniforme | Images parfois étranges ; une nuit de calcul par millier d'images |
| **Pexels, Unsplash** | Belles photos | Redistribution en masse limitée : contraire à LIC01 |

## Décision

Choix du développeur :

| Contenu | Source | Licence | Traitement |
|---|---|---|---|
| **Cartes** | Jeu de Heratexx, [OpenGameArt](https://opengameart.org/content/classic-4-color-poker-deck-svg) | CC0 | **Recoloré en 2 couleurs** : ♦ en rouge, ♣ en noir, comme un jeu classique |
| **Mots français** | Lexique 3.83 | CC BY-SA 4.0 | Noms au singulier, par fréquence, puis **tri à la main** jusqu'à **1 000 noms concrets** |
| **Mots anglais** | wordfreq, filtré par Open English WordNet | CC BY-SA 4.0 ; WordNet à confirmer | Idem : **1 000 noms concrets** |
| **Images** | **Mélange** de photos CC0 ou du domaine public et d'images générées par FLUX.1 [schnell] | CC0, domaine public, Apache 2.0 | **3 000 images** recadrées et réduites ; aucune personne reconnaissable (LIC06) |

> Décision : la part des photos et celle des images générées se fixent à la constitution de la banque, selon ce que les photos donnent après tri ; à titre indicatif, moitié-moitié.

## Conséquences

| Positives | Négatives |
|---|---|
| Toutes les licences permettent la diffusion et la modification (LIC01, LIC02). | Les deux listes de mots sont redistribuées **sous CC BY-SA 4.0** (LIC04), avec leurs citations : New et al. pour Lexique, Robyn Speer et SUBTLEX pour wordfreq. |
| Les cartes CC0 et les images n'exigent aucune attribution. | Une **page de crédits** dans l'application et un fichier de crédits dans le repo deviennent nécessaires (LIC03). |
| Les images générées ne montrent aucune personne réelle. | Chaque image garde sa trace : source, auteur, licence, adresse, date (LIC07), dans le manifeste de la banque. |
| Les sources sont gratuites. | Constitution de la banque d'images : plusieurs heures de tri et de génération, à outiller par des scripts. |

## Complément : illustrations des épreuves

Décision du développeur, prise avec les maquettes du lot 2 : chaque épreuve a une **illustration en dessin à l'encre bleue**, le style des [mock-ups](../maquettes/mockups.md#illustrations-des-épreuves). Chacune est choisie, épreuve par épreuve, entre des images **générées par IA** avec FLUX.1 [schnell] (Apache 2.0) et des gravures **CC0 ou du domaine public** trouvées dans les banques (Openverse).

| Règle | Détail |
|---|---|
| **Valeurs vraies** | Ce que l'illustration montre doit être juste : les faux index ou faux mots de l'IA sont retouchés à la main |
| **Teinte** | Une gravure de banque, noire, est teintée dans le bleu encre des illustrations IA (modification permise par CC0) |
| **Personnes** | Aucune personne réelle reconnaissable (LIC06) |
| **Traçabilité** | Origine, licence, prompt et graine, ou source et auteur, et retouche, dans le même manifeste que la banque (LIC07) |

Au lot 2 : Numbers, Images et Words par IA (Words retouchée), Cards par une gravure du domaine public teintée.

## Complément : liste de mots de Words (étape 3, choix du développeur)

- Les mots viennent de la **base de données d'IAM** : 3 404 mots français de tout type, fournis par le développeur. Lexique 3.83 et wordfreq filtré par Open English WordNet sont abandonnés ; l'anglais est reporté.
- La liste est gardée telle quelle, à trois coquilles près : « abritre » devient « arbitre », « rapiécier » devient « rapiécer », « échalotte » devient « échalote ».
- Aucune mention de la source dans l'application, à la demande du développeur.

> Hypothèse à valider : la liste est libre de droits, selon le développeur (confirmé par un champion de France). Aucune licence écrite n'a été trouvée ; à confirmer par une source d'IAM avant la release 0.2.0 (LIC01, LIC02).

## Complément : cartes dessinées en CSS (version 0.2.3)

- Avec la refonte « Chronographe », les cartes sont **dessinées en CSS** (index et grande enseigne, en deux encres : ♠ ♣ en noir, ♥ ♦ en rouge). Le jeu de Heratexx (SVG) et son script d'import sont retirés : ce complément remplace la ligne **Cartes** de la décision.
- Aucune attribution ni fichier à charger : les cartes s'affichent aussi hors ligne sans rien mettre en cache.
