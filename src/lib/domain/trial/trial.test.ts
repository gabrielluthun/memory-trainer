import type { SequenceRecall } from '../recall/sequence-recall';
import { describe, expect, it } from 'vitest';
import { FakeMonotonicClock } from '../../../../tests/fakes/fake-monotonic-clock';
import { NumbersDiscipline, type Digit } from '../disciplines/numbers';
import {
	PausedBeforeMemorization,
	PendingDecision,
	type TrialSetup,
	type TrialSnapshot
} from './trial';

const numbers = new NumbersDiscipline();

const setup = (items: number[] = [1, 2, 3, 4, 5, 6, 7, 8]): TrialSetup<number, number> => ({
	id: '0b9f4c52-1b0e-4a51-9a3e-2f3c8a1d7e90',
	discipline: numbers,
	mode: 'standard',
	format: { itemCount: items.length, memorizationMs: 60_000, recallMs: 240_000 },
	pauses: { beforeMemorizationMs: 0, beforeRecallMs: 0 },
	displayPattern: [2],
	contentLanguage: null,
	items,
	startedAt: new Date('2026-11-22T10:00:00Z')
});

describe('PausedBeforeMemorization<Digit, Digit>', () => {
	it('RG25 — a 0 s pause is over at once', () => {
		const paused = PausedBeforeMemorization.begin(setup(), new FakeMonotonicClock());

		expect(paused.countdown.isOver()).toBe(true);
	});

	it('RG25 — counts down the planned pause before memorization', () => {
		const clock = new FakeMonotonicClock();
		const paused = PausedBeforeMemorization.begin(
			{ ...setup(), pauses: { beforeMemorizationMs: 10_000, beforeRecallMs: 0 } },
			clock
		);

		clock.advance(4_000);

		expect(paused.countdown.remainingMs()).toBe(6_000);
	});
});

describe('MemorizingTrial<Digit, Digit>', () => {
	it('ENF01 — times the memorization from the moment it starts', () => {
		const clock = new FakeMonotonicClock();
		const paused = PausedBeforeMemorization.begin(setup(), clock);
		clock.advance(5_000);

		const memorizing = paused.startMemorization();
		clock.advance(12_345);

		expect(memorizing.elapsedMs()).toBe(12_345);
	});

	it('RG01 — the memorization time is up after exactly 1 minute', () => {
		const clock = new FakeMonotonicClock();
		const memorizing = PausedBeforeMemorization.begin(setup(), clock).startMemorization();

		clock.advance(59_999);
		expect(memorizing.isTimeUp()).toBe(false);

		clock.advance(1);
		expect(memorizing.isTimeUp()).toBe(true);
	});

	it('RG08 — finishing early records the time really used', () => {
		const clock = new FakeMonotonicClock();
		const memorizing = PausedBeforeMemorization.begin(setup(), clock).startMemorization();
		clock.advance(25_340);

		expect(memorizing.finishMemorization().memorizationMs).toBe(25_340);
	});

	it('RG01 — a late stop never records more than the format allows', () => {
		const clock = new FakeMonotonicClock();
		const memorizing = PausedBeforeMemorization.begin(setup(), clock).startMemorization();
		clock.advance(60_120);

		expect(memorizing.finishMemorization().memorizationMs).toBe(60_000);
	});
});

describe('MemorizingTrial<Digit, Digit> — navigation (US07)', () => {
	it('RG11 — navigates groups of the display pattern chosen at launch', () => {
		const memorizing = PausedBeforeMemorization.begin(
			{ ...setup([1, 2, 3, 4, 5, 6, 7, 8]), displayPattern: [3] },
			new FakeMonotonicClock()
		).startMemorization();

		memorizing.navigation.next();

		expect(memorizing.navigation.groupCount).toBe(3);
		expect(memorizing.currentGroup()).toEqual([4, 5, 6]);
	});

	it('RG11 — with the pattern "2 3", the frame holds 5 digits', () => {
		const memorizing = PausedBeforeMemorization.begin(
			{ ...setup([1, 2, 3, 4, 5, 6, 7, 8]), displayPattern: [2, 3] },
			new FakeMonotonicClock()
		).startMemorization();

		expect(memorizing.currentGroup()).toEqual([1, 2, 3, 4, 5]);
		expect(memorizing.navigation.groupCount).toBe(2);
	});
});

