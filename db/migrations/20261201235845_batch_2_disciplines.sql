-- migrate:up
-- =============================================================================
-- Batch 2, tables and integrity: the Cards, Images and Words disciplines next to Numbers.
-- Model: docs/04-specifications/bdd/mpd.md (sections 3 and 4) and the data dictionary.
-- Then the functions (submit_trial, save_settings), the grants and the access rules of the
-- new tables (section 6).
-- =============================================================================


-- 1. Type and column -----------------------------------------------------------

CREATE TYPE content_language AS ENUM ('fr', 'en');                               -- RG05

-- Words only; checked with the other multi-row rules (section 4).
ALTER TABLE trials ADD COLUMN content_language content_language;


-- 2. Item tables ---------------------------------------------------------------
-- Same key as trial_items (ADR 0016). A blank answer is NULL. One element is shown or
-- placed only once in a trial (RG21): unique per trial.

CREATE TABLE trial_items_cards (
    trial_id       uuid NOT NULL,
    position       smallint NOT NULL,
    -- Value A, 2-9, T, J, Q, K then suit S, H, D, C: the 52 cards of the dictionary.
    expected_card  text NOT NULL CHECK (expected_card ~ '^[A2-9TJQK][SHDC]$'),
    answered_card  text CHECK (answered_card ~ '^[A2-9TJQK][SHDC]$'),
    PRIMARY KEY (trial_id, position),
    FOREIGN KEY (trial_id, position) REFERENCES trial_items (trial_id, position),
    UNIQUE (trial_id, expected_card),                                            -- RG21
    UNIQUE (trial_id, answered_card)                                             -- RG21 (placement)
);

CREATE TABLE trial_items_images (
    trial_id        uuid NOT NULL,
    position        smallint NOT NULL,
    -- Identifier of the bank manifest.
    expected_image  text NOT NULL CHECK (expected_image ~ '^[a-z0-9-]{1,40}$'),
    answered_image  text CHECK (answered_image ~ '^[a-z0-9-]{1,40}$'),
    PRIMARY KEY (trial_id, position),
    FOREIGN KEY (trial_id, position) REFERENCES trial_items (trial_id, position),
    UNIQUE (trial_id, expected_image),                                           -- RG21
    UNIQUE (trial_id, answered_image)                                            -- RG21 (placement)
);

CREATE TABLE trial_items_words (
    trial_id       uuid NOT NULL,
    position       smallint NOT NULL,
    expected_word  text NOT NULL CHECK (char_length(expected_word) BETWEEN 1 AND 40),
    answered_word  text CHECK (char_length(answered_word) BETWEEN 1 AND 60),
    PRIMARY KEY (trial_id, position),
    FOREIGN KEY (trial_id, position) REFERENCES trial_items (trial_id, position),
    UNIQUE (trial_id, expected_word)                                             -- RG21
);


-- 3. Disciplines ---------------------------------------------------------------

INSERT INTO disciplines (discipline) VALUES ('cards'), ('images'), ('words');

-- Row-level security on the new tables: everything is refused until the access rules allow it.
ALTER TABLE trial_items_cards  ENABLE ROW LEVEL SECURITY;
ALTER TABLE trial_items_images ENABLE ROW LEVEL SECURITY;
ALTER TABLE trial_items_words  ENABLE ROW LEVEL SECURITY;

-- The deferred check runs with the caller's rights and reads the new tables.
GRANT SELECT ON trial_items_cards, trial_items_images, trial_items_words TO authenticated;


-- 4. Multi-row checks ----------------------------------------------------------
-- Same function, now aware of the four detail tables. CREATE OR REPLACE keeps the triggers.

CREATE OR REPLACE FUNCTION check_trial_integrity() RETURNS trigger
LANGUAGE plpgsql AS $$
DECLARE
    t              trials%ROWTYPE;
    item_rows      integer;
    last_position  integer;
    detail_rows    integer;
    other_rows     integer;
    inconsistent   integer;
    correct_items  integer;
