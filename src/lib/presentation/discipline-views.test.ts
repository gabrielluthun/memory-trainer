import { describe, expect, it } from 'vitest';
import type { DisciplineName } from '../domain/disciplines/discipline';
import { DISCIPLINE_VIEWS, viewOf } from './discipline-views';

const NAMES: DisciplineName[] = ['numbers', 'cards', 'images', 'words'];

describe('discipline views — how each discipline is presented', () => {
	it('every discipline has a view, and only Numbers types digits', () => {
		expect(Object.keys(DISCIPLINE_VIEWS).sort()).toEqual([...NAMES].sort());
		expect(viewOf('numbers').input).toBe('digits');
		expect(viewOf('cards').input).toBe('placement');
		expect(viewOf('words').input).toBe('text');
		expect(viewOf('images').input).toBe('placement');
		expect(NAMES.filter((name) => viewOf(name).input === 'digits')).toEqual(['numbers']);
	});

	it('gives every discipline its texts, and a reserve to the placement ones only', () => {
		for (const name of NAMES) {
			const view = viewOf(name);
			expect(view.trialTitle()).not.toBe('');
			expect(view.hiddenDuringPause()).not.toBe('');
			expect(view.itemsLabel(5)).toContain('5');
			expect(view.reserveTitle !== undefined).toBe(view.input === 'placement');
			expect(view.reserveHint !== undefined).toBe(view.input === 'placement');
		}
	});
});
