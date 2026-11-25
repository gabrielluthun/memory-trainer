# S9 — MLD (modèle logique de données)

Amont : [MCD](mcd.md), [dictionnaire de données](dictionnaire.md).

## En bref

- **9 tables** pour les lots 1 et 2 : `accounts`, `disciplines`, `trials`, `trial_items`, une table de détail par discipline (`trial_items_numbers`, `trial_items_cards`, `trial_items_images`, `trial_items_words`) et `discipline_settings`.
- **Une table par entité**, y compris pour la spécialisation : `trial_items` porte ce qui est commun à tous les éléments, chaque table de détail porte les valeurs de sa discipline. Elles partagent toutes la même clé.
- **La clé des disciplines est leur code** (`numbers`), lisible partout.
- **Les noms de tables sont au pluriel**, en anglais. Les colonnes reprennent les codes du dictionnaire.
- Ces trois choix sont tracés dans l'[ADR 0016](../adr/0016-traduction-relationnelle.md).
- Le MLD traduit les **lots 1 et 2**. La vue cible de la v1.0 reste au niveau du [MCD](mcd.md#6-vue-cible-de-la-v10-indicative).

Notation : <u>souligné</u> = clé primaire, `#` = clé étrangère. Une clé peut être les deux à la fois.

## 1. Schéma relationnel

- **accounts** (<u>owner_id</u>, interface_language, settings_modified_at)
- **disciplines** (<u>discipline</u>)
- **trials** (<u>trial_id</u>, sequence_number, #owner_id, #discipline, mode, status, started_at, item_count, memorization_limit_ms, recall_limit_ms, memorization_ms, recall_ms, content_language, score)
- **trial_items** (<u>#trial_id, position</u>, is_correct)
- **trial_items_numbers** (<u>#trial_id, #position</u>, expected_digit, answered_digit)
- **trial_items_cards** (<u>#trial_id, #position</u>, expected_card, answered_card)
- **trial_items_images** (<u>#trial_id, #position</u>, expected_image, answered_image)
- **trial_items_words** (<u>#trial_id, #position</u>, expected_word, answered_word)
- **discipline_settings** (<u>#owner_id, #discipline</u>, group_pattern, pause_before_memorization_s, pause_before_recall_s, launch_mode, custom_item_count, custom_memorization_s, content_language)

## 2. Diagramme

```mermaid
erDiagram
    accounts ||--o{ trials : "réalise"
    disciplines ||--o{ trials : "classe"
    trials ||--|{ trial_items : "contient"
    trial_items ||--o| trial_items_numbers : "est précisé par"
    trial_items ||--o| trial_items_cards : "est précisé par"
    trial_items ||--o| trial_items_images : "est précisé par"
    trial_items ||--o| trial_items_words : "est précisé par"
    accounts ||--o{ discipline_settings : "règle"
    disciplines ||--o{ discipline_settings : "est réglée par"

    accounts {
        text owner_id PK
        text interface_language
        timestamp settings_modified_at
    }
    disciplines {
        text discipline PK
    }
    trials {
        uuid trial_id PK
        bigint sequence_number UK
        text owner_id FK
        text discipline FK
        text mode
        text status
        timestamp started_at
        smallint item_count
        integer memorization_limit_ms
        integer recall_limit_ms
        integer memorization_ms
        integer recall_ms
        content_language content_language "Words seulement"
        smallint score "vide si non completed"
    }
    trial_items {
        uuid trial_id PK, FK
        smallint position PK
        boolean is_correct "vide si non completed"
    }
    trial_items_numbers {
        uuid trial_id PK, FK
        smallint position PK, FK
        smallint expected_digit
        smallint answered_digit "vide si case non remplie"
    }
    trial_items_cards {
        uuid trial_id PK, FK
        smallint position PK, FK
        text expected_card
        text answered_card "vide si case non remplie"
    }
    trial_items_images {
        uuid trial_id PK, FK
        smallint position PK, FK
        text expected_image
        text answered_image "vide si case non remplie"
    }
    trial_items_words {
        uuid trial_id PK, FK
        smallint position PK, FK
        text expected_word
        text answered_word "vide si case non remplie"
    }
    discipline_settings {
        text owner_id PK, FK
        text discipline PK, FK
        smallint_array group_pattern
        smallint pause_before_memorization_s
        smallint pause_before_recall_s
        trial_mode launch_mode
        smallint custom_item_count
        smallint custom_memorization_s
        content_language content_language "Words seulement"
    }
```

Les types sont **logiques**. Les types exacts de PostgreSQL et les contraintes de chaque colonne sont dans le [dictionnaire de données](dictionnaire.md).

## 3. Passage du MCD au MLD

| Élément du MCD | Règle de passage | Résultat dans le MLD |
|---|---|---|
| Entité **COMPTE** | Une entité devient une table | `accounts`, clé `owner_id` |
| Entité **DISCIPLINE** | Une entité devient une table | `disciplines`, clé `discipline` (le code) |
| Entité **ESSAI** | Une entité devient une table | `trials`, clé `trial_id`. `sequence_number` est unique. |
| **RÉALISER** (ESSAI 1,1) | La table du côté 1,1 reçoit la clé de l'autre entité | `trials.owner_id` → `accounts` |
| **RELEVER DE** (ESSAI 1,1) | Même règle | `trials.discipline` → `disciplines` |
| Entité **ÉLÉMENT** + **CONTENIR** (1,1, identification relative) | La clé de l'essai entre dans la clé de l'élément | `trial_items`, clé (`trial_id`, `position`) |
| Sous-entités **ÉLÉMENT_NUMBERS**, **_CARDS**, **_IMAGES**, **_WORDS** | Une table par sous-entité, avec la clé de l'entité générale | `trial_items_numbers`, `trial_items_cards`, `trial_items_images`, `trial_items_words`, clé (`trial_id`, `position`) → `trial_items` |
| **RÉGLER** (0,n — 0,n, porteuse de données) | L'association devient une table, dont la clé réunit les deux clés | `discipline_settings`, clé (`owner_id`, `discipline`) |

## 4. Clés et liens

| Table | Clé primaire | Clés étrangères | Unicité |
|---|---|---|---|
| **accounts** | `owner_id` | — | — |
| **disciplines** | `discipline` | — | — |
| **trials** | `trial_id` | `owner_id` → `accounts`, `discipline` → `disciplines` | `sequence_number` |
| **trial_items** | `trial_id`, `position` | `trial_id` → `trials` | — |
| **trial_items_numbers** | `trial_id`, `position` | (`trial_id`, `position`) → `trial_items` | — |
| **trial_items_cards** | `trial_id`, `position` | (`trial_id`, `position`) → `trial_items` | (`trial_id`, `expected_card`) ; (`trial_id`, `answered_card`) |
| **trial_items_images** | `trial_id`, `position` | (`trial_id`, `position`) → `trial_items` | (`trial_id`, `expected_image`) ; (`trial_id`, `answered_image`) |
| **trial_items_words** | `trial_id`, `position` | (`trial_id`, `position`) → `trial_items` | (`trial_id`, `expected_word`) |
| **discipline_settings** | `owner_id`, `discipline` | `owner_id` → `accounts`, `discipline` → `disciplines` | — |

Les contraintes de valeurs (bornes, listes, cohérence du score) sont dans le [dictionnaire](dictionnaire.md) et la section 4 du [MCD](mcd.md#4-contraintes-que-le-schéma-ne-montre-pas). Elles seront écrites dans le MPD.

## Points ouverts

| Point | Pourquoi | Quand |
|---|---|---|
| **Contrainte XT et bonne sous-table** | La base doit garantir qu'un élément d'un essai Numbers a sa ligne dans `trial_items_numbers`, et une seule. Une clé étrangère ne suffit pas : contrôle dans la fonction d'envoi ([ADR 0010](../adr/0010-envoi-essai-fonction-sql.md)) ou par un déclencheur. | S10 |
| **Règles d'accès sur les éléments** | `trial_items` et `trial_items_numbers` n'ont pas de colonne `owner_id` : leurs règles RLS doivent passer par l'essai. | S11 |
| **Index** | Lecture par numéro d'ordre (synchronisation, sauvegarde) et par discipline (historique). | S10 |
