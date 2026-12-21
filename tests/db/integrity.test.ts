import type { PGlite } from '@electric-sql/pglite';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { as, createAccount, createDatabase } from './support/database';
import {
	cardsTrial,
	imagesTrial,
	wordsTrial,
	type CardsTrialPayload,
	type ImagesTrialPayload,
	type WordsTrialPayload
} from './support/batch-2-trials';
import { numbersTrial, type NumbersTrialPayload } from './support/numbers-trial';

// The 14 integrity cases of the physical model (docs/04-specifications/bdd/mpd.md, section 8),
// played with the app role, as the Data API would (ES05, ES06, ES07, RG12, RG18, RG22).

const OWNER = 'owner-1';
let db: PGlite;

const submit = (
	trial: NumbersTrialPayload | CardsTrialPayload | ImagesTrialPayload | WordsTrialPayload,
	userId: string | null = OWNER
) =>
	as(db, 'authenticated', userId, async () => {
		const { rows } = await db.query<{ result: string }>(
			'SELECT submit_trial($1::jsonb) AS result',
			[JSON.stringify(trial)]
		);
		return rows[0].result;
	});

interface LaunchColumns {
	launch_mode: string;
	custom_item_count: number;
	custom_memorization_s: number;
}

const STANDARD_LAUNCH: LaunchColumns = {
	launch_mode: 'standard',
	custom_item_count: 80,
	custom_memorization_s: 60
};

const saveSettings = (
	modifiedAt: string,
	language: 'fr' | 'en',
	groupPattern: number[],
	launch: LaunchColumns = STANDARD_LAUNCH
) =>
	as(db, 'authenticated', OWNER, async () => {
		const settings = {
			settings_modified_at: modifiedAt,
			interface_language: language,
			disciplines: [
				{
					discipline: 'numbers',
					group_pattern: groupPattern,
					pause_before_memorization_s: 5,
					pause_before_recall_s: 10,
					...launch
				}
			]
		};
		const { rows } = await db.query<{ result: string }>(
			'SELECT save_settings($1::jsonb) AS result',
			[JSON.stringify(settings)]
		);
		return rows[0].result;
	});

const countTrials = async (trialId: string) => {
	const { rows } = await db.query<{ n: number }>(
		'SELECT count(*)::int AS n FROM trials WHERE trial_id = $1',
		[trialId]
	);
	return rows[0].n;
};

beforeAll(async () => {
	db = await createDatabase();
	await createAccount(db, OWNER);
});

afterAll(async () => {
	await db.close();
});

describe('submit_trial accepts consistent trials', () => {
	it('accepts a complete and consistent Numbers trial', async () => {
		const trial = numbersTrial();

		expect(await submit(trial)).toBe('inserted');
		expect(await countTrials(trial.trial_id)).toBe(1);
	});

	it('RG22 — ignores the same trial sent twice (ES06)', async () => {
		const trial = numbersTrial();

		expect(await submit(trial)).toBe('inserted');
		expect(await submit(trial)).toBe('duplicate');
		expect(await countTrials(trial.trial_id)).toBe(1);
	});

	it('RG23 — accepts an abandoned trial, without score nor "correct" flags', async () => {
		const trial = numbersTrial({ status: 'abandoned' });

		expect(await submit(trial)).toBe('inserted');
	});
});

describe('submit_trial — batch 2 disciplines', () => {
	it.each([
		['trial_items_cards', cardsTrial],
		['trial_items_images', imagesTrial],
		['trial_items_words', wordsTrial]
	] as const)('inserts a trial of %s with its items', async (table, build) => {
		const trial = build();

		expect(await submit(trial)).toBe('inserted');

		const { rows } = await db.query<{ n: number }>(
			`SELECT count(*)::int AS n FROM ${table} WHERE trial_id = $1`,
			[trial.trial_id]
		);
		expect(rows[0].n).toBe(trial.item_count);
	});

	it('keeps the content language of a Words trial', async () => {
		const trial = wordsTrial();
		await submit(trial);

		const { rows } = await db.query<{ content_language: string | null }>(
			'SELECT content_language FROM trials WHERE trial_id = $1',
			[trial.trial_id]
		);
		expect(rows).toEqual([{ content_language: 'fr' }]);
	});
});

