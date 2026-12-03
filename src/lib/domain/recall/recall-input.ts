/** What every recall input offers the trial: the answers given so far, one slot per item (RG10, RG12). */
export interface RecallInput<Answer> {
	answers(): (Answer | null)[];
}

/** A recall grid with a selected cell, where + inserts and − removes a cell without changing the grid size (RG10). */
export interface PositionedRecall<Answer> extends RecallInput<Answer> {
	readonly selected: number;
	select(index: number): void;
	insert(): void;
	remove(): void;
}