BEGIN
    SELECT * INTO t FROM trials WHERE trial_id = NEW.trial_id;

    -- Exactly item_count items, from position 1 to item_count (positions unique by the key).
    SELECT count(*), max(position) INTO item_rows, last_position
    FROM trial_items WHERE trial_id = t.trial_id;
    IF item_rows <> t.item_count OR last_position <> t.item_count THEN
        RAISE EXCEPTION 'trial %: % items expected, % found', t.trial_id, t.item_count, item_rows;
    END IF;

    -- The content language is set if and only if the trial is a Words trial (RG05).
    IF (t.discipline = 'words') <> (t.content_language IS NOT NULL) THEN
        RAISE EXCEPTION 'trial %: content language is required for words only', t.trial_id;
    END IF;

    -- One row of the discipline's detail table for each item, and none in the others
    -- (exclusive specialisation).
    SELECT
        CASE t.discipline
            WHEN 'numbers' THEN (SELECT count(*) FROM trial_items_numbers WHERE trial_id = t.trial_id)
            WHEN 'cards'   THEN (SELECT count(*) FROM trial_items_cards   WHERE trial_id = t.trial_id)
            WHEN 'images'  THEN (SELECT count(*) FROM trial_items_images  WHERE trial_id = t.trial_id)
            WHEN 'words'   THEN (SELECT count(*) FROM trial_items_words   WHERE trial_id = t.trial_id)
        END,
        (SELECT count(*) FROM trial_items_numbers WHERE trial_id = t.trial_id)
        + (SELECT count(*) FROM trial_items_cards  WHERE trial_id = t.trial_id)
        + (SELECT count(*) FROM trial_items_images WHERE trial_id = t.trial_id)
        + (SELECT count(*) FROM trial_items_words  WHERE trial_id = t.trial_id)
    INTO detail_rows, other_rows;

    IF detail_rows IS NULL THEN
        RAISE EXCEPTION 'trial %: discipline % has no item table', t.trial_id, t.discipline;
    END IF;
    IF detail_rows <> t.item_count THEN
        RAISE EXCEPTION 'trial %: every item needs one % detail row', t.trial_id, t.discipline;
    END IF;
    IF other_rows <> detail_rows THEN
        RAISE EXCEPTION 'trial %: found detail rows of another discipline than %', t.trial_id, t.discipline;
    END IF;

    -- "Correct": empty when the trial is not counted, otherwise true only if answer = expected (RG12).
    IF t.discipline = 'numbers' THEN
        SELECT count(*) INTO inconsistent
        FROM trial_items i
        JOIN trial_items_numbers n USING (trial_id, position)
        WHERE i.trial_id = t.trial_id
          AND i.is_correct IS DISTINCT FROM CASE
                WHEN t.status = 'completed'
                THEN coalesce(n.answered_digit = n.expected_digit, false)
              END;
    ELSIF t.discipline = 'cards' THEN
        SELECT count(*) INTO inconsistent
        FROM trial_items i
        JOIN trial_items_cards c USING (trial_id, position)
        WHERE i.trial_id = t.trial_id
          AND i.is_correct IS DISTINCT FROM CASE
                WHEN t.status = 'completed'
                THEN coalesce(c.answered_card = c.expected_card, false)
              END;
    ELSIF t.discipline = 'images' THEN
        SELECT count(*) INTO inconsistent
        FROM trial_items i
        JOIN trial_items_images m USING (trial_id, position)
        WHERE i.trial_id = t.trial_id
          AND i.is_correct IS DISTINCT FROM CASE
                WHEN t.status = 'completed'
                THEN coalesce(m.answered_image = m.expected_image, false)
              END;
    ELSE
        -- Words: whether a written word is right is decided by the app (RG43, accents and case
        -- ignored); the database only checks that a counted item has a flag and that a blank
        -- is never right.
        SELECT count(*) INTO inconsistent
        FROM trial_items i
        JOIN trial_items_words w USING (trial_id, position)
        WHERE i.trial_id = t.trial_id
          AND CASE
                WHEN t.status = 'completed'
                THEN i.is_correct IS NULL OR (i.is_correct AND w.answered_word IS NULL)
                ELSE i.is_correct IS NOT NULL
              END;
    END IF;
    IF inconsistent > 0 THEN
        RAISE EXCEPTION 'trial %: % items have an inconsistent is_correct', t.trial_id, inconsistent;
    END IF;

    -- Score = number of correct items (RG12, ES07).
    IF t.status = 'completed' THEN
        SELECT count(*) INTO correct_items
        FROM trial_items WHERE trial_id = t.trial_id AND is_correct;
        IF t.score <> correct_items THEN
            RAISE EXCEPTION 'trial %: score % but % correct items', t.trial_id, t.score, correct_items;
        END IF;
    END IF;

    RETURN NULL;
END;
$$;