describe('submit_trial refuses inconsistent trials (ES07)', () => {
	it('refuses 79 items instead of 80', async () => {
		const trial = numbersTrial();
		trial.items.pop();

		await expect(submit(trial)).rejects.toThrow(/80 items expected, 79 found/);
	});

	it('RG12 — refuses a score different from the number of correct items', async () => {
		const trial = numbersTrial({ correctCount: 70 });
		trial.score = 71;

		await expect(submit(trial)).rejects.toThrow(/score 71 but 70 correct items/);
	});

	it('RG12 — refuses an item marked correct with a wrong answer', async () => {
		const trial = numbersTrial({ correctCount: 70 });
		trial.items[79].is_correct = true;
		trial.score = 71;

		await expect(submit(trial)).rejects.toThrow(/inconsistent is_correct/);
	});

	it('RG02 — refuses a digit outside 0 to 9', async () => {
		const trial = numbersTrial();
		trial.items[0].expected_digit = 12;

		await expect(submit(trial)).rejects.toThrow(/check constraint/);
	});

	it('ES01 — refuses a trial from an unknown account', async () => {
		await expect(submit(numbersTrial(), 'stranger')).rejects.toThrow(/foreign key/);
	});

	it('refuses an item added directly to an existing trial', async () => {
		const trial = numbersTrial();
		await submit(trial);

		await expect(
			as(db, 'authenticated', OWNER, () =>
				db.query(
					'INSERT INTO trial_items (trial_id, position, is_correct) VALUES ($1, 81, false)',
					[trial.trial_id]
				)
			)
		).rejects.toThrow(/80 items expected, 81 found/);
	});
});

describe('RG18 — closed trials are immutable, even for the owner of the tables (ES05)', () => {
	let trialId: string;

	beforeAll(async () => {
		const trial = numbersTrial();
		await submit(trial);
		trialId = trial.trial_id;
	});

	it('refuses an update of a trial', async () => {
		await expect(
			db.query('UPDATE trials SET score = 80 WHERE trial_id = $1', [trialId])
		).rejects.toThrow(/trials are immutable/);
	});

	it('refuses a deletion of items', async () => {
		await expect(
			db.query('DELETE FROM trial_items WHERE trial_id = $1', [trialId])
		).rejects.toThrow(/trials are immutable/);
	});

	it('refuses emptying the trial tables', async () => {
		await expect(
			db.exec(
				`TRUNCATE trials, trial_items, trial_items_numbers, trial_items_cards,
					trial_items_images, trial_items_words`
			)
		).rejects.toThrow(/trials are immutable/);
	});
});

describe('save_settings keeps the most recent change (ADR 0012)', () => {
	it('saves a newer change, then ignores an older one', async () => {
		expect(await saveSettings('2026-11-21T10:00:00Z', 'en', [2, 3])).toBe('saved');
		expect(await saveSettings('2026-11-21T09:00:00Z', 'fr', [2])).toBe('ignored');

		const { rows } = await db.query<{ interface_language: string; group_pattern: number[] }>(`
			SELECT a.interface_language, s.group_pattern
			FROM accounts a JOIN discipline_settings s USING (owner_id)
			WHERE owner_id = 'owner-1'
		`);
		expect(rows).toEqual([{ interface_language: 'en', group_pattern: [2, 3] }]);
	});
});

describe('display pattern (RG11, ADR 0027)', () => {
	const later = (minutes: number) => new Date(Date.UTC(2026, 10, 22, 12, minutes)).toISOString();

	it.each([[[5]], [[1, 1, 1]], [[5, 5, 5]]])('ES07 — accepts the pattern %j', async (pattern) => {
		expect(await saveSettings(later(pattern.length * 10 + pattern[0]), 'fr', pattern)).toBe(
			'saved'
		);
	});

	it.each([[[]], [[6]], [[0]], [[2, 2, 2, 2]]])(
		'ES07 — refuses the pattern %j',
		async (pattern) => {
			await expect(saveSettings(later(59), 'fr', pattern)).rejects.toThrow(/check constraint/);
		}
	);
});

