import { describe, expect, it } from 'vitest';
import { Settings } from '../domain/settings/settings';
import { Format } from '../domain/format';
import type { DisciplineName } from '../domain/disciplines/discipline';
import { bestOf, regularity, resumeTarget, weekSummary, type StatTrial } from './training-summary';

const ZONE = 'Europe/Paris';

const trial = (startedAt: string, overrides: Partial<StatTrial> = {}): StatTrial => ({
	discipline: 'numbers',
	status: 'completed',
	startedAt: new Date(startedAt),
	memorizationMs: 60_000,
	recallMs: 120_000,
	...overrides
});

describe('weekSummary — Accueil, « Cette semaine »', () => {
	// Wednesday 2026-11-18, 12:00 in Paris: the week runs from Monday 16 to Sunday 22.
	const now = new Date('2026-11-18T11:00:00Z');

	it('counts the trials, training time and days of the current week, and of the week before', () => {
		const trials = [
			trial('2026-11-18T08:00:00Z'),
			trial('2026-11-18T09:00:00Z'),
			trial('2026-11-16T09:00:00Z', { memorizationMs: 30_000, recallMs: 30_000 }),
			// The week before: Monday 9 to Sunday 15.
			trial('2026-11-15T09:00:00Z'),
			trial('2026-11-10T09:00:00Z'),
			trial('2026-11-10T10:00:00Z'),
			trial('2026-11-11T10:00:00Z'),
			// Two weeks before: not counted.
			trial('2026-11-08T09:00:00Z')
		];

		expect(weekSummary(trials, now, ZONE)).toEqual({
			trials: 3,
			trainingMs: 180_000 + 180_000 + 60_000,
			daysTrained: 2,
			previous: { trials: 4, trainingMs: 4 * 180_000, daysTrained: 3 }
		});
	});

	it('a trial on Monday at 0:10 local time is in the new week, also on a daylight saving change', () => {
		// Clocks go forward on Sunday 29 March 2026 (Paris 2 h to 3 h): Monday 0:10 is 22:10 UTC.
		const springNow = new Date('2026-04-01T10:00:00Z');
		const spring = weekSummary(
			[trial('2026-03-29T22:10:00Z'), trial('2026-03-29T21:50:00Z')],
			springNow,
			ZONE
		);
		expect(spring.trials).toBe(1);
		expect(spring.previous.trials).toBe(1);

		// Clocks go back on Sunday 25 October 2026 (Paris 3 h to 2 h): Monday 0:10 is 23:10 UTC.
		const autumnNow = new Date('2026-10-28T10:00:00Z');
		const autumn = weekSummary(
			[trial('2026-10-25T23:10:00Z'), trial('2026-10-25T22:50:00Z')],
			autumnNow,
			ZONE
		);
		expect(autumn.trials).toBe(1);
		expect(autumn.previous.trials).toBe(1);
	});

	it('uses the time zone given, not the one of the machine', () => {
		// Sunday 20:00 UTC is Sunday 21:00 in Paris, but already Monday 5:00 in Tokyo.
		const early = trial('2026-11-15T20:00:00Z');
		expect(weekSummary([early], now, ZONE).trials).toBe(0);
		expect(weekSummary([early], now, 'Asia/Tokyo').trials).toBe(1);
	});

	it('abandoned and external error trials are left out', () => {
		const trials = [
			trial('2026-11-18T08:00:00Z'),
			trial('2026-11-18T09:00:00Z', {
				status: 'abandoned',
				memorizationMs: 10_000,
				recallMs: null
			}),
			trial('2026-11-17T09:00:00Z', { status: 'external_error', recallMs: null })
		];

		expect(weekSummary(trials, now, ZONE)).toMatchObject({
			trials: 1,
			trainingMs: 180_000,
			daysTrained: 1
		});
	});
});

