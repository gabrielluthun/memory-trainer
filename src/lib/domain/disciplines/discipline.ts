import type { Format } from '../format';
import type { DisplayPattern } from '../navigation/display-pattern';
import type { RandomSource } from '../random';
import type { RecallInput } from '../recall/recall-input';

/** Name of a discipline, as stored in the database (`disciplines.discipline`). */
export type DisciplineName = 'numbers' | 'cards' | 'images' | 'words';

/** Language of the content of a trial: the words of Words, in French or English (RG05). */
export type ContentLanguage = 'fr' | 'en';

/** A suit of the deck: spades, hearts, diamonds, clubs. */
export type Suit = 'S' | 'H' | 'D' | 'C';

/**
 * Focused training: only a part of the items, chosen in the settings of the discipline. Numbers:
 * the two-digit numbers of tens `from` to `to` (0 to 9 each, `from` ≤ `to`: 00-09, 20-49…). Cards:
 * the cards of some suits. A focused trial never counts: it is not written anywhere.
 */
export type Focus =
	{ kind: 'tens'; from: number; to: number } | { kind: 'suits'; suits: readonly Suit[] };

/** One expected item next to the answer given for it (RG12, RG19). */
export interface ItemResult<Item, Answer> {
	position: number;
	expected: Item;
	answer: Answer | null;
	correct: boolean;
}

/** What changes from one discipline to another: format, draw, correction (ADR 0013). */
export interface Discipline<Item, Answer> {
	readonly name: DisciplineName;
	/** Most items of a custom trial (data dictionary): 500 for Numbers, 52 for Cards. */
	readonly maxCustomItems: number;
	standardFormat(): Format;
	draw(count: number, random: RandomSource): Item[];
	/** The empty answer input of a recall of `itemCount` items, shaped for the display pattern. */
	createRecall(itemCount: number, pattern: DisplayPattern): RecallInput<Answer>;
	score(items: Item[], answers: (Answer | null)[]): ItemResult<Item, Answer>[];
	/** Whether an answer is right for an item, as `score` judges it (and the shifts are found). */
	matches(answer: Answer, expected: Item): boolean;
	/** The focus of this discipline, null for a whole one. Only disciplines that offer it. */
	readonly focus?: Focus | null;
	/** The same discipline limited to a part of its items; throws a RangeError for a wrong focus. */
	withFocus?(focus: Focus): Discipline<Item, Answer>;
}
