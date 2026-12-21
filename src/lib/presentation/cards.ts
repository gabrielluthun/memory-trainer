import type { Card } from '../domain/disciplines/cards';

/** Language of the interface, as far as the names of the cards are concerned. */
export type CardLanguage = 'fr' | 'en';

const VALUE_NAMES: Record<CardLanguage, Record<string, string>> = {
	fr: {
		A: 'As',
		'2': 'Deux',
		'3': 'Trois',
		'4': 'Quatre',
		'5': 'Cinq',
		'6': 'Six',
		'7': 'Sept',
		'8': 'Huit',
		'9': 'Neuf',
		T: 'Dix',
		J: 'Valet',
		Q: 'Dame',
		K: 'Roi'
	},
	en: {
		A: 'Ace',
		'2': 'Two',
		'3': 'Three',
		'4': 'Four',
		'5': 'Five',
		'6': 'Six',
		'7': 'Seven',
		'8': 'Eight',
		'9': 'Nine',
		T: 'Ten',
		J: 'Jack',
		Q: 'Queen',
		K: 'King'
	}
};

const SUIT_NAMES: Record<CardLanguage, Record<string, string>> = {
	fr: { S: 'pique', H: 'cœur', D: 'carreau', C: 'trèfle' },
	en: { S: 'spades', H: 'hearts', D: 'diamonds', C: 'clubs' }
};

const SUIT_SYMBOLS: Record<string, string> = { S: '♠', H: '♥', D: '♦', C: '♣' };

/** The readable name of a card ("Roi de pique", "Ten of hearts"); a code is never shown as is. */
export function cardLabel(code: Card, language: CardLanguage): string {
	const value = VALUE_NAMES[language][code[0]];
	const suit = SUIT_NAMES[language][code[1]];
	return `${value} ${language === 'fr' ? 'de' : 'of'} ${suit}`;
}

/** The index as printed on a deck ("K♠", "10♦"): the ten is written 10, never T. */
export function cardIndex(code: Card): string {
	return `${code[0] === 'T' ? '10' : code[0]}${SUIT_SYMBOLS[code[1]]}`;
}
