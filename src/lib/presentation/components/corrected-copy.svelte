<script lang="ts">
	/**
	 * Corrected copy (mock-up 07, US11): each expected digit next to the answer given (RG19).
	 * Right in blue pen; wrong answer struck out with the right digit in red; blank cell dashed,
	 * filled in red. Each row gets its mark in the margin, computed from the correction (RG12).
	 */
	import type { Card } from '../../domain/disciplines/cards';
	import type { DisciplineName, ItemResult } from '../../domain/disciplines/discipline';
	import { isSubgroupStart, type DisplayPattern } from '../../domain/navigation/display-pattern';
	import { m } from '../../paraglide/messages';
	import { getLocale } from '../../paraglide/runtime';
	import { cardIndex, cardLabel } from '../cards';
	import { viewOf } from '../discipline-views';
	import { rowMark, rowSizeFor, rowsOf } from '../grid-rows';
	import CardFace from './card-face.svelte';
	import WordsCorrectedCopy from './words-corrected-copy.svelte';

	/**
	 * The results of Numbers (digits), of Cards (card codes) or of Words, which has its own sheet. A card is written as printed on a
	 * deck ("K♠", the ten as "10") and named in words for assistive technologies, never by its code.
	 */
	let {
		results,
		pattern,
		discipline
	}: {
		results: ItemResult<unknown, unknown>[];
		pattern: DisplayPattern;
		discipline: DisciplineName;
	} = $props();

	const isText = $derived(viewOf(discipline).input === 'text');
	const isCards = $derived(viewOf(discipline).input === 'placement');
	const language = $derived(getLocale() === 'fr' ? 'fr' : 'en');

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

	function label({ position, expected, answer, correct }: ItemResult<unknown, unknown>): string {
		if (correct) return m.copy_cell_right({ position, answer: named(answer) });
		if (answer === null) return m.copy_cell_blank({ position, expected: named(expected) });
		return m.copy_cell_wrong({ position, answer: named(answer), expected: named(expected) });
	}
</script>

<svelte:window bind:innerWidth={width} />

