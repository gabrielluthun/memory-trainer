import { describe, expect, it } from 'vitest';
import { MAX_WRITTEN_WORD } from '../disciplines/words';
import { TextRecall } from './text-recall';

describe('TextRecall', () => {
	it('RG10 — starts with one blank cell per item and the first cell selected', () => {
		const recall = new TextRecall(3);

		expect(recall.answers()).toEqual([null, null, null]);
		expect(recall.selected).toBe(0);
	});

	it('RG10 — writes the text in the selected cell without changing the selection', () => {
		const recall = new TextRecall(3);

		recall.write('maison');

		expect(recall.answers()).toEqual(['maison', null, null]);
		expect(recall.selected).toBe(0);
	});

	it('RG10 — keeps the text as written, spaces and accents included', () => {
		const recall = new TextRecall(2);

		recall.write(' Forêt ');

		expect(recall.answers()).toEqual([' Forêt ', null]);
	});

	it('RG10 — cuts a text over 60 characters, counted as the database does (Unicode characters)', () => {
		const recall = new TextRecall(2);

		recall.write('a'.repeat(80));
		expect(Array.from(recall.answers()[0]!)).toHaveLength(MAX_WRITTEN_WORD);

		// Emoji are one character each, though two UTF-16 units: none is cut in two.
		recall.write('😀'.repeat(70));
		expect(recall.answers()[0]).toBe('😀'.repeat(MAX_WRITTEN_WORD));
	});

	it('RG10 — a text of exactly 60 characters is kept whole', () => {
		const recall = new TextRecall(1);

		recall.write('b'.repeat(60));

		expect(recall.answers()).toEqual(['b'.repeat(60)]);
	});

	it('RG10 — a blank or space-only text leaves the cell without answer', () => {
		const recall = new TextRecall(2);

		recall.write('maison');
		recall.write('');
		expect(recall.answers()).toEqual([null, null]);

		recall.write('   ');
		expect(recall.answers()).toEqual([null, null]);
	});

	it('RG10 — next and previous move the selection and stay in the grid', () => {
		const recall = new TextRecall(3);

		recall.previous();
		expect(recall.selected).toBe(0);

		recall.next();
		recall.next();
		recall.next();
		expect(recall.selected).toBe(2);

		recall.previous();
		expect(recall.selected).toBe(1);
	});

	it('RG10 — selects a cell by its index and refuses an index out of the grid', () => {
		const recall = new TextRecall(3);

		recall.select(2);
		expect(recall.selected).toBe(2);

		expect(() => recall.select(3)).toThrow(RangeError);
		expect(() => recall.select(-1)).toThrow(RangeError);
		expect(() => recall.select(1.5)).toThrow(RangeError);
		expect(recall.selected).toBe(2);
	});

	it('RG10 — inserts a blank cell at the selection, the last cell leaves the grid', () => {
		const recall = new TextRecall(3);
		recall.write('a');
		recall.next();
		recall.write('b');
		recall.next();
		recall.write('c');
		recall.select(1);

		recall.insert();

		expect(recall.answers()).toEqual(['a', null, 'b']);
		expect(recall.selected).toBe(1);
	});

	it('RG10 — removes the selected cell, the rest shifts left and a blank cell ends the grid', () => {
		const recall = new TextRecall(3);
		recall.write('a');
		recall.next();
		recall.write('b');
		recall.next();
		recall.write('c');
		recall.select(1);

		recall.remove();

		expect(recall.answers()).toEqual(['a', 'c', null]);
		expect(recall.selected).toBe(1);
	});

	it('RG10 — returns a copy of the answers', () => {
		const recall = new TextRecall(2);

		recall.answers()[0] = 'x';

		expect(recall.answers()).toEqual([null, null]);
	});
});
