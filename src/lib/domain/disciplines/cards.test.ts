import { describe, expect, it } from 'vitest';
import { SeededRandomSource } from '../../../../tests/fakes/seeded-random-source';
import { CardsDiscipline, DECK } from './cards';
import { PlacementRecall } from '../recall/placement-recall';

describe('CardsDiscipline', () => {
	const cards = new CardsDiscipline();

	it('RG03 — the deck has the 52 codes, each once, value then suit', () => {
		expect(DECK).toHaveLength(52);
		expect(new Set(DECK).size).toBe(52);
		expect(DECK.slice(0, 13)).toEqual([
			'AS',
			'2S',
			'3S',
			'4S',
			'5S',
			'6S',
			'7S',
			'8S',
			'9S',
			'TS',
			'JS',
			'QS',
			'KS'
		]);
		expect(DECK.slice(13, 15)).toEqual(['AH', '2H']);
		expect(DECK[26]).toBe('AD');
		expect(DECK[51]).toBe('KC');
	});

	it('RG01, RG03 — the standard format is 52 cards, 1 minute to memorize, 4 minutes to recall', () => {
		expect(cards.name).toBe('cards');
		expect(cards.standardFormat()).toEqual({
			itemCount: 52,
			memorizationMs: 60_000,
			recallMs: 240_000
		});
		expect(cards.maxCustomItems).toBe(52);
	});

	it('US02 CA1 — a standard trial draws the 52 cards, each once, in a random order', () => {
		const first = cards.draw(52, new SeededRandomSource(1));
		const second = cards.draw(52, new SeededRandomSource(2));

		expect(new Set(first).size).toBe(52);
		expect([...first].sort()).toEqual([...DECK].sort());
		expect(first).not.toEqual(second);
		expect(first).not.toEqual(DECK);
	});

	it('RG21 — a custom draw of 10 cards has no duplicate', () => {
		const drawn = cards.draw(10, new SeededRandomSource(7));

		expect(drawn).toHaveLength(10);
		expect(new Set(drawn).size).toBe(10);
		drawn.forEach((card) => expect(DECK).toContain(card));
	});

	it('US02 CA3 — the score counts the cards at the right position, a blank or wrong card is worth 0', () => {
		const results = cards.score(['AS', 'KH', '7D'], ['AS', null, 'QC']);

		expect(results.map((r) => r.correct)).toEqual([true, false, false]);
		expect(results[1]).toEqual({ position: 2, expected: 'KH', answer: null, correct: false });
		expect(results[2].answer).toBe('QC');
	});

	it('CardsDiscipline.createRecall offers the whole deck, in deck order, for a custom trial of 10 cards', () => {
		const recall = cards.createRecall(10);

		expect(recall).toBeInstanceOf(PlacementRecall);
		expect(recall.answers()).toHaveLength(10);
		expect(recall.available()).toEqual([...DECK]);
	});
});

describe('CardsDiscipline — focused training on suits', () => {
	it('draws only the 13 cards of each suit chosen, each once', () => {
		const hearts = new CardsDiscipline().withFocus({ kind: 'suits', suits: ['H'] });
		const drawn = hearts.draw(13, new SeededRandomSource(5));
		expect(drawn).toHaveLength(13);
		expect(new Set(drawn).size).toBe(13);
		expect(drawn.every((card) => card.endsWith('H'))).toBe(true);
	});

	it('two suits give a standard trial of 26 cards and a custom trial of 26 at most', () => {
		const two = new CardsDiscipline().withFocus({ kind: 'suits', suits: ['S', 'D'] });
		expect(two.standardFormat().itemCount).toBe(26);
		expect(two.maxCustomItems).toBe(26);
		expect(two.draw(26, new SeededRandomSource(2)).every((card) => /[SD]$/.test(card))).toBe(true);
		expect(two.focus).toEqual({ kind: 'suits', suits: ['S', 'D'] });
	});

	it('the recall offers only the cards of the suits chosen', () => {
		const clubs = new CardsDiscipline().withFocus({ kind: 'suits', suits: ['C'] });
		const recall = clubs.createRecall(13);
		expect(recall.available().filter((card) => card !== null)).toHaveLength(13);
		expect(recall.available().every((card) => card === null || card.endsWith('C'))).toBe(true);
	});

	it('refuses no suit, an unknown suit, or a focus on tens', () => {
		const cards = new CardsDiscipline();
		expect(() => cards.withFocus({ kind: 'suits', suits: [] })).toThrow(RangeError);
		expect(() => cards.withFocus({ kind: 'suits', suits: ['X' as never] })).toThrow(RangeError);
		expect(() => cards.withFocus({ kind: 'tens', from: 0, to: 1 })).toThrow(RangeError);
		expect(new CardsDiscipline().focus).toBeNull();
	});
});

describe('CardsDiscipline — matches', () => {
	it('matches an answer only with the same card (the shifts of the corrected copy)', () => {
		const cards = new CardsDiscipline();

		expect(cards.matches('KS', 'KS')).toBe(true);
		expect(cards.matches('KS', 'KH')).toBe(false);
	});
});
