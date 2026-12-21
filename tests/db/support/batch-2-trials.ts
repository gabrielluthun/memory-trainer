import { SeededRandomSource } from '../../fakes/seeded-random-source';

/** The JSON document of a closed trial (ADR 0010), for the disciplines of batch 2. */
interface TrialPayload<Discipline extends string, Item> {
	trial_id: string;
	discipline: Discipline;
	mode: 'standard' | 'custom';
	status: 'completed' | 'abandoned' | 'external_error';
	started_at: string;
	item_count: number;
	memorization_limit_ms: number;
	recall_limit_ms: number;
	memorization_ms: number;
	recall_ms: number;
	content_language: 'fr' | 'en' | null;
	score: number | null;
	items: ({ position: number; is_correct: boolean | null } & Item)[];
}

export type CardsTrialPayload = TrialPayload<
	'cards',
	{ expected_card: string; answered_card: string | null }
>;
export type ImagesTrialPayload = TrialPayload<
	'images',
	{ expected_image: string; answered_image: string | null }
>;
export type WordsTrialPayload = TrialPayload<
	'words',
	{ expected_word: string; answered_word: string | null }
>;

interface Options {
	seed?: number;
	status?: 'completed' | 'abandoned' | 'external_error';
	/** How many items, from the start, are answered correctly; the others are answered wrong. */
	correctCount?: number;
}

const CARD_VALUES = ['A', '2', '3', '4', '5', '6', '7', '8', '9', 'T', 'J', 'Q', 'K'];
const CARD_SUITS = ['S', 'H', 'D', 'C'];

/** Fisher-Yates shuffle, reproducible with the seed. */
function shuffled<T>(values: T[], random: SeededRandomSource): T[] {
	const result = [...values];
	for (let i = result.length - 1; i > 0; i--) {
		const j = random.nextInt(i + 1);
		[result[i], result[j]] = [result[j], result[i]];
	}
	return result;
}

/**
 * Wrong answers for the items after `correctCount`: the expected values of that block, shifted
 * by one, so no value is placed twice and none is right. A block of one item stays blank.
 */
function wrongAnswers<T>(expected: T[], correctCount: number): (T | null)[] {
	const block = expected.length - correctCount;
	return expected.map((value, index) => {
		if (index < correctCount) return value;
		if (block === 1) return null;
		return expected[correctCount + ((index - correctCount + 1) % block)];
	});
}

/** The fields shared by the three disciplines, then the items built from the answers. */
function build<Discipline extends 'cards' | 'images' | 'words', Item>(
	discipline: Discipline,
	itemCount: number,
	status: NonNullable<Options['status']>,
	contentLanguage: 'fr' | null,
	items: TrialPayload<Discipline, Item>['items']
): TrialPayload<Discipline, Item> {
	const completed = status === 'completed';
	return {
		trial_id: crypto.randomUUID(),
		discipline,
		mode: 'standard',
		status,
		started_at: '2026-12-01T10:00:00Z',
		item_count: itemCount,
		memorization_limit_ms: 300_000,
		recall_limit_ms: 240_000,
		memorization_ms: 120_345,
		recall_ms: 201_456,
		content_language: contentLanguage,
		score: completed ? items.filter((item) => item.is_correct).length : null,
		items
	};
}

/** A consistent Cards trial (RG12, RG21): the 52 cards of a shuffled deck, each placed once. */
export function cardsTrial({
	seed = 1,
	status = 'completed',
	correctCount = 40
}: Options = {}): CardsTrialPayload {
	const deck = CARD_SUITS.flatMap((suit) => CARD_VALUES.map((value) => `${value}${suit}`));
	const expected = shuffled(deck, new SeededRandomSource(seed));
	const answered = wrongAnswers(expected, correctCount);
	return build(
		'cards',
		52,
		status,
		null,
		expected.map((card, index) => ({
			position: index + 1,
			expected_card: card,
			answered_card: answered[index],
			is_correct: status === 'completed' ? answered[index] === card : null
		}))
	);
}

/** A consistent Images trial (RG12, RG21): 30 distinct images of the bank manifest. */
export function imagesTrial({
	seed = 1,
	status = 'completed',
	correctCount = 20
}: Options = {}): ImagesTrialPayload {
	const bank = Array.from(
		{ length: 60 },
		(_, index) => `image-${String(index + 1).padStart(2, '0')}`
	);
	const expected = shuffled(bank, new SeededRandomSource(seed)).slice(0, 30);
	const answered = wrongAnswers(expected, correctCount);
	return build(
		'images',
		30,
		status,
		null,
		expected.map((image, index) => ({
			position: index + 1,
			expected_image: image,
			answered_image: answered[index],
			is_correct: status === 'completed' ? answered[index] === image : null
		}))
	);
}

/** A consistent Words trial in French (RG05, RG12, RG21): 50 distinct words. */
export function wordsTrial({
	seed = 1,
	status = 'completed',
	correctCount = 35
}: Options = {}): WordsTrialPayload {
	const bank = Array.from({ length: 100 }, (_, index) => `mot${index + 1}`);
	const expected = shuffled(bank, new SeededRandomSource(seed)).slice(0, 50);
	const answered = expected.map((word, index) => (index < correctCount ? word : `${word}x`));
	return build(
		'words',
		50,
		status,
		'fr',
		expected.map((word, index) => ({
			position: index + 1,
			expected_word: word,
			answered_word: answered[index],
			is_correct: status === 'completed' ? answered[index] === word : null
		}))
	);
}