describe('PausedBeforeRecall<Digit, Digit>', () => {
	it('RG25 — the pause before recall does not count in the memorization time', () => {
		const clock = new FakeMonotonicClock();
		const memorizing = PausedBeforeMemorization.begin(
			{ ...setup(), pauses: { beforeMemorizationMs: 0, beforeRecallMs: 20_000 } },
			clock
		).startMemorization();
		clock.advance(30_000);

		const paused = memorizing.finishMemorization();
		clock.advance(20_000);

		expect(paused.memorizationMs).toBe(30_000);
		expect(paused.countdown.isOver()).toBe(true);
	});
});

describe('CompletedTrial<Digit, Digit> — ranking (US07 CA4)', () => {
	const completed = (correctTyped: number[], memorizationMs: number) => {
		const clock = new FakeMonotonicClock();
		const memorizing = PausedBeforeMemorization.begin(setup([1, 2, 3]), clock).startMemorization();
		clock.advance(memorizationMs);
		const recalling = memorizing.finishMemorization().startRecall();
		correctTyped.forEach((digit) => (recalling.recall as SequenceRecall).type(digit));
		return recalling.finishRecall();
	};

	it('RG13 — a higher score always wins, even with a longer time (10 in 60 s beats 9 in 30 s)', () => {
		expect(completed([1, 2], 60_000).isBetterThan(completed([1], 30_000))).toBe(true);
		expect(completed([1], 30_000).isBetterThan(completed([1, 2], 60_000))).toBe(false);
	});

	it('RG13 — at equal score, the shorter memorization wins', () => {
		expect(completed([1], 20_000).isBetterThan(completed([1], 25_000))).toBe(true);
		expect(completed([1], 25_000).isBetterThan(completed([1], 20_000))).toBe(false);
	});

	it('RG13 — same score and same time: neither is better', () => {
		expect(completed([1], 20_000).isBetterThan(completed([1], 20_000))).toBe(false);
	});
});

describe('RecallingTrial<Digit, Digit>', () => {
	const recallingWith = (clock: FakeMonotonicClock, items?: number[]) => {
		const memorizing = PausedBeforeMemorization.begin(setup(items), clock).startMemorization();
		clock.advance(40_000);
		return memorizing.finishMemorization().startRecall();
	};

	it('RG10 — offers one blank cell per item drawn', () => {
		const recalling = recallingWith(new FakeMonotonicClock(), [5, 5, 5]);

		expect(recalling.recall.answers()).toEqual([null, null, null]);
	});

	it('RG01 — the recall time is up after exactly 4 minutes', () => {
		const clock = new FakeMonotonicClock();
		const recalling = recallingWith(clock);

		clock.advance(239_999);
		expect(recalling.isTimeUp()).toBe(false);

		clock.advance(1);
		expect(recalling.isTimeUp()).toBe(true);
	});

	it('RG12 — finishing the recall scores the answers given', () => {
		const clock = new FakeMonotonicClock();
		const recalling = recallingWith(clock, [1, 2, 3, 4]);
		(recalling.recall as SequenceRecall).type(1);
		(recalling.recall as SequenceRecall).type(9);
		(recalling.recall as SequenceRecall).type(3);

		const completed = recalling.finishRecall();

		expect(completed.score).toBe(2);
		expect(completed.answers).toEqual([1, 9, 3, null]);
	});

	it('RG01, RG08 — records both times, the recall one capped at 4 minutes', () => {
		const clock = new FakeMonotonicClock();
		const recalling = recallingWith(clock);
		clock.advance(240_500);

		const completed = recalling.finishRecall();

		expect(completed.memorizationMs).toBe(40_000);
		expect(completed.recallMs).toBe(240_000);
	});

	it('RG19 — the completed trial keeps every item with its answer and its result', () => {
		const clock = new FakeMonotonicClock();
		const recalling = recallingWith(clock, [7, 0]);
		(recalling.recall as SequenceRecall).type(7);

		const completed = recalling.finishRecall();

		expect(completed).toMatchObject({
			id: '0b9f4c52-1b0e-4a51-9a3e-2f3c8a1d7e90',
			discipline: numbers,
			mode: 'standard',
			status: 'completed',
			items: [7, 0],
			startedAt: new Date('2026-11-22T10:00:00Z')
		});
		expect(completed.results).toEqual([
			{ position: 1, expected: 7, answer: 7, correct: true },
			{ position: 2, expected: 0, answer: null, correct: false }
		]);
	});
});

