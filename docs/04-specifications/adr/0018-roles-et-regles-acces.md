# ADR 0018 — Rôles et règles d'accès : sauvegarde et paramètres

- Statut : accepté
- Date : 2026-11-21

## Contexte

L'accès aux données (S11) repose sur des règles RLS qui ne laissent passer que le propriétaire connecté (ES04). Deux cas sortaient de ce cadre :
- le **Worker de sauvegarde** lit les données sans jeton Hanko, avec un rôle en lecture seule ([ADR 0009](0009-sauvegarde-cloudflare-worker-r2.md)) ;
- **`save_settings`** applique « la modification la plus récente gagne » ([ADR 0012](0012-conflits-parametres-heure-appareil.md)), mais avec les droits de l'appelant, l'application pourrait aussi écrire directement dans `accounts` et `discipline_settings` et contourner cette règle.

Détail : [accès aux données](../acces.md).

## Options envisagées

### Accès du Worker de sauvegarde

| Option | Points forts | Points faibles |
|---|---|---|
| **Règles dédiées** | RLS reste actif pour tous les rôles, et chaque accès est écrit. | Une règle de plus par table, à ne pas oublier quand une table s'ajoute. |
| **Rôle qui ignore RLS** (`BYPASSRLS`) | Rien à ajouter table par table. | RLS ne protège plus rien pour ce rôle : seuls ses droits de lecture le limitent. |

### Écriture des paramètres

| Option | Points forts | Points faibles |
|---|---|---|
| **Fonction propriétaire** (`SECURITY DEFINER`) | Un seul chemin d'écriture, simple à tester. | La fonction contourne RLS et doit vérifier l'identité elle-même ; deux styles de fonctions coexistent. |
| **Déclencheur de garde** | RLS partout, même style que les essais. | Règle plus subtile à écrire et à tester. |
| **Accepter le risque** | Rien à ajouter. | La règle de l'ADR 0012 n'est pas garantie par la base. |

## Décision

Choix du développeur :
- le rôle **`backup_reader`** a ses **propres règles RLS**, en lecture seule, une par table, et uniquement le droit `SELECT` ;
- **`save_settings`** s'exécute avec les **droits du propriétaire** des tables (`SECURITY DEFINER`), avec un chemin de recherche fixé. L'application n'a **aucun droit d'écriture direct** sur `accounts` ni sur `discipline_settings`.

## Conséquences

| Positives | Négatives |
|---|---|
| Aucune table n'échappe à RLS, pour aucun rôle de l'application ou de la sauvegarde. | Chaque nouvelle table devra recevoir sa règle `_backup_read`, sinon elle ne sera pas sauvegardée. Le test « tables sans RLS » ne suffit pas : il faudra aussi vérifier que chaque table est lisible par `backup_reader`. |
| La règle « la plus récente gagne » est garantie par la base (testé : écriture directe refusée). | `save_settings` doit filtrer elle-même sur `auth.user_id()`, ce qu'elle fait ; toute évolution de la fonction doit garder ce filtre. |
| Une fuite du mot de passe de sauvegarde ne permet que la lecture. | `submit_trial` (droits de l'appelant) et `save_settings` (droits du propriétaire) ne suivent pas le même modèle : à savoir en relisant le code. |

## Complément : l'identité passe par une fonction relais (hotfix 0.1.1)

**Contexte.** En production, aucun essai n'était envoyé : `submit_trial`, qui s'exécute avec les droits de l'appelant, répondait « permission denied for schema auth ». Chez Neon, le rôle `authenticated` n'a aucun droit sur le schéma `auth` où se trouve `auth.user_id()`. Seul le propriétaire des tables y accède : c'est pourquoi `save_settings` fonctionnait. Les tests ne l'avaient pas vu, car la base de test donnait le schéma `auth` à tous.

**Options envisagées.**

| Option | Points forts | Points faibles |
|---|---|---|
| Accorder à `authenticated` l'usage du schéma `auth` | Deux lignes, aucun changement de conception | Le schéma appartient à Neon : le droit d'accorder n'est pas garanti |
| **Fonction relais** `app_private.current_owner()`, avec les droits du propriétaire | Ne dépend pas des droits de Neon ; même mécanisme que `save_settings`, déjà prouvé en production | Plus de SQL à changer |

**Décision** (choix du développeur) : la fonction relais. Elle renvoie `auth.user_id()` et rien d'autre. Elle est rangée dans le schéma `app_private`, que la Data API n'expose pas : l'application n'appelle toujours que `submit_trial` et `save_settings`. `submit_trial` et les règles RLS de `authenticated` l'utilisent ; `submit_trial` garde les droits de l'appelant.

**Conséquences.**

| Positives | Négatives |
|---|---|
| L'envoi des essais fonctionne, sous RLS comme prévu. | Une règle ou une fonction nouvelle doit utiliser `app_private.current_owner()`, jamais `auth.user_id()` directement. |
| La base de test reproduit Neon : un test vérifie que `authenticated` n'a aucun droit direct sur `auth`. | Un schéma de plus, `app_private`, réservé aux fonctions internes. |
