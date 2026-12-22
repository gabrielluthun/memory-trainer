import type { Format } from '../format';
import { PlacementRecall } from '../recall/placement-recall';
import type { RandomSource } from '../random';
import type { Discipline, Focus, ItemResult, Suit } from './discipline';

/** A card: its value (`A`, `2`–`9`, `T`, `J`, `Q`, `K`) then its suit (`S`, `H`, `D`, `C`). */
export type Card = string;

const SUITS: readonly Suit[] = ['S', 'H', 'D', 'C'];
const VALUES = ['A', '2', '3', '4', '5', '6', '7', '8', '9', 'T', 'J', 'Q', 'K'];

/** The 52 cards of the deck, by suit then from the ace to the king (RG03). */
export const DECK: readonly Card[] = SUITS.flatMap((suit) => VALUES.map((value) => value + suit));

type SuitsFocus = Extract<Focus, { kind: 'suits' }>;

/** Cards: a deck drawn without replacement, one point per card at the right position (RG03, RG12, RG21). */
export class CardsDiscipline implements Discipline<Card, Card> {
	readonly name = 'cards';
	/** The cards played: the whole deck, or the cards of the suits of the focus, in deck order. */
	readonly #deck: readonly Card[];
	readonly maxCustomItems: number;

	/** Focused training: only the cards of some suits. */
	constructor(readonly focus: SuitsFocus | null = null) {
		this.#deck = focus ? DECK.filter((card) => focus.suits.includes(card[1] as Suit)) : DECK;
		this.maxCustomItems = this.#deck.length;
	}

	withFocus(focus: Focus): CardsDiscipline {
		if (
			focus.kind !== 'suits' ||
			focus.suits.length === 0 ||
			!focus.suits.every((suit) => SUITS.includes(suit))
		)
			throw new RangeError('Cards can only focus on one suit or more');
		return new CardsDiscipline({ kind: 'suits', suits: [...new Set(focus.suits)] });
	}

	standardFormat(): Format {
		return { itemCount: this.#deck.length, memorizationMs: 60_000, recallMs: 240_000 };
	}

	/** Fisher-Yates shuffle of the deck played, cut to `count` cards. */
	draw(count: number, random: RandomSource): Card[] {
		const deck = [...this.#deck];
		for (let i = deck.length - 1; i > 0; i--) {
			const j = random.nextInt(i + 1);
			[deck[i], deck[j]] = [deck[j], deck[i]];
		}
		return deck.slice(0, count);
	}

	/** The whole deck played is offered, in deck order, even for a custom trial. */
	createRecall(itemCount: number): PlacementRecall<Card> {
		return new PlacementRecall(itemCount, this.#deck);
	}

	score(items: Card[], answers: (Card | null)[]): ItemResult<Card, Card>[] {
		return items.map((expected, index) => {
			const answer = answers[index] ?? null;
			return {
				position: index + 1,
				expected,
				answer,
				correct: answer !== null && this.matches(answer, expected)
			};
		});
	}

	matches(answer: Card, expected: Card): boolean {
		return answer === expected;
	}
}