describe('last launch settings (US09, ADR 0028)', () => {
	const later = (minutes: number) => new Date(Date.UTC(2026, 10, 24, 12, minutes)).toISOString();

	it('US09 CA4 — saves the last mode and custom settings of a discipline', async () => {
		const launch = { launch_mode: 'custom', custom_item_count: 12, custom_memorization_s: 45 };

		expect(await saveSettings(later(1), 'fr', [2], launch)).toBe('saved');

		const { rows } = await db.query<LaunchColumns>(`
			SELECT launch_mode, custom_item_count, custom_memorization_s
			FROM discipline_settings WHERE owner_id = 'owner-1'
		`);
		expect(rows).toEqual([launch]);
	});

	it.each([
		[20, { custom_item_count: 1, custom_memorization_s: 1 }],
		[21, { custom_item_count: 500, custom_memorization_s: 3_600 }]
	])('ES07 — accepts the bounds (at minute %i) %j', async (minute, bounds) => {
		expect(await saveSettings(later(minute), 'fr', [2], { ...STANDARD_LAUNCH, ...bounds })).toBe(
			'saved'
		);
	});

	it.each([
		[{ custom_item_count: 0 }],
		[{ custom_item_count: 501 }],
		[{ custom_memorization_s: 0 }],
		[{ custom_memorization_s: 3_601 }]
	])('ES07 — refuses %j', async (outOfBounds) => {
		await expect(
			saveSettings(later(59), 'fr', [2], { ...STANDARD_LAUNCH, ...outOfBounds })
		).rejects.toThrow(/check constraint/);
	});

	it('ES07 — refuses an unknown mode', async () => {
		await expect(
			saveSettings(later(58), 'fr', [2], { ...STANDARD_LAUNCH, launch_mode: 'expert' })
		).rejects.toThrow(/invalid input value for enum/);
	});
});

describe('sequence numbers (ADR 0011)', () => {
	it('increase with each accepted trial, leaving gaps for refused ones', async () => {
		const first = numbersTrial();
		const refused = numbersTrial();
		refused.score = 0;
		const second = numbersTrial();

		await submit(first);
		await expect(submit(refused)).rejects.toThrow();
		await submit(second);

		const { rows } = await db.query<{ sequence_number: string }>(
			'SELECT sequence_number FROM trials WHERE trial_id = ANY($1) ORDER BY sequence_number',
			[[first.trial_id, second.trial_id]]
		);
		const [a, b] = rows.map((row) => Number(row.sequence_number));
		expect(b).toBeGreaterThan(a);
	});
});

// Batch 2 (Cards, Images, Words): the same rules, played on the tables directly, as the owner of
// the tables. The functions and the access rules of the app come with the next steps.
type Batch2Payload = CardsTrialPayload | ImagesTrialPayload | WordsTrialPayload;

const DETAIL_TABLE = {
	cards: 'trial_items_cards',
	images: 'trial_items_images',
	words: 'trial_items_words'
} as const;

/** Inserts a trial in one transaction, so the deferred checks run at its end (ADR 0017). */
const insertTrial = (
	trial: Batch2Payload | (NumbersTrialPayload & { content_language?: 'fr' | 'en' | null }),
	detailTable: string = trial.discipline === 'numbers'
		? 'trial_items_numbers'
		: DETAIL_TABLE[trial.discipline]
) =>
	db.transaction(async (tx) => {
		await tx.query(
			`INSERT INTO trials (trial_id, owner_id, discipline, mode, status, started_at, item_count,
				memorization_limit_ms, recall_limit_ms, memorization_ms, recall_ms, content_language, score)
			VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13)`,
			[
				trial.trial_id,
				OWNER,
				trial.discipline,
				trial.mode,
				trial.status,
				trial.started_at,
				trial.item_count,
				trial.memorization_limit_ms,
				trial.recall_limit_ms,
				trial.memorization_ms,
				trial.recall_ms,
				'content_language' in trial ? trial.content_language : null,
				trial.score
			]
		);
		for (const item of trial.items) {
			await tx.query(
				'INSERT INTO trial_items (trial_id, position, is_correct) VALUES ($1, $2, $3)',
				[trial.trial_id, item.position, item.is_correct]
			);
			const values: Record<string, unknown> = { ...item };
			delete values.position;
			delete values.is_correct;
			const columns = Object.keys(values);
			await tx.query(
				`INSERT INTO ${detailTable} (trial_id, position, ${columns.join(', ')})
				VALUES ($1, $2, ${columns.map((_, index) => `$${index + 3}`).join(', ')})`,
				[trial.trial_id, item.position, ...Object.values(values)]
			);
		}
	});

