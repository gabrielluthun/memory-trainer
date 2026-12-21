import type { SequenceRecall } from '../domain/recall/sequence-recall';
import { describe, expect, it } from 'vitest';
import { FakeMonotonicClock } from '../../../tests/fakes/fake-monotonic-clock';
import type { ContentLanguage, Discipline, DisciplineName } from '../domain/disciplines/discipline';
import { NumbersDiscipline } from '../domain/disciplines/numbers';
import { PausedBeforeMemorization } from '../domain/trial/trial';
import { as, createAccount, createDatabase } from '../../../tests/db/support/database';
import { TrialMapper } from './trial-mapper';

const completedTrial = () => {
	const clock = new FakeMonotonicClock();
	const memorizing = PausedBeforeMemorization.begin(
		{
			id: '0b9f4c52-1b0e-4a51-9a3e-2f3c8a1d7e90',
			discipline: new NumbersDiscipline(),
			mode: 'standard',
			format: { itemCount: 2, memorizationMs: 60_000, recallMs: 240_000 },
			pauses: { beforeMemorizationMs: 0, beforeRecallMs: 0 },
			displayPattern: [2],
			contentLanguage: null,
			items: [7, 0],
			startedAt: new Date('2026-11-22T10:00:00Z')
		},
		clock
	).startMemorization();
	clock.advance(40_000);
	const recalling = memorizing.finishMemorization().startRecall();
	(recalling.recall as SequenceRecall).type(7);
	clock.advance(30_000);
	return recalling.finishRecall();
};

/** The same trial, abandoned during recall and kept out of the statistics (RG23). */
const abandonedTrial = () => {
	const clock = new FakeMonotonicClock();
	const memorizing = PausedBeforeMemorization.begin(
		{
			id: '5d1c2b7e-8f4a-4c3d-9e2b-1a0f6c7d8e9f',
			discipline: new NumbersDiscipline(),
			mode: 'standard',
			format: { itemCount: 2, memorizationMs: 60_000, recallMs: 240_000 },
			pauses: { beforeMemorizationMs: 0, beforeRecallMs: 0 },
			displayPattern: [2],
			contentLanguage: null,
			items: [7, 0],
			startedAt: new Date('2026-11-22T10:00:00Z')
		},
		clock
	).startMemorization();
	clock.advance(40_000);
	const recalling = memorizing.finishMemorization().startRecall();
	(recalling.recall as SequenceRecall).type(7);
	clock.advance(10_000);
	return recalling.abandon().keepOutOfStats();
};

describe('TrialMapper', () => {
	it('ADR 0010 — turns a completed trial into the document submit_trial expects', () => {
		expect(new TrialMapper().toRecord(completedTrial())).toEqual({
			trial_id: '0b9f4c52-1b0e-4a51-9a3e-2f3c8a1d7e90',
			discipline: 'numbers',
			mode: 'standard',
			status: 'completed',
			started_at: '2026-11-22T10:00:00.000Z',
			item_count: 2,
			memorization_limit_ms: 60_000,
			recall_limit_ms: 240_000,
			memorization_ms: 40_000,
			recall_ms: 30_000,
			score: 1,
			content_language: null,
			items: [
				{ position: 1, expected_digit: 7, answered_digit: 7, is_correct: true },
				{ position: 2, expected_digit: 0, answered_digit: null, is_correct: false }
			]
		});
	});

	it('RG22 — the start date is an instant in universal time, whatever the device time zone', () => {
		const record = new TrialMapper().toRecord(completedTrial());

		expect(record.started_at.endsWith('Z')).toBe(true);
	});

	it('US12 — reads a stored trial back as a summary for the history', () => {
		const mapper = new TrialMapper();

		expect(mapper.toSummary(mapper.toRecord(completedTrial()))).toEqual({
			id: '0b9f4c52-1b0e-4a51-9a3e-2f3c8a1d7e90',
			discipline: 'numbers',
			mode: 'standard',
			status: 'completed',
			startedAt: new Date('2026-11-22T10:00:00Z'),
			itemCount: 2,
			score: 1,
			memorizationMs: 40_000,
			recallMs: 30_000,
			rejected: false
		});
	});

	it('US11, US12 — reads a stored trial back with its detail, item by item', () => {
		const mapper = new TrialMapper();

		const detail = mapper.toDetail(mapper.toRecord(completedTrial()));

		expect(detail.recallMs).toBe(30_000);
		expect(detail.results).toEqual([
			{ position: 1, expected: 7, answer: 7, correct: true },
			{ position: 2, expected: 0, answer: null, correct: false }
		]);
	});

	it('US12 — the summary carries no item, the list stays light', () => {
		const mapper = new TrialMapper();

		expect(mapper.toSummary(mapper.toRecord(completedTrial()))).not.toHaveProperty('results');
	});

	it('RG23, data dictionary — an abandoned trial is stored without a score nor any "juste"', () => {
		expect(new TrialMapper().toRecord(abandonedTrial())).toMatchObject({
			status: 'abandoned',
			memorization_ms: 40_000,
			recall_ms: 10_000,
			score: null,
			items: [
				{ position: 1, expected_digit: 7, answered_digit: 7, is_correct: null },
				{ position: 2, expected_digit: 0, answered_digit: null, is_correct: null }
			]
		});
	});
});

