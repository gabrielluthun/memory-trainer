-- migrate:up

-- Hotfix 0.1.1: on Neon, the app role `authenticated` has no right on the `auth` schema, so
-- submit_trial (caller's rights) and the RLS rules failed with "permission denied for schema
-- auth". The identity is now read by a relay function with the rights of the owner of the
-- tables, who reads `auth` (save_settings already does). Its schema is not exposed by the Data
-- API: the app still calls only submit_trial and save_settings (attack surface).

CREATE SCHEMA app_private;
REVOKE ALL ON SCHEMA app_private FROM PUBLIC;
GRANT USAGE ON SCHEMA app_private TO authenticated;

-- The signed-in owner: the subject of the token, nothing else (ES04).
CREATE FUNCTION app_private.current_owner() RETURNS text
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = pg_catalog, pg_temp
AS $$ SELECT auth.user_id() $$;
REVOKE ALL ON FUNCTION app_private.current_owner() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION app_private.current_owner() TO authenticated;

-- Same function as before, the owner now comes from the relay (its grants are kept).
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

-- App RLS rules: only the rows of the signed-in owner (ES04), through the relay.
ALTER POLICY accounts_owner_read ON accounts
    USING (owner_id = app_private.current_owner());
ALTER POLICY trials_owner_read ON trials
    USING (owner_id = app_private.current_owner());
ALTER POLICY trials_owner_insert ON trials
    WITH CHECK (owner_id = app_private.current_owner());
ALTER POLICY trial_items_owner_read ON trial_items
    USING (EXISTS (SELECT 1 FROM trials t WHERE t.trial_id = trial_items.trial_id AND t.owner_id = app_private.current_owner()));
ALTER POLICY trial_items_owner_insert ON trial_items
    WITH CHECK (EXISTS (SELECT 1 FROM trials t WHERE t.trial_id = trial_items.trial_id AND t.owner_id = app_private.current_owner()));
ALTER POLICY trial_items_numbers_owner_read ON trial_items_numbers
    USING (EXISTS (SELECT 1 FROM trials t WHERE t.trial_id = trial_items_numbers.trial_id AND t.owner_id = app_private.current_owner()));
ALTER POLICY trial_items_numbers_owner_insert ON trial_items_numbers
    WITH CHECK (EXISTS (SELECT 1 FROM trials t WHERE t.trial_id = trial_items_numbers.trial_id AND t.owner_id = app_private.current_owner()));
ALTER POLICY discipline_settings_owner_read ON discipline_settings
    USING (owner_id = app_private.current_owner());

-- migrate:down

ALTER POLICY accounts_owner_read ON accounts
    USING (owner_id = auth.user_id());
ALTER POLICY trials_owner_read ON trials
    USING (owner_id = auth.user_id());
ALTER POLICY trials_owner_insert ON trials
    WITH CHECK (owner_id = auth.user_id());
ALTER POLICY trial_items_owner_read ON trial_items
    USING (EXISTS (SELECT 1 FROM trials t WHERE t.trial_id = trial_items.trial_id AND t.owner_id = auth.user_id()));
ALTER POLICY trial_items_owner_insert ON trial_items
    WITH CHECK (EXISTS (SELECT 1 FROM trials t WHERE t.trial_id = trial_items.trial_id AND t.owner_id = auth.user_id()));
ALTER POLICY trial_items_numbers_owner_read ON trial_items_numbers
    USING (EXISTS (SELECT 1 FROM trials t WHERE t.trial_id = trial_items_numbers.trial_id AND t.owner_id = auth.user_id()));
ALTER POLICY trial_items_numbers_owner_insert ON trial_items_numbers
    WITH CHECK (EXISTS (SELECT 1 FROM trials t WHERE t.trial_id = trial_items_numbers.trial_id AND t.owner_id = auth.user_id()));
ALTER POLICY discipline_settings_owner_read ON discipline_settings
    USING (owner_id = auth.user_id());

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
            auth.user_id(),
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

DROP FUNCTION app_private.current_owner();
DROP SCHEMA app_private;
