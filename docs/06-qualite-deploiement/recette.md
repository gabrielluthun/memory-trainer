# Q2 — Recette personnelle

Amont : [user stories](../01-besoin/user-stories.md) (critères d'acceptation), [cas d'utilisation](../04-specifications/uml/cas-utilisation.md), [livrables par lot](../04-specifications/livrables.md), [planning](../02-projet/planning.md), [stratégie de tests](tests.md), [déploiement](deploiement.md).

## En bref

- **La recette se fait en production**, juste après la publication de la version du lot, sur l'ordinateur, le téléphone et la tablette.
- **Un test de recette (TR) par cas d'utilisation** du lot. Chaque TR indique les critères d'acceptation (CA) des user stories qu'il vérifie.
- **Lot 1** : 13 tests, de **TR01** à **TR13** (12 cas d'utilisation et un contrôle de sécurité en production). **TR14**, sur la mise à jour de l'application, commence au lot 2.
- **Lot 2** : **TR15** à **TR20**, pour Cards, Images et Words, le lot d'images de l'appareil et les crédits ; plus un essai Numbers complet et les TR du lot 1 que le lot 2 touche (section 5).
- **Un procès-verbal par lot**, dans ce fichier (section 6). Le lot est livré quand tous les TR sont réussis et que les 8 livrables sont là.
- **Un défaut trouvé à la recette donne un hotfix** (`X.Y.1`), puis les TR concernés sont refaits.

## Décisions prises

| Décision | Choix du développeur | Conséquence |
|---|---|---|
| **Lieu de la recette** | En production | Les essais faits pendant la recette restent dans l'historique (RG18) : voir section 2 |
| **Découpage** | Un TR par cas d'utilisation | Suit la chaîne cas d'utilisation → test de recette |
| **Ordre dans un lot** | Code → tests → release → recette en production → lot livré | [Planning](../02-projet/planning.md) modifié, partie 2 revalidée sur ce point |
| **Vrais appareils** | Vérifiés ici, à la main ; la CI se limite à l'émulation ([stratégie de tests](tests.md)) | Parade du risque R6 tenue par la recette |
| **TR des nouvelles disciplines** (lot 2) | Un TR par cas d'utilisation, qui couvre Cards, Images et Words | Section 5 |
| **Non-régression** (à partir du lot 2) | Un essai Numbers complet, plus les TR des lots précédents que le lot touche ; le reste est couvert par la CI | Section 5 |

## 1. Déroulé de la recette d'un lot

1. La version `X.Y.0` est publiée par la CI ([déploiement](deploiement.md)).
2. Le développeur passe chaque TR du lot, sur chaque appareil indiqué, et note le résultat dans le procès-verbal.
3. Il fait le test de restauration de la sauvegarde ([sécurité de la base](../05-securite/bdd.md), section 6), qui est l'un des 8 livrables.
4. **Tous les TR réussis** : le lot est livré. Le procès-verbal est commité, puis le lot suivant peut commencer.
5. **Un TR en échec** : le défaut est corrigé par un hotfix `X.Y.1` ([conventions](../02-projet/conventions.md)), publié par la CI. Les TR concernés sont refaits, puis on reprend à l'étape 4.

Un défaut mineur, qui ne gêne pas l'entraînement (un libellé, un alignement), peut être accepté **avec réserve** : il est noté dans le procès-verbal et corrigé au lot suivant.

## 2. Essais faits pendant la recette

Les essais terminés sont immuables (RG18), et la recette se fait sur les vraies données. Pour ne pas fausser les statistiques :

| Situation | Que faire |
|---|---|
| **Essai terminé normalement** | Le faire pour de vrai : c'est un entraînement, il compte normalement. |
| **Abandon ou interruption** | Choisir « Garder hors statistiques » ou « Ne pas garder » : l'essai n'entre pas dans les statistiques. |
| **« Compter tel quel »** | Le tester sur un vrai essai, abandonné vers la fin : il comptera dans les statistiques. |
| **Mode personnalisé** | Faire de vrais essais courts : ils se reconnaissent à leur code couleur (RG15). |

## 3. Appareils

| Appareil | Saisie | Ce qu'il vérifie en priorité |
|---|---|---|
| **Ordinateur** | Clavier et souris | Raccourcis clavier (RG09, RG10), contrôles de sécurité en production |
| **Téléphone** | Tactile | Équivalents tactiles, écran allumé pendant l'essai, hors ligne, installation |
| **Tablette** | Tactile | Mêmes points que le téléphone, sur un écran plus grand |

Le procès-verbal note, pour chaque appareil, son système et son navigateur avec leurs versions. ENF09 vise les deux dernières versions de Chrome, Safari (macOS et iOS), Firefox et Edge : la recette couvre les navigateurs des appareils du développeur, et la CI couvre les trois moteurs (Chromium, Firefox, WebKit).

## 4. Tests de recette du lot 1 (version 0.1)

| Test de recette | Cas d'utilisation | Ce qui est vérifié | Appareils |
|---|---|---|---|
| **TR01** : Lancer un essai Numbers | CU01 | Standard : 80 chiffres tirés au hasard, différents à chaque essai. Personnalisé : 10 chiffres puis plus. Pauses de 0, 5, 10 ou 20 s ; les dernières durées sont proposées. | Tous |
| **TR02** : Mémoriser | CU02 | Navigation par groupes (→, ←, espace, ↑, et leurs équivalents tactiles), arrêt plus tôt (→ deux fois, Finished, Entrée), arrêt seul à 1 minute. Chiffres cachés pendant la pause. Latence entre l'appui et l'affichage sous 100 ms, mesurée dans les outils de développement du navigateur (ENF08). | Tous |
| **TR03** : Restituer | CU03 | Saisie, retour arrière, insertion (+) et suppression (−) avec décalage, arrêt seul à 4 minutes, écran resté allumé. | Tous |
| **TR04** : Consulter le résultat | CU04 | Score égal au nombre de chiffres justes à la bonne place ; temps au centième ; chaque chiffre attendu face à la réponse, erreurs visibles. | Ordinateur, téléphone |
| **TR05** : Abandonner | CU05 | Les trois choix, pendant la mémorisation, la pause avant le rappel et le rappel. Abandon pendant la pause avant la mémorisation : aucune question, rien d'enregistré. | Ordinateur, téléphone |
| **TR06** : Essai interrompu | CU06 | Fermer l'application pendant un rappel, la rouvrir : statut « Erreur externe à l'application », trois choix proposés, essai jamais envoyé avant le choix. | Téléphone |
| **TR07** : Consulter l'historique | CU07 | Du plus récent au plus ancien, filtres par discipline et par mode, essais personnalisés en couleur, abandonnés signalés, aucune action de modification ni de suppression. | Ordinateur, tablette |
| **TR08** : Régler ses paramètres | CU15 | Langue FR et EN sans perte de données, temps et dates au format de la langue, langue gardée à la réouverture ; motif d'affichage appliqué à l'essai suivant, à la mémorisation et au rappel ; réglage retrouvé sur un autre appareil. | Ordinateur, téléphone |
| **TR09** : Se connecter | CU16 | Connexion par passkey sur chaque appareil ; aucune autre méthode proposée ; hors ligne, l'application reste utilisable. | Tous |
| **TR10** : Synchroniser | CU17 | Essai fait en mode avion, puis réseau rétabli : il apparaît **une seule fois**, avec ses temps d'origine, sur les autres appareils. | Tous |
| **TR11** : Installer l'application | CU18 | Installation sur l'écran d'accueil du téléphone et de la tablette ; rappel d'installation affiché tant qu'elle n'est pas faite ; stockage persistant accordé. | Téléphone, tablette |
| **TR12** : Sauvegarder | CU19 | Le lendemain de la recette : un fichier JSON daté dans R2, avec les essais de la recette ; aucune erreur dans la console Cloudflare. | Console Cloudflare |
| **TR13** : Contrôles de sécurité en production | — (ES01, ES02, ES08, ES13, ES15) | En-têtes HSTS et CSP présents (analyse des en-têtes du site) ; inscription refusée chez Hanko ; requête à la Data API sans jeton refusée ; aucune requête vers un autre site que l'hébergeur, la base et Hanko ; aucune clé secrète dans les fichiers publiés. | Ordinateur |
| **TR14** : Mettre à jour l'application | — (décision du [déploiement](deploiement.md)) | Dès la version 0.2 : encart « Nouvelle version » jamais affiché pendant un essai ; synchronisation en attente tant que la mise à jour n'est pas faite ; essais en attente d'envoi convertis puis envoyés après la mise à jour. | Téléphone, ordinateur |

### Critères d'acceptation couverts

| User story | Critères d'acceptation | Vérifiés par |
|---|---|---|
| **US01** : S'entraîner à Numbers | CA1 à CA4 | TR01 à TR04 |
| **US07** : Naviguer et terminer plus tôt | CA1, CA1bis, CA2, CA3 | TR02, TR08 |
| | CA4 (classement à score égal) | Tests unitaires (RG13) : aucun classement n'est affiché au lot 1 |
| **US08** : Saisir et corriger son rappel | CA1, CA2 (Numbers) | TR03 |
| **US09** : Mode personnalisé | CA1 à CA3 | TR01, TR07 |
| **US10** : Abandonner un essai | CA1 à CA4 | TR05 |
| | CA5, CA6 | TR06 |
| **US11** : Voir le détail d'un essai | CA1 | TR04 |
| **US12** : Consulter l'historique | CA1 à CA3 | TR07 |
| **US19** : Langue de l'interface | CA1, CA2 | TR08 |
| **US20** : S'entraîner hors connexion | CA1, CA2 (Numbers) | TR10 |
| **US21** : Données sur tous les appareils | CA1 | TR10 |
| | CA2 (clavier et toucher) | TR02, TR03 |
| **US23** : Se préparer avant chaque phase | CA1 à CA6 | TR01, TR02, TR05 |

Les CA qui concernent d'autres disciplines (Cards, Images, Words, Names) sont vérifiés à leur lot.

## 5. Tests de recette du lot 2 (version 0.2)

| Test de recette | Cas d'utilisation | Ce qui est vérifié | Appareils |
|---|---|---|---|
| **TR15** : Lancer un essai Cards, Images ou Words | CU01 | Standard : 52 cartes, 30 images, 50 mots, chacun une seule fois, différents à chaque essai. Words : choix du français ou de l'anglais, langue reprise à l'essai suivant. Mode personnalisé et pauses pour chaque discipline. Images : les 30 images sont affichées dès le début du chronomètre. | Tous |
| **TR16** : Mémoriser | CU02 | Cards par 3 et Images par 2 sous le cadre fixe ; Words en colonnes de 15, mot courant surligné, → et ← qui le déplacent, grande boîte du groupe courant au-dessus ; motif réglé dans les paramètres appliqué ; arrêt plus tôt. Sur téléphone : grande boîte seule pour Words, images l'une sous l'autre. | Tous |
| **TR17** : Restituer | CU03 | Cards et Images : poser un élément dans la case choisie, un élément posé n'est plus proposé, le renvoyer en bas, insertion et suppression. Words : saisie au clavier, ↑ et ↓, une colonne à la fois sur téléphone. Un mot saisi `<script>` s'affiche tel quel (ES12). | Tous |
| **TR18** : Consulter le résultat | CU04 | Score égal au nombre d'éléments à la bonne place ; copie corrigée : carte fausse barrée et bonne carte en rouge, image attendue en encart, mot faux barré. « foret » et « Forêt » comptés justes pour « forêt », « maizon » faux pour « maison ». Note par ligne ou par colonne. | Ordinateur, téléphone |
| **TR19** : Lot d'images de l'appareil | — ([ADR 0034](../04-specifications/adr/0034-contenus-statiques-et-lot-d-images.md)) | Premier remplissage en ligne jusqu'à 600 images. Hors ligne avant 30 images, Images n'est pas proposée et l'écran l'explique. Après une partie en ligne, le lot change de 30 images. En mode avion, un essai Images se fait avec les images de l'appareil. | Téléphone, tablette |
| **TR20** : Consulter les crédits | — (LIC03) | Page ouverte depuis les paramètres ; cartes, mots, images, illustrations et polices cités avec leur licence ; lien vers le manifeste des images. | Ordinateur |

**Non-régression** : un essai Numbers complet (TR01 à TR04 en version courte), puis les TR du lot 1 que le lot 2 touche :

| TR repassé | Pourquoi |
|---|---|
| **TR07** : Historique | Filtres sur les 4 disciplines ; copie corrigée de chaque discipline |
| **TR08** : Paramètres | Motif d'affichage et pauses de chaque nouvelle épreuve, retrouvés sur un autre appareil |
| **TR10** : Synchroniser | Un essai de chaque nouvelle discipline, fait en mode avion, arrive une seule fois sur les autres appareils |
| **TR12** : Sauvegarder | Les 3 nouvelles tables sont dans le fichier du lendemain |
| **TR13** : Contrôles de sécurité | Aucune requête vers un site tiers, contenus compris |
| **TR14** : Mettre à jour | Première vraie mise à jour, de 0.1 à 0.2 : file d'envoi convertie puis envoyée |

### Critères d'acceptation couverts

| User story | Critères d'acceptation | Vérifiés par |
|---|---|---|
| **US02** : S'entraîner à Cards | CA1 à CA4 | TR15 à TR18 |
| **US03** : S'entraîner à Images | CA1 à CA3, CA5 | TR15 à TR18 |
| | CA4 (images chargées avant le chronomètre) | TR15, TR19 |
| **US04** : S'entraîner à Words | CA1 à CA5 | TR15 à TR18 |
| **US08** : Saisir et corriger son rappel | CA1, CA2 (Cards, Images, Words), CA3 | TR17 |
| **US20** : S'entraîner hors connexion | CA1, CA2 (nouvelles disciplines ; Images dès 30 images sur l'appareil, ADR 0034) | TR19, TR10 |

