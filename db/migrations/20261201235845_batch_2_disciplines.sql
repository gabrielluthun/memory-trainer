-- migrate:up
-- =============================================================================
-- Batch 2, tables and integrity: the Cards, Images and Words disciplines next to Numbers.
-- Model: docs/04-specifications/bdd/mpd.md (sections 3 and 4) and the data dictionary.
-- Functions (submit_trial, save_settings), grants and RLS rules for these tables are
-- the next migration step: nothing here changes who can read or write.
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


-- 4. Multi-row checks ----------------------------------------------------------
-- Same function, now aware of the four detail tables. CREATE OR REPLACE keeps the triggers.
-- It runs with the owner's rights: the check must read every detail table of the trial,
-- including those the app role has no right on, and must not depend on RLS rules.

CREATE OR REPLACE FUNCTION check_trial_integrity() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, pg_temp AS $$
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


-- migrate:down
-- Used on the local machine and the dev branch only (see the initial schema).
-- Restores the Numbers-only integrity check of the initial schema.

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
