import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { DECK } from '../../src/lib/domain/disciplines/cards';

// The 52 card images of static/content/cards (task 4 of batch 2), made by `npm run import:cards`.

const folder = new URL('../../static/content/cards/', import.meta.url);

/** The SVG text of a card, empty when the file is missing. */
function svgOf(code: string): string {
	const file = new URL(`${code}.svg`, folder);
	return existsSync(file) ? readFileSync(file, 'utf8') : '';
}

/** The colours of a drawing attribute (`fill` or `stroke`) in a piece of SVG; the source writes the red of hearts `#f00` or `#FF0000`. */
function colours(svg: string, attribute: 'fill' | 'stroke'): string[] {
	return [...svg.matchAll(new RegExp(`\\s${attribute}=['"]([^'"]*)['"]`, 'g'))].map((match) =>
		match[1] === '#f00' ? '#FF0000' : match[1]
	);
}

describe('card images', () => {
	it('every card of the deck has its SVG, and no other file is in the folder', () => {
		const files = existsSync(folder) ? readdirSync(folder).sort() : [];
		expect(files).toEqual(DECK.map((code) => `${code}.svg`).sort());
	});

	it('front, section 8 — no card SVG keeps a script, an on… attribute, an outside href, a foreignObject, a style element or an outside image', () => {
		for (const code of DECK) {
			const svg = svgOf(code);
			expect(svg, code).toMatch(/^<svg /);
			expect(svg, code).not.toMatch(
				/<\s*(script|foreignObject|style|image|iframe|a|animate|set)\b/i
			);
			expect(svg, code).not.toMatch(/\son[a-z]+\s*=/i);
			expect(svg, code).not.toMatch(/javascript:|data:|url\(|@import|<!|<\?/i);
			const hrefs = [...svg.matchAll(/\s(?:xlink:)?href\s*=\s*['"]([^'"]*)['"]/g)].map((m) => m[1]);
			for (const href of hrefs) expect(href, code).toMatch(/^#[A-Za-z0-9]+$/);
			// The only link target is a symbol of the same file.
			for (const href of hrefs) expect(svg, code).toContain(`id='${href.slice(1)}'`);
		}
	});

	it('ADR 0033 — the deck has two colours: diamonds share the red of hearts, clubs the black of spades', () => {
		const suitColours = (code: string): string[] => {
			// The suit symbols (ids S0, S1…), not the rank symbol nor the decor of the figures.
			const symbols = [...svgOf(code).matchAll(/<symbol id='S\d[^']*'[^>]*>.*?<\/symbol>/g)].map(
				(match) => match[0]
			);
			expect(symbols.length, code).toBeGreaterThan(0);
			return [...new Set(symbols.flatMap((symbol) => colours(symbol, 'fill')))];
		};
		const rankColours = (code: string): string[] => {
			const rank = svgOf(code).match(/<symbol id='R[^']*'[^>]*>.*?<\/symbol>/)?.[0] ?? '';
			return [...new Set(colours(rank, 'stroke'))];
		};
		const ofSuit = (suit: string): string[] => DECK.filter((code) => code.endsWith(suit));
		const sameAs = (suit: string, model: string): void => {
			for (const code of ofSuit(suit)) {
				const twin = model === 'H' || model === 'S' ? code[0] + model : code;
				expect(suitColours(code), code).toEqual(suitColours(twin));
				expect(rankColours(code), code).toEqual(rankColours(twin));
			}
		};
		sameAs('D', 'H');
		sameAs('C', 'S');
		// And the two colours of the deck are really different.
		expect(suitColours('AH')).toEqual(['red']);
		expect(suitColours('AS')).toEqual(['black']);
		for (const code of DECK) {
			const svg = svgOf(code);
			expect(svg, code).not.toMatch(/blue|green|#0000ff|#008000/i);
		}
	});
});
