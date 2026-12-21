import type { Format } from '../format';
import type { RandomSource } from '../random';
import { TextRecall } from '../recall/text-recall';
import type { Discipline, ItemResult } from './discipline';

/**
 * The form of a word used to correct it (RG43): lowercase, without accents,
 * without spaces at the edges. Inner spaces and any other difference still count.
 */
export function normalizeWord(word: string): string {
	return word.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().trim();
}

/**
 * Words: words drawn without replacement from a list, never two alike once accents
 * and case are ignored; one point per word written at the right position (RG05, RG21, RG43).
 */
export class WordsDiscipline implements Discipline<string, string> {
	readonly name = 'words';
	readonly maxCustomItems = 200;
	private readonly candidates: string[];

	/** `pool`: the words of the language, one entry per distinct normalized form is kept. */
	constructor(pool: readonly string[]) {
		const seen = new Set<string>();
		this.candidates = pool.filter((word) => {
			const form = normalizeWord(word);
			if (form === '' || seen.has(form)) return false;
			seen.add(form);
			return true;
		});
	}

	standardFormat(): Format {
		return { itemCount: 50, memorizationMs: 60_000, recallMs: 240_000 };
	}

	/** Fisher-Yates shuffle of the candidates, cut to `count` words (RG21). */
	draw(count: number, random: RandomSource): string[] {
		if (count > this.candidates.length) {
			throw new RangeError(
				`Cannot draw ${count} words from a list of ${this.candidates.length} distinct words`
			);
		}
		const words = [...this.candidates];
		for (let i = words.length - 1; i > 0; i--) {
			const j = random.nextInt(i + 1);
			[words[i], words[j]] = [words[j], words[i]];
		}
		return words.slice(0, count);
	}

	/** Columns of 15 are fixed (RG44): the display pattern of the interface is not taken. */
	createRecall(itemCount: number): TextRecall {
		return new TextRecall(itemCount);
	}

	score(items: string[], answers: (string | null)[]): ItemResult<string, string>[] {
		return items.map((expected, index) => {
			const answer = answers[index] ?? null;
			const correct =
				answer !== null &&
				normalizeWord(answer) !== '' &&
				normalizeWord(answer) === normalizeWord(expected);
			return { position: index + 1, expected, answer, correct };
		});
	}
}