{#if isText}
	<WordsCorrectedCopy results={results as ItemResult<string, string>[]} />
{:else}
	<section class="sheet" aria-labelledby="copy-title">
		<div class="sheet-head">
			<h2 id="copy-title">{m.copy_title()}</h2>
			<ul class="legend" aria-label={m.copy_legend()}>
				<li>
					<span class="sample" class:card-sample={isCards}>
						{#if isCards}<CardFace code="7C" />{:else}7{/if}
					</span>
					{m.copy_legend_right()}
				</li>
				<li>
					<span class="sample wrong"><s>{isCards ? cardIndex('KS') : 2}</s></span>
					{m.copy_legend_wrong()}
				</li>
				<li><span class="sample blank"></span> {m.copy_legend_blank()}</li>
				<li>
					<span class="mark">
						{#if isCards}11<small>/13</small>{:else}17<small>/20</small>{/if}
					</span>
					{m.copy_legend_row_mark()}
				</li>
			</ul>
		</div>

		<div class="rows">
			{#each rows as row, rowIndex (rowIndex)}
				{@const mark = rowMark(results, row)}
				<div class="row">
					<ol class="cells" class:card-rows={isCards} style:--cols={rowSize} start={row[0] + 1}>
						{#each row as index (index)}
							{@const result = results[index]}
							<li
								class="cell"
								class:wrong={!result.correct && result.answer !== null}
								class:blank={result.answer === null}
								class:card={isCards}
								class:group-start={!isCards &&
									isSubgroupStart(index, pattern) &&
									index % rowSize !== 0}
								aria-label={label(result)}
							>
								<span class="position" aria-hidden="true">{result.position}</span>
								{#if result.correct}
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
		padding: 2.5rem 2.75rem;
		background: var(--sheet);
		border: 1px solid var(--line);
		border-radius: 1.25rem;
		box-shadow: var(--shadow);
	}
	.sheet-head {
		display: flex;
		flex-wrap: wrap;
		justify-content: space-between;
		align-items: center;
		gap: 1rem;
		margin-bottom: 1.75rem;
	}
	.sheet-head h2 {
		margin: 0;
		color: var(--ink);
		font-size: 1.3rem;
	}
	.legend {
		display: flex;
		flex-wrap: wrap;
		gap: 1.5rem;
		margin: 0;
		padding: 0;
		list-style: none;
		color: var(--ink-muted);
	}
	.legend li {
		display: flex;
		align-items: center;
		gap: 0.5rem;
	}
	.sample {
		display: inline-grid;
		place-items: center;
		width: 2.6rem;
		height: 1.9rem;
		border: 1.5px solid var(--line);
		border-radius: var(--radius-small);
		color: var(--pen);
		font-family: var(--font-digits);
	}
	/* A right card is in the ink of the card, as in the copy (black, red for hearts and diamonds). */
	.sample.card-sample {
		color: var(--ink);
	}
	.sample.wrong {
		border-color: var(--correction);
		background: var(--correction-wash);
		color: var(--ink-faint);
	}
	.sample.blank {
		border: 1.5px dashed var(--correction);
		background: var(--correction-wash);
	}
	.rows {
		display: flex;
		flex-direction: column;
		gap: 0.6rem;
	}
	.row {
		display: flex;
		align-items: center;
		gap: 1rem;
	}
	.cells {
		display: flex;
		flex: 1 1 auto;
		gap: 0.45rem;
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
		border: 1.5px solid var(--line);
		border-radius: 0.6rem;
		color: var(--pen);
		font-family: var(--font-digits);
		font-size: clamp(1.3rem, 2.6vw, 2.3rem);
		/* Room for the position number above the digit (mock-up 07). */
		padding-top: 0.9rem;
	}
	/* Cards: every row has the same columns, so that all the cards have the same size. */
	.cells.card-rows {
		display: grid;
		grid-template-columns: repeat(var(--cols), minmax(0, 1fr));
		max-width: calc(var(--cols) * 6.2rem + (var(--cols) - 1) * 0.45rem);
	}
	.cell.card {
		max-width: none;
	}
	/* A card of the copy: bigger, the struck card over the right one (mock-up 07). */
	.cell.card {
		flex-direction: column;
		gap: 0;
		font-size: clamp(0.9rem, 1.8vw, 1.6rem);
		font-weight: 700;
		padding-top: 0.5rem;
	}
	.cell.card .answer {
		color: var(--ink);
	}
	.cell.card .struck {
		font-size: 0.55em;
	}
	.cell.card .expected {
		font-size: 1.15em;
		font-weight: 400;
	}
	.cell.group-start {
		margin-left: 0.9rem;
	}
	.cell.wrong {
		border-color: var(--correction);
		background: var(--correction-wash);
	}
	.cell.blank {
		border: 1.5px dashed var(--correction);
		background: var(--correction-wash);
	}
	.position {
		position: absolute;
		top: 0.25rem;
		left: 0.4rem;
		color: var(--ink-faint);
		font-family: var(--font-ui);
		font-size: 0.65rem;
	}
	.struck {
		color: var(--ink-faint);
		font-size: 0.6em;
		text-decoration-color: var(--correction);
		text-decoration-thickness: 2px;
	}
	.expected,
	.mark {
		color: var(--correction);
		font-family: var(--font-hand);
	}
	.mark {
		flex: 0 0 4.5rem;
		font-size: 1.6rem;
		white-space: nowrap;
	}
	.mark small {
		font-size: 0.6em;
	}
	@media (max-width: 760px) {
		.sheet {
			padding: 1.25rem 1rem;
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
		.cell {
			padding-top: 0;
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
			font-size: 1.1rem;
		}
	}
</style>
