import { describe, expect, it } from 'vitest';
import { isSingular } from './plural';

describe('isSingular — singular or plural wording of a count', () => {
	it('French uses the singular for 0 and 1 ("0 jour")', () => {
		expect(isSingular(0, 'fr')).toBe(true);
		expect(isSingular(1, 'fr')).toBe(true);
		expect(isSingular(2, 'fr')).toBe(false);
	});

	it('English uses the singular for 1 only ("0 days")', () => {
		expect(isSingular(0, 'en')).toBe(false);
		expect(isSingular(1, 'en')).toBe(true);
		expect(isSingular(2, 'en')).toBe(false);
	});
});
