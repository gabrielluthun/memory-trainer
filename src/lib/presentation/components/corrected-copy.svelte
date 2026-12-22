<script lang="ts">
	/**
	 * Corrected copy (mock-up 07, US11): each expected item next to the answer given (RG19), in the
	 * colours of the statuses (0.2.3): right framed in green; wrong struck out with the right item in
	 * red; blank cell dashed; shifted by one cell striped. As the prototype: no sheet, no legend (the
	 * breakdown of the result says it), each row numbered, the expected item under its cell.
	 * "Erreurs seulement" dims the right cells.
	 */
	import type { Card } from '../../domain/disciplines/cards';
	import type { DisciplineName, ItemResult } from '../../domain/disciplines/discipline';
	import { isSubgroupStart, type DisplayPattern } from '../../domain/navigation/display-pattern';
	import type { ItemStatus } from '../../domain/trial/correction';
	import { m } from '../../paraglide/messages';
	import { getLocale } from '../../paraglide/runtime';
	import { cardIndex, cardLabel } from '../cards';
	import { viewOf } from '../discipline-views';
	import { rowSizeFor, rowsOf } from '../grid-rows';
	import CardFace from './card-face.svelte';
	import CopyFilter from './copy-filter.svelte';
	import WordsCorrectedCopy from './words-corrected-copy.svelte';

	/**
	 * The results of Numbers (digits), of Cards (card codes) or of Words, which has its own sheet,
	 * with their statuses. A card is written as printed on a deck ("K♠", the ten as "10") and named
	 * in words for assistive technologies, never by its code.
	 */
	let {
		results,
		statuses,
		pattern,
		discipline
	}: {
		results: ItemResult<unknown, unknown>[];
		statuses: ItemStatus[];
		pattern: DisplayPattern;
		discipline: DisciplineName;
	} = $props();

	const isText = $derived(viewOf(discipline).input === 'text');
	const isCards = $derived(viewOf(discipline).input === 'placement');
	const language = $derived(getLocale() === 'fr' ? 'fr' : 'en');
	let errorsOnly = $state(false);

	let width = $state(1200);
	/** Mock-up 07: 13 cards per row on a computer (one suit), 8 on a phone; Numbers follows its pattern. */
	const rowSize = $derived(isCards ? (width < 760 ? 8 : 13) : rowSizeFor(width, pattern));
	const rows = $derived(rowsOf(results.length, rowSize));

	/** What a value looks like on the sheet: a digit, or the index of a card ("10♥"). */
	function written(value: unknown): string {
		return isCards ? cardIndex(value as Card) : String(value);
	}
	/** What a value is called for assistive technologies. */
	function named(value: unknown): string {
		return isCards ? cardLabel(value as Card, language) : String(value);
	}

	function label(
		{ position, expected, answer }: ItemResult<unknown, unknown>,
		status: ItemStatus
	): string {
		if (status === 'right') return m.copy_cell_right({ position, answer: named(answer) });
		if (status === 'missed') return m.copy_cell_blank({ position, expected: named(expected) });
		const cell = { position, answer: named(answer), expected: named(expected) };
		return status === 'shifted' ? m.copy_cell_shifted(cell) : m.copy_cell_wrong(cell);
	}
</script>

<svelte:window bind:innerWidth={width} />