CREATE CONSTRAINT TRIGGER trial_items_cards_integrity
    AFTER INSERT ON trial_items_cards DEFERRABLE INITIALLY DEFERRED
    FOR EACH ROW EXECUTE FUNCTION check_trial_integrity();
CREATE CONSTRAINT TRIGGER trial_items_images_integrity
    AFTER INSERT ON trial_items_images DEFERRABLE INITIALLY DEFERRED
    FOR EACH ROW EXECUTE FUNCTION check_trial_integrity();
CREATE CONSTRAINT TRIGGER trial_items_words_integrity
    AFTER INSERT ON trial_items_words DEFERRABLE INITIALLY DEFERRED
    FOR EACH ROW EXECUTE FUNCTION check_trial_integrity();


-- 5. Immutable trials ----------------------------------------------------------

CREATE TRIGGER trial_items_cards_immutable BEFORE UPDATE OR DELETE ON trial_items_cards
    FOR EACH ROW EXECUTE FUNCTION forbid_trial_change();
CREATE TRIGGER trial_items_cards_no_truncate BEFORE TRUNCATE ON trial_items_cards
    FOR EACH STATEMENT EXECUTE FUNCTION forbid_trial_change();
CREATE TRIGGER trial_items_images_immutable BEFORE UPDATE OR DELETE ON trial_items_images
    FOR EACH ROW EXECUTE FUNCTION forbid_trial_change();
CREATE TRIGGER trial_items_images_no_truncate BEFORE TRUNCATE ON trial_items_images
    FOR EACH STATEMENT EXECUTE FUNCTION forbid_trial_change();
CREATE TRIGGER trial_items_words_immutable BEFORE UPDATE OR DELETE ON trial_items_words
    FOR EACH ROW EXECUTE FUNCTION forbid_trial_change();
CREATE TRIGGER trial_items_words_no_truncate BEFORE TRUNCATE ON trial_items_words
    FOR EACH STATEMENT EXECUTE FUNCTION forbid_trial_change();


-- 6. Functions, grants and access rules ---------------------------------------

-- Last chosen language of Words (RG05): present if and only if the discipline is words.
ALTER TABLE discipline_settings ADD COLUMN content_language content_language;
ALTER TABLE discipline_settings ADD CONSTRAINT discipline_settings_content_language_words
    CHECK ((discipline = 'words') = (content_language IS NOT NULL));

-- submit_trial now takes the four disciplines. CREATE OR REPLACE keeps the privileges.
CREATE OR REPLACE FUNCTION submit_trial(trial jsonb) RETURNS text
LANGUAGE plpgsql SECURITY INVOKER SET search_path = public, pg_temp AS $$
DECLARE
    new_trial_id uuid := (trial ->> 'trial_id')::uuid;
BEGIN
    -- One upload at a time: sequence numbers follow the commit order (ADR 0011).
    -- The lock is released at the end of the transaction, after the deferred checks.
    PERFORM pg_advisory_xact_lock(hashtext('memory-trainer.submit_trial'));

    -- Already received: nothing to do (RG22, ES06).
    IF EXISTS (SELECT 1 FROM trials WHERE trial_id = new_trial_id) THEN
        RETURN 'duplicate';
    END IF;

    -- The owner comes from the token, never from the uploaded data (ES04).
    INSERT INTO trials (trial_id, owner_id, discipline, mode, status, started_at, item_count,
                        memorization_limit_ms, recall_limit_ms, memorization_ms, recall_ms,
                        content_language, score)
    VALUES (new_trial_id,
            app_private.current_owner(),
            trial ->> 'discipline',
            (trial ->> 'mode')::trial_mode,
            (trial ->> 'status')::trial_status,
            (trial ->> 'started_at')::timestamptz,
            (trial ->> 'item_count')::smallint,
            (trial ->> 'memorization_limit_ms')::integer,
            (trial ->> 'recall_limit_ms')::integer,
            (trial ->> 'memorization_ms')::integer,
            (trial ->> 'recall_ms')::integer,
            (trial ->> 'content_language')::content_language,
            (trial ->> 'score')::smallint);

    INSERT INTO trial_items (trial_id, position, is_correct)
    SELECT new_trial_id, (item ->> 'position')::smallint, (item ->> 'is_correct')::boolean
    FROM jsonb_array_elements(trial -> 'items') AS item;

    IF trial ->> 'discipline' = 'numbers' THEN
        INSERT INTO trial_items_numbers (trial_id, position, expected_digit, answered_digit)
        SELECT new_trial_id, (item ->> 'position')::smallint,
               (item ->> 'expected_digit')::smallint, (item ->> 'answered_digit')::smallint
        FROM jsonb_array_elements(trial -> 'items') AS item;
    ELSIF trial ->> 'discipline' = 'cards' THEN
        INSERT INTO trial_items_cards (trial_id, position, expected_card, answered_card)
        SELECT new_trial_id, (item ->> 'position')::smallint,
               item ->> 'expected_card', item ->> 'answered_card'
        FROM jsonb_array_elements(trial -> 'items') AS item;
    ELSIF trial ->> 'discipline' = 'images' THEN
        INSERT INTO trial_items_images (trial_id, position, expected_image, answered_image)
        SELECT new_trial_id, (item ->> 'position')::smallint,
               item ->> 'expected_image', item ->> 'answered_image'
        FROM jsonb_array_elements(trial -> 'items') AS item;
    ELSIF trial ->> 'discipline' = 'words' THEN
        INSERT INTO trial_items_words (trial_id, position, expected_word, answered_word)
        SELECT new_trial_id, (item ->> 'position')::smallint,
               item ->> 'expected_word', item ->> 'answered_word'
        FROM jsonb_array_elements(trial -> 'items') AS item;
    END IF;

    RETURN 'inserted';
