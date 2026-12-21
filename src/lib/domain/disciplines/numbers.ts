import type { RandomSource } from '../random';
import type { Format } from '../format';
import { SequenceRecall } from '../recall/sequence-recall';
import type { Discipline, Focus, ItemResult } from './discipline';

/** A digit from 0 to 9 (RG02). */
export type Digit = number;

type TensFocus = Extract<Focus, { kind: 'tens' }>;

const isTen = (value: number) => Number.isInteger(value) && value >= 0 && value <= 9;

/** Numbers: random digits, one point per digit at the right position (RG02, RG12). */
export class NumbersDiscipline implements Discipline<Digit, Digit> {
	readonly name = 'numbers';
	readonly maxCustomItems = 500;

	/** Focused training: only the numbers of some tens, e.g. 00-09 or 20-49. */
	constructor(readonly focus: TensFocus | null = null) {}

	withFocus(focus: Focus): NumbersDiscipline {
		if (focus.kind !== 'tens' || !isTen(focus.from) || !isTen(focus.to) || focus.from > focus.to)
			throw new RangeError(
				'Numbers can only focus on tens from 0 to 9, the end not before the start'
			);
		return new NumbersDiscipline({ kind: 'tens', from: focus.from, to: focus.to });
	}

	standardFormat(): Format {
		return { itemCount: 80, memorizationMs: 60_000, recallMs: 240_000 };
	}

	/**
	 * Random digits. Focused on tens: two-digit numbers of those tens, drawn with replacement (00-09
	 * has only 10 numbers), one after the other; an odd count cuts the last number.
	 */
	draw(count: number, random: RandomSource): Digit[] {
		if (!this.focus) return Array.from({ length: count }, () => random.nextInt(10));
		const low = this.focus.from * 10;
		const size = (this.focus.to - this.focus.from + 1) * 10;
		const digits: Digit[] = [];
		while (digits.length < count) {
			const number = low + random.nextInt(size);
			digits.push(Math.floor(number / 10), number % 10);
		}
		return digits.slice(0, count);
	}

	createRecall(itemCount: number): SequenceRecall {
		return new SequenceRecall(itemCount);
	}

	score(items: Digit[], answers: (Digit | null)[]): ItemResult<Digit, Digit>[] {
		return items.map((expected, index) => {
			const answer = answers[index] ?? null;
			return {
				position: index + 1,
				expected,
				answer,
				correct: answer !== null && this.matches(answer, expected)
			};
		});
	}

	matches(answer: Digit, expected: Digit): boolean {
		return answer === expected;
	}
}
