/** What every recall input offers the trial: the answers given so far, one slot per item (RG10, RG12). */
export interface RecallInput<Answer> {
	answers(): (Answer | null)[];
}
