import type { ItemResult } from '../disciplines/discipline';

/**
 * Status of an item on the corrected copy (0.2.3): right, wrong, missed (no answer), or shifted,
 * an answer that belongs one cell before or after, in a run of at least two: an item skipped or
 * added in the middle of the recall moves all the following ones.
 */
export type ItemStatus = 'right' | 'wrong' | 'missed' | 'shifted';

/** What one + (insert a cell) or − (remove a cell) would have given back, at the first shift. */
export interface ShiftHint {
	/** Position (from 1) of the first shifted item. */
	from: number;
	/** Position (from 1) of the cell to insert before, or of the cell to remove. */
	at: number;
	edit: 'insert' | 'remove';
	/** Points won back by the edit, always more than 0. */
	gain: number;
	/** The score with the edit. */
	potential: number;
}

export interface Correction {
	statuses: ItemStatus[];
	counts: Record<ItemStatus, number>;
	/** Null when no item is shifted, or when the edit would not raise the score. */
	shift: ShiftHint | null;
}

/** An answer left empty: nothing typed, or only spaces (Words). */
function isBlank(answer: unknown): boolean {
	return answer === null || (typeof answer === 'string' && answer.trim() === '');
}

/**
 * Classifies the results of a trial. `matches` compares an answer with an item the way the
 * discipline scores it (Words: without accents nor capitals), to find the shifted answers.
 */
export function correctionOf<Item, Answer>(
	results: readonly ItemResult<Item, Answer>[],
	matches: (answer: Answer, expected: Item) => boolean
): Correction {
	const answers = results.map((result) => result.answer);
	const expected = results.map((result) => result.expected);
	const statuses: ItemStatus[] = results.map((result) =>
		result.correct ? 'right' : isBlank(result.answer) ? 'missed' : 'wrong'
	);

	// Direction of the shift of each item: +1, its answer is the next item; −1, the previous one.
	const directions: (1 | -1 | 0)[] = results.map(() => 0);
	for (const step of [1, -1] as const) {
		const fits = results.map((result, index) => {
			const neighbour = index + step;
			return (
				statuses[index] === 'wrong' &&
				neighbour >= 0 &&
				neighbour < results.length &&
				matches(result.answer as Answer, expected[neighbour])
			);
		});
		fits.forEach((fit, index) => {
			if (fit && (fits[index - 1] || fits[index + 1])) {
				statuses[index] = 'shifted';
				directions[index] = step;
			}
		});
	}

	const counts: Record<ItemStatus, number> = { right: 0, wrong: 0, missed: 0, shifted: 0 };
	for (const status of statuses) counts[status]++;

	const first = statuses.indexOf('shifted');
	if (first === -1) return { statuses, counts, shift: null };

	// A skipped item: insert an empty cell before the first shifted one. An extra item: remove the
	// cell just before it. Then score again, the way the discipline does.
	const edit = directions[first] === 1 ? 'insert' : 'remove';
	const at = edit === 'insert' ? first : first - 1;
	const edited =
		edit === 'insert'
			? [...answers.slice(0, at), null, ...answers.slice(at, -1)]
			: [...answers.slice(0, at), ...answers.slice(at + 1), null];
	const potential = edited.filter(
		(answer, index) => !isBlank(answer) && matches(answer as Answer, expected[index])
	).length;
	const gain = potential - counts.right;
	return {
		statuses,
		counts,
		shift: gain > 0 ? { from: first + 1, at: at + 1, edit, gain, potential } : null
	};
}