describe('batch 2 — accepts consistent trials', () => {
	it('accepts a consistent Cards trial of 52 cards', async () => {
		const trial = cardsTrial();

		await insertTrial(trial);

		expect(await countTrials(trial.trial_id)).toBe(1);
	});

	it('accepts a consistent Images trial of 30 images', async () => {
		const trial = imagesTrial();

		await insertTrial(trial);

		expect(await countTrials(trial.trial_id)).toBe(1);
	});

	it('accepts a consistent Words trial of 50 words, in French', async () => {
		const trial = wordsTrial();

		await insertTrial(trial);

		expect(await countTrials(trial.trial_id)).toBe(1);
	});

	it('RG10 — accepts a Words answer of 60 characters, and refuses one of 61', async () => {
		const trial = wordsTrial();
		trial.items[0].answered_word = 'é'.repeat(60);
		await insertTrial(trial);
		expect(await countTrials(trial.trial_id)).toBe(1);

		const tooLong = wordsTrial();
		tooLong.items[0].answered_word = 'é'.repeat(61);
		await expect(insertTrial(tooLong)).rejects.toThrow(/answered_word|check/i);
	});

	it('RG23 — accepts an abandoned Cards trial, with blanks and no score', async () => {
		const trial = cardsTrial({ status: 'abandoned', correctCount: 0 });
		trial.items[0].answered_card = null;

		await insertTrial(trial);

		expect(await countTrials(trial.trial_id)).toBe(1);
	});
});

describe('RG21 — no element twice in a trial', () => {
	it('RG21 — refuses a card twice in a trial', async () => {
		const trial = cardsTrial();
		trial.items[1].expected_card = trial.items[0].expected_card;

		await expect(insertTrial(trial)).rejects.toThrow(/unique|duplicate key/);
	});

	it('RG21 — refuses a card placed twice in a trial', async () => {
		const trial = cardsTrial();
		trial.items[1].answered_card = trial.items[0].answered_card;

		await expect(insertTrial(trial)).rejects.toThrow(/unique|duplicate key/);
	});

	it('RG21 — refuses an image twice in a trial', async () => {
		const trial = imagesTrial();
		trial.items[1].expected_image = trial.items[0].expected_image;

		await expect(insertTrial(trial)).rejects.toThrow(/unique|duplicate key/);
	});

	it('RG21 — refuses an image placed twice in a trial', async () => {
		const trial = imagesTrial();
		trial.items[1].answered_image = trial.items[0].answered_image;

		await expect(insertTrial(trial)).rejects.toThrow(/unique|duplicate key/);
	});

	it('RG21 — refuses a word twice in a trial', async () => {
		const trial = wordsTrial();
		trial.items[1].expected_word = trial.items[0].expected_word;

		await expect(insertTrial(trial)).rejects.toThrow(/unique|duplicate key/);
	});

	it('accepts the same card in two different trials', async () => {
		await insertTrial(cardsTrial({ seed: 7 }));
		await insertTrial(cardsTrial({ seed: 7 }));
	});
});