describe('regularity — Accueil, « Régularité »', () => {
	// Wednesday 2026-11-18 at 12:00 in Paris.
	const now = new Date('2026-11-18T11:00:00Z');

	it('gives 105 days (15 weeks), from the oldest to today, with the number of trials of each', () => {
		const { days } = regularity(
			[trial('2026-11-18T08:00:00Z'), trial('2026-11-18T09:00:00Z'), trial('2026-08-06T09:00:00Z')],
			now,
			ZONE
		);

		expect(days).toHaveLength(105);
		expect(days[0]).toEqual({ date: '2026-08-06', count: 1 });
		expect(days[104]).toEqual({ date: '2026-11-18', count: 2 });
		expect(days[103]).toEqual({ date: '2026-11-17', count: 0 });
	});

	it('the streak still counts when nothing was done yet today', () => {
		const { streak } = regularity(
			[trial('2026-11-17T09:00:00Z'), trial('2026-11-16T09:00:00Z'), trial('2026-11-15T09:00:00Z')],
			now,
			ZONE
		);

		expect(streak).toBe(3);
	});

	it('the streak counts today when a trial was done', () => {
		const { streak } = regularity(
			[trial('2026-11-18T08:00:00Z'), trial('2026-11-17T09:00:00Z')],
			now,
			ZONE
		);

		expect(streak).toBe(2);
	});

	it('a day without trial breaks the streak', () => {
		const { streak } = regularity(
			[trial('2026-11-18T08:00:00Z'), trial('2026-11-17T09:00:00Z'), trial('2026-11-15T09:00:00Z')],
			now,
			ZONE
		);

		expect(streak).toBe(2);
	});

	it('is zero without trial, and a day before yesterday does not keep a streak', () => {
		expect(regularity([], now, ZONE).streak).toBe(0);
		expect(regularity([trial('2026-11-16T09:00:00Z')], now, ZONE).streak).toBe(0);
	});

	it('abandoned and external error trials are left out', () => {
		const { days, streak } = regularity(
			[
				trial('2026-11-18T08:00:00Z', { status: 'abandoned' }),
				trial('2026-11-17T08:00:00Z', { status: 'external_error' })
			],
			now,
			ZONE
		);

		expect(streak).toBe(0);
		expect(days.every((day) => day.count === 0)).toBe(true);
	});
});

describe('regularity — long streak', () => {
	it('a streak is not limited to the 105 days of the calendar', () => {
		const now = new Date('2026-11-18T11:00:00Z');
		const trials = Array.from({ length: 120 }, (_, index) =>
			trial(new Date(now.getTime() - index * 86_400_000).toISOString())
		);

		expect(regularity(trials, now, ZONE).streak).toBe(120);
	});
});

describe('resumeTarget — Accueil, « Reprendre »', () => {
	const standard = Format.custom(80, 60_000);
	const standardOf = () => standard;
	const playable = (name: DisciplineName) => name === 'numbers';

	it('resume target: the last discipline played, with its last settings ; none without trial', () => {
		const launch = { mode: 'custom' as const, custom: { itemCount: 40, memorizationMs: 30_000 } };
		const settings = Settings.defaults().withLaunch(
			'numbers',
			launch,
			new Date('2026-11-18T10:00:00Z')
		);
		const trials = [
			trial('2026-11-17T09:00:00Z', { discipline: 'cards' as DisciplineName }),
			trial('2026-11-18T09:00:00Z'),
			trial('2026-11-16T09:00:00Z', { discipline: 'cards' as DisciplineName })
		];

		expect(resumeTarget(trials, settings, standardOf, playable)).toEqual({
			discipline: 'numbers',
			launch
		});
		expect(resumeTarget([], settings, standardOf, playable)).toBeNull();
	});
	it('ignores a trial of a discipline that is not playable yet, and never asks its format', () => {
		const asked: DisciplineName[] = [];
		const strict = (name: DisciplineName) => {
			asked.push(name);
			return standard;
		};
		const settings = Settings.defaults();

		const target = resumeTarget(
			[
				trial('2026-11-18T09:00:00Z', { discipline: 'cards' }),
				trial('2026-11-17T09:00:00Z', { discipline: 'numbers' })
			],
			settings,
			strict,
			playable
		);
		expect(target?.discipline).toBe('numbers');
		expect(
			resumeTarget(
				[trial('2026-11-18T09:00:00Z', { discipline: 'cards' })],
				settings,
				strict,
				playable
			)
		).toBeNull();
		expect(asked).not.toContain('cards');
	});
});

describe('bestOf — Accueil, « Meilleur »', () => {
	const scored = (
		score: number | null,
		itemCount: number,
		overrides: Partial<Parameters<typeof bestOf>[0][number]> = {}
	) => ({
		discipline: 'numbers' as DisciplineName,
		status: 'completed' as const,
		mode: 'standard' as const,
		score,
		itemCount,
		...overrides
	});

	it('gives the best counted standard score of a discipline, none without such a trial', () => {
		const trials = [
			scored(40, 80),
			scored(52, 80),
			scored(30, 30, { mode: 'custom' }),
			scored(null, 80, { status: 'abandoned' }),
			scored(50, 52, { discipline: 'cards' })
		];

		expect(bestOf(trials, 'numbers')).toEqual({ score: 52, itemCount: 80 });
		expect(bestOf(trials, 'cards')).toEqual({ score: 50, itemCount: 52 });
		expect(bestOf(trials, 'words')).toBeNull();
	});
});