{#if isText}
	<WordsCorrectedCopy results={results as ItemResult<string, string>[]} {statuses} />
{:else}
	<section class="sheet" aria-labelledby="copy-title">
		<div class="sheet-head">
			<h2 id="copy-title">{m.copy_title()}</h2>
			<CopyFilter bind:errorsOnly />
		</div>

		<div class="rows" class:errors-only={errorsOnly}>
			{#each rows as row, rowIndex (rowIndex)}
				<div class="row">
					<span class="no" aria-hidden="true">{row[0] + 1}</span>
					<ol class="cells" class:card-rows={isCards} style:--cols={rowSize} start={row[0] + 1}>
						{#each row as index (index)}
							{@const result = results[index]}
							{@const status = statuses[index]}
							<li
								class="cell"
								class:right={status === 'right'}
								class:wrong={status === 'wrong'}
								class:blank={status === 'missed'}
								class:shifted={status === 'shifted'}
								class:card={isCards}
								class:group-start={!isCards &&
									isSubgroupStart(index, pattern) &&
									index % rowSize !== 0}
								aria-label={label(result, status)}
							>
								{#if status === 'right'}
									<span class="answer" aria-hidden="true">
										{#if isCards}<CardFace
												code={result.answer as Card}
											/>{:else}{result.answer}{/if}
									</span>
								{:else}
									{#if result.answer !== null}<s class="struck" aria-hidden="true">
											{written(result.answer)}
										</s>{/if}
									<span class="expected" aria-hidden="true">{written(result.expected)}</span>
								{/if}
							</li>
						{/each}
					</ol>
				</div>
			{/each}
		</div>
	</section>
{/if}

<style>
	.sheet {
		display: grid;
		gap: var(--s-4);
	}
	.sheet-head {
		display: flex;
		flex-wrap: wrap;
		justify-content: space-between;
		align-items: center;
		gap: var(--s-3);
	}
	.sheet-head h2 {
		margin: 0;
		color: var(--text-primary);
		font-size: var(--fs-title);
	}
	/* Room under each row for the expected items written below their cells. */
	.rows {
		display: flex;
		flex-direction: column;
		gap: var(--s-6);
	}
	.row {
		display: flex;
		align-items: center;
		gap: var(--s-2);
	}
	.no {
		flex: 0 0 2.6em;
		color: var(--text-muted);
		font: 0.7rem var(--font-mono);
	}
	.cells {
		display: flex;
		flex: 1 1 auto;
		gap: 0.4rem;
		margin: 0;
		padding: 0;
		list-style: none;
	}
	.cell {
		position: relative;
		display: flex;
		align-items: center;
		justify-content: center;
		flex: 1 1 0;
		min-width: 0;
		max-width: 2.75rem;
		aspect-ratio: 3 / 4;
		border-radius: var(--cell-radius);
		background: var(--surface-raised);
		color: var(--text-primary);
		font-family: var(--font-mono);
		font-size: clamp(1.1rem, 1.8vw, 1.5rem);
		font-weight: 500;
		font-variant-numeric: tabular-nums;
		transition: opacity var(--t-fast) var(--ease-snap);
	}
	/* The statuses (0.2.3): the frame and the wash say the status, the text says the item. */
	.right {
		background: var(--wash-correct);
		box-shadow: inset 0 0 0 1.5px var(--status-correct);
	}
	.wrong {
		background: var(--wash-error);
		box-shadow: inset 0 0 0 1.5px var(--status-error);
	}
	.blank {
		outline: 1.5px dashed var(--status-omitted);
		outline-offset: -1.5px;
		background: var(--wash-omitted);
	}
	.shifted {
		background:
			repeating-linear-gradient(135deg, var(--wash-shifted) 0 5px, transparent 5px 9px),
			var(--surface-raised);
		box-shadow: inset 0 0 0 1.5px var(--status-shifted);
	}
	.errors-only .cell.right {
		opacity: 0.28;
	}
	.cell.group-start {
		margin-left: 0.9rem;
	}
	.struck {
		color: var(--text-secondary);
		font-size: 0.75em;
		text-decoration-color: var(--status-error);
		text-decoration-thickness: 2px;
	}
	/* The expected item, under its cell (prototype). */
	.expected {
		position: absolute;
		top: calc(100% + 0.15em);
		left: 0;
		right: 0;
		font-size: 0.7em;
		font-weight: 600;
		text-align: center;
	}
	.wrong .expected {
		color: var(--status-error);
	}
	.blank .expected {
		color: var(--status-omitted);
	}
	.shifted .expected,
	.shifted .struck {
		color: var(--status-shifted);
		text-decoration-color: var(--status-shifted);
	}
	/* Cards: every row has the same columns, so that all the cards have the same size. */
	.cells.card-rows {
		display: grid;
		grid-template-columns: repeat(var(--cols), minmax(0, 1fr));
		max-width: calc(var(--cols) * 4rem + (var(--cols) - 1) * 0.4rem);
	}
	.cell.card {
		max-width: none;
		font-family: var(--font-ui);
		font-size: clamp(0.8rem, 1.4vw, 1.2rem);
		font-weight: 700;
	}
	@media (max-width: 760px) {
		.no {
			display: none;
		}
		.cells,
		.cells.card-rows {
			gap: 0.3rem;
			max-width: none;
		}
		.cell {
			max-width: 4.2rem;
			font-size: clamp(1.1rem, 5vw, 1.6rem);
		}
		.cell.card {
			font-size: 0.9rem;
		}
		.cell.group-start {
			margin-left: 0.5rem;
		}
	}
</style>
