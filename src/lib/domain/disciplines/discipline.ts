import type { Format } from '../format';
import type { DisplayPattern } from '../navigation/display-pattern';
import type { RandomSource } from '../random';
import type { RecallInput } from '../recall/recall-input';

/** Name of a discipline, as stored in the database (`disciplines.discipline`). */
export type DisciplineName = 'numbers' | 'cards' | 'images' | 'words';

/** Language of the content of a trial: the words of Words, in French or English (RG05). */
export type ContentLanguage = 'fr' | 'en';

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
}
