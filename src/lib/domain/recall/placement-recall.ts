import type { PositionedRecall } from './recall-input';

/**
 * Recall grid of a placement discipline (RG10): the user picks a cell, then an item of the
 * reserve to put in it; a placed item leaves an empty slot in the reserve (US02 CA2), and
 * clicking it in the grid sends it back to its own slot. Insert (+) and remove (−) keep the
 * grid size, and an item pushed out of the grid returns to the reserve.
 */
export class PlacementRecall<Item> implements PositionedRecall<Item> {
	/** Reserve slot of the item in each cell, or null for a blank cell. */
	private readonly cells: (number | null)[];
	private readonly taken: boolean[];
	selected = 0;

	constructor(
		cellCount: number,
		private readonly reserve: readonly Item[]
	) {
		this.cells = Array.from({ length: cellCount }, () => null);
		this.taken = reserve.map(() => false);
	}

	select(index: number): void {
		this.assertCell(index);
		this.selected = index;
	}

	/** Puts the item in the selected cell (the one it replaces goes back), then selects the next cell. */
	place(item: Item): void {
		const slot = this.reserve.findIndex((candidate, i) => candidate === item && !this.taken[i]);
		if (slot === -1) throw new Error(`Item not available in the reserve: ${String(item)}`);
		this.release(this.cells[this.selected]);
		this.cells[this.selected] = slot;
		this.taken[slot] = true;
		this.selected = Math.min(this.selected + 1, this.cells.length - 1);
	}

	/** Empties the cell; its item returns to its own slot of the reserve. */
	sendBack(index: number): void {
		this.assertCell(index);
		this.release(this.cells[index]);
		this.cells[index] = null;
	}

	/** + : a blank cell at the selection; the item leaving the last cell goes back to the reserve. */
	insert(): void {
		this.cells.splice(this.selected, 0, null);
		this.release(this.cells.pop() ?? null);
	}

	/** − : the selected cell goes and its item returns to the reserve; a blank cell ends the grid. */
	remove(): void {
		this.release(this.cells.splice(this.selected, 1)[0] ?? null);
		this.cells.push(null);
	}

	/** The reserve in its original order, null where an item is placed. */
	available(): (Item | null)[] {
		return this.reserve.map((item, i) => (this.taken[i] ? null : item));
	}

	answers(): (Item | null)[] {
		return this.cells.map((slot) => (slot === null ? null : this.reserve[slot]));
	}

	private release(slot: number | null): void {
		if (slot !== null) this.taken[slot] = false;
	}

	private assertCell(index: number): void {
		if (!Number.isInteger(index) || index < 0 || index >= this.cells.length) {
			throw new RangeError(`No cell at index ${index}`);
		}
	}
}