## 6. Procès-verbaux

Un procès-verbal par lot, ajouté ici au moment de la recette. Modèle :

```markdown
### Procès-verbal — version X.Y.0 (lot N)

- Date :
- Appareils : ordinateur (système, navigateur et versions), téléphone (…), tablette (…)

| Test de recette | Ordinateur | Téléphone | Tablette | Remarque |
|---|---|---|---|---|
| TR01 : … | Réussi / Échec / Réserve | | | |

- Restauration de la sauvegarde : réussie / en échec (nombre d'essais, dernier numéro d'ordre)
- Hotfix : aucun / X.Y.1 (TR refaits : …)
- Réserves reportées au lot suivant :
- **Décision** : lot livré / lot non livré
```

### Procès-verbal — version 0.1.0 (lot 1)

- Date : 2026-12-01 ; TR12 sur le fichier de sauvegarde de la nuit suivante ; TR10 refait dans Chrome le 2026-12-02
- Appareils :
  - ordinateur : macOS 27.2.1, Chrome 158 ; Safari pour TR09 et TR10 ;
  - téléphone : Pixel 10, Android 17, Chrome (dernière version stable) ;
  - tablette : aucune, iPad couvert par l'émulation de la CI.

| Test de recette | Ordinateur | Téléphone | Tablette | Remarque |
|---|---|---|---|---|
| TR01 : Lancer un essai Numbers | Réussi | Réussi | N/A | |
| TR02 : Mémoriser | Réussi | Réussi | N/A | |
| TR03 : Restituer | Réussi | Réussi | N/A | |
| TR04 : Consulter le résultat | Réussi | Réussi | — | |
| TR05 : Abandonner | Réussi | Réussi | — | |
| TR06 : Essai interrompu | — | Réussi | — | |
| TR07 : Consulter l'historique | Réussi | — | N/A | |
| TR08 : Régler ses paramètres | Réussi | Réussi | — | Réglages retrouvés d'un appareil à l'autre |
| TR09 : Se connecter | Réussi | Réussi | N/A | Safari : connexion par la passkey du téléphone (QR code) ; création d'une passkey impossible dans Safari, réserve ci-dessous |
| TR10 : Synchroniser | Échec, puis réussi | Échec, puis réussi | N/A | En 0.1.0, aucun essai n'était envoyé (« permission denied for schema auth ») ; réussi après le hotfix 0.1.1, sur Safari et le Pixel ; dans Chrome sur ordinateur, essais « Refusé par la base » (temps avec décimales), réussi après le hotfix 0.1.2 |
| TR11 : Installer l'application | — | Réussi | N/A | Sur Android, installation par Chrome ; le rappel d'installation, propre à l'iPhone et à l'iPad, est couvert par l'émulation |
| TR12 : Sauvegarder | Réussi | — | — | Console Cloudflare : le fichier `daily/` de la nuit contient les essais, nettement plus gros que les précédents |
| TR13 : Contrôles de sécurité | Réussi | — | — | En-têtes HSTS, CSP et autres présents ; aucun site tiers contacté ; aucun secret dans les fichiers publiés ; Data API sans jeton refusée (401) ; inscription fermée chez Hanko |
| TR14 : Mettre à jour l'application | N/A | N/A | N/A | Commence à la version 0.2 |

- Restauration de la sauvegarde : **non faite**, retirée par le développeur (sauvegarde vérifiée par TR12)
- Hotfix :
  - **0.1.1**, envoi des essais refusé par la base (fonction relais, complément de l'ADR 0018) ; TR refait : TR10 ;
  - **0.1.2**, essais refusés dans Chrome (temps mesurés en millisecondes entières, essais refusés renvoyés) ; TR refait : TR10.
- Réserves reportées au lot suivant :
  - création d'une passkey impossible dans Safari ;
  - en-tête d'essai sur téléphone à aligner sur la maquette 04 ;
  - deux onglets ouverts : le second peut proposer les trois choix pour un essai encore en cours dans le premier.
- **Décision** : lot livré, sans le test de restauration.

### Procès-verbal — version 0.2.0 (lot 2)

À remplir après la publication de la version 0.2.0.
