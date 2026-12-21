import type { DisciplineName } from '../domain/disciplines/discipline';
import type { Format } from '../domain/format';
import type { LaunchSettings, Settings } from '../domain/settings/settings';
import type { TrialSummary } from './ports';

/**
 * Simple counts on the history, for the home dashboard (mock-up 01). What it needs of a stored
 * trial: its discipline, status and start, and its two times. The status is there because
 * abandoned trials and external errors stay out of the statistics (RG23, RG24).
 */
export type StatTrial = Pick<
	TrialSummary,
	'discipline' | 'status' | 'startedAt' | 'memorizationMs' | 'recallMs'
>;

export interface WeekFigures {
	trials: number;
	trainingMs: number;
	daysTrained: number;
}

export interface WeekSummary extends WeekFigures {
	/** The week before, to compare with. */
	previous: WeekFigures;
}

export interface RegularityDay {
	/** Local date, "2026-11-18". */
	date: string;
	count: number;
}

export interface Regularity {
	/** 105 days (15 weeks), from the oldest to today. */
	days: RegularityDay[];
	/** Days in a row with a trial; today may still be empty (the day is not over). */
	streak: number;
}

export interface ResumeTarget {
	discipline: DisciplineName;
	launch: LaunchSettings;
}

const DAY_COUNT = 105;
const DAY_MS = 86_400_000;

const counted = (trials: StatTrial[]): StatTrial[] =>
	trials.filter((trial) => trial.status === 'completed');

/** The local date of an instant in a time zone, "2026-11-18". */
function localDate(at: Date, timeZone: string): string {
	return new Intl.DateTimeFormat('en-CA', {
		timeZone,
		year: 'numeric',
		month: '2-digit',
		day: '2-digit'
	}).format(at);
}

/** Calendar arithmetic on local dates, done in UTC where days are always 24 h long. */
function shift(date: string, days: number): string {
	return new Date(Date.parse(`${date}T00:00:00Z`) + days * DAY_MS).toISOString().slice(0, 10);
}

/** Monday of the week of a local date. */
function mondayOf(date: string): string {
	const weekday = new Date(`${date}T00:00:00Z`).getUTCDay();
	return shift(date, -((weekday + 6) % 7));
}

function figures(trials: StatTrial[], from: string, to: string, timeZone: string): WeekFigures {
	const days = new Set<string>();
	let count = 0;
	let trainingMs = 0;
	for (const trial of trials) {
		const date = localDate(trial.startedAt, timeZone);
		if (date < from || date > to) continue;
		count += 1;
		trainingMs += (trial.memorizationMs ?? 0) + (trial.recallMs ?? 0);
		days.add(date);
	}
	return { trials: count, trainingMs, daysTrained: days.size };
}

/**
 * The current week and the one before, from Monday 0:00 to Sunday 24:00 in the local time of
 * `timeZone`, daylight saving changes included. Training time is memorization plus recall.
 */
export function weekSummary(trials: StatTrial[], now: Date, timeZone: string): WeekSummary {
	const kept = counted(trials);
	const monday = mondayOf(localDate(now, timeZone));
	return {
		...figures(kept, monday, shift(monday, 6), timeZone),
		previous: figures(kept, shift(monday, -7), shift(monday, -1), timeZone)
	};
}

/** The last 105 days with their number of trials, and the streak of days in a row. */
export function regularity(trials: StatTrial[], now: Date, timeZone: string): Regularity {
	const perDay = new Map<string, number>();
	for (const trial of counted(trials)) {
		const date = localDate(trial.startedAt, timeZone);
		perDay.set(date, (perDay.get(date) ?? 0) + 1);
	}
	const today = localDate(now, timeZone);
	const days = Array.from({ length: DAY_COUNT }, (_, index) => {
		const date = shift(today, index - (DAY_COUNT - 1));
		return { date, count: perDay.get(date) ?? 0 };
	});

	// Nothing yet today does not break the streak: it runs to yesterday until the day is over.
	// Counted on the whole history, not only on the 105 days of the calendar.
	let date = perDay.has(today) ? today : shift(today, -1);
	let streak = 0;
	while (perDay.has(date)) {
		streak += 1;
		date = shift(date, -1);
	}
	return { days, streak };
}

/**
 * "Reprendre": the discipline of the most recent trial of a playable discipline, whatever its
 * status (a trial of a discipline not playable yet, synchronised from a newer device, is ignored),
 * with the settings last used for it. Null without such a trial.
 */
export function resumeTarget(
	trials: StatTrial[],
	settings: Settings,
	standardOf: (discipline: DisciplineName) => Format,
	isPlayable: (discipline: DisciplineName) => boolean
): ResumeTarget | null {
	let last: StatTrial | null = null;
	for (const trial of trials) {
		if (!isPlayable(trial.discipline)) continue;
		if (last === null || trial.startedAt > last.startedAt) last = trial;
	}
	if (last === null) return null;
	return {
		discipline: last.discipline,
		launch: settings.launchFor(last.discipline, standardOf(last.discipline))
	};
}

/** What `bestOf` needs of a stored trial. */
export type ScoredTrial = Pick<
	TrialSummary,
	'discipline' | 'status' | 'mode' | 'score' | 'itemCount'
>;

/**
 * "Meilleur" of the home (0.2.3): the best score of a discipline among its counted trials in the
 * standard format, the only ones that compare. Null without such a trial.
 */
export function bestOf(
	trials: readonly ScoredTrial[],
	discipline: DisciplineName
): { score: number; itemCount: number } | null {
	let best: { score: number; itemCount: number } | null = null;
	for (const trial of trials) {
		if (trial.discipline !== discipline || trial.status !== 'completed') continue;
		if (trial.mode !== 'standard' || trial.score === null) continue;
		if (best === null || trial.score > best.score) {
			best = { score: trial.score, itemCount: trial.itemCount };
		}
	}
	return best;
}
