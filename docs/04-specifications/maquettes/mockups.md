# S13 — Mock-ups

Amont : [wireframes](wireframes.md), [user stories](../../01-besoin/user-stories.md), [règles de gestion](../../01-besoin/regles-de-gestion.md), [exigences](../../01-besoin/exigences.md).

## En bref

- **Les 12 écrans des wireframes**, avec l'identité visuelle finale, chacun **sur ordinateur et sur mobile, en clair et en sombre** : 48 PNG dans [`mockups/`](mockups/).
- **Direction « Cahier de correction »** : l'entraînement vu comme une copie. Ton rappel est écrit au **stylo bleu**, les erreurs sont corrigées au **stylo rouge**, et le score est entouré comme sur une copie rendue.
- **Atkinson Hyperlegible** partout : une police conçue pour que les chiffres ne se confondent jamais (1 et 7, 3 et 8, 0 et 6).
- **Mode sombre** pour chaque écran (ENF04) : une nuit bleue, pas un gris neutre, avec les mêmes rôles de couleur.
- **Lot 2** : écrans de Cards, Images et Words, et **nouvelle identité « plateforme »** pour toute l'application à partir de la 0.2 : en-tête noir, couleurs par épreuve, Accueil en tableau de bord, page Disciplines, 4 onglets ([section dédiée](#lot-2--cards-images-words)).

## Décisions prises pour S13

| Décision | Choix du développeur |
|---|---|
| **Direction visuelle** | « Cahier de correction », parmi trois propositions (avec « Chronomètre de piste » et « Palais de mémoire ») |
| **Thèmes exportés** | Tous les écrans en clair et en sombre (48 PNG) |
| **Fond** | Uni. Le papier réglé et la marge rouge d'un cahier, essayés, ne sont pas retenus. |

## Identité visuelle

### Couleurs

Chaque couleur a un rôle fixe, dans les deux thèmes.

| Rôle | Clair | Sombre | Utilisée pour |
|---|---|---|---|
| **Encre** | `#1B2A4A` | `#E4EAF5` | Texte, bouton principal |
| **Papier** | `#F4F7FB` | `#0E1525` | Fond des écrans |
| **Feuille** | `#FFFFFF` | `#152036` | Cartes, grilles, fenêtres |
| **Stylo bleu** | `#2350C8` | `#93B2FF` | Réponses saisies, case sélectionnée, cadre du carrousel, étape en cours |
| **Correction** | `#C42B2B` | `#FF7B7B` | Erreurs, score entouré, notes de ligne |
| **Juste** | `#1C7A4E` | `#62D49C` | « Compté », « Synchronisé » |
| **Personnalisé** | `#5E45A8` | `#BBA8F7` | Étiquette du mode personnalisé (code couleur, RG15) |
| **Attente** | `#8F5B00` | `#F0B85E` | « En attente d'envoi », « Erreur externe » |

### Typographie

| Usage | Police |
|---|---|
| Interface, titres, heures, durées, scores | Atkinson Hyperlegible Next, chiffres alignés |
| Chiffres à mémoriser et à saisir | Atkinson Hyperlegible Mono : chaque chiffre occupe la même place, zéro barré |
| Corrections et score | Kalam, écriture manuscrite, réservée au stylo rouge |

Dans l'application, ces polices sont **auto-hébergées** ([ADR 0020](../adr/0020-polices-auto-hebergees.md)). Google Fonts n'a servi qu'à l'export des PNG.

## Écrans

