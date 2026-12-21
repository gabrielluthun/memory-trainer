<script lang="ts">
	/**
	 * Corrected copy of Words (mock-up 07, platform variant, US11): the words in the same columns
	 * of 15 as the memorization and the recall, each with its answer (RG19). Right in blue pen; a
	 * word right but for an accent or a capital stays in blue pen, followed by the expected word
	 * in small ("foret ≈ forêt"); wrong answer struck out with the right word in red; blank
	 * cell dashed, filled in red. Each column gets its mark at its foot, computed from the
	 * correction (RG12). Words are plain text: they are never read as markup.
	 */
	import type { ItemResult } from '../../domain/disciplines/discipline';
	import { isExactWord } from '../../domain/disciplines/words';
	import { m } from '../../paraglide/messages';
	import { rowMark, rowsOf } from '../grid-rows';

	const COLUMN_SIZE = 15;
	/**
	 * Beyond this many letters in any word of the trial, a phone shows one column instead of two,
	 * so no word is cut. One rule for the whole trial: all the columns are laid out alike.
	 */
	const LONG_WORD = 11;

	let { results }: { results: ItemResult<string, string>[] } = $props();

	const columns = $derived(rowsOf(results.length, COLUMN_SIZE));
	const long = $derived(
		results.some(
			(result) =>
				Array.from(result.expected).length > LONG_WORD ||
				Array.from(result.answer ?? '').length > LONG_WORD
		)
	);

	/** Right (RG43) but not written exactly as expected: an accent or a capital differs. */
	const isApproximate = ({ correct, expected, answer }: ItemResult<string, string>) =>
		correct && answer !== null && !isExactWord(answer, expected);

	function label(result: ItemResult<string, string>): string {
		const { position } = result;
		const expected = result.expected;
		if (result.answer === null) return m.words_copy_cell_blank({ position, expected });
		const answer = result.answer.trim();
		if (isApproximate(result)) return m.words_copy_cell_accent({ position, answer, expected });
		if (result.correct) return m.words_copy_cell_right({ position, answer });
		return m.words_copy_cell_wrong({ position, answer, expected });
	}
</script>