describe('TrialMapper — round trip of a Numbers trial, unchanged', () => {
	it('keeps the digit columns and a null language, and reads the detail back', () => {
		const mapper = new TrialMapper();

		const record = mapper.toRecord(completedTrial());

		expect(record.content_language).toBeNull();
		expect(record.items[0]).toEqual({
			position: 1,
			expected_digit: 7,
			answered_digit: 7,
			is_correct: true
		});
		expect(mapper.toDetail(record).results).toEqual([
			{ position: 1, expected: 7, answer: 7, correct: true },
			{ position: 2, expected: 0, answer: null, correct: false }
		]);
	});
});

/** A discipline of text items, to follow the trial up to its stored form. */
const textDiscipline = (name: DisciplineName, answer: string): Discipline<string, string> => ({
	name,
	maxCustomItems: 2,
	standardFormat: () => ({ itemCount: 2, memorizationMs: 60_000, recallMs: 240_000 }),
	draw: () => [],
	createRecall: () => ({ answers: () => ['', answer] }),
	score: (items, answers) =>
		items.map((expected, index) => ({
			position: index + 1,
			expected,
			answer: answers[index] ?? null,
			correct: answers[index] === expected
		})),
	matches: (answer, expected) => answer === expected
});

const completedTextTrial = (
	name: DisciplineName,
	items: string[],
	contentLanguage: ContentLanguage | null,
	answer = 'x'
) => {
	const clock = new FakeMonotonicClock();
	const memorizing = PausedBeforeMemorization.begin(
		{
			id: '8e2a6f10-3c4b-4d5e-9f60-7a8b9c0d1e2f',
			discipline: textDiscipline(name, answer),
			mode: 'standard',
			format: { itemCount: 2, memorizationMs: 60_000, recallMs: 240_000 },
			pauses: { beforeMemorizationMs: 0, beforeRecallMs: 0 },
			displayPattern: [1],
			contentLanguage,
			items,
			startedAt: new Date('2026-11-22T10:00:00Z')
		},
		clock
	).startMemorization();
	clock.advance(10_000);
	const recalling = memorizing.finishMemorization().startRecall();
	clock.advance(5_000);
	return recalling.finishRecall();
};

