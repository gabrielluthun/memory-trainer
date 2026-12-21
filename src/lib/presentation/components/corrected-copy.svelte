<script lang="ts">
	/**
	 * Corrected copy (mock-up 07, US11): each expected item next to the answer given (RG19), in the
	 * colours of the statuses (0.2.3): right framed in green; wrong struck out with the right item in
	 * red; blank cell dashed; shifted by one cell striped. Each row gets its mark in the margin,
	 * computed from the correction (RG12). "Erreurs seulement" dims the right cells.
	 */
	import type { Card } from '../../domain/disciplines/cards';
	import type { DisciplineName, ItemResult } from '../../domain/disciplines/discipline';
	import { isSubgroupStart, type DisplayPattern } from '../../domain/navigation/display-pattern';
	import type { ItemStatus } from '../../domain/trial/correction';
	import { m } from '../../paraglide/messages';
	import { getLocale } from '../../paraglide/runtime';
	import { cardIndex, cardLabel } from '../cards';
	import { viewOf } from '../discipline-views';
	import { rowMark, rowSizeFor, rowsOf } from '../grid-rows';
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
		<ul class="legend" aria-label={m.copy_legend()}>
			<li>
				<span class="sample right" class:card-sample={isCards}>
					{#if isCards}<CardFace code="7C" />{:else}7{/if}
				</span>
				{m.copy_legend_right()}
			</li>
			<li>
				<span class="sample wrong"><s>{isCards ? cardIndex('KS') : 2}</s></span>
				{m.copy_legend_wrong()}
			</li>
			<li><span class="sample blank"></span> {m.copy_legend_blank()}</li>
			<li><span class="sample shifted">↔</span> {m.copy_legend_shifted()}</li>
			<li>
				<span class="mark">
					{#if isCards}11<small>/13</small>{:else}17<small>/20</small>{/if}
				</span>
				{m.copy_legend_row_mark()}
			</li>
		</ul>

		<div class="rows" class:errors-only={errorsOnly}>
			{#each rows as row, rowIndex (rowIndex)}
				{@const mark = rowMark(results, row)}
				<div class="row">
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
								<span class="position" aria-hidden="true">{result.position}</span>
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
					<span
						class="mark"
						aria-label={m.copy_row_mark({
							row: rowIndex + 1,
							right: mark.right,
							total: mark.total
						})}
					>
						{mark.right}<small>/{mark.total}</small>
					</span>
				</div>
			{/each}
		</div>
	</section>
{/if}

<style>
	.sheet {
		padding: var(--s-5) var(--s-6);
		border-radius: var(--r-3);
		background: var(--surface-elevated);
		box-shadow: var(--elev-1);
	}
	.sheet-head {
		display: flex;
		flex-wrap: wrap;
		justify-content: space-between;
		align-items: center;
		gap: var(--s-3);
		margin-bottom: var(--s-4);
	}
	.sheet-head h2 {
		margin: 0;
		color: var(--text-primary);
		font-size: var(--fs-title);
	}
	.legend {
		display: flex;
		flex-wrap: wrap;
		gap: var(--s-2) var(--s-5);
		margin: 0 0 var(--s-5);
		padding: 0;
		list-style: none;
		color: var(--text-secondary);
		font-size: var(--fs-label);
	}
	.legend li {
		display: flex;
		align-items: center;
		gap: var(--s-2);
	}
	.sample {
		display: inline-grid;
		place-items: center;
		width: 2.4rem;
		height: 1.8rem;
		border-radius: var(--cell-radius);
		font-family: var(--font-mono);
	}
	.rows {
		display: flex;
		flex-direction: column;
		gap: var(--s-2);
	}
	.row {
		display: flex;
		align-items: center;
		gap: var(--s-4);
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
		gap: 0.2rem;
		flex: 1 1 0;
		min-width: 0;
		max-width: 4.2rem;
		aspect-ratio: 3 / 4;
		border-radius: var(--cell-radius);
		background: var(--surface-raised);
		color: var(--text-primary);
		font-family: var(--font-mono);
		font-size: clamp(1.3rem, 2.6vw, 2.1rem);
		font-weight: 500;
		font-variant-numeric: tabular-nums;
		/* Room for the position number above the digit (mock-up 07). */
		padding-top: 0.9rem;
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
	/* Cards: every row has the same columns, so that all the cards have the same size. */
	.cells.card-rows {
		display: grid;
		grid-template-columns: repeat(var(--cols), minmax(0, 1fr));
		max-width: calc(var(--cols) * 6.2rem + (var(--cols) - 1) * 0.4rem);
	}
	.cell.card {
		max-width: none;
	}
	/* A card of the copy: bigger, the struck card over the right one (mock-up 07). */
	.cell.card {
		flex-direction: column;
		gap: 0;
		font-family: var(--font-ui);
		font-size: clamp(0.9rem, 1.8vw, 1.6rem);
		font-weight: 700;
		padding-top: 0.5rem;
	}
	.cell.card .struck {
		font-size: 0.55em;
	}
	.cell.card .expected {
		font-size: 1.15em;
	}
	.cell.group-start {
		margin-left: 0.9rem;
	}
	.position {
		position: absolute;
		top: 0.25rem;
		left: 0.4rem;
		color: var(--text-muted);
		font-family: var(--font-mono);
		font-size: 0.6rem;
		font-weight: 400;
	}
	.struck {
		color: var(--text-secondary);
		font-size: 0.6em;
		text-decoration-color: var(--status-error);
		text-decoration-thickness: 2px;
	}
	.expected {
		font-weight: 600;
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
	.mark {
		flex: 0 0 4.5rem;
		color: var(--text-secondary);
		font-family: var(--font-mono);
		font-size: 1.15rem;
		font-weight: 600;
		white-space: nowrap;
	}
	.mark small {
		color: var(--text-muted);
		font-size: 0.75em;
		font-weight: 400;
	}
	@media (max-width: 760px) {
		.sheet {
			padding: var(--s-4) var(--s-3);
		}
		/* Mock-up 07 on a phone: no legend, no position numbers, a narrower margin. */
		.legend {
			display: none;
		}
		.cells:not(.card-rows) .position {
			display: none;
		}
		.cell.card .position {
			top: 0.1rem;
			left: 0.25rem;
			font-size: 0.55rem;
		}
		.cell.card .expected {
			font-size: 0.9em;
		}
		/* Narrow cells: the struck answer goes above the expected item, never over it. */
		.cell {
			flex-direction: column;
			gap: 0;
			padding-top: 0;
			line-height: 1;
		}
		.struck {
			font-size: 0.5em;
		}
		.cell.card {
			font-size: 0.95rem;
			padding-top: 0.3rem;
		}
		.cells.card-rows {
			gap: 0.3rem;
			max-width: none;
		}
		.cells {
			gap: 0.3rem;
		}
		.cell.group-start {
			margin-left: 0.5rem;
		}
		.mark {
			flex-basis: 2.75rem;
			font-size: 0.9rem;
		}
	}
</style>
