import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

// The French word list of the Words discipline (task 2 of batch 2), made by `npm run import:words`.

const file = new URL('../../src/lib/content/words-fr.txt', import.meta.url);
const words = readFileSync(file, 'utf8').trimEnd().split('\n');

/** A word without its accents (`ainé` gives `aine`). */
function withoutAccents(word: string): string {
	return word.normalize('NFD').replace(/\p{M}/gu, '');
}

describe('French word list', () => {
	it('the French list has 3 404 words, each once, 1 to 40 characters, letters only', () => {
		expect(words).toHaveLength(3404);
		expect(new Set(words).size).toBe(words.length);
		for (const word of words) {
			expect(word.length, word).toBeGreaterThanOrEqual(1);
			expect(word.length, word).toBeLessThanOrEqual(40);
			expect(word, word).toMatch(/^\p{L}+$/u);
		}
	});

	it('the three typos of the IAM list are corrected', () => {
		for (const word of ['arbitre', 'rapiécer', 'échalote']) expect(words, word).toContain(word);
		for (const word of ['abritre', 'rapiécier', 'échalotte']) {
			expect(words, word).not.toContain(word);
		}
	});

	it('only three pairs are identical without accents', () => {
		const groups = new Map<string, string[]>();
		for (const word of words) {
			const key = withoutAccents(word);
			groups.set(key, [...(groups.get(key) ?? []), word]);
		}
		const pairs = [...groups.values()].filter((group) => group.length > 1).map((g) => g.sort());
		expect(pairs.sort()).toEqual([
			['aine', 'ainé'],
			['repartir', 'répartir'],
			['tache', 'tâche']
		]);
	});
});