describe('batch 2 — one detail table per discipline', () => {
	it('refuses an item in the detail table of another discipline', async () => {
		const trial = cardsTrial();
		const asWords = {
			...trial,
			items: trial.items.map(({ position, is_correct, expected_card, answered_card }) => ({
				position,
				is_correct,
				expected_word: expected_card,
				answered_word: answered_card
			}))
		};

		await expect(
			db.transaction(async (tx) => {
				await tx.query(
					`INSERT INTO trials (trial_id, owner_id, discipline, mode, status, started_at, item_count,
						memorization_limit_ms, recall_limit_ms, memorization_ms, recall_ms, score)
					VALUES ($1, $2, 'cards', 'standard', 'completed', $3, 52, 300000, 240000, 1000, 1000, $4)`,
					[trial.trial_id, OWNER, trial.started_at, trial.score]
				);
				for (const item of asWords.items) {
					await tx.query(
						'INSERT INTO trial_items (trial_id, position, is_correct) VALUES ($1, $2, $3)',
						[trial.trial_id, item.position, item.is_correct]
					);
					await tx.query(
						`INSERT INTO trial_items_words (trial_id, position, expected_word, answered_word)
						VALUES ($1, $2, $3, $4)`,
						[trial.trial_id, item.position, item.expected_word, item.answered_word]
					);
				}
			})
		).rejects.toThrow(/every item needs one cards detail row/);
	});

	it('refuses an item in two detail tables', async () => {
		const trial = imagesTrial();

		await expect(
			db.transaction(async (tx) => {
				await tx.query(
					`INSERT INTO trials (trial_id, owner_id, discipline, mode, status, started_at, item_count,
						memorization_limit_ms, recall_limit_ms, memorization_ms, recall_ms, score)
					VALUES ($1, $2, 'images', 'standard', 'abandoned', $3, 1, 300000, 240000, 1000, 1000, NULL)`,
					[trial.trial_id, OWNER, trial.started_at]
				);
				await tx.query('INSERT INTO trial_items (trial_id, position) VALUES ($1, 1)', [
					trial.trial_id
				]);
				await tx.query(
					`INSERT INTO trial_items_images (trial_id, position, expected_image) VALUES ($1, 1, 'image-01')`,
					[trial.trial_id]
				);
				await tx.query(
					`INSERT INTO trial_items_words (trial_id, position, expected_word) VALUES ($1, 1, 'mot')`,
					[trial.trial_id]
				);
			})
		).rejects.toThrow(/detail row/);
	});
});

describe('RG05 — content language only for Words', () => {
	it('refuses a Words trial without content language', async () => {
		const trial = wordsTrial();
		trial.content_language = null;

		await expect(insertTrial(trial)).rejects.toThrow(/content language/);
	});

	it('refuses a content language on a Numbers trial', async () => {
		const trial = { ...numbersTrial(), content_language: 'fr' as const };

		await expect(insertTrial(trial)).rejects.toThrow(/content language/);
	});

	it('refuses a content language on a Cards trial', async () => {
		const trial = cardsTrial();
		trial.content_language = 'en';

		await expect(insertTrial(trial)).rejects.toThrow(/content language/);
	});

	it('refuses a language other than French or English', async () => {
		const trial = wordsTrial();
		(trial as { content_language: string | null }).content_language = 'de';

		await expect(insertTrial(trial)).rejects.toThrow(/invalid input value for enum/);
	});

	it('accepts a Words trial in English', async () => {
		const trial = wordsTrial();
		trial.content_language = 'en';

		await insertTrial(trial);

		expect(await countTrials(trial.trial_id)).toBe(1);
	});
});

