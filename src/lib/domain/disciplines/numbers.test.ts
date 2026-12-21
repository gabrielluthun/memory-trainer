import { describe, expect, it } from 'vitest';
import { SeededRandomSource } from '../../../../tests/fakes/seeded-random-source';
import { NumbersDiscipline } from './numbers';
import { SequenceRecall } from '../recall/sequence-recall';
import type { RandomSource } from '../random';

/** Returns the given values in order: draws become hand-checkable. */
const scripted = (...values: number[]): RandomSource => {
	let index = 0;
	return { nextInt: () => values[index++ % values.length] };
};

describe('NumbersDiscipline', () => {
	const numbers = new NumbersDiscipline();

	it('RG01, RG02 — the standard format is 80 digits, 1 minute to memorize, 4 minutes to recall', () => {
		expect(numbers.standardFormat()).toMatchObject({
			itemCount: 80,
			memorizationMs: 60_000,
			recallMs: 240_000
		});
	});

	it('dictionnaire — a custom Numbers trial has up to 500 digits', () => {
		expect(numbers.maxCustomItems).toBe(500);
	});

	it('RG02 — draws one digit per item from the random source', () => {
		expect(numbers.draw(5, scripted(3, 1, 4, 1, 5))).toEqual([3, 1, 4, 1, 5]);
	});

	it('RG02 — asks the random source for digits from 0 to 9', () => {
		const asked: number[] = [];
		const spy: RandomSource = {
			nextInt: (max) => {
				asked.push(max);
				return 0;
			}
		};

		numbers.draw(3, spy);

		expect(asked).toEqual([10, 10, 10]);
	});

	it('RG21 — draws a new sequence for each trial', () => {
		const random = new SeededRandomSource(42);

		expect(numbers.draw(80, random)).not.toEqual(numbers.draw(80, random));
	});

	it('RG12 — one point per digit at the right position, no penalty for errors or blanks', () => {
		const results = numbers.score([1, 2, 3, 4, 5], [1, 9, null, 4, 6]);

		expect(results.map((result) => result.correct)).toEqual([true, false, false, true, false]);
		expect(results.filter((result) => result.correct)).toHaveLength(2);
	});

	it('RG12, RG19 — keeps each expected digit next to the given answer', () => {
		expect(numbers.score([7, 0], [7, null])).toEqual([
			{ position: 1, expected: 7, answer: 7, correct: true },
			{ position: 2, expected: 0, answer: null, correct: false }
		]);
	});

	it('RG12 — a missing answer at the end counts as a blank', () => {
		expect(numbers.score([1, 2, 3], [1]).map((result) => result.correct)).toEqual([
			true,
			false,
			false
		]);
	});

	it('NumbersDiscipline.createRecall returns a SequenceRecall of the item count', () => {
		const recall = numbers.createRecall(5);

		expect(recall).toBeInstanceOf(SequenceRecall);
		expect(recall.answers()).toEqual([null, null, null, null, null]);
	});
});

describe('NumbersDiscipline — focused training on tens', () => {
	const pairsOf = (digits: number[]) =>
		Array.from({ length: digits.length / 2 }, (_, i) => digits[2 * i] * 10 + digits[2 * i + 1]);

	it.each([
		[0, 0, 0, 9],
		[1, 1, 10, 19],
		[2, 4, 20, 49],
		[9, 9, 90, 99],
		[0, 9, 0, 99]
	])('draws only numbers of tens %i to %i (%i to %i), with replacement', (from, to, low, high) => {
		const numbers = new NumbersDiscipline().withFocus({ kind: 'tens', from, to });
		const pairs = pairsOf(numbers.draw(80, new SeededRandomSource(3)));
		expect(pairs).toHaveLength(40);
		expect(pairs.every((pair) => pair >= low && pair <= high)).toBe(true);
	});

	it('an odd count cuts the last number', () => {
		const numbers = new NumbersDiscipline().withFocus({ kind: 'tens', from: 1, to: 1 });
		const digits = numbers.draw(5, new SeededRandomSource(1));
		expect(digits).toHaveLength(5);
		expect([digits[0], digits[2]]).toEqual([1, 1]);
		expect(digits[4]).toBe(1);
	});

	it('refuses tens out of 0 to 9, or an end before the start', () => {
		const numbers = new NumbersDiscipline();
		expect(() => numbers.withFocus({ kind: 'tens', from: 3, to: 2 })).toThrow(RangeError);
		expect(() => numbers.withFocus({ kind: 'tens', from: -1, to: 2 })).toThrow(RangeError);
		expect(() => numbers.withFocus({ kind: 'tens', from: 0, to: 10 })).toThrow(RangeError);
		expect(() => numbers.withFocus({ kind: 'suits', suits: ['H'] })).toThrow(RangeError);
	});

	it('keeps its focus and the standard format', () => {
		const numbers = new NumbersDiscipline().withFocus({ kind: 'tens', from: 0, to: 2 });
		expect(numbers.focus).toEqual({ kind: 'tens', from: 0, to: 2 });
		expect(numbers.standardFormat().itemCount).toBe(80);
		expect(new NumbersDiscipline().focus).toBeNull();
	});
});

describe('NumbersDiscipline — matches', () => {
	it('matches an answer only with the same digit (the shifts of the corrected copy)', () => {
		const numbers = new NumbersDiscipline();

		expect(numbers.matches(4, 4)).toBe(true);
		expect(numbers.matches(4, 5)).toBe(false);
	});
});
