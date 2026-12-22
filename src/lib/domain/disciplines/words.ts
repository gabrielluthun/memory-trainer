import type { Format } from '../format';
import type { RandomSource } from '../random';
import { MAX_WRITTEN_WORD, TextRecall } from '../recall/text-recall';
import type { Discipline, ItemResult } from './discipline';

export { MAX_WRITTEN_WORD };

/**
 * The form of a word used to correct it (RG43): lowercase, without accents,
 * without spaces at the edges. Inner spaces and any other difference still count.
 */
export function normalizeWord(word: string): string {
	return word.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().trim();
}

/**
 * Whether an answer is the expected word exactly, spaces at the edges ignored. A right answer
 * (RG43) that is not exact differs by an accent or a capital: the corrected copy says so.
 */
export function isExactWord(answer: string, expected: string): boolean {
	return answer.trim().normalize('NFC') === expected.normalize('NFC');
}

/**
 * Words: words drawn without replacement from a list, never two alike once accents
 * and case are ignored; one point per word written at the right position (RG05, RG21, RG43).
 */
export class WordsDiscipline implements Discipline<string, string> {
	readonly name = 'words';
	readonly maxCustomItems = 200;
	private readonly distinctForms: number;

	/**
	 * `pool`: the words of the language, kept as given. Words alike without accents
	 * (aine, ainé) all stay drawable; they never meet in the same draw (RG05).
	 */
	constructor(private readonly pool: readonly string[]) {
		this.distinctForms = new Set(pool.map(normalizeWord)).size;
	}

	standardFormat(): Format {
		return { itemCount: 50, memorizationMs: 60_000, recallMs: 240_000 };
	}

	/**
	 * Fisher-Yates shuffle of the pool, then the first `count` words whose normalized
	 * form is not already in the draw (RG05, RG21).
	 */
	draw(count: number, random: RandomSource): string[] {
		if (count > this.distinctForms) {
			throw new RangeError(
				`Cannot draw ${count} words from a list of ${this.distinctForms} distinct words`
			);
		}
		const words = [...this.pool];
		for (let i = words.length - 1; i > 0; i--) {
			const j = random.nextInt(i + 1);
			[words[i], words[j]] = [words[j], words[i]];
		}
		const forms = new Set<string>();
		const drawn: string[] = [];
		for (const word of words) {
			if (drawn.length === count) break;
			const form = normalizeWord(word);
			if (forms.has(form)) continue;
			forms.add(form);
			drawn.push(word);
		}
		return drawn;
	}

	/** Columns of 15 are fixed (RG44): the display pattern of the interface is not taken. */
	createRecall(itemCount: number): TextRecall {
		return new TextRecall(itemCount);
	}

	score(items: string[], answers: (string | null)[]): ItemResult<string, string>[] {
		return items.map((expected, index) => {
			const answer = answers[index] ?? null;
			const correct = answer !== null && this.matches(answer, expected);
			return { position: index + 1, expected, answer, correct };
		});
	}

	matches(answer: string, expected: string): boolean {
		return normalizeWord(answer) !== '' && normalizeWord(answer) === normalizeWord(expected);
	}
}
