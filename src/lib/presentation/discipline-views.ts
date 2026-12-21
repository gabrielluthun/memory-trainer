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
	/** The texts of the launch screen: plan, hints and the number of items. */
	launch: LaunchTexts;
	/** What the display pattern of the settings counts ("1 à 3 groupes de 1 à 5 mots…"). */
	patternHint: () => string;
	/** The focused training offered in the settings: tens (Numbers), suits (Cards), or none. */
	focus?: 'tens' | 'suits';
}

/** What the launch screen says about a discipline. */
export interface LaunchTexts {
	/** What the plan says is hidden during a pause. */
	hiddenInPlan: () => string;
	/** What the plan says about the recall. */
	recallInOrder: () => string;
	standardHint: (format: { count: number; memorization: number; recall: number }) => string;
	customHint: () => string;
	itemCountLabel: () => string;
	itemCountError: (max: number) => string;
}

const digitsLaunch: LaunchTexts = {
	hiddenInPlan: () => m.launch_digits_hidden(),
	recallInOrder: () => m.launch_recall_in_order(),
	standardHint: (format) => m.launch_standard_hint(format),
	customHint: () => m.launch_custom_hint(),
	itemCountLabel: () => m.launch_item_count(),
	itemCountError: (max) => m.launch_item_count_error({ max })
};

const cardsLaunch: LaunchTexts = {
	hiddenInPlan: () => m.launch_cards_hidden(),
	recallInOrder: () => m.launch_recall_in_order_cards(),
	standardHint: (format) => m.launch_standard_hint_cards(format),
	customHint: () => m.launch_custom_hint_cards(),
	itemCountLabel: () => m.launch_item_count_cards(),
	itemCountError: (max) => m.launch_item_count_error_cards({ max })
};

const wordsLaunch: LaunchTexts = {
	hiddenInPlan: () => m.launch_words_hidden(),
	recallInOrder: () => m.launch_recall_in_order_words(),
	standardHint: (format) => m.launch_standard_hint_words(format),
	customHint: () => m.launch_custom_hint_words(),
	itemCountLabel: () => m.launch_item_count_words(),
	itemCountError: (max) => m.launch_item_count_error_words({ max })
};

export const DISCIPLINE_VIEWS: Record<DisciplineName, DisciplineView> = {
	numbers: {
		input: 'digits',
		itemsLabel: (count) => m.recall_count({ count }),
		hiddenDuringPause: () => m.pause_digits_hidden(),
		trialTitle: () => m.numbers_trial(),
		launch: digitsLaunch,
		patternHint: () => m.settings_pattern_hint(),
		focus: 'tens'
	},
	cards: {
		input: 'placement',
		itemsLabel: (count) => m.recall_cards_count({ count }),
		hiddenDuringPause: () => m.pause_cards_hidden(),
		reserveTitle: () => m.reserve_title(),
		reserveHint: () => m.reserve_hint(),
		trialTitle: () => m.cards_trial(),
		launch: cardsLaunch,
		patternHint: () => m.settings_pattern_hint_cards(),
		focus: 'suits'
	},
	images: {
		input: 'placement',
		itemsLabel: (count) => m.recall_images_count({ count }),
		hiddenDuringPause: () => m.pause_images_hidden(),
		reserveTitle: () => m.reserve_images_title(),
		reserveHint: () => m.reserve_images_hint(),
		trialTitle: () => m.images_trial(),
		launch: cardsLaunch,
		patternHint: () => m.settings_pattern_hint_cards()
	},
	words: {
		input: 'text',
		itemsLabel: (count) => m.recall_words_count({ count }),
		hiddenDuringPause: () => m.pause_words_hidden(),
		trialTitle: () => m.words_trial(),
		launch: wordsLaunch,
		patternHint: () => m.settings_pattern_hint_words()
	}
};

export function viewOf(name: DisciplineName): DisciplineView {
	return DISCIPLINE_VIEWS[name];
}
