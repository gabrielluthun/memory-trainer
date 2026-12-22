import type { DisciplineName } from '../domain/disciplines/discipline';
import { m } from '../paraglide/messages';

/** The disciplines announced but not playable yet (lot 3). */
export type ComingSoonName = 'names' | 'international-names';

/**
 * How a discipline looks on the platform (0.2.3 redesign "Chronographe"): events have no colour,
 * colour is kept for signals. They are told apart by a typographic glyph, their name and, for the
 * drawn ones, their ink illustration, kept as drawn.
 */
export interface DisciplineLook {
	name: DisciplineName | ComingSoonName;
	label: string;
	/** Short typographic mark, in the monospace font: "0–9", "A♠", "Aa"… */
	glyph: string;
	description: () => string;
	/** The ink drawing of the discipline; null while it is not drawn (Names). */
	illustration: string | null;
}

export const DISCIPLINES: readonly DisciplineLook[] = [
	{
		name: 'numbers',
		label: 'Numbers',
		glyph: '0–9',
		description: m.discipline_numbers_description,
		illustration: '/content/illustrations/numbers.png'
	},
	{
		name: 'cards',
		label: 'Cards',
		glyph: 'A♠',
		description: m.discipline_cards_description,
		illustration: '/content/illustrations/cards.png'
	},
	{
		name: 'words',
		label: 'Words',
		glyph: 'Aa',
		description: m.discipline_words_description,
		illustration: '/content/illustrations/words.png'
	},
	{
		name: 'images',
		label: 'Images',
		glyph: '▢',
		description: m.discipline_images_description,
		illustration: '/content/illustrations/images.png'
	},
	{
		name: 'names',
		label: 'Names',
		glyph: 'Ab',
		description: m.discipline_names_description,
		illustration: null
	},
	{
		name: 'international-names',
		label: 'International Names',
		glyph: 'Aα',
		description: m.discipline_international_names_description,
		illustration: null
	}
];

/** The look of one of the four disciplines. */
export function lookOf(name: DisciplineName): DisciplineLook {
	const look = DISCIPLINES.find((candidate) => candidate.name === name);
	if (!look) throw new Error(`No look for the ${name} discipline`);
	return look;
}
