import type { PGlite } from '@electric-sql/pglite';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { DisciplineCatalog } from '../../src/lib/application/discipline-catalog';
import { TrialSession } from '../../src/lib/application/trial-session.svelte';
import { CardsDiscipline } from '../../src/lib/domain/disciplines/cards';
import type { DisciplineName } from '../../src/lib/domain/disciplines/discipline';
import { NumbersDiscipline, type Digit } from '../../src/lib/domain/disciplines/numbers';
import { WordsDiscipline } from '../../src/lib/domain/disciplines/words';
import { Settings } from '../../src/lib/domain/settings/settings';
import { TrialMapper } from '../../src/lib/infrastructure/trial-mapper';
import { FakeMonotonicClock } from '../fakes/fake-monotonic-clock';
import { FakeScheduler } from '../fakes/fake-scheduler';
import { InMemoryTrialRepository } from '../fakes/in-memory-trial-repository';
import { SeededRandomSource } from '../fakes/seeded-random-source';
import { as, createAccount, createDatabase } from './support/database';

// A trial played in the app, converted by the real mapper, is accepted by submit_trial (ES07):
// the shape the device sends and the rules of the database stay the same.

const OWNER = 'owner-1';
let db: PGlite;

beforeAll(async () => {
	db = await createDatabase();
	await createAccount(db, OWNER);
});

afterAll(async () => {
	await db.close();
});

/** Plays a custom trial of 6 items: `answer` fills the recall, then the trial is closed. */
async function playTrial(
	name: DisciplineName,
	answer: (session: TrialSession, items: unknown[]) => void
) {
	const clock = new FakeMonotonicClock();
	const scheduler = new FakeScheduler(clock);
	const repository = new InMemoryTrialRepository();
	const session = new TrialSession({
		catalog: new DisciplineCatalog({
			numbers: new NumbersDiscipline(),
			cards: new CardsDiscipline(),
			words: new WordsDiscipline(Array.from({ length: 40 }, (_, index) => `élan${index}`))
		}),
		clock,
		wallClock: { now: () => new Date('2026-12-05T10:00:00Z') },
		random: new SeededRandomSource(3),
		ids: { next: () => crypto.randomUUID() },
		scheduler,
		repository,
		settings: { current: Settings.defaults(), setLaunch: () => Promise.resolve() }
	});
	session.launch(name, {
		launch: { mode: 'custom', custom: { itemCount: 6, memorizationMs: 10_000 } }
	});
	scheduler.advance(10_000);
	const items = [...(session.current?.items ?? [])];
	answer(session, items);
	await session.finishRecall();
	expect(session.current?.phase).toBe('completed');
	return session.current as NonNullable<typeof session.current> & { phase: 'completed' };
}

const submit = (record: unknown) =>
	as(db, 'authenticated', OWNER, async () => {
		const { rows } = await db.query<{ result: string }>(
			'SELECT submit_trial($1::jsonb) AS result',
			[JSON.stringify(record)]
		);
		return rows[0].result;
	});

/** What the database kept: the score of the trial and the `is_correct` of each position. */
async function storedCorrection(trialId: string) {
	const trial = await db.query<{ score: number }>('SELECT score FROM trials WHERE trial_id = $1', [
		trialId
	]);
	const items = await db.query<{ is_correct: boolean | null }>(
		'SELECT is_correct FROM trial_items WHERE trial_id = $1 ORDER BY position',
		[trialId]
	);
	return { score: trial.rows[0].score, correct: items.rows.map((row) => row.is_correct) };
}

describe('a trial from the mapper is accepted by submit_trial', () => {
	it('a Numbers trial from the mapper is accepted by submit_trial', async () => {
		const trial = await playTrial('numbers', (session, items) => {
			session.type(items[0] as Digit);
			session.type(((items[1] as number) + 1) % 10);
			// The four others are left empty.
		});

		const record = new TrialMapper().toRecord(trial);

		expect(await submit(record)).toBe('inserted');
		expect(trial.score).toBe(1);
		expect(await storedCorrection(record.trial_id)).toEqual({
			score: 1,
			correct: [true, false, false, false, false, false]
		});
	});

	it('a Cards trial from the mapper is accepted by submit_trial', async () => {
		const trial = await playTrial('cards', (session, items) => {
			session.place(items[0]);
			session.place(items[2]);
			// The four others are left empty.
		});

		const record = new TrialMapper().toRecord(trial);

		expect(await submit(record)).toBe('inserted');
		expect(trial.score).toBe(1);
		expect(await storedCorrection(record.trial_id)).toEqual({
			score: 1,
			correct: [true, false, false, false, false, false]
		});
	});

	it('a Words trial from the mapper is accepted by submit_trial', async () => {
		const trial = await playTrial('words', (session, items) => {
			// Right, then right but for the accent and the case, then wrong, then left empty.
			session.write(items[0] as string);
			session.nextCell();
			session.write((items[1] as string).replace('é', 'E').toUpperCase());
			session.nextCell();
			session.write('inconnu');
			session.nextCell();
			session.nextCell();
			session.write('   ');
		});
		const record = new TrialMapper().toRecord(trial);

		expect(await submit(record)).toBe('inserted');
		expect(record.content_language).toBe('fr');
		// Two right (one only right once accent and case are ignored), one wrong, three left empty.
		expect(trial.score).toBe(2);
		expect(await storedCorrection(record.trial_id)).toEqual({
			score: 2,
			correct: [true, true, false, false, false, false]
		});
		const { rows } = await db.query<{ n: number; empty: number }>(
			`SELECT count(*)::int AS n, count(*) FILTER (WHERE answered_word IS NULL)::int AS empty
			 FROM trial_items_words WHERE trial_id = $1`,
			[record.trial_id]
		);
		expect(rows[0]).toEqual({ n: 6, empty: 3 });
	});
});
