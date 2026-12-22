# Notes de version

Ce qui change pour le pratiquant, version par version. Chaque section est recopiée dans la release GitHub de la version.

## 0.2.3 — Refonte « Chronographe »

Toute l'interface est redessinée : un style sobre, inspiré de l'horlogerie, où la couleur ne sert plus qu'à signaler (l'action, le juste, le faux, l'omis, le décalé). Les essais, l'historique et les réglages ne changent pas.

### Partout

- **Nouvelles polices** : Instrument Sans pour l'interface, IBM Plex Mono pour tout ce qui se compte (chiffres, chronos, scores).
- **Thème clair et thème sombre**, qui suivent le réglage de l'appareil.
- **Les épreuves n'ont plus de couleur** : un glyphe les distingue (0–9, A♠, Aa…).
- **En-tête** en texte seul ; le menu déroulant des épreuves disparaît (la page Disciplines et « Reprendre » y mènent).

### Accueil et lancement

- **Accueil** : la carte « Reprendre » montre le format du prochain essai (éléments, mémorisation, rappel, motif), votre meilleur score et le dernier essai, avec « Jouer », « Mode personnalisé » et « Changer d'épreuve ». Nouvelle carte « Série », régularité sur 15 semaines, derniers essais avec une jauge, carte « Bientôt ».
- **Page Disciplines** : filtre Toutes / Memory League / IAM, et les épreuves IAM annoncées.
- **Écran de lancement** : les réglages dans une carte, les champs du mode personnalisé seulement en mode personnalisé, « Commencer » dans le Déroulé.

### Pendant l'essai

- **Barre discrète** : un seul ✕ pour abandonner, et la touche **Échap** fait de même.
- **« Terminer »** remplace « Finished ». Sur téléphone, il reste collé en bas de l'écran.
- **Pavé numérique** pour le rappel de Numbers sur téléphone : le clavier du système ne cache plus la grille.
- **Mémorisation** : les groupes voisins sont atténués ; la pause affiche un compte à rebours et une barre.
- **Rappel de Numbers** sur ordinateur : la grille sur toute la largeur, les outils dans une barre en bas.
- **Cartes à jouer** dessinées en deux encres (♠ ♣ noir, ♥ ♦ rouge), lisibles hors ligne sans rien charger.

### Résultat et historique

- **Résultat** : score, temps et répartition des réponses d'un coup d'œil (justes, faux, omis, décalés), avec une courte animation.
- **Statut « décalé »** : quand un élément a été sauté ou ajouté, les réponses qui suivent sont marquées décalées, et un encart dit ce qu'un + ou un − aurait rendu (« score possible 19 sur 80 »).
- **Copie corrigée** : le juste encadré en vert, le faux en rouge, l'omis en pointillés, l'attendu sous la case ; filtre « Erreurs seulement ».
- **Historique** : filtres en pastilles (Words y apparaît enfin), nombre d'essais, tableau simple ; un essai ouvert depuis l'historique dit quand il a été joué et ramène à la liste.
- **Paramètres et Mon espace** redessinés ; « Se déconnecter » passe dans Mon espace.

## 0.2.2 — L'application s'appelle Mnemora

- **Nouveau nom** : l'application s'appelle désormais **Mnemora**, dans l'en-tête, les titres des onglets, l'écran de connexion et l'application installée. Sur un appareil où elle est déjà installée, le nouveau nom peut n'apparaître sous l'icône qu'après une réinstallation.
- **Rien d'autre ne change** : même adresse, mêmes essais, même historique, mêmes réglages.

## 0.2.1 — Entraînement ciblé

Une nouvelle façon de s'entraîner sur une partie seulement de Numbers ou de Cards, pour travailler les points faibles de son système.

### S'entraîner

- **Entraînement ciblé**, dans les paramètres de l'épreuve (bouton « Paramètres » de l'écran de lancement) :
  - **Numbers** : seulement les nombres d'une ou de plusieurs dizaines qui se suivent, de « De » à « à » : 00-09, 10-19, 20-49… Par défaut, de 00 à 99 : l'essai est normal.
  - **Cards** : seulement une ou plusieurs familles parmi ♦ ♣ ♠ ♥. Par défaut, les quatre : le paquet entier. Au rappel, seules les cartes des familles choisies sont proposées.
