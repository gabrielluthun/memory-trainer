# ADR 0034 — Contenus du lot 2 : fichiers statiques et lot d'images sur l'appareil

- Statut : accepté
- Date : 2026-11-25

## Contexte

Le lot 2 apporte des contenus : 52 cartes, deux listes de 1 000 noms concrets, une banque de 3 000 images et une illustration par épreuve ([ADR 0033](0033-sources-des-contenus-lot-2.md)). Ce ne sont pas des données personnelles : ils sont publics et identiques pour tous. Un essai doit pouvoir se faire hors connexion (ENF02), et toutes les images d'un essai Images doivent être chargées avant le chronomètre (US03 CA4). 3 000 images ne tiennent pas raisonnablement sur un téléphone.

## Options envisagées

**Où stocker les contenus**

| Option | Points forts | Points faibles |
|---|---|---|
| **Fichiers statiques du site** (Cloudflare Pages) | Gratuit, servi et mis en cache par le réseau de Cloudflare ; publié avec le site | Les fichiers passent par le dépôt |
| **Base Neon** | Tout au même endroit | 30 % des 0,5 Go gratuits, chaque image réveille la base, transfert en JSON, réponses de la Data API interdites en cache (sécurité du front) |
| **Bucket R2 public** | Dépôt léger | Un service de plus à exposer, envoi hors CI |

**Qui gère le lot d'images de l'appareil**

| Option | Points forts | Points faibles |
|---|---|---|
| **L'application** (Cache Storage) | Elle sait quelles images sont présentes : un essai ne tire que celles-là | Un service à écrire et à tester |
| **Le service worker** (cache de Workbox) | Configuration seule | L'application ignore ce qui est en cache : hors ligne, une image peut manquer |

**Où ranger les images dans le dépôt**

| Option | Points forts | Points faibles |
|---|---|---|
| **Directement dans git** | Rien à configurer | Dépôt de 180 Mo, historique alourdi à chaque remplacement |
| **Git LFS** | Dépôt léger | 1 Go de stockage et 1 Go de téléchargement par mois dans l'offre gratuite |

## Décision

Choix du développeur :

| Réglage | Valeur |
|---|---|
| **Stockage** | Fichiers statiques du site, sous `static/content/` |
| **Cartes, mots, illustrations** | Gardés en entier sur l'appareil par le service worker, comme le reste du site (une centaine de fichiers, moins de 2 Mo) |
| **Banque d'images** | 3 000 images WebP en **640 × 480** (environ 60 Ko chacune, 180 Mo), décrites par un **manifeste** JSON : identifiant, source, auteur, licence, adresse, date (LIC07). Le manifeste est gardé sur l'appareil |
| **Lot de l'appareil** | **600 images**, rangées par l'application dans Cache Storage. Un essai tire ses 30 images **dans le lot**, au hasard (RG21) |
| **Renouvellement** | **Après chaque partie, en ligne** : 30 images du lot, tirées au hasard, sont remplacées par 30 images de la banque, tirées au hasard parmi celles qui n'y sont pas. Hors ligne, rien ne change |
| **Premier remplissage** | Au premier lancement en ligne, et tant que le lot n'est pas plein |
| **Dépôt** | Images sous **Git LFS**. Seule la mise en production les télécharge (`lfs: true`) ; les contrôles de chaque push s'en passent, avec quelques images de test |

> Décision : tant que le lot de l'appareil compte moins de 30 images, Images n'est pas proposée hors connexion ; l'écran l'explique.

Les mots et les cartes sont entiers sur l'appareil : chaque essai les tire au hasard dans toute la liste.

## Conséquences

| Positives | Négatives |
|---|---|
| Aucun coût, aucune charge sur Neon ; la base reste réservée aux données du pratiquant. | Le lot de 600 et son renouvellement sont du code à tester (tirage, remplacement, reprise après coupure). |
| Hors ligne, un essai Images ne tire que des images présentes, toutes chargées avant le chronomètre. | Hors ligne, la variété se limite aux 600 images du lot. |
| Environ 36 Mo par appareil, renouvelés peu à peu (1 à 2 Mo par partie). | Le premier remplissage télécharge 36 Mo : à faire en Wi-Fi, idéalement. |
| Dépôt léger grâce à LFS. | Chaque release télécharge environ 180 Mo de LFS : 5 releases par mois au plus dans l'offre gratuite. Les clones du dépôt public par d'autres comptent aussi dans ce quota. |
| La traçabilité des licences tient dans le manifeste, publié avec les images. | Remplacer une image laisse l'ancienne dans le stockage LFS (1 Go gratuit). |
