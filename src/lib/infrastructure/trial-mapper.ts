import type { TrialDetail, TrialSummary } from '../application/ports';
import type { ContentLanguage, DisciplineName } from '../domain/disciplines/discipline';
import type { ClosedTrial, Mode } from '../domain/trial/trial';

/** What every item of a stored trial has, as in `trial_items` (data dictionary). */
interface ItemBase {
	position: number;
	is_correct: boolean | null;
}

/** An item, with the columns of the detail table of its discipline (`trial_items_numbers`...). */
export type TrialItemRecord =
	| (ItemBase & { expected_digit: number; answered_digit: number | null })
	| (ItemBase & { expected_card: string; answered_card: string | null })
	| (ItemBase & { expected_image: string; answered_image: string | null })
	| (ItemBase & { expected_word: string; answered_word: string | null });

/** The columns of the detail table of each discipline: the expected value, then the answer. */
const ITEM_COLUMNS: Record<DisciplineName, readonly [string, string]> = {
	numbers: ['expected_digit', 'answered_digit'],
	cards: ['expected_card', 'answered_card'],
	images: ['expected_image', 'answered_image'],
	words: ['expected_word', 'answered_word']
};

/** The tables of detail the Data API embeds in a trial item, one per discipline. */
const DETAIL_TABLES: Record<DisciplineName, string> = {
	numbers: 'trial_items_numbers',
	cards: 'trial_items_cards',
	images: 'trial_items_images',
	words: 'trial_items_words'
};

const isDiscipline = (name: string): name is DisciplineName => name in ITEM_COLUMNS;

/** One item of a given discipline, from its position, its two values and its correction. */
function itemOf(
	discipline: DisciplineName,
	position: number,
	expected: unknown,
	answered: unknown,
	isCorrect: boolean | null
): TrialItemRecord {
	const [expectedColumn, answeredColumn] = ITEM_COLUMNS[discipline];
	return {
		position,
		[expectedColumn]: expected,
		// An item left blank is no answer: the database refuses an empty text, and stores null.
		[answeredColumn]: answered === '' ? null : answered,
		is_correct: isCorrect
	} as unknown as TrialItemRecord;
}

/**
 * A closed trial as stored on the device. Same shape as the document `submit_trial` receives
 * (ADR 0010): one format from the device to the database.
 */
export interface TrialRecord {
	trial_id: string;
	discipline: string;
	mode: string;
	status: string;
	started_at: string;
	item_count: number;
	memorization_limit_ms: number;
	recall_limit_ms: number;
	memorization_ms: number;
	recall_ms: number;
	score: number | null;
	/** `fr` or `en` for Words, null for the other disciplines (RG05). */
	content_language: ContentLanguage | null;
	items: TrialItemRecord[];
	/** Refused by the database (ES07); set on the device only, never sent. */
	rejected?: boolean;
}

/** The two values of an item embedded one-to-one: an object, sometimes a one-element list. */
type ApiDetail = Record<string, unknown>;

/** A trial as the Data API returns it: the row of `trials`, its items embedded (SEQ05). */
export interface ApiTrialRow extends Omit<TrialRecord, 'items' | 'rejected' | 'content_language'> {
	/** Missing in the rows of a database older than 0.2. */
	content_language?: ContentLanguage | null;
	sequence_number: number;
	trial_items: ({
		position: number;
		is_correct: boolean | null;
	} & Partial<
		Record<
			'trial_items_numbers' | 'trial_items_cards' | 'trial_items_images' | 'trial_items_words',
			ApiDetail | ApiDetail[] | null
		>
	>)[];
}

/** Converts domain trials into stored records, and stored records into what the history reads. */
export class TrialMapper {
	/** A completed trial carries its score and its correction; an excluded one has neither (RG23). */
	toRecord(trial: ClosedTrial<unknown, unknown>): TrialRecord {
		const discipline = trial.disciplineName;
		return {
			trial_id: trial.id,
			discipline,
			mode: trial.mode,
			status: trial.status,
			started_at: trial.startedAt.toISOString(),
			item_count: trial.items.length,
			memorization_limit_ms: trial.format.memorizationMs,
			recall_limit_ms: trial.format.recallMs,
			memorization_ms: trial.memorizationMs,
			recall_ms: trial.recallMs,
			score: trial.phase === 'completed' ? trial.score : null,
			content_language: trial.contentLanguage,
			items:
				trial.phase === 'completed'
					? trial.results.map((result) =>
							itemOf(discipline, result.position, result.expected, result.answer, result.correct)
						)
					: trial.items.map((expected, index) =>
							itemOf(discipline, index + 1, expected, trial.answers[index] ?? null, null)
						)
		};
	}
	/**
	 * A trial received from another device, back in its stored form (RG19). Its start date is
	 * written like the local ones, so the history sorts them together (RG22).
	 */
	fromApi(row: ApiTrialRow): TrialRecord {
		const discipline = isDiscipline(row.discipline) ? row.discipline : 'numbers';
		const [expectedColumn, answeredColumn] = ITEM_COLUMNS[discipline];
		const items = [...row.trial_items]
			.sort((a, b) => a.position - b.position)
			.map((item) => {
				const detail = [item[DETAIL_TABLES[discipline] as keyof typeof item]].flat()[0] as
					ApiDetail | null | undefined;
				return itemOf(
					discipline,
					item.position,
					detail?.[expectedColumn] ?? (discipline === 'numbers' ? 0 : ''),
					detail?.[answeredColumn] ?? null,
					item.is_correct
				);
			});
		return {
			trial_id: row.trial_id,
			discipline: row.discipline,
			mode: row.mode,
			status: row.status,
			started_at: new Date(row.started_at).toISOString(),
			item_count: row.item_count,
			memorization_limit_ms: row.memorization_limit_ms,
			recall_limit_ms: row.recall_limit_ms,
			memorization_ms: row.memorization_ms,
			recall_ms: row.recall_ms,
			score: row.score,
			content_language: row.content_language ?? null,
			items
		};
	}

	/** What the history lists (US12): no item, the list stays light. */
	toSummary(record: TrialRecord): TrialSummary {
		return {
			id: record.trial_id,
			discipline: record.discipline as DisciplineName,
			mode: record.mode as Mode,
			status: record.status,
			startedAt: new Date(record.started_at),
			itemCount: record.item_count,
			score: record.score,
			memorizationMs: record.memorization_ms,
			recallMs: record.recall_ms,
			rejected: record.rejected === true
		};
	}

	/** One trial with its detail, item by item (US11, RG19). */
	toDetail(record: TrialRecord): TrialDetail {
		const discipline = isDiscipline(record.discipline) ? record.discipline : 'numbers';
		const [expectedColumn, answeredColumn] = ITEM_COLUMNS[discipline];
		return {
			...this.toSummary(record),
			// Numbers and Cards have their screens; the other disciplines come with theirs.
			results:
				discipline === 'numbers' || discipline === 'cards'
					? record.items.flatMap((item) =>
							expectedColumn in item
								? [
										{
											position: item.position,
											expected: (item as unknown as Record<string, unknown>)[expectedColumn],
											answer: (item as unknown as Record<string, unknown>)[answeredColumn],
											correct: item.is_correct === true
										}
									]
								: []
						)
					: []
		};
	}
}
