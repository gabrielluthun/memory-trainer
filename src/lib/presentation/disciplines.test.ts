import { describe, expect, it } from 'vitest';
import { DISCIPLINES, lookOf } from './disciplines';

/** Relative luminance of a `#rrggbb` colour (WCAG 2.x). */
function luminance(hex: string): number {
	const [r, g, b] = [1, 3, 5].map((start) => {
		const channel = parseInt(hex.slice(start, start + 2), 16) / 255;
		return channel <= 0.03928 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4;
	});
	return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function contrast(a: string, b: string): number {
	const [light, dark] = [luminance(a), luminance(b)].sort((x, y) => y - x);
	return (light + 0.05) / (dark + 0.05);
}

describe('disciplines — the look of each discipline on the platform', () => {
	it('lists the disciplines playable first (Words before Images), then Names and International Names', () => {
		expect(DISCIPLINES.map((look) => look.name)).toEqual([
			'numbers',
			'cards',
			'words',
			'images',
			'names',
			'international-names'
		]);
	});

	it('every discipline has a look, with white text readable on its colour (contrast ≥ 4.5:1)', () => {
		for (const look of DISCIPLINES) {
			expect(look.label, look.name).not.toBe('');
			expect(look.illustration, look.name).toMatch(/^\/content\/illustrations\/[a-z-]+\.png$/);
			expect(contrast('#ffffff', look.color), `${look.name} button`).toBeGreaterThanOrEqual(4.5);
			expect(contrast(look.bandInk, look.bandColor), `${look.name} band`).toBeGreaterThanOrEqual(
				4.5
			);
		}
	});

	it('uses the colours of the specification', () => {
		expect(lookOf('numbers').color).toBe('#4f5bd5');
		expect(lookOf('cards').color).toBe('#c13b36');
		expect(lookOf('images').color).toBe('#1d7a6d');
		expect(lookOf('words').color).toBe('#a85a14');
	});

	it('International Names is ochre, Names keeps its violet', () => {
		const colorOf = (name: string) => DISCIPLINES.find((look) => look.name === name)?.color;
		expect(colorOf('international-names')).toBe('#8a6d00');
		expect(colorOf('names')).toBe('#6b5fa8');
	});

	it('the edge under the header is the colour of the discipline', () => {
		for (const name of ['numbers', 'cards', 'images', 'words'] as const) {
			expect(lookOf(name).edge).toBe(lookOf(name).color);
		}
	});
});