| Écran | Ordinateur clair | Ordinateur sombre | Mobile clair | Mobile sombre | User stories |
|---|---|---|---|---|---|
| **01** : Accueil | [PNG](mockups/01-accueil-ordinateur-clair.png) | [PNG](mockups/01-accueil-ordinateur-sombre.png) | [PNG](mockups/01-accueil-mobile-clair.png) | [PNG](mockups/01-accueil-mobile-sombre.png) | US01, US20 |
| **02** : Lancement d'un essai | [PNG](mockups/02-lancement-ordinateur-clair.png) | [PNG](mockups/02-lancement-ordinateur-sombre.png) | [PNG](mockups/02-lancement-mobile-clair.png) | [PNG](mockups/02-lancement-mobile-sombre.png) | US01, US09, US23 |
| **03** : Pause | [PNG](mockups/03-pause-ordinateur-clair.png) | [PNG](mockups/03-pause-ordinateur-sombre.png) | [PNG](mockups/03-pause-mobile-clair.png) | [PNG](mockups/03-pause-mobile-sombre.png) | US23 |
| **04** : Mémorisation | [PNG](mockups/04-memorisation-ordinateur-clair.png) | [PNG](mockups/04-memorisation-ordinateur-sombre.png) | [PNG](mockups/04-memorisation-mobile-clair.png) | [PNG](mockups/04-memorisation-mobile-sombre.png) | US07 |
| **05** : Rappel | [PNG](mockups/05-rappel-ordinateur-clair.png) | [PNG](mockups/05-rappel-ordinateur-sombre.png) | [PNG](mockups/05-rappel-mobile-clair.png) | [PNG](mockups/05-rappel-mobile-sombre.png) | US08 |
| **06** : Abandon | [PNG](mockups/06-abandon-ordinateur-clair.png) | [PNG](mockups/06-abandon-ordinateur-sombre.png) | [PNG](mockups/06-abandon-mobile-clair.png) | [PNG](mockups/06-abandon-mobile-sombre.png) | US10 |
| **07** : Résultat | [PNG](mockups/07-resultat-ordinateur-clair.png) | [PNG](mockups/07-resultat-ordinateur-sombre.png) | [PNG](mockups/07-resultat-mobile-clair.png) | [PNG](mockups/07-resultat-mobile-sombre.png) | US11 |
| **08** : Historique | [PNG](mockups/08-historique-ordinateur-clair.png) | [PNG](mockups/08-historique-ordinateur-sombre.png) | [PNG](mockups/08-historique-mobile-clair.png) | [PNG](mockups/08-historique-mobile-sombre.png) | US12 |
| **09** : Essai interrompu | [PNG](mockups/09-essai-interrompu-ordinateur-clair.png) | [PNG](mockups/09-essai-interrompu-ordinateur-sombre.png) | [PNG](mockups/09-essai-interrompu-mobile-clair.png) | [PNG](mockups/09-essai-interrompu-mobile-sombre.png) | US10 |
| **10** : Paramètres | [PNG](mockups/10-parametres-ordinateur-clair.png) | [PNG](mockups/10-parametres-ordinateur-sombre.png) | [PNG](mockups/10-parametres-mobile-clair.png) | [PNG](mockups/10-parametres-mobile-sombre.png) | US19, US07 |
| **11** : Connexion | [PNG](mockups/11-connexion-ordinateur-clair.png) | [PNG](mockups/11-connexion-ordinateur-sombre.png) | [PNG](mockups/11-connexion-mobile-clair.png) | [PNG](mockups/11-connexion-mobile-sombre.png) | US21 |
| **12** : Rappel d'installation | [PNG iPad](mockups/12-installation-ordinateur-clair.png) | [PNG iPad](mockups/12-installation-ordinateur-sombre.png) | [PNG iPhone](mockups/12-installation-mobile-clair.png) | [PNG iPhone](mockups/12-installation-mobile-sombre.png) | — |

## Ce que les mock-ups ajoutent aux wireframes

