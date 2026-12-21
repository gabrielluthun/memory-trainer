import { describe, expect, it } from 'vitest';
import { DECK } from '../domain/disciplines/cards';
import { cardIndex, cardLabel } from './cards';

describe('cardLabel and cardIndex', () => {
	it('cardLabel and cardIndex name the 52 cards in French and in English', () => {
		expect(cardLabel('KS', 'fr')).toBe('Roi de pique');
		expect(cardLabel('KS', 'en')).toBe('King of spades');
		expect(cardLabel('TH', 'fr')).toBe('Dix de cœur');
		expect(cardLabel('TH', 'en')).toBe('Ten of hearts');
		expect(cardLabel('AD', 'fr')).toBe('As de carreau');
		expect(cardLabel('AD', 'en')).toBe('Ace of diamonds');
		expect(cardLabel('JC', 'fr')).toBe('Valet de trèfle');
		expect(cardLabel('QC', 'en')).toBe('Queen of clubs');
		expect(cardLabel('QH', 'fr')).toBe('Dame de cœur');
		expect(cardLabel('2S', 'en')).toBe('Two of spades');
		expect(cardLabel('JS', 'en')).toBe('Jack of spades');
		expect(cardLabel('7D', 'fr')).toBe('Sept de carreau');
		expect(cardIndex('KS')).toBe('K♠');
		expect(cardIndex('TD')).toBe('10♦');
		expect(cardIndex('AH')).toBe('A♥');
		expect(cardIndex('2C')).toBe('2♣');
	});

	it('never exposes a raw code and gives 52 distinct names per language', () => {
		for (const language of ['fr', 'en'] as const) {
			const labels = DECK.map((code) => cardLabel(code, language));
			expect(new Set(labels).size).toBe(52);
			for (const label of labels) expect(label).not.toMatch(/\bT\b|^[A-Z0-9]{2}$/);
		}
		for (const code of DECK) expect(cardIndex(code)).not.toContain('T');
	});

	it('names each of the 52 cards as expected, from tables written by hand', () => {
		const ranks = [
			['A', 'As', 'Ace', 'A'],
			['2', 'Deux', 'Two', '2'],
			['3', 'Trois', 'Three', '3'],
			['4', 'Quatre', 'Four', '4'],
			['5', 'Cinq', 'Five', '5'],
			['6', 'Six', 'Six', '6'],
			['7', 'Sept', 'Seven', '7'],
			['8', 'Huit', 'Eight', '8'],
			['9', 'Neuf', 'Nine', '9'],
			['T', 'Dix', 'Ten', '10'],
			['J', 'Valet', 'Jack', 'J'],
			['Q', 'Dame', 'Queen', 'Q'],
			['K', 'Roi', 'King', 'K']
		];
		const suits = [
			['S', 'pique', 'spades', '♠'],
			['H', 'cœur', 'hearts', '♥'],
			['D', 'carreau', 'diamonds', '♦'],
			['C', 'trèfle', 'clubs', '♣']
		];
		const expected = suits.flatMap(([suit, fr, en, symbol]) =>
			ranks.map(([rank, frRank, enRank, index]) => ({
				code: rank + suit,
				fr: `${frRank} de ${fr}`,
				en: `${enRank} of ${en}`,
				index: index + symbol
			}))
		);
		expect(expected.map((card) => card.code)).toEqual([...DECK]);
		for (const card of expected) {
			expect(cardLabel(card.code, 'fr')).toBe(card.fr);
			expect(cardLabel(card.code, 'en')).toBe(card.en);
			expect(cardIndex(card.code)).toBe(card.index);
		}
	});
});
