import { describe, expect, it } from 'vitest';
import { DISCIPLINES, lookOf } from './disciplines';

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

	it('every discipline has a label and its own glyph: events are told apart without colour', () => {
		for (const look of DISCIPLINES) {
			expect(look.label, look.name).not.toBe('');
			expect(look.glyph, look.name).not.toBe('');
			expect(look, look.name).not.toHaveProperty('color');
		}
		expect(new Set(DISCIPLINES.map((look) => look.glyph)).size).toBe(DISCIPLINES.length);
		expect(lookOf('numbers').glyph).toBe('0–9');
		expect(lookOf('cards').glyph).toBe('A♠');
		expect(lookOf('words').glyph).toBe('Aa');
	});

	it('only the drawn disciplines have an illustration, kept as drawn', () => {
		for (const name of ['numbers', 'cards', 'words', 'images'] as const) {
			expect(lookOf(name).illustration).toBe(`/content/illustrations/${name}.png`);
		}
		const names = DISCIPLINES.filter((look) => look.name.includes('names'));
		expect(names.map((look) => look.illustration)).toEqual([null, null]);
	});
});
