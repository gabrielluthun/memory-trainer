import type { Focus, Suit } from '../domain/disciplines/discipline';

/** The suits in the order the settings show them, with their symbol. */
export const SUITS: readonly Suit[] = ['D', 'C', 'S', 'H'];
export const SUIT_SYMBOLS: Record<Suit, string> = { S: '♠', H: '♥', D: '♦', C: '♣' };

const isTen = (value: number) => Number.isInteger(value) && value >= 0 && value <= 9;

/** The focus in the address of the launch screen, so that "Rejouer" keeps it: `tens-2-4`, `suits-HS`. */
export function focusToParam(focus: Focus): string {
	return focus.kind === 'tens' ? `tens-${focus.from}-${focus.to}` : `suits-${focus.suits.join('')}`;
}

/** The focus read from the address, if it is one the discipline offers; null otherwise. */
export function focusFromParam(
	param: string | null,
	kind: 'tens' | 'suits' | undefined
): Focus | null {
	if (!param || !kind) return null;
	const tens = /^tens-(\d)-(\d)$/.exec(param);
	if (kind === 'tens' && tens) {
		const [from, to] = [Number(tens[1]), Number(tens[2])];
		return isTen(from) && isTen(to) && from <= to ? { kind: 'tens', from, to } : null;
	}
	const suits = /^suits-([SHDC]{1,4})$/.exec(param);
	if (kind === 'suits' && suits) {
		const chosen = [...new Set(suits[1])] as Suit[];
		return { kind: 'suits', suits: chosen };
	}
	return null;
}

/** The part trained, as shown: `20–49`, `♥ ♠`. */
export function focusLabel(focus: Focus): string {
	if (focus.kind === 'tens') return `${focus.from}0–${focus.to}9`;
	return focus.suits.map((suit) => SUIT_SYMBOLS[suit]).join(' ');
}