describe('Abandon — US10, CU05', () => {
	it('RG23 — abandoning during memorization keeps the time used, with no answer', () => {
		const clock = new FakeMonotonicClock();
		const memorizing = PausedBeforeMemorization.begin(setup([1, 2, 3]), clock).startMemorization();
		clock.advance(12_000);

		const pending = memorizing.abandon();

		expect(pending.phase).toBe('pending-decision');
		expect(pending.reason).toBe('abandoned');
		expect(pending.answers).toEqual([null, null, null]);
		expect(pending.memorizationMs).toBe(12_000);
		expect(pending.recallMs).toBe(0);
	});

	it('RG23 — abandoning during the pause before recall keeps the memorization time', () => {
		const clock = new FakeMonotonicClock();
		const memorizing = PausedBeforeMemorization.begin(setup([1, 2]), clock).startMemorization();
		clock.advance(30_000);
		const paused = memorizing.finishMemorization();
		clock.advance(5_000);

		const pending = paused.abandon();

		expect(pending.memorizationMs).toBe(30_000);
		expect(pending.recallMs).toBe(0);
	});

	it('RG23 — abandoning during recall keeps the answers and the recall time', () => {
		const clock = new FakeMonotonicClock();
		const memorizing = PausedBeforeMemorization.begin(setup([1, 2, 3]), clock).startMemorization();
		clock.advance(40_000);
		const recalling = memorizing.finishMemorization().startRecall();
		(recalling.recall as SequenceRecall).type(1);
		(recalling.recall as SequenceRecall).type(5);
		clock.advance(20_000);

		const pending = recalling.abandon();

		expect(pending.answers).toEqual([1, 5, null]);
		expect(pending.memorizationMs).toBe(40_000);
		expect(pending.recallMs).toBe(20_000);
	});

	it('RG23 — "Compter tel quel" scores the answers already given, as a normal trial', () => {
		const clock = new FakeMonotonicClock();
		const memorizing = PausedBeforeMemorization.begin(setup([1, 2, 3]), clock).startMemorization();
		clock.advance(40_000);
		const recalling = memorizing.finishMemorization().startRecall();
		(recalling.recall as SequenceRecall).type(1);
		(recalling.recall as SequenceRecall).type(5);
		clock.advance(20_000);

		const completed = recalling.abandon().countAsIs();

		expect(completed.status).toBe('completed');
		expect(completed.score).toBe(1);
		expect(completed.answers).toEqual([1, 5, null]);
		expect(completed.memorizationMs).toBe(40_000);
		expect(completed.recallMs).toBe(20_000);
	});

	it('RG23 — "Garder hors statistiques" closes the trial as abandoned, without a score', () => {
		const clock = new FakeMonotonicClock();
		const memorizing = PausedBeforeMemorization.begin(setup([1, 2]), clock).startMemorization();
		clock.advance(12_000);

		const excluded = memorizing.abandon().keepOutOfStats();

		expect(excluded.phase).toBe('excluded');
		expect(excluded.status).toBe('abandoned');
		expect(excluded).not.toHaveProperty('score');
		expect(excluded.answers).toEqual([null, null]);
		expect(excluded.memorizationMs).toBe(12_000);
		expect(excluded.recallMs).toBe(0);
	});
});

describe('Snapshot of an ongoing trial — US10, SEQ02', () => {
	it('RG24 — during memorization: the time used so far, no answer', () => {
		const clock = new FakeMonotonicClock();
		const memorizing = PausedBeforeMemorization.begin(setup([1, 2, 3]), clock).startMemorization();
		clock.advance(12_000);

		expect(memorizing.snapshot()).toEqual({
			id: '0b9f4c52-1b0e-4a51-9a3e-2f3c8a1d7e90',
			discipline: 'numbers',
			mode: 'standard',
			format: { itemCount: 3, memorizationMs: 60_000, recallMs: 240_000 },
			displayPattern: [2],
			contentLanguage: null,
			items: [1, 2, 3],
			startedAt: new Date('2026-11-22T10:00:00Z'),
			phase: 'memorizing',
			answers: [null, null, null],
			memorizationMs: 12_000,
			recallMs: 0
		});
	});

	it('RG24 — during the pause before recall: the memorization time, frozen', () => {
		const clock = new FakeMonotonicClock();
		const memorizing = PausedBeforeMemorization.begin(setup([1, 2]), clock).startMemorization();
		clock.advance(30_000);
		const paused = memorizing.finishMemorization();
		clock.advance(5_000);

		expect(paused.snapshot()).toMatchObject({
			phase: 'paused-before-recall',
			answers: [null, null],
			memorizationMs: 30_000,
			recallMs: 0
		});
	});

	it('RG24 — during recall: the answers typed and the recall time so far', () => {
		const clock = new FakeMonotonicClock();
		const memorizing = PausedBeforeMemorization.begin(setup([1, 2, 3]), clock).startMemorization();
		clock.advance(40_000);
		const recalling = memorizing.finishMemorization().startRecall();
		(recalling.recall as SequenceRecall).type(1);
		(recalling.recall as SequenceRecall).type(5);
		clock.advance(20_000);

		expect(recalling.snapshot()).toMatchObject({
			phase: 'recalling',
			answers: [1, 5, null],
			memorizationMs: 40_000,
			recallMs: 20_000
		});
	});

	it('RG24 — later typing does not change a snapshot already taken', () => {
		const clock = new FakeMonotonicClock();
		const recalling = PausedBeforeMemorization.begin(setup([1, 2]), clock)
			.startMemorization()
			.finishMemorization()
			.startRecall();
		const snapshot = recalling.snapshot();

		(recalling.recall as SequenceRecall).type(9);

		expect(snapshot.answers).toEqual([null, null]);
	});

	it('RG01 — a late snapshot never records more than the format allows', () => {
		const clock = new FakeMonotonicClock();
		const memorizing = PausedBeforeMemorization.begin(setup([1]), clock).startMemorization();
		clock.advance(61_000);

		expect(memorizing.snapshot().memorizationMs).toBe(60_000);
	});
});