END;
$$;

-- save_settings now also reads the language of each discipline (null except for words).
-- The owner comes from the relay (hotfix 0.1.1). CREATE OR REPLACE keeps the privileges.
CREATE OR REPLACE FUNCTION save_settings(settings jsonb) RETURNS text
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, pg_temp AS $$
DECLARE
    modified_at   timestamptz := (settings ->> 'settings_modified_at')::timestamptz;
    updated_rows  integer;
BEGIN
    UPDATE accounts
    SET interface_language = (settings ->> 'interface_language')::interface_language,
        settings_modified_at = modified_at
    WHERE owner_id = app_private.current_owner()
      AND settings_modified_at < modified_at;
    GET DIAGNOSTICS updated_rows = ROW_COUNT;

    IF updated_rows = 0 THEN
        RETURN 'ignored';   -- older change, or unknown account
    END IF;

    INSERT INTO discipline_settings (owner_id, discipline, group_pattern,
                                     pause_before_memorization_s, pause_before_recall_s,
                                     launch_mode, custom_item_count, custom_memorization_s,
                                     content_language)
    SELECT app_private.current_owner(),
           entry ->> 'discipline',
           -- An empty array stays empty, so the check constraint refuses it (ES07).
           coalesce((SELECT array_agg(value::smallint ORDER BY position)
                     FROM jsonb_array_elements_text(entry -> 'group_pattern') WITH ORDINALITY AS p(value, position)),
                    '{}'),
           (entry ->> 'pause_before_memorization_s')::smallint,
           (entry ->> 'pause_before_recall_s')::smallint,
           (entry ->> 'launch_mode')::trial_mode,
           (entry ->> 'custom_item_count')::smallint,
           (entry ->> 'custom_memorization_s')::smallint,
           (entry ->> 'content_language')::content_language
    FROM jsonb_array_elements(settings -> 'disciplines') AS entry
    ON CONFLICT (owner_id, discipline) DO UPDATE
    SET group_pattern = EXCLUDED.group_pattern,
        pause_before_memorization_s = EXCLUDED.pause_before_memorization_s,
        pause_before_recall_s = EXCLUDED.pause_before_recall_s,
        launch_mode = EXCLUDED.launch_mode,
        custom_item_count = EXCLUDED.custom_item_count,
        custom_memorization_s = EXCLUDED.custom_memorization_s,
        content_language = EXCLUDED.content_language;

    RETURN 'saved';
END;
$$;

-- Grants: the app inserts the items through submit_trial, the backup role reads everything.
GRANT INSERT ON trial_items_cards, trial_items_images, trial_items_words TO authenticated;
GRANT SELECT ON trial_items_cards, trial_items_images, trial_items_words TO backup_reader;

-- App rules: only the items of the signed-in owner's trials (ES04); no owner_id here, the
-- owner is the one of the trial.
CREATE POLICY trial_items_cards_owner_read ON trial_items_cards FOR SELECT TO authenticated
    USING (EXISTS (SELECT 1 FROM trials t WHERE t.trial_id = trial_items_cards.trial_id AND t.owner_id = app_private.current_owner()));