describe('TrialMapper — the detail table of each discipline (data dictionary)', () => {
	it('Cards — writes expected_card and answered_card, no language', () => {
		const record = new TrialMapper().toRecord(
			completedTextTrial('cards', ['AS', 'KH'], null, 'KS')
		);

		expect(record).toMatchObject({ discipline: 'cards', content_language: null });
		expect(record.items).toEqual([
			{ position: 1, expected_card: 'AS', answered_card: null, is_correct: false },
			{ position: 2, expected_card: 'KH', answered_card: 'KS', is_correct: false }
		]);
	});

	it('toDetail gives the results of a Cards trial', () => {
		const mapper = new TrialMapper();

		const detail = mapper.toDetail(
			mapper.toRecord(completedTextTrial('cards', ['AS', 'KH'], null, 'KS'))
		);

		expect(detail.discipline).toBe('cards');
		expect(detail.results).toEqual([
			{ position: 1, expected: 'AS', answer: null, correct: false },
			{ position: 2, expected: 'KH', answer: 'KS', correct: false }
		]);
	});

	it('toDetail gives the results of a Words trial', () => {
		const mapper = new TrialMapper();

		const detail = mapper.toDetail(
			mapper.toRecord(completedTextTrial('words', ['pomme', 'forêt'], 'fr', 'foret'))
		);

		expect(detail.discipline).toBe('words');
		expect(detail.results).toEqual([
			{ position: 1, expected: 'pomme', answer: null, correct: false },
			{ position: 2, expected: 'forêt', answer: 'foret', correct: false }
		]);
	});

	it('toDetail reads a Words trial received from the Data API, a blank answer as no answer', () => {
		const mapper = new TrialMapper();
		const record = mapper.toRecord(completedTextTrial('words', ['pomme', 'forêt'], 'fr', 'foret'));
		const detail = mapper.toDetail({
			...record,
			items: [
				{ position: 1, expected_word: 'pomme', answered_word: 'pomme', is_correct: true },
				{ position: 2, expected_word: 'forêt', answered_word: null, is_correct: false }
			]
		});

		expect(detail.results).toEqual([
			{ position: 1, expected: 'pomme', answer: 'pomme', correct: true },
			{ position: 2, expected: 'forêt', answer: null, correct: false }
		]);
	});

	it('Images — writes expected_image and answered_image', () => {
		const record = new TrialMapper().toRecord(completedTextTrial('images', ['cat', 'dog'], null));

		expect(record.items[0]).toEqual({
			position: 1,
			expected_image: 'cat',
			answered_image: null,
			is_correct: false
		});
	});

	it('RG05 — Words writes expected_word, answered_word and the language of the content', () => {
		const record = new TrialMapper().toRecord(completedTextTrial('words', ['pomme', 'x'], 'fr'));

		expect(record.content_language).toBe('fr');
		expect(record.items).toEqual([
			{ position: 1, expected_word: 'pomme', answered_word: null, is_correct: false },
			{ position: 2, expected_word: 'x', answered_word: 'x', is_correct: true }
		]);
	});

	it('RG43 — a word left blank is stored as no answer, and the database accepts the trial', async () => {
		const record = new TrialMapper().toRecord(completedTextTrial('words', ['pomme', 'x'], 'fr'));

		expect(record.items).toEqual([
			{ position: 1, expected_word: 'pomme', answered_word: null, is_correct: false },
			{ position: 2, expected_word: 'x', answered_word: 'x', is_correct: true }
		]);
		const remote = await createDatabase();
		await createAccount(remote, 'owner-1');
		const answer = await as(remote, 'authenticated', 'owner-1', () =>
			remote.query<{ submit_trial: string }>('SELECT submit_trial($1::jsonb)', [
				JSON.stringify(record)
			])
		);
		expect(answer.rows[0].submit_trial).toBe('inserted');
		await remote.close();
	});

	it('RG19 — a Words trial received from the Data API comes back in its stored form', () => {
		const record = new TrialMapper().fromApi({
			trial_id: 'remote-w',
			sequence_number: 3,
			discipline: 'words',
			mode: 'standard',
			status: 'completed',
			started_at: '2026-11-21T10:00:00+00:00',
			item_count: 2,
			memorization_limit_ms: 60_000,
			recall_limit_ms: 240_000,
			memorization_ms: 41_000,
			recall_ms: 90_000,
			score: 1,
			content_language: 'en',
			trial_items: [
				{
					position: 2,
					is_correct: false,
					trial_items_words: { expected_word: 'tree', answered_word: null }
				},
				{
					position: 1,
					is_correct: true,
					trial_items_words: [{ expected_word: 'house', answered_word: 'house' }]
				}
			]
		});

		expect(record.content_language).toBe('en');
		expect(record.items).toEqual([
			{ position: 1, expected_word: 'house', answered_word: 'house', is_correct: true },
			{ position: 2, expected_word: 'tree', answered_word: null, is_correct: false }
		]);
	});
});

describe('TrialMapper — trials received from the Data API (SEQ05)', () => {
	/** A row as the Data API returns it, items embedded, in no particular order. */
	const apiRow = {
		trial_id: 'remote-a',
		sequence_number: 12,
		discipline: 'numbers',
		mode: 'standard',
		status: 'completed',
		started_at: '2026-11-21T10:00:00+00:00',
		item_count: 2,
		memorization_limit_ms: 60_000,
		recall_limit_ms: 240_000,
		memorization_ms: 41_000,
		recall_ms: 90_000,
		score: 1,
		trial_items: [
			{
				position: 2,
				is_correct: false,
				trial_items_numbers: { expected_digit: 7, answered_digit: null }
			},
			{
				position: 1,
				is_correct: true,
				trial_items_numbers: [{ expected_digit: 4, answered_digit: 4 }]
			}
		]
	};

	it('RG19, RG22 — gives back the stored form, items in order, dates of the device kept', () => {
		expect(new TrialMapper().fromApi(apiRow)).toEqual({
			trial_id: 'remote-a',
			discipline: 'numbers',
			mode: 'standard',
			status: 'completed',
			started_at: '2026-11-21T10:00:00.000Z',
			item_count: 2,
			memorization_limit_ms: 60_000,
			recall_limit_ms: 240_000,
			memorization_ms: 41_000,
			recall_ms: 90_000,
			score: 1,
			content_language: null,
			items: [
				{ position: 1, expected_digit: 4, answered_digit: 4, is_correct: true },
				{ position: 2, expected_digit: 7, answered_digit: null, is_correct: false }
			]
		});
	});

	it('US11 — a received trial shows its detail like a trial made here', () => {
		const mapper = new TrialMapper();

		const detail = mapper.toDetail(mapper.fromApi(apiRow));

		expect(detail.results).toEqual([
			{ position: 1, expected: 4, answer: 4, correct: true },
			{ position: 2, expected: 7, answer: null, correct: false }
		]);
		expect(detail.startedAt).toEqual(new Date('2026-11-21T10:00:00Z'));
	});
});
