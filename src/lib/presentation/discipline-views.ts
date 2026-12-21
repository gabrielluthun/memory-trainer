import type { DisciplineName } from '../domain/disciplines/discipline';
import { m } from '../paraglide/messages';

/**
 * How the answer is given at recall: digits typed one by one (Numbers), items taken from a
 * reserve and placed in cells (Cards, Images), or text typed with the keyboard (Words).
 */
export type InputKind = 'digits' | 'placement' | 'text';

/**
 * What the screens need to know about a discipline. The texts are functions that call the
 * messages, so they follow the language of the interface. A component picks its rendering from
 * `input`, never by comparing the name of the discipline.
 */
export interface DisciplineView {
	input: InputKind;
	/** The count line of the recall ("52 cartes, dans l'ordre"). */
	itemsLabel: (count: number) => string;
	/** What the preparation pause says is hidden. */
	hiddenDuringPause: () => string;
	/** Title and hint of the reserve, for the placement disciplines only. */
	reserveTitle?: () => string;
	reserveHint?: () => string;
	/** Title of the trial page ("Essai Cards"). */
	trialTitle: () => string;
}

export const DISCIPLINE_VIEWS: Record<DisciplineName, DisciplineView> = {
	numbers: {
		input: 'digits',
		itemsLabel: (count) => m.recall_count({ count }),
		hiddenDuringPause: () => m.pause_digits_hidden(),
		trialTitle: () => m.numbers_trial()
	},
	cards: {
		input: 'placement',
		itemsLabel: (count) => m.recall_cards_count({ count }),
		hiddenDuringPause: () => m.pause_cards_hidden(),
		reserveTitle: () => m.reserve_title(),
		reserveHint: () => m.reserve_hint(),
		trialTitle: () => m.cards_trial()
	},
	images: {
		input: 'placement',
		itemsLabel: (count) => m.recall_images_count({ count }),
		hiddenDuringPause: () => m.pause_images_hidden(),
		reserveTitle: () => m.reserve_images_title(),
		reserveHint: () => m.reserve_images_hint(),
		trialTitle: () => m.images_trial()
	},
	words: {
		input: 'text',
		itemsLabel: (count) => m.recall_words_count({ count }),
		hiddenDuringPause: () => m.pause_words_hidden(),
		trialTitle: () => m.words_trial()
	}
};

export function viewOf(name: DisciplineName): DisciplineView {
	return DISCIPLINE_VIEWS[name];
}
