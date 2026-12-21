import type { PositionedRecall } from './recall-input';

/**
 * Recall grid of Words (RG10, RG44): one cell per word, typed with the keyboard.
 * `write` replaces the text of the selected cell; `next` (Enter, ↓) and `previous` move
 * the selection. Insert and remove fix an omission without changing the grid size.
 * The text is stored as written: normalizing is only for correcting (RG43).
 */
export class TextRecall implements PositionedRecall<string> {
	private readonly cells: string[];
	selected = 0;

	constructor(cellCount: number) {
		this.cells = Array.from({ length: cellCount }, () => '');
	}

	select(index: number): void {
		if (!Number.isInteger(index) || index < 0 || index >= this.cells.length) {
			throw new RangeError(`No cell at index ${index}`);
		}
		this.selected = index;
	}

	/** Replaces the text of the selected cell; the selection does not move. */
	write(text: string): void {
		this.cells[this.selected] = text;
	}

	/** Selects the next cell, or stays on the last one. */
	next(): void {
		this.selected = Math.min(this.selected + 1, this.cells.length - 1);
	}

	/** Selects the previous cell, or stays on the first one. */
	previous(): void {
		this.selected = Math.max(this.selected - 1, 0);
	}

	/** + : a blank cell at the selection; the rest shifts right and the last cell leaves the grid. */
	insert(): void {
		this.cells.splice(this.selected, 0, '');
		this.cells.pop();
	}

	/** − : the selected cell goes; the rest shifts left and a blank cell ends the grid. */
	remove(): void {
		this.cells.splice(this.selected, 1);
		this.cells.push('');
	}

	/** One slot per cell: `null` for a cell left empty or made of spaces only. */
	answers(): (string | null)[] {
		return this.cells.map((text) => (text.trim() === '' ? null : text));
	}
}