describe('Interrupted trial — US10, CU06', () => {
	const snapshot = (
		overrides: Partial<TrialSnapshot<Digit, Digit>> = {}
	): TrialSnapshot<Digit, Digit> => ({
		id: '0b9f4c52-1b0e-4a51-9a3e-2f3c8a1d7e90',
		discipline: 'numbers',
		mode: 'standard',
		format: { itemCount: 3, memorizationMs: 60_000, recallMs: 240_000 },
		displayPattern: [2],
		contentLanguage: null,
		items: [1, 2, 3],
		startedAt: new Date('2026-11-22T10:00:00Z'),
		phase: 'recalling',
		answers: [1, 5, null],
		memorizationMs: 40_000,
		recallMs: 20_000,
		...overrides
	});

	it('RG24 — rebuilt from its last snapshot, waiting for a choice, as an interruption', () => {
		const pending = PendingDecision.fromSnapshot(snapshot(), numbers, new FakeMonotonicClock());

		expect(pending).toMatchObject({
			phase: 'pending-decision',
			reason: 'interrupted',
			stoppedIn: 'recalling',
			id: '0b9f4c52-1b0e-4a51-9a3e-2f3c8a1d7e90',
			mode: 'standard',
			items: [1, 2, 3],
			startedAt: new Date('2026-11-22T10:00:00Z'),
			answers: [1, 5, null],
			memorizationMs: 40_000,
			recallMs: 20_000
		});
	});

	it('RG05 — an interrupted Words trial keeps its content language at reopening', () => {
		const pending = PendingDecision.fromSnapshot(
			snapshot({ contentLanguage: 'en' }),
			numbers,
			new FakeMonotonicClock()
		);

		expect(pending.contentLanguage).toBe('en');
	});

	it('RG24 — "Garder hors statistiques" keeps it as "Erreur externe à l\'application"', () => {
		const excluded = PendingDecision.fromSnapshot(
			snapshot(),
			numbers,
			new FakeMonotonicClock()
		).keepOutOfStats();

		expect(excluded.status).toBe('external_error');
		expect(excluded.answers).toEqual([1, 5, null]);
		expect(excluded.recallMs).toBe(20_000);
	});

	it('RG23 — "Compter tel quel" scores the answers saved before the interruption', () => {
		const completed = PendingDecision.fromSnapshot(
			snapshot(),
			numbers,
			new FakeMonotonicClock()
		).countAsIs();

		expect(completed.status).toBe('completed');
		expect(completed.score).toBe(1);
		expect(completed.memorizationMs).toBe(40_000);
		expect(completed.recallMs).toBe(20_000);
	});

	it('refuses a snapshot of another discipline than the one given', () => {
		const other = snapshot({ discipline: 'cards' as TrialSnapshot<Digit, Digit>['discipline'] });

		expect(() => PendingDecision.fromSnapshot(other, numbers, new FakeMonotonicClock())).toThrow();
	});
});

describe('Abandon — where the trial stopped', () => {
	it('CU05 — an abandon remembers the phase it stopped in', () => {
		const clock = new FakeMonotonicClock();
		const paused = PausedBeforeMemorization.begin(setup([1, 2]), clock)
			.startMemorization()
			.finishMemorization();

		expect(paused.abandon().stoppedIn).toBe('paused-before-recall');
	});
});
