import { describe, expect, it } from 'vitest';
import { focusFromParam, focusLabel, focusToParam, SUIT_SYMBOLS } from './focus';

describe('focused training in the address', () => {
	it('writes and reads tens and suits', () => {
		expect(focusToParam({ kind: 'tens', from: 2, to: 4 })).toBe('tens-2-4');
		expect(focusToParam({ kind: 'suits', suits: ['H', 'S'] })).toBe('suits-HS');
		expect(focusFromParam('tens-2-4', 'tens')).toEqual({ kind: 'tens', from: 2, to: 4 });
		expect(focusFromParam('suits-HS', 'suits')).toEqual({ kind: 'suits', suits: ['H', 'S'] });
	});

	it('ignores a missing, wrong or foreign focus', () => {
		expect(focusFromParam(null, 'tens')).toBeNull();
		expect(focusFromParam('tens-4-2', 'tens')).toBeNull();
		expect(focusFromParam('tens-0-10', 'tens')).toBeNull();
		expect(focusFromParam('suits-HX', 'suits')).toBeNull();
		expect(focusFromParam('suits-', 'suits')).toBeNull();
		expect(focusFromParam('suits-H', 'tens')).toBeNull();
		expect(focusFromParam('tens-0-1', undefined)).toBeNull();
	});

	it('names the part trained', () => {
		expect(focusLabel({ kind: 'tens', from: 0, to: 0 })).toBe('00–09');
		expect(focusLabel({ kind: 'tens', from: 2, to: 4 })).toBe('20–49');
		expect(focusLabel({ kind: 'suits', suits: ['H', 'S'] })).toBe(
			`${SUIT_SYMBOLS.H} ${SUIT_SYMBOLS.S}`
		);
	});
});