<section class="sheet words-copy" class:long aria-labelledby="copy-title">
	<div class="sheet-head">
		<h2 id="copy-title">{m.copy_title()}</h2>
		<ul class="legend" aria-label={m.copy_legend()}>
			<li>
				<span class="sample right">foret <small>≈ forêt</small></span>
				{m.words_copy_legend_right()}
			</li>
			<li>
				<span class="sample wrong"><s>loup</s> <span class="hand">renard</span></span>
				{m.copy_legend_wrong()}
			</li>
			<li><span class="sample blank"></span> {m.copy_legend_blank()}</li>
			<li>
				<span class="mark">14<small>/15</small></span>
				{m.words_copy_legend_column_mark()}
			</li>
		</ul>
	</div>

	<div class="columns">
		{#each columns as column, columnIndex (columnIndex)}
			{@const mark = rowMark(results, column)}
			<div class="column">
				<ol start={column[0] + 1}>
					{#each column as index (index)}
						{@const result = results[index]}
						<li
							class="line"
							class:blank={result.answer === null}
							class:wrong={!result.correct && result.answer !== null}
							aria-label={label(result)}
						>
							<span class="number" aria-hidden="true">{result.position}</span>
							<span class="text" aria-hidden="true">
								{#if result.correct}
									<span class="answer">{result.answer?.trim()}</span>
									{#if isApproximate(result)}
										<span class="expected-small">≈ {result.expected}</span>
									{/if}
								{:else}
									{#if result.answer !== null}<s class="struck">{result.answer.trim()}</s>{/if}
									<span class="expected">{result.expected}</span>
								{/if}
							</span>
						</li>
					{/each}
				</ol>
				<span
					class="mark"
					aria-label={m.words_copy_column_mark({
						column: columnIndex + 1,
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
		gap: 0.75rem 1.5rem;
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
		display: inline-flex;
		align-items: baseline;
		gap: 0.4rem;
		color: var(--pen);
		font-weight: 600;
	}
	.sample small {
		color: var(--ink-faint);
		font-weight: 400;
	}
	.sample.wrong s {
		color: var(--ink-faint);
		text-decoration-color: var(--correction);
		text-decoration-thickness: 2px;
	}
	.sample .hand {
		color: var(--correction);
		font-family: var(--font-hand);
	}
	.sample.blank {
		width: 2.6rem;
		height: 1.9rem;
		border: 1.5px dashed var(--correction);
		border-radius: var(--radius-small);
		background: var(--correction-wash);
	}
	/* As many columns as fit, each wide enough for the longest word of the list (18 letters). */
	.columns {
		display: grid;
		grid-template-columns: repeat(auto-fit, minmax(min(100%, 16.5rem), 1fr));
		gap: 1.5rem 2rem;
		font-size: 1.3rem;
	}
	.column {
		min-width: 0;
	}
	ol {
		margin: 0;
		padding: 0;
		list-style: none;
	}
	.line {
		display: flex;
		align-items: baseline;
		gap: 0.9rem;
		margin: 0.1rem 0;
		padding: 0.25rem 0.5rem;
		border: 1.5px solid transparent;
		border-radius: 0.6rem;
		line-height: 1.3;
	}
	.number {
		flex: 0 0 2.2ch;
		text-align: right;
		font-family: var(--font-digits);
		font-size: 0.6em;
		color: var(--ink-faint);
	}
	.text {
		display: flex;
		flex-wrap: wrap;
		align-items: baseline;
		column-gap: 0.5rem;
		min-width: 0;
	}
	.answer {
		color: var(--pen);
		font-weight: 600;
		white-space: nowrap;
	}
	.expected-small {
		color: var(--ink-faint);
		font-size: 0.75em;
		white-space: nowrap;
	}
	.struck {
		color: var(--ink-faint);
		text-decoration-color: var(--correction);
		text-decoration-thickness: 2px;
		/* A long answer typed by mistake may be cut; a right word never is. */
		overflow-wrap: anywhere;
	}
	.expected,
	.mark {
		color: var(--correction);
		font-family: var(--font-hand);
		font-weight: 700;
	}
	.expected {
		white-space: nowrap;
	}
	/* The dotted frame is the one of the word itself, which can never go out of it. */
	.line.blank .text {
		min-width: auto;
		padding: 0.05rem 0.6rem;
		border: 1.5px dashed var(--correction);
		border-radius: 0.5rem;
		background: var(--correction-wash);
	}
	.mark {
		display: block;
		margin-top: 0.6rem;
		padding: 0.4rem 0.5rem 0 calc(0.5rem + 2.2ch + 0.9rem);
		border-top: 1.5px solid var(--line);
		font-size: 1.6rem;
		white-space: nowrap;
	}
	.legend .mark {
		display: inline;
		margin: 0;
		padding: 0;
		border: 0;
		font-size: 1.4rem;
	}
	.mark small {
		font-size: 0.6em;
	}
	@media (max-width: 760px) {
		.sheet {
			padding: 1.25rem 1rem;
		}
		/* Mock-up 07 on a phone: no legend, two columns side by side, one when a word is long. */
		.legend {
			display: none;
		}
		.columns {
			grid-template-columns: repeat(2, minmax(0, 1fr));
			gap: 1.25rem 1rem;
			font-size: 1.05rem;
		}
		.sheet.long .columns {
			grid-template-columns: minmax(0, 1fr);
		}
		.sheet-head {
			margin-bottom: 0.75rem;
		}
		.line {
			gap: 0.5rem;
			padding: 0.2rem 0.25rem;
		}
		.mark {
			padding-left: calc(0.25rem + 2.2ch + 0.5rem);
			font-size: 1.3rem;
		}
	}
</style>