- **Jamais compté** : un essai ciblé n'entre ni dans l'historique ni dans les statistiques, et rien n'est envoyé vers vos autres appareils. L'écran de lancement et le résultat l'indiquent (« Entraînement ciblé : 20–49 — non compté dans l'historique »).
- **Rejouer** relance le même entraînement ciblé. Partout ailleurs, l'écran de lancement repart sur l'épreuve entière : le ciblage n'est jamais retenu.

### Partout

- **Page Disciplines** : Words passe avant Images, pour montrer d'abord les épreuves déjà jouables.

## 0.2.0 — Ajout des disciplines Cards et Words

Deux nouvelles disciplines au format Memory League rejoignent l'application : **Cards** et **Words**, avec la même philosophie que Numbers (avec ou sans réseau, synchronisation multi-appareils, suivi complet).

### Suivre

- **Résultat d'un essai** : score, temps de mémorisation et de rappel, et copie corrigée position par position (ce qui a été saisi face à ce qui était attendu, avec mise en évidence des erreurs, des omissions et des décalages).
- **Historique** : tous les essais Numbers, Cards et Words cohabitent dans l'historique, du plus récent au plus ancien ; chaque entrée ouvre sa copie corrigée en lecture seule.

### Partout

- **Hors connexion et synchronisation** : les essais Cards et Words fonctionnent sans réseau et partent automatiquement vers vos autres appareils au retour de la connexion.
- **Langues** : les interfaces et les libellés suivent le choix français / anglais des paramètres.


## 0.1.2 — Correctif

- **Essais refusés par la base** : dans Chrome, un essai terminé pouvait être marqué « Refusé par la base ». Les temps sont maintenant mesurés en millisecondes entières, et les essais déjà refusés repartent automatiquement après la mise à jour.

## 0.1.1 — Correctif

- **Synchronisation** : les essais terminés partent bien vers les autres appareils. En 0.1.0, ils restaient sur l'appareil et le badge passait à « Non connecté » dès le premier essai à envoyer.

## 0.1.0 — Socle et Numbers

Première version utilisable : la discipline Numbers au format Memory League, sur ordinateur, téléphone et tablette, avec ou sans réseau.

### S'entraîner

- **Numbers** : 80 chiffres à mémoriser en 1 minute, puis 4 minutes pour les restituer. Le score compte les chiffres justes à la bonne position ; le temps de mémorisation s'affiche au centième de seconde.
- **Pauses de préparation** : avant la mémorisation et avant le rappel, 0, 5, 10 ou 20 secondes, qu'on peut écourter. Elles ne comptent dans aucun temps.
- **Navigation** : → et ← passent d'un groupe à l'autre, espace ou ↑ reviennent au début. Entrée, le bouton Finished ou → deux fois rapidement sur le dernier groupe terminent la mémorisation.
- **Motif d'affichage** réglable dans les paramètres (« 2 2 », « 2 3 »…) ; la grille de rappel suit le même découpage.
- **Saisie du rappel** comme sur Memory League : + insère une case vide, − en supprime une.
- **Mode personnalisé** : nombre de chiffres et durée de mémorisation au choix. Le dernier mode et les derniers réglages sont proposés au lancement suivant, sur tous les appareils.
- **Abandon** : trois choix, « Garder hors statistiques », « Compter tel quel » ou « Ne pas garder ». Un essai interrompu malgré soi (onglet fermé, batterie vide) est proposé à la réouverture.

### Suivre

- **Résultat d'un essai** : score, temps de mémorisation et de rappel, et la copie corrigée, chiffre par chiffre.
- **Historique** de tous les essais, du plus récent au plus ancien ; chaque essai ouvre sa copie corrigée. Un essai terminé ne peut être ni modifié ni supprimé.

### Partout

- **Hors connexion** : l'application s'ouvre et un essai se fait sans réseau. Les essais partent dès le retour du réseau, une seule fois, avec leurs dates d'origine.
- **Tous les appareils** : connexion par passkey, puis synchronisation des essais et des paramètres. L'état de la synchronisation s'affiche dans l'en-tête.
- **Nouvelle version** : un encart la propose en bas de l'écran, jamais pendant un essai.
- **Installation** : sur iPhone et iPad, un rappel explique comment installer l'application, sans quoi Safari peut effacer les essais de l'appareil.
- **Français et anglais**, au choix dans les paramètres, avec les temps et les dates dans le format de la langue.

### En coulisses

- Sauvegarde quotidienne des essais, hors de la base, chez un autre service.
- En-têtes de sécurité sur tout le site.

