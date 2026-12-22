import { describe, expect, it } from 'vitest';
import { SeededRandomSource } from '../../../../tests/fakes/seeded-random-source';
import { TextRecall } from '../recall/text-recall';
import { isExactWord, normalizeWord, WordsDiscipline } from './words';

const POOL = [
	'maison',
	'forêt',
	'foret',
	'Forêt',
	'château',
	'chateau',
	'chat',
	'arbre',
	'été',
	'ete'
];

describe('normalizeWord', () => {
	it('RG43 — lowercases, removes accents and trims the edges', () => {
		expect(normalizeWord('  Forêt ')).toBe('foret');
		expect(normalizeWord('ÉTÉ')).toBe('ete');
		expect(normalizeWord('Çà')).toBe('ca');
	});

	it('RG43 — keeps inner spaces and any other difference', () => {
		expect(normalizeWord('pomme de terre')).toBe('pomme de terre');
		expect(normalizeWord('maizon')).not.toBe(normalizeWord('maison'));
	});
});

describe('isExactWord', () => {
	it('RG43 — a word written as expected is exact, spaces at the edges ignored', () => {
		expect(isExactWord('forêt', 'forêt')).toBe(true);
		expect(isExactWord('  forêt  ', 'forêt')).toBe(true);
	});

	it('RG43 — a word right but for an accent or a capital is not exact', () => {
		expect(isExactWord('Forêt', 'forêt')).toBe(false);
		expect(isExactWord('foret', 'forêt')).toBe(false);
	});

	it('RG43 — an answer typed with decomposed accents (NFD) is exact all the same', () => {
		expect(isExactWord('fore\u0302t', 'forêt')).toBe(true);
		expect(isExactWord('forêt', 'fore\u0302t')).toBe(true);
	});
});

describe('WordsDiscipline', () => {
	const words = new WordsDiscipline(POOL);

	it('RG01 — standard Words is 50 words, 1 min, 4 min', () => {
		expect(words.name).toBe('words');
		expect(words.standardFormat()).toEqual({
			itemCount: 50,
			memorizationMs: 60_000,
			recallMs: 240_000
		});
		expect(words.maxCustomItems).toBe(200);
	});

	it('RG21, RG05 — a draw of 200 words has no duplicate and never two words alike without accents', () => {
		const pool = Array.from({ length: 400 }, (_, i) => `mot${i}`).concat(['été', 'ete', 'Été']);
		const drawn = new WordsDiscipline(pool).draw(200, new SeededRandomSource(7));

		expect(drawn).toHaveLength(200);
		expect(new Set(drawn).size).toBe(200);
		expect(new Set(drawn.map(normalizeWord)).size).toBe(200);
	});

	it('RG21 — a draw is made of words of the pool, deterministic for a given source', () => {
		const first = words.draw(4, new SeededRandomSource(3));
		const second = words.draw(4, new SeededRandomSource(3));

		expect(first).toEqual(second);
		for (const word of first) expect(POOL).toContain(word);
		expect(new Set(first.map(normalizeWord)).size).toBe(4);
	});

	it('RG05 — both words of a pair stay drawable, each in a different draw', () => {
		const pair = new WordsDiscipline(['aine', 'ainé']);
		const always = (value: number) => ({ nextInt: () => value });

		const first = pair.draw(1, always(0));
		const second = pair.draw(1, always(1));

		expect([...first, ...second].sort()).toEqual(['aine', 'ainé']);
		expect(pair.draw(1, new SeededRandomSource(1))).toHaveLength(1);
		expect(() => pair.draw(2, always(0))).toThrow(RangeError);
	});

	it('RG21 — refuses a draw bigger than the distinct words of the pool', () => {
		// 6 distinct normalized forms: maison, foret, chateau, chat, arbre, ete
		expect(words.draw(6, new SeededRandomSource(1))).toHaveLength(6);
		expect(() => words.draw(7, new SeededRandomSource(1))).toThrow(RangeError);
	});

	it('RG43 — Forêt, foret and spaces are right for forêt; maizon is wrong for maison', () => {
		const results = words.score(
			['forêt', 'forêt', 'forêt', 'maison'],
			['Forêt', 'foret', '  forêt ', 'maizon']
		);

		expect(results.map((r) => r.correct)).toEqual([true, true, true, false]);
		expect(results[3]).toEqual({
			position: 4,
			expected: 'maison',
			answer: 'maizon',
			correct: false
		});
	});

	it('RG43 — a blank word is wrong', () => {
		const results = words.score(['maison', 'arbre', 'chat'], ['', null, '   ']);

		expect(results.map((r) => r.correct)).toEqual([false, false, false]);
		expect(results[1].answer).toBeNull();
	});

	it('RG43 — an answer missing from the list is wrong', () => {
		expect(words.score(['maison', 'arbre'], ['maison']).map((r) => r.correct)).toEqual([
			true,
			false
		]);
	});

	it('RG44 — the recall is a text grid of the item count, the interface pattern being not taken', () => {
		const recall = words.createRecall(5);

		expect(recall).toBeInstanceOf(TextRecall);
		expect(recall.answers()).toHaveLength(5);
	});

	it('TextRecall writes, moves, inserts and removes like the sequence recall', () => {
		const recall = words.createRecall(3);

		recall.write('a');
		recall.next();
		recall.write('b');
		recall.insert();
		expect(recall.answers()).toEqual(['a', null, 'b']);
		recall.remove();
		expect(recall.answers()).toEqual(['a', 'b', null]);
	});
});

describe('WordsDiscipline — matches', () => {
	it('matches a word as it is scored: without accents, capitals nor spaces, never a blank one', () => {
		const words = new WordsDiscipline(POOL);

		expect(words.matches(' ÉLAN ', 'élan')).toBe(true);
		expect(words.matches('chien', 'chat')).toBe(false);
		expect(words.matches('  ', '')).toBe(false);
	});
});
