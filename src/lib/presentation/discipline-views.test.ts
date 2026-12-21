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

	it('gives every discipline the texts of its launch screen, in its own words', () => {
		const standard = { count: 50, memorization: 1, recall: 4 };
		for (const name of NAMES) {
			const { launch, patternHint } = viewOf(name);
			expect(launch.hiddenInPlan(), name).not.toBe('');
			expect(launch.recallInOrder(), name).not.toBe('');
			expect(launch.customHint(), name).not.toBe('');
			expect(launch.itemCountLabel(), name).not.toBe('');
			expect(launch.itemCountError(200), name).toContain('200');
			expect(launch.standardHint(standard), name).toContain('50');
			expect(patternHint(), name).not.toBe('');
		}
		expect(viewOf('words').launch.standardHint(standard)).toContain('mots');
		expect(viewOf('words').launch.itemCountLabel()).toBe('Nombre de mots');
		expect(viewOf('cards').launch.itemCountLabel()).toBe('Nombre de cartes');
		expect(viewOf('numbers').launch.itemCountLabel()).toBe('Nombre de chiffres');
	});
});
