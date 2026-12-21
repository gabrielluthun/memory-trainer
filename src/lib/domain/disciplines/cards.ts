import type { Format } from '../format';
import { PlacementRecall } from '../recall/placement-recall';
import type { RandomSource } from '../random';
import type { Discipline, ItemResult } from './discipline';

/** A card: its value (`A`, `2`–`9`, `T`, `J`, `Q`, `K`) then its suit (`S`, `H`, `D`, `C`). */
export type Card = string;

const SUITS = ['S', 'H', 'D', 'C'];
const VALUES = ['A', '2', '3', '4', '5', '6', '7', '8', '9', 'T', 'J', 'Q', 'K'];

/** The 52 cards of the deck, by suit then from the ace to the king (RG03). */
export const DECK: readonly Card[] = SUITS.flatMap((suit) => VALUES.map((value) => value + suit));

/** Cards: a deck drawn without replacement, one point per card at the right position (RG03, RG12, RG21). */
export class CardsDiscipline implements Discipline<Card, Card> {
	readonly name = 'cards';
	readonly maxCustomItems = DECK.length;

	standardFormat(): Format {
		return { itemCount: DECK.length, memorizationMs: 60_000, recallMs: 240_000 };
	}

	/** Fisher-Yates shuffle of the deck, cut to `count` cards. */
	draw(count: number, random: RandomSource): Card[] {
		const deck = [...DECK];
		for (let i = deck.length - 1; i > 0; i--) {
			const j = random.nextInt(i + 1);
			[deck[i], deck[j]] = [deck[j], deck[i]];
		}
		return deck.slice(0, count);
	}

	/** The whole deck is offered, in deck order, even for a custom trial. */
	createRecall(itemCount: number): PlacementRecall<Card> {
		return new PlacementRecall(itemCount, DECK);
	}

	score(items: Card[], answers: (Card | null)[]): ItemResult<Card, Card>[] {
		return items.map((expected, index) => {
			const answer = answers[index] ?? null;
			return { position: index + 1, expected, answer, correct: answer === expected };
		});
	}
}