CREATE POLICY trial_items_cards_owner_insert ON trial_items_cards FOR INSERT TO authenticated
    WITH CHECK (EXISTS (SELECT 1 FROM trials t WHERE t.trial_id = trial_items_cards.trial_id AND t.owner_id = app_private.current_owner()));
CREATE POLICY trial_items_images_owner_read ON trial_items_images FOR SELECT TO authenticated
    USING (EXISTS (SELECT 1 FROM trials t WHERE t.trial_id = trial_items_images.trial_id AND t.owner_id = app_private.current_owner()));
CREATE POLICY trial_items_images_owner_insert ON trial_items_images FOR INSERT TO authenticated
    WITH CHECK (EXISTS (SELECT 1 FROM trials t WHERE t.trial_id = trial_items_images.trial_id AND t.owner_id = app_private.current_owner()));
CREATE POLICY trial_items_words_owner_read ON trial_items_words FOR SELECT TO authenticated
    USING (EXISTS (SELECT 1 FROM trials t WHERE t.trial_id = trial_items_words.trial_id AND t.owner_id = app_private.current_owner()));
CREATE POLICY trial_items_words_owner_insert ON trial_items_words FOR INSERT TO authenticated
    WITH CHECK (EXISTS (SELECT 1 FROM trials t WHERE t.trial_id = trial_items_words.trial_id AND t.owner_id = app_private.current_owner()));

-- Backup rule: read everything.
CREATE POLICY trial_items_cards_backup_read ON trial_items_cards FOR SELECT TO backup_reader USING (true);
CREATE POLICY trial_items_images_backup_read ON trial_items_images FOR SELECT TO backup_reader USING (true);
CREATE POLICY trial_items_words_backup_read ON trial_items_words FOR SELECT TO backup_reader USING (true);


-- migrate:down
-- Used on the local machine and the dev branch only (see the initial schema).
-- Restores the Numbers-only integrity check of the initial schema, and the functions and the
-- settings as the previous migrations left them (the policies and grants go with the tables).

CREATE OR REPLACE FUNCTION submit_trial(trial jsonb) RETURNS text
LANGUAGE plpgsql SECURITY INVOKER SET search_path = public, pg_temp AS $$
DECLARE
    new_trial_id uuid := (trial ->> 'trial_id')::uuid;
BEGIN
    PERFORM pg_advisory_xact_lock(hashtext('memory-trainer.submit_trial'));

    IF EXISTS (SELECT 1 FROM trials WHERE trial_id = new_trial_id) THEN
        RETURN 'duplicate';
    END IF;

    INSERT INTO trials (trial_id, owner_id, discipline, mode, status, started_at, item_count,
                        memorization_limit_ms, recall_limit_ms, memorization_ms, recall_ms, score)
    VALUES (new_trial_id,
            app_private.current_owner(),
            trial ->> 'discipline',
            (trial ->> 'mode')::trial_mode,
            (trial ->> 'status')::trial_status,
            (trial ->> 'started_at')::timestamptz,
            (trial ->> 'item_count')::smallint,
            (trial ->> 'memorization_limit_ms')::integer,
            (trial ->> 'recall_limit_ms')::integer,
            (trial ->> 'memorization_ms')::integer,
            (trial ->> 'recall_ms')::integer,
            (trial ->> 'score')::smallint);

    INSERT INTO trial_items (trial_id, position, is_correct)
    SELECT new_trial_id, (item ->> 'position')::smallint, (item ->> 'is_correct')::boolean
    FROM jsonb_array_elements(trial -> 'items') AS item;

    IF trial ->> 'discipline' = 'numbers' THEN
        INSERT INTO trial_items_numbers (trial_id, position, expected_digit, answered_digit)
        SELECT new_trial_id, (item ->> 'position')::smallint,
               (item ->> 'expected_digit')::smallint, (item ->> 'answered_digit')::smallint
        FROM jsonb_array_elements(trial -> 'items') AS item;
    END IF;

    RETURN 'inserted';
END;
$$;

CREATE OR REPLACE FUNCTION save_settings(settings jsonb) RETURNS text
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, pg_temp AS $$
DECLARE
    modified_at   timestamptz := (settings ->> 'settings_modified_at')::timestamptz;
    updated_rows  integer;
