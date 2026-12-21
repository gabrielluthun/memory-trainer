import { describe, expect, it } from 'vitest';
import { NumbersDiscipline } from '../domain/disciplines/numbers';
import { DisciplineCatalog } from './discipline-catalog';

const catalog = () => new DisciplineCatalog({ numbers: new NumbersDiscipline() });

describe('DisciplineCatalog', () => {
	it('only Numbers is playable at step 1', () => {
		expect(catalog().playable()).toEqual(['numbers']);
		expect(catalog().isPlayable('numbers')).toBe(true);
		expect(catalog().isPlayable('cards')).toBe(false);
	});

	it('get returns the discipline registered under its name', () => {
		expect(catalog().get('numbers').name).toBe('numbers');
	});

	it('get(cards) throws when Cards is not playable', () => {
		expect(() => catalog().get('cards')).toThrow('cards');
	});
});