describe('RG12, RG43 — "correct" flags of batch 2', () => {
	it('refuses an empty word marked correct', async () => {
		const trial = wordsTrial({ correctCount: 49 });
		trial.items[49].answered_word = null;
		trial.items[49].is_correct = true;
		trial.score = 50;

		await expect(insertTrial(trial)).rejects.toThrow(/inconsistent is_correct/);
	});

	it('accepts an empty word marked wrong', async () => {
		const trial = wordsTrial({ correctCount: 49 });
		trial.items[49].answered_word = null;

		await insertTrial(trial);

		expect(await countTrials(trial.trial_id)).toBe(1);
	});

	it('RG43 — leaves the decision to the app for a written word, right or wrong', async () => {
		const trial = wordsTrial({ correctCount: 49 });
		// "Forêt" written for "foret": the app decides it is right, the database only checks blanks.
		trial.items[49].is_correct = true;
		trial.score = 50;

		await insertTrial(trial);

		expect(await countTrials(trial.trial_id)).toBe(1);
	});

	it('refuses a card marked correct with a wrong answer', async () => {
		const trial = cardsTrial({ correctCount: 40 });
		trial.items[51].is_correct = true;
		trial.score = 41;

		await expect(insertTrial(trial)).rejects.toThrow(/inconsistent is_correct/);
	});

	it('refuses an image marked wrong with the right answer', async () => {
		const trial = imagesTrial({ correctCount: 20 });
		trial.items[0].is_correct = false;
		trial.score = 19;

		await expect(insertTrial(trial)).rejects.toThrow(/inconsistent is_correct/);
	});

	it('refuses a Cards score different from the number of correct items', async () => {
		const trial = cardsTrial({ correctCount: 40 });
		trial.score = 41;

		await expect(insertTrial(trial)).rejects.toThrow(/score 41 but 40 correct items/);
	});

	it('refuses 51 cards instead of 52', async () => {
		const trial = cardsTrial();
		trial.items.pop();

		await expect(insertTrial(trial)).rejects.toThrow(/52 items expected, 51 found/);
	});
});

describe('ES07 — formats of batch 2', () => {
	it.each(['1S', '0H', 'AX', 'a', 'ASS', 'as'])('ES07 — refuses the card code %j', async (code) => {
		const trial = cardsTrial();
		trial.items[0].expected_card = code;

		await expect(insertTrial(trial)).rejects.toThrow(/check constraint/);
	});

	it('ES07 — refuses a placed card code out of the 52', async () => {
		const trial = cardsTrial({ status: 'abandoned', correctCount: 0 });
		trial.items[0].answered_card = 'AX';

		await expect(insertTrial(trial)).rejects.toThrow(/check constraint/);
	});

	it.each(['Image-01', 'image_01', 'image 01', '', 'a'.repeat(41)])(
		'ES07 — refuses the image id %j',
		async (id) => {
			const trial = imagesTrial();
			trial.items[0].expected_image = id;

			await expect(insertTrial(trial)).rejects.toThrow(/check constraint/);
		}
	);

	it('ES07 — accepts an image id of 40 characters', async () => {
		const trial = imagesTrial({ status: 'abandoned', correctCount: 0 });
		trial.items[0].expected_image = 'a'.repeat(40);

		await insertTrial(trial);

		expect(await countTrials(trial.trial_id)).toBe(1);
	});

	it('ES07 — refuses a word of 41 characters', async () => {
		const trial = wordsTrial();
		trial.items[0].expected_word = 'a'.repeat(41);

		await expect(insertTrial(trial)).rejects.toThrow(/check constraint/);
	});

	it('ES07 — refuses an empty shown word', async () => {
		const trial = wordsTrial();
		trial.items[0].expected_word = '';

		await expect(insertTrial(trial)).rejects.toThrow(/check constraint/);
	});

	it('ES07 — refuses an answer of 61 characters', async () => {
		const trial = wordsTrial();
		trial.items[0].answered_word = 'a'.repeat(61);

		await expect(insertTrial(trial)).rejects.toThrow(/check constraint/);
	});

	it('ES07 — accepts a word of 40 characters and an answer of 60', async () => {
		const trial = wordsTrial({ status: 'abandoned' });
		trial.items[0].expected_word = 'a'.repeat(40);
		trial.items[0].answered_word = 'b'.repeat(60);

		await insertTrial(trial);

		expect(await countTrials(trial.trial_id)).toBe(1);
	});

	it('ES07 — refuses a written word that is the empty text (a blank is NULL)', async () => {
		const trial = wordsTrial();
		trial.items[0].answered_word = '';
		trial.items[0].is_correct = false;

		await expect(insertTrial(trial)).rejects.toThrow(/check constraint/);
	});
});

