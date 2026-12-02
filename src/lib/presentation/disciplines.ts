import type { DisciplineName } from '../domain/disciplines/discipline';
import { m } from '../paraglide/messages';

/** The disciplines announced but not playable yet (lot 3). */
export type ComingSoonName = 'names' | 'international-names';

/**
 * How a discipline looks on the platform (mock-ups, "Identité « plateforme »"): its colour for the
 * main action and the edge under the header, the band running over its card, its texts.
 */
export interface DisciplineLook {
	name: DisciplineName | ComingSoonName;
	label: string;
	/** Main action and edge under the header; white text stays readable on it. */
	color: string;
	bandColor: string;
	bandInk: string;
	/** The edge under the header during a trial and on its result. */
	edge: string;
	/** Label at the bottom right of the illustration (messages follow the language). */
	tag: () => string;
	/** Text running in the band of the card. */
	ticker: () => string;
	description: () => string;
	illustration: string;
}

/** Purple of the platform, used for what is not a discipline and for the disciplines to come. */
export const PLATFORM_COLOR = '#4f5bd5';

export const DISCIPLINES: readonly DisciplineLook[] = [
	{
		name: 'numbers',
		label: 'Numbers',
		color: '#4f5bd5',
		bandColor: '#272e75',
		bandInk: '#dfe2ff',
		edge: '#4f5bd5',
		tag: m.discipline_numbers_tag,
		ticker: m.discipline_numbers_ticker,
		description: m.discipline_numbers_description,
		illustration: '/content/illustrations/numbers.png'
	},
	{
		name: 'cards',
		label: 'Cards',
		color: '#c13b36',
		bandColor: '#5e1a18',
		bandInk: '#ffdedc',
		edge: '#c13b36',
		tag: m.discipline_cards_tag,
		ticker: m.discipline_cards_ticker,
		description: m.discipline_cards_description,
		illustration: '/content/illustrations/cards.png'
	},
	{
		name: 'images',
		label: 'Images',
		color: '#1d7a6d',
		bandColor: '#0c3b34',
		bandInk: '#c9f5ec',
		edge: '#1d7a6d',
		tag: m.discipline_images_tag,
		ticker: m.discipline_images_ticker,
		description: m.discipline_images_description,
		illustration: '/content/illustrations/images.png'
	},
	{
		name: 'words',
		label: 'Words',
		color: '#a85a14',
		bandColor: '#4f2907',
		bandInk: '#ffe6cc',
		edge: '#a85a14',
		tag: m.discipline_words_tag,
		ticker: m.discipline_words_ticker,
		description: m.discipline_words_description,
		illustration: '/content/illustrations/words.png'
	},
	{
		name: 'names',
		label: 'Names',
		color: '#6b5fa8',
		bandColor: '#3a3262',
		bandInk: '#e6e1ff',
		edge: '#6b5fa8',
		tag: m.discipline_names_tag,
		ticker: m.discipline_names_ticker,
		description: m.discipline_names_description,
		illustration: '/content/illustrations/names.png'
	},
	{
		name: 'international-names',
		label: 'International Names',
		color: '#6b5fa8',
		bandColor: '#3a3262',
		bandInk: '#e6e1ff',
		edge: '#6b5fa8',
		tag: m.discipline_international_names_tag,
		ticker: m.discipline_international_names_ticker,
		description: m.discipline_international_names_description,
		illustration: '/content/illustrations/international-names.png'
	}
];

/** The look of one of the four disciplines. */
export function lookOf(name: DisciplineName): DisciplineLook {
	const look = DISCIPLINES.find((candidate) => candidate.name === name);
	if (!look) throw new Error(`No look for the ${name} discipline`);
	return look;
}