| Écran | Ajout |
|---|---|
| **En-tête d'essai** | Le fil des 4 étapes (Pause, Mémorisation, Pause, Rappel), avec l'étape en cours au stylo bleu et les étapes passées cochées. |
| **Mémorisation** | La bande du carrousel s'estompe sur les bords pour montrer qu'elle glisse. Le cadre fixe est au stylo bleu. |
| **Rappel** | La grille est posée sur une feuille « Votre rappel », avec les actions en bas de la feuille. |
| **Résultat** | **Copie corrigée** : réponse fausse barrée, bon chiffre écrit à la main en rouge, case vide remplie en rouge, score entouré « 72 sur 80 ». Chaque ligne reçoit sa **note dans la marge** (17/20 sur ordinateur, 9/10 sur mobile), qui montre où se concentrent les erreurs. Elle se calcule à partir de la correction (RG12). |
| **Historique** | Une petite jauge sous chaque score, et les statuts en étiquettes de couleur (abandonné, erreur externe, personnalisé). |
| **Accueil** | Message d'accueil, aperçu des chiffres, derniers essais avec leur mode. |
| **Mémorisation et rappel** (motif d'affichage) | Le cadre montre le groupe découpé selon le motif (« 45 83 » pour « 2 2 ») ; la grille de rappel est espacée de la même façon. Pas sur les PNG : ajouté pendant le développement ([RG11](../../01-besoin/regles-de-gestion.md)). |
| **Paramètres** (motif d'affichage) | « Taille des groupes » devient « Motif d'affichage » : jusqu'à 3 listes de 1 à 5, avec un aperçu (« 42 791 »). Au lot 2, il passe dans les paramètres de l'épreuve (section du lot 2). |
| **Lancement** (ajout d'US09) | La durée du mode personnalisé garde son champ « 0:30 », encadré de boutons − et +. Le pas grandit avec la durée : 5 s sous 1 minute, 30 s jusqu'à 10 minutes, 1 minute au-delà. Le mode et les champs reprennent les derniers réglages ([ADR 0028](../adr/0028-derniers-reglages-de-lancement.md)). |
| **Paramètres** (ajout d'US23) | Une section « Pauses de préparation » par épreuve, avec les mêmes boutons 0, 5, 10 et 20 s que l'écran de lancement. Au lot 2, elle passe dans les paramètres de l'épreuve (section du lot 2). Elle n'existe pas sur les PNG : ajoutée pendant le développement ([CU15](../uml/cas-utilisation.md)). |

## Lot 2 : Cards, Images, Words

### En bref

- **Identité « plateforme »** pour toute l'application (section dédiée) : 4 écrans clés, dont l'Accueil en tableau de bord et la page Disciplines, soit 16 PNG.
- **12 écrans de Cards, Images et Words**, et les crédits, chacun sur ordinateur et sur mobile, en clair et en sombre : 48 PNG dans [`mockups/`](mockups/), préfixés comme les écrans du lot 1 qu'ils déclinent. Ils gardent leur disposition et prennent les règles de l'identité « plateforme ».
- Les écrans du lot 1 qui ne changent pas (pause, abandon, historique, essai interrompu, paramètres, connexion, installation) ne sont **pas redessinés**.
- **Pas de wireframes** pour ce lot (N/A justifié dans les [wireframes](wireframes.md#lot-2--na)) : on passe directement aux mock-ups.
- La banque d'images n'existe pas encore : les images sont des **emplacements** hachurés, avec un numéro de banque fictif. Les **illustrations des épreuves** sont, elles, les vraies : 3 dessins à l'encre générés par IA et 1 gravure du domaine public.

### Décisions prises pour le lot 2

| Décision | Choix du développeur |
| **Écrans** | Mémorisation, rappel et résultat de chaque discipline ; accueil ; lancement de Words et d'Images hors connexion ; crédits |
| **Images** | Emplacements pour la banque ; illustrations des épreuves générées dès maintenant |
| **Déclinaisons** | Comme le lot 1 : ordinateur et mobile, clair et sombre |
| **Étapes** | Mock-ups seuls, sans wireframes |
| **Style des illustrations** | **Dessin à l'encre** : trait bleu nuit sur papier clair, quelques touches de stylo bleu. C'est le style annoncé dans l'[ADR 0033](../adr/0033-sources-des-contenus-lot-2.md#complément--illustrations-des-épreuves). |
| **Épreuves illustrées** | Les 4 actives au lot 2 (Numbers, Cards, Images, Words) ; Names et International Names avec le lot 3 |
| **Illustrations retenues** | 3 générées par IA, 1 gravure du domaine public, choisies parmi plusieurs pistes (détail ci-dessous) |
| **Valeurs visibles** | Ce qu'une illustration montre doit être vrai : une carte a des index cohérents, une fiche porte un vrai mot. Les faux signes de l'IA sont retouchés à la main. |
| **Teinte** | Les gravures de banque, noires, sont teintées dans le bleu encre des illustrations IA |

### Identité « plateforme »

Révision de la partie 4 du lot 2, à partir du canevas « Accueil lot 2 — trois options » (option A, style de la plateforme du développeur). Elle s'applique à **toute l'application** à partir de la version 0.2. Les rôles du « Cahier de correction » restent : stylo bleu, correction rouge, juste en vert, polices.

| Décision | Choix du développeur |
|---|---|
| **Organisation** | Celle du canevas : un **Accueil**, une page **Disciplines**, et **4 onglets** (Accueil, Disciplines, Historique, Paramètres). Avec un seul utilisateur, l'Accueil est un **tableau de bord personnel**, pas une présentation du site |
| **Page Disciplines** | Option A : grille de cartes |
| **Identité** | Style plateforme **partout**, en clair et en sombre |
| **Action principale** | À la couleur de l'épreuve : JOUER, Commencer, Finished, Rejouer (rouge pour Cards) |
| **Mon espace** | Au lot 2 : état de la synchronisation et déconnexion. Statistiques et records par épreuve au lot 4 (US13) |
| **Contenu de l'Accueil** | **Reprendre** la dernière épreuve avec ses derniers réglages ; **cette semaine** (essais, temps d'entraînement, jours entraînés, face à la semaine d'avant) ; **régularité** (calendrier des 8 dernières semaines, série de jours en cours) ; **derniers essais**, toutes épreuves confondues. Simples comptages sur l'historique. Tendance par épreuve et records au lot 4 (US13), le détail dans la rubrique des statistiques |

| Élément | Règle |
|---|---|
| **En-tête** | Noir `#0b0d14` dans les deux thèmes, logo clair, liseré de 5 px dessous : violet `#2a2350` hors essai, couleur de l'épreuve pendant un essai et sur son résultat |
| **Navigation** | L'application s'ouvre sur l'**Accueil**. Ordinateur : Accueil, Disciplines ▾ (menu des épreuves), Historique, Paramètres ; le logo mène aussi à l'Accueil ; à droite, synchronisation et Mon espace. Téléphone : barre noire en bas, 4 onglets, marque violette `#8f83f5` sur l'onglet actif |
| **Couleurs des épreuves** | Numbers `#4f5bd5`, Cards `#c13b36`, Images `#1d7a6d`, Words `#a85a14` ; Names en violet, International Names en ocre `#8a6d00`, grisées tant qu'elles sont « Bientôt ». Hors épreuve, l'action principale prend le bleu de la plateforme (`#4f5bd5`) |
| **Fonds** | Clair : page `#f4f7fb`, cartes blanches. Sombre : page `#0f1220`, cartes `#1a1e2e` |
| **Carte d'une épreuve** | Bandeau défilant à la couleur de l'épreuve, illustration sur papier ligné avec les étiquettes « MEMORY LEAGUE » et le type, titre, description, JOUER, puis « Mode personnalisé » |
| **Illustrations** | Sur le papier ligné, dans les deux thèmes : plus d'inversion en sombre |
| **Autres écrans** | Lancement, pauses, rappel, historique, paramètres, crédits : mêmes en-tête, liseré, fonds et actions colorées, sans autre changement de disposition |

Écrans clés, dans [`mockups/`](mockups/) ; l'Accueil et Disciplines sont des pages entières, qui défilent :

| Écran | Ordinateur clair | Ordinateur sombre | Mobile clair | Mobile sombre |
|---|---|---|---|---|
| **01** : Accueil, tableau de bord | [PNG](mockups/01-accueil-tableau-ordinateur-clair.png) | [PNG](mockups/01-accueil-tableau-ordinateur-sombre.png) | [PNG](mockups/01-accueil-tableau-mobile-clair.png) | [PNG](mockups/01-accueil-tableau-mobile-sombre.png) |
| **14** : Disciplines | [PNG](mockups/14-disciplines-ordinateur-clair.png) | [PNG](mockups/14-disciplines-ordinateur-sombre.png) | [PNG](mockups/14-disciplines-mobile-clair.png) | [PNG](mockups/14-disciplines-mobile-sombre.png) |
| **04** : Mémorisation de Cards | [PNG](mockups/04-memorisation-cards-plateforme-ordinateur-clair.png) | [PNG](mockups/04-memorisation-cards-plateforme-ordinateur-sombre.png) | [PNG](mockups/04-memorisation-cards-plateforme-mobile-clair.png) | [PNG](mockups/04-memorisation-cards-plateforme-mobile-sombre.png) |
| **07** : Résultat de Words | [PNG](mockups/07-resultat-words-plateforme-ordinateur-clair.png) | [PNG](mockups/07-resultat-words-plateforme-ordinateur-sombre.png) | [PNG](mockups/07-resultat-words-plateforme-mobile-clair.png) | [PNG](mockups/07-resultat-words-plateforme-mobile-sombre.png) |

Les autres maquettes du lot 2, ci-dessous, gardent leur disposition et prennent ces règles.

### Illustrations des épreuves

Fichiers dans [`illustrations/`](illustrations/), en 1024 × 768.

| Épreuve     | Image                                   | Origine                                                                                                        | Licence    | Retouche                                       |
| ----------- | --------------------------------------- | -------------------------------------------------------------------------------------------------------------- | ---------- | ---------------------------------------------- |
| **Numbers** | Grille de nombres au hasard et crayon   | Génération IA locale                                                                                           | Apache 2.0 | Aucune                                         |
| **Cards**   | Main tenant une quinte flush à pique    | Gravure du domaine public, [Rawpixel](https://www.rawpixel.com/image/6481226/image-vintage-public-domain-hand) | CC0        | Teintée en bleu encre                          |
| **Images**  | Trois photos : montagne, phare, théière | Génération IA locale                                                                                           | Apache 2.0 | Aucune                                         |
| **Words**   | Fiches portant le mot « maison »        | Génération IA locale                                                                                           | Apache 2.0 | Mot inventé « insika » remplacé par « maison » |

|     |
| --- |

### Écrans

| Écran | Ordinateur clair | Ordinateur sombre | Mobile clair | Mobile sombre | User stories |
|---|---|---|---|---|---|
| **02** : Lancement de Words | [PNG](mockups/02-lancement-words-ordinateur-clair.png) | [PNG](mockups/02-lancement-words-ordinateur-sombre.png) | [PNG](mockups/02-lancement-words-mobile-clair.png) | [PNG](mockups/02-lancement-words-mobile-sombre.png) | US04 |
| **02** : Lancement d'Images hors connexion | [PNG](mockups/02-lancement-images-hors-ligne-ordinateur-clair.png) | [PNG](mockups/02-lancement-images-hors-ligne-ordinateur-sombre.png) | [PNG](mockups/02-lancement-images-hors-ligne-mobile-clair.png) | [PNG](mockups/02-lancement-images-hors-ligne-mobile-sombre.png) | US03, US20 |
| **04** : Mémorisation de Cards | [PNG](mockups/04-memorisation-cards-ordinateur-clair.png) | [PNG](mockups/04-memorisation-cards-ordinateur-sombre.png) | [PNG](mockups/04-memorisation-cards-mobile-clair.png) | [PNG](mockups/04-memorisation-cards-mobile-sombre.png) | US02 |
| **04** : Mémorisation d'Images | [PNG](mockups/04-memorisation-images-ordinateur-clair.png) | [PNG](mockups/04-memorisation-images-ordinateur-sombre.png) | [PNG](mockups/04-memorisation-images-mobile-clair.png) | [PNG](mockups/04-memorisation-images-mobile-sombre.png) | US03 |
| **04** : Mémorisation de Words | [PNG](mockups/04-memorisation-words-ordinateur-clair.png) | [PNG](mockups/04-memorisation-words-ordinateur-sombre.png) | [PNG](mockups/04-memorisation-words-mobile-clair.png) | [PNG](mockups/04-memorisation-words-mobile-sombre.png) | US04 |
| **05** : Rappel de Cards | [PNG](mockups/05-rappel-cards-ordinateur-clair.png) | [PNG](mockups/05-rappel-cards-ordinateur-sombre.png) | [PNG](mockups/05-rappel-cards-mobile-clair.png) | [PNG](mockups/05-rappel-cards-mobile-sombre.png) | US02 |
| **05** : Rappel d'Images | [PNG](mockups/05-rappel-images-ordinateur-clair.png) | [PNG](mockups/05-rappel-images-ordinateur-sombre.png) | [PNG](mockups/05-rappel-images-mobile-clair.png) | [PNG](mockups/05-rappel-images-mobile-sombre.png) | US03 |
| **05** : Rappel de Words | [PNG](mockups/05-rappel-words-ordinateur-clair.png) | [PNG](mockups/05-rappel-words-ordinateur-sombre.png) | [PNG](mockups/05-rappel-words-mobile-clair.png) | [PNG](mockups/05-rappel-words-mobile-sombre.png) | US04 |
| **07** : Résultat de Cards | [PNG](mockups/07-resultat-cards-ordinateur-clair.png) | [PNG](mockups/07-resultat-cards-ordinateur-sombre.png) | [PNG](mockups/07-resultat-cards-mobile-clair.png) | [PNG](mockups/07-resultat-cards-mobile-sombre.png) | US02, US11 |
| **07** : Résultat d'Images | [PNG](mockups/07-resultat-images-ordinateur-clair.png) | [PNG](mockups/07-resultat-images-ordinateur-sombre.png) | [PNG](mockups/07-resultat-images-mobile-clair.png) | [PNG](mockups/07-resultat-images-mobile-sombre.png) | US03, US11 |
| **07** : Résultat de Words | [PNG](mockups/07-resultat-words-ordinateur-clair.png) | [PNG](mockups/07-resultat-words-ordinateur-sombre.png) | [PNG](mockups/07-resultat-words-mobile-clair.png) | [PNG](mockups/07-resultat-words-mobile-sombre.png) | US04, US11 |
| **13** : Crédits | [PNG](mockups/13-credits-ordinateur-clair.png) | [PNG](mockups/13-credits-ordinateur-sombre.png) | [PNG](mockups/13-credits-mobile-clair.png) | [PNG](mockups/13-credits-mobile-sombre.png) | — (LIC03) |

### Choix de disposition

| Écran | Choix | Règles |
|---|---|---|
| **Accueil et Disciplines** | Remplacés par l'identité « plateforme » (section ci-dessus) : Accueil en tableau de bord, épreuves sur la page Disciplines. | RG01 à RG05 |
| **Paramètres d'une épreuve** | L'écran de lancement de chaque épreuve a un bouton « Paramètres » qui ouvre ses réglages : motif d'affichage (jusqu'à 3 listes de 1 à 5, avec un aperçu) et pauses de préparation. La page Paramètres générale ne garde que les réglages communs : langue, compte, synchronisation, crédits. Pas sur les PNG : décidé pendant le développement de Cards. | RG11, RG25, US02 CA4, US03 CA5, US07 CA1bis |
| **Lancement de Words** | Tant que Words est en français seulement, **aucun choix de langue** n'est montré (le PNG le montre encore). Plus tard, le choix **Français / English** se placera sous le mode, avec les mêmes boutons à deux choix. Il reprend la dernière langue utilisée, comme les autres réglages de lancement. | US04 CA1, ADR 0028 |
| **Images hors connexion** | Un encart « Pas encore disponible hors connexion » donne le nombre d'images présentes sur l'appareil (18 sur 30) ; Commencer est désactivé. | ADR 0034 |
| **Mémorisation de Cards et d'Images** | Le carrousel de Numbers, avec un groupe de 3 cartes ou de 2 images sous le cadre fixe (motifs par défaut). | RG11 |
| **Mémorisation de Words** | Les 50 mots s'affichent en même temps, en colonnes de 15 ; le mot courant est encadré au stylo bleu. Au-dessus des colonnes, une **grande boîte** à fin contour et à angles droits montre le groupe courant en très gros caractères, un mot par ligne, centrés (le PNG ne la montre pas encore). | RG44 |
| **Rappel de Cards et d'Images** | En haut, « Votre rappel » : les cases dans l'ordre, la case sélectionnée au stylo bleu. En bas, « Cartes à placer » ou « Images à placer » : un clic pose l'élément dans la case sélectionnée. Un élément posé laisse un **emplacement vide** en bas : les autres ne bougent pas. Sur ordinateur, les cartes à placer sont rangées par couleur (♠, ♥, ♦, ♣), de l'as au roi. | RG10, US02 CA2 |
| **Rappel de Words** | Une case de saisie par mot, dans les mêmes colonnes de 15 que la mémorisation ; ↑ et ↓ (ou Entrée) passent d'un mot à l'autre. | RG10, RG44 |
| **Résultat** | La même copie corrigée que Numbers. Une **note par ligne** pour Cards et Images (11/13, 8/10), **par colonne** pour Words (14/15). Cards : carte fausse barrée, bonne carte écrite à la main en rouge. Images : image fausse barrée d'un trait rouge, image attendue en encart. Words : mot faux barré, bon mot écrit à la main. | RG12 |
| **Words, accents** | Un mot juste à un accent près reste au stylo bleu, suivi du mot attendu en petit (« foret ≈ forêt ») : on voit qu'il compte, et pourquoi. | RG43 |
| **Crédits** | Une carte par contenu : source, auteur, licence, et lien vers le manifeste des images. Le fichier `CREDITS.md` du dépôt reprend la même liste. | LIC03, LIC07, ADR 0033 |

> Décision remplacée par l'identité « plateforme » : sur mobile aussi, les épreuves sont sur la page Disciplines, en cartes avec JOUER et « Mode personnalisé ».

> Décision : sur mobile, la mémorisation de Words montre **seulement la grande boîte** du groupe courant, sans les colonnes (le PNG montre encore 2 colonnes sur 4). Le rappel de Words montre **une colonne à la fois**, avec ‹ et › pour changer de colonne, au-dessus du clavier du système.

> Décision : sur mobile, les 2 images d'un groupe sont **l'une sous l'autre**, pour rester grandes ; la bande glisse toujours de gauche à droite.

> Décision : sur mobile, les cartes à placer s'affichent **une couleur à la fois**, avec des onglets ♠ ♥ ♦ ♣ : les 52 cartes ne tiennent pas en largeur. Sur ordinateur, le rappel de Cards tient en 2 lignes de 26 cases.

> Décision : la page de crédits s'ouvre depuis un lien en bas des **Paramètres**.

> Décision : les cartes portent les index **J, Q, K** imprimés sur le jeu de Heratexx, et la correction écrit la carte de la même façon (« K♠ »). Les cartes des PNG sont dessinées en CSS, à la place des SVG du jeu.

### Ce que les mock-ups du lot 2 ajoutent

| Sujet | Ajout |
|---|---|
| **Rouge des cartes** | Les ♥ et ♦ gardent un **rouge de carte** (`#C8102E`), propre au contenu, distinct du rouge de correction. La correction reste reconnaissable par l'écriture à la main et le fond rosé. |
| **Faces des cartes en sombre** | Elles restent claires (`#E9EDF5`), comme un vrai jeu posé sur une table sombre. |
| **Illustrations en sombre** | Une seule série d'illustrations, posée sur le papier ligné des cartes dans les deux thèmes (identité « plateforme ») : aucune inversion, aucune deuxième série. |
| **Emplacements d'images** | Hachures de teinte variable, avec le numéro de banque (`#0412`) : sur les maquettes seulement, pour distinguer les images entre elles. |

## Source

Les PNG sont exportés depuis des pages HTML/CSS par Chrome sans interface, en résolution double. Polices Google Fonts au lot 1, polices auto-hébergées du dépôt au lot 2. Les pages sources ne sont pas versionnées.

Illustrations IA : FLUX.1 [schnell] (Apache 2.0), modèle quantifié en 4 bits, lancé par mflux sur le Mac du développeur, 4 étapes, 1024 × 768. Origine, licence, prompt, graine et retouche iront dans le manifeste, avec la banque d'images (LIC07).