describe('RG18 — batch 2 trials are immutable too (ES05)', () => {
	it.each([
		['trial_items_cards', cardsTrial],
		['trial_items_images', imagesTrial],
		['trial_items_words', wordsTrial]
	] as const)('refuses an update and an emptying of %s', async (table, make) => {
		const trial = make({ seed: 11 });
		await insertTrial(trial);

		await expect(
			db.query(`UPDATE ${table} SET position = position WHERE trial_id = $1`, [trial.trial_id])
		).rejects.toThrow(/trials are immutable/);
		await expect(db.exec(`TRUNCATE ${table}`)).rejects.toThrow(/trials are immutable/);
	});
});

describe('batch 2 — disciplines of the reference data', () => {
	it('lists numbers, cards, images and words', async () => {
		const { rows } = await db.query<{ discipline: string }>(
			'SELECT discipline FROM disciplines ORDER BY discipline'
		);

		expect(rows.map((row) => row.discipline)).toEqual(['cards', 'images', 'numbers', 'words']);
	});
});

describe('save_settings — Words language', () => {
	it('keeps the language of Words', async () => {
		const settings = {
			settings_modified_at: '2026-12-02T10:00:00Z',
			interface_language: 'fr',
			disciplines: [
				{
					discipline: 'numbers',
					group_pattern: [2],
					pause_before_memorization_s: 0,
					pause_before_recall_s: 0,
					...STANDARD_LAUNCH
				},
				{
					discipline: 'words',
					group_pattern: [1],
					pause_before_memorization_s: 0,
					pause_before_recall_s: 0,
					...STANDARD_LAUNCH,
					content_language: 'en'
				}
			]
		};
		const saved = await as(db, 'authenticated', OWNER, async () => {
			const { rows } = await db.query<{ result: string }>(
				'SELECT save_settings($1::jsonb) AS result',
				[JSON.stringify(settings)]
			);
			return rows[0].result;
		});
		expect(saved).toBe('saved');

		const { rows } = await db.query<{ discipline: string; content_language: string | null }>(
			`SELECT discipline, content_language FROM discipline_settings
			 WHERE owner_id = 'owner-1' AND discipline IN ('numbers', 'words') ORDER BY discipline`
		);
		expect(rows).toEqual([
			{ discipline: 'numbers', content_language: null },
			{ discipline: 'words', content_language: 'en' }
		]);
	});
});

describe('save_settings — language rule of the settings (RG05, ES07)', () => {
	const entry = (discipline: string, content_language?: string) => ({
		discipline,
		group_pattern: [2],
		pause_before_memorization_s: 0,
		pause_before_recall_s: 0,
		...STANDARD_LAUNCH,
		...(content_language ? { content_language } : {})
	});
	const save = (minute: number, disciplines: object[]) =>
		as(db, 'authenticated', OWNER, () =>
			db.query('SELECT save_settings($1::jsonb)', [
				JSON.stringify({
					settings_modified_at: new Date(Date.UTC(2026, 11, 3, 12, minute)).toISOString(),
					interface_language: 'fr',
					disciplines
				})
			])
		);

	it('refuses Words settings without a language', async () => {
		await expect(save(1, [entry('words')])).rejects.toThrow(
			/discipline_settings_content_language_words/
		);
	});

	it('refuses Numbers settings with a language', async () => {
		await expect(save(2, [entry('numbers', 'fr')])).rejects.toThrow(
			/discipline_settings_content_language_words/
		);
	});

	it('refuses the same rule on a direct write', async () => {
		await expect(
			db.query(
				`INSERT INTO discipline_settings (owner_id, discipline, group_pattern, pause_before_memorization_s,
					pause_before_recall_s, launch_mode, custom_item_count, custom_memorization_s, content_language)
				 VALUES ('owner-1', 'cards', '{3}', 0, 0, 'standard', 52, 60, 'en')`
			)
		).rejects.toThrow(/discipline_settings_content_language_words/);
	});
});
