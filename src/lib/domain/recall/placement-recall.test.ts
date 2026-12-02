import { describe, expect, it } from 'vitest';
import { PlacementRecall } from './placement-recall';

const RESERVE = ['AS', 'KH', '7C', '2D'];

describe('PlacementRecall', () => {
	it('starts with blank cells, the first one selected, and the whole reserve available', () => {
		const recall = new PlacementRecall(3, RESERVE);

		expect(recall.answers()).toEqual([null, null, null]);
		expect(recall.selected).toBe(0);
		expect(recall.available()).toEqual(RESERVE);
	});

	it('US02 CA2 — a placed item fills the selected cell, leaves an empty slot in the reserve, and the selection moves to the next cell', () => {
		const recall = new PlacementRecall(3, RESERVE);

		recall.place('7C');

		expect(recall.answers()).toEqual(['7C', null, null]);
		expect(recall.available()).toEqual(['AS', 'KH', null, '2D']);
		expect(recall.selected).toBe(1);
	});

	it('keeps the selection on the last cell when placing in it', () => {
		const recall = new PlacementRecall(2, RESERVE);
		recall.select(1);

		recall.place('AS');

		expect(recall.selected).toBe(1);
	});

	it('US02 CA2 — placing an item on a filled cell sends the previous one back to its slot', () => {
		const recall = new PlacementRecall(3, RESERVE);
		recall.place('7C');
		recall.select(0);

		recall.place('KH');

		expect(recall.answers()).toEqual(['KH', null, null]);
		expect(recall.available()).toEqual(['AS', null, '7C', '2D']);
	});

	it('RG10 — sending a placed item back empties its cell and puts it back at its own slot', () => {
		const recall = new PlacementRecall(3, RESERVE);
		recall.place('2D');
		recall.place('AS');

		recall.sendBack(0);

		expect(recall.answers()).toEqual([null, 'AS', null]);
		expect(recall.available()).toEqual([null, 'KH', '7C', '2D']);
	});

	it('does nothing when sending back a blank cell', () => {
		const recall = new PlacementRecall(2, RESERVE);

		recall.sendBack(1);

		expect(recall.answers()).toEqual([null, null]);
		expect(recall.available()).toEqual(RESERVE);
	});

	it('RG10 — + inserts a blank cell at the selection; an item pushed out of the last cell goes back to the reserve', () => {
		const recall = new PlacementRecall(3, RESERVE);
		recall.place('AS');
		recall.place('KH');
		recall.place('7C');
		recall.select(1);

		recall.insert();

		expect(recall.answers()).toEqual(['AS', null, 'KH']);
		expect(recall.available()).toEqual([null, null, '7C', '2D']);
	});

	it('RG10 — + keeps every item when the last cell is blank', () => {
		const recall = new PlacementRecall(3, RESERVE);
		recall.place('AS');
		recall.place('KH');
		recall.select(0);

		recall.insert();

		expect(recall.answers()).toEqual([null, 'AS', 'KH']);
		expect(recall.available()).toEqual([null, null, '7C', '2D']);
	});

	it('RG10 — − removes the selected cell; its item goes back to the reserve and a blank cell ends the recall', () => {
		const recall = new PlacementRecall(3, RESERVE);
		recall.place('AS');
		recall.place('KH');
		recall.place('7C');
		recall.select(1);

		recall.remove();

		expect(recall.answers()).toEqual(['AS', '7C', null]);
		expect(recall.available()).toEqual([null, 'KH', null, '2D']);
	});

	it('an item not in the reserve cannot be placed', () => {
		const recall = new PlacementRecall(3, RESERVE);

		expect(() => recall.place('QS')).toThrow();
		expect(recall.answers()).toEqual([null, null, null]);
		expect(recall.selected).toBe(0);
	});

	it('an item already placed cannot be placed twice', () => {
		const recall = new PlacementRecall(3, RESERVE);
		recall.place('AS');

		expect(() => recall.place('AS')).toThrow();
		expect(recall.answers()).toEqual(['AS', null, null]);
	});

	it('rejects a cell index out of the grid', () => {
		const recall = new PlacementRecall(2, RESERVE);

		expect(() => recall.select(2)).toThrow(RangeError);
		expect(() => recall.sendBack(-1)).toThrow(RangeError);
	});
});