BEGIN
    UPDATE accounts
    SET interface_language = (settings ->> 'interface_language')::interface_language,
        settings_modified_at = modified_at
    WHERE owner_id = auth.user_id()
      AND settings_modified_at < modified_at;
    GET DIAGNOSTICS updated_rows = ROW_COUNT;

    IF updated_rows = 0 THEN
        RETURN 'ignored';   -- older change, or unknown account
    END IF;

    INSERT INTO discipline_settings (owner_id, discipline, group_pattern,
                                     pause_before_memorization_s, pause_before_recall_s,
                                     launch_mode, custom_item_count, custom_memorization_s)
    SELECT auth.user_id(),
           entry ->> 'discipline',
           coalesce((SELECT array_agg(value::smallint ORDER BY position)
                     FROM jsonb_array_elements_text(entry -> 'group_pattern') WITH ORDINALITY AS p(value, position)),
                    '{}'),
           (entry ->> 'pause_before_memorization_s')::smallint,
           (entry ->> 'pause_before_recall_s')::smallint,
           (entry ->> 'launch_mode')::trial_mode,
           (entry ->> 'custom_item_count')::smallint,
           (entry ->> 'custom_memorization_s')::smallint
    FROM jsonb_array_elements(settings -> 'disciplines') AS entry
    ON CONFLICT (owner_id, discipline) DO UPDATE
    SET group_pattern = EXCLUDED.group_pattern,
        pause_before_memorization_s = EXCLUDED.pause_before_memorization_s,
        pause_before_recall_s = EXCLUDED.pause_before_recall_s,
        launch_mode = EXCLUDED.launch_mode,
        custom_item_count = EXCLUDED.custom_item_count,
        custom_memorization_s = EXCLUDED.custom_memorization_s;

    RETURN 'saved';
END;
$$;

-- Caution: this rollback fails (foreign key of trials) as soon as a Cards, Images or Words trial
-- exists. It is meant for the local machine and for a dev branch without such trials.
DELETE FROM discipline_settings WHERE discipline IN ('cards', 'images', 'words');
ALTER TABLE discipline_settings DROP COLUMN content_language;
DELETE FROM disciplines WHERE discipline IN ('cards', 'images', 'words');
DROP TABLE trial_items_words, trial_items_images, trial_items_cards;
ALTER TABLE trials DROP COLUMN content_language;
DROP TYPE content_language;

CREATE OR REPLACE FUNCTION check_trial_integrity() RETURNS trigger
LANGUAGE plpgsql AS $$
DECLARE
    t              trials%ROWTYPE;
    item_rows      integer;
    last_position  integer;
    detail_rows    integer;
    inconsistent   integer;
    correct_items  integer;
BEGIN
    SELECT * INTO t FROM trials WHERE trial_id = NEW.trial_id;

    SELECT count(*), max(position) INTO item_rows, last_position
    FROM trial_items WHERE trial_id = t.trial_id;
    IF item_rows <> t.item_count OR last_position <> t.item_count THEN
        RAISE EXCEPTION 'trial %: % items expected, % found', t.trial_id, t.item_count, item_rows;
    END IF;

    IF t.discipline = 'numbers' THEN
        SELECT count(*) INTO detail_rows FROM trial_items_numbers WHERE trial_id = t.trial_id;
        IF detail_rows <> t.item_count THEN
            RAISE EXCEPTION 'trial %: every item needs one numbers detail row', t.trial_id;
        END IF;

        SELECT count(*) INTO inconsistent
        FROM trial_items i
        JOIN trial_items_numbers n USING (trial_id, position)
        WHERE i.trial_id = t.trial_id
          AND i.is_correct IS DISTINCT FROM CASE
                WHEN t.status = 'completed'
                THEN coalesce(n.answered_digit = n.expected_digit, false)
              END;
        IF inconsistent > 0 THEN
            RAISE EXCEPTION 'trial %: % items have an inconsistent is_correct', t.trial_id, inconsistent;
        END IF;
    ELSE
        RAISE EXCEPTION 'trial %: discipline % has no item table yet', t.trial_id, t.discipline;
    END IF;

    IF t.status = 'completed' THEN
        SELECT count(*) INTO correct_items
        FROM trial_items WHERE trial_id = t.trial_id AND is_correct;
        IF t.score <> correct_items THEN
            RAISE EXCEPTION 'trial %: score % but % correct items', t.trial_id, t.score, correct_items;
        END IF;
    END IF;

    RETURN NULL;
END;
$$;
