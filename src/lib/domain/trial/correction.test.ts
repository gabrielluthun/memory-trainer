import { describe, expect, it } from 'vitest';
import type { ItemResult } from '../disciplines/discipline';
import { normalizeWord } from '../disciplines/words';
import { correctionOf } from './correction';

const strict = (answer: unknown, expected: unknown) => answer === expected;
const words = (answer: string, expected: string) =>
	normalizeWord(answer) !== '' && normalizeWord(answer) === normalizeWord(expected);

/** The results as a discipline scores them: right when the answer matches the expected item. */
function resultsOf<T>(
	expected: T[],
	answers: (T | null)[],
	matches: (answer: T, expected: T) => boolean = strict
): ItemResult<T, T>[] {
	return expected.map((item, index) => {
		const answer = answers[index] ?? null;
		return {
			position: index + 1,
			expected: item,
			answer,
			correct: answer !== null && matches(answer, item)
		};
	});
}

describe('correctionOf', () => {
	it('marks every item right when the recall is perfect, with no shift', () => {
		const correction = correctionOf(resultsOf([1, 2, 3], [1, 2, 3]), strict);

		expect(correction.statuses).toEqual(['right', 'right', 'right']);
		expect(correction.counts).toEqual({ right: 3, wrong: 0, missed: 0, shifted: 0 });
		expect(correction.shift).toBeNull();
	});

	it('marks a blank answer missed, a blank word too', () => {
		expect(correctionOf(resultsOf([1, 2], [1, null]), strict).statuses).toEqual([
			'right',
			'missed'
		]);
		expect(
			correctionOf(resultsOf(['chat', 'loup'], ['  ', 'loup'], words), words).statuses
		).toEqual(['missed', 'right']);
	});

	it('keeps a single answer equal to its neighbour wrong: one alone is a coincidence', () => {
		const correction = correctionOf(resultsOf([1, 2, 3, 4], [2, 9, 3, 4]), strict);

		expect(correction.statuses).toEqual(['wrong', 'wrong', 'right', 'right']);
		expect(correction.shift).toBeNull();
	});

	it('marks shifted the answers one cell early after a skipped item, and offers a +', () => {
		const correction = correctionOf(resultsOf([1, 2, 3, 4, 5], [1, 3, 4, 5, null]), strict);

		expect(correction.statuses).toEqual(['right', 'shifted', 'shifted', 'shifted', 'missed']);
		expect(correction.counts).toEqual({ right: 1, wrong: 0, missed: 1, shifted: 3 });
		expect(correction.shift).toEqual({ from: 2, at: 2, edit: 'insert', gain: 3, potential: 4 });
	});

	it('marks shifted the answers one cell late after an extra item, and offers a −', () => {
		const correction = correctionOf(resultsOf([1, 2, 3, 4], [1, 9, 2, 3]), strict);

		expect(correction.statuses).toEqual(['right', 'wrong', 'shifted', 'shifted']);
		expect(correction.shift).toEqual({ from: 3, at: 2, edit: 'remove', gain: 2, potential: 3 });
	});

	it('compares the words as the discipline does: accents and capitals do not count', () => {
		const correction = correctionOf(
			resultsOf(['chat', 'chien', 'élan'], ['chien', 'ELAN', null], words),
			words
		);

		expect(correction.statuses).toEqual(['shifted', 'shifted', 'missed']);
		expect(correction.shift).toEqual({ from: 1, at: 1, edit: 'insert', gain: 2, potential: 2 });
	});

	it('offers no edit when it would not raise the score, the items stay shifted', () => {
		const correction = correctionOf(resultsOf([1, 2, 3, 4, 5, 6], [1, 3, 4, 4, 5, 6]), strict);

		expect(correction.statuses).toEqual(['right', 'shifted', 'shifted', 'right', 'right', 'right']);
		expect(correction.shift).toBeNull();
	});
});
