<script lang="ts">
	/**
	 * Corrected copy of Words (mock-up 07, platform variant, US11): the words in the same columns
	 * of 15 as the memorization and the recall, each with its answer (RG19), in the colours of the
	 * statuses (0.2.3): right framed in green, a word right but for an accent or a capital followed
	 * by the expected word in small ("foret ≈ forêt"); wrong answer struck out with the right word
	 * in red; blank word dashed; shifted by one word striped. Each column gets its mark at its
	 * foot, computed from the correction (RG12). Words are plain text: never read as markup.
	 */
	import type { ItemResult } from '../../domain/disciplines/discipline';
	import { isExactWord } from '../../domain/disciplines/words';
	import type { ItemStatus } from '../../domain/trial/correction';
	import { m } from '../../paraglide/messages';
	import { rowMark, rowsOf } from '../grid-rows';
	import CopyFilter from './copy-filter.svelte';

	const COLUMN_SIZE = 15;
	/**
	 * Beyond this many letters in any word of the trial, a phone shows one column instead of two,
	 * so no word is cut. One rule for the whole trial: all the columns are laid out alike.
	 */
	const LONG_WORD = 11;

	let { results, statuses }: { results: ItemResult<string, string>[]; statuses: ItemStatus[] } =
		$props();
	let errorsOnly = $state(false);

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

	function label(result: ItemResult<string, string>, status: ItemStatus): string {
		const { position } = result;
		const expected = result.expected;
		if (status === 'missed') return m.words_copy_cell_blank({ position, expected });
		const answer = (result.answer ?? '').trim();
		if (isApproximate(result)) return m.words_copy_cell_accent({ position, answer, expected });
		if (status === 'right') return m.words_copy_cell_right({ position, answer });
		if (status === 'shifted') return m.words_copy_cell_shifted({ position, answer, expected });
		return m.words_copy_cell_wrong({ position, answer, expected });
	}
</script>

<section class="sheet words-copy" class:long aria-labelledby="copy-title">
	<div class="sheet-head">
		<h2 id="copy-title">{m.copy_title()}</h2>
		<CopyFilter bind:errorsOnly />
	</div>
	<ul class="legend" aria-label={m.copy_legend()}>
		<li>
			<span class="sample right">foret <small>≈ forêt</small></span>
			{m.words_copy_legend_right()}
		</li>
		<li>
			<span class="sample wrong"><s>loup</s> <span class="correction">renard</span></span>
			{m.copy_legend_wrong()}
		</li>
		<li><span class="sample blank"></span> {m.copy_legend_blank()}</li>
		<li><span class="sample shifted">↔</span> {m.copy_legend_shifted()}</li>
		<li>
			<span class="mark">14<small>/15</small></span>
			{m.words_copy_legend_column_mark()}
		</li>
	</ul>

	<div class="columns" class:errors-only={errorsOnly}>
		{#each columns as column, columnIndex (columnIndex)}
			{@const mark = rowMark(results, column)}
			<div class="column">
				<ol start={column[0] + 1}>
					{#each column as index (index)}
						{@const result = results[index]}
						{@const status = statuses[index]}
						<li
							class="line"
							class:right={status === 'right'}
							class:blank={status === 'missed'}
							class:wrong={status === 'wrong'}
							class:shifted={status === 'shifted'}
							aria-label={label(result, status)}
						>
							<span class="number" aria-hidden="true">{result.position}</span>
							<span class="text" aria-hidden="true">
								{#if status === 'right'}
									<span class="answer">{result.answer?.trim()}</span>
									{#if isApproximate(result)}
										<span class="expected-small">≈ {result.expected}</span>
									{/if}
								{:else}
									{#if status !== 'missed' && result.answer !== null}<s class="struck">
											{result.answer.trim()}
										</s>{/if}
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
		gap: 0.5rem;
	}
	.sample {
		display: inline-flex;
		align-items: baseline;
		gap: 0.4rem;
		padding: 0.1rem 0.4rem;
		border-radius: var(--cell-radius);
		color: var(--text-primary);
		font-weight: 550;
	}
	.sample small {
		color: var(--text-muted);
		font-weight: 400;
	}
	.sample.wrong s {
		color: var(--text-secondary);
		text-decoration-color: var(--status-error);
		text-decoration-thickness: 2px;
	}
	.sample .correction {
		color: var(--status-error);
		font-weight: 600;
	}
	.sample.blank {
		width: 2.4rem;
		height: 1.8rem;
		outline: 1.5px dashed var(--status-omitted);
		outline-offset: -1.5px;
		background: var(--wash-omitted);
	}
	.sample.shifted {
		color: var(--status-shifted);
		font-family: var(--font-mono);
	}
	/* As many columns as fit, each wide enough for the longest word of the list (18 letters). */
	.columns {
		display: grid;
		grid-template-columns: repeat(auto-fit, minmax(min(100%, 16.5rem), 1fr));
		gap: var(--s-5) var(--s-6);
		font-size: 1.15rem;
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
		border-radius: var(--cell-radius);
		line-height: 1.3;
		transition: opacity var(--t-fast) var(--ease-snap);
	}
	/* The statuses (0.2.3): the frame and the wash say the status, the text says the word. */
	.right,
	.sample.right {
		outline: 1.5px solid var(--status-correct);
		outline-offset: -1.5px;
		background: var(--wash-correct);
	}
	.wrong,
	.sample.wrong {
		background: var(--wash-error);
	}
	.shifted,
	.sample.shifted {
		background:
			repeating-linear-gradient(135deg, var(--wash-shifted) 0 5px, transparent 5px 9px),
			var(--surface-raised);
		outline: 1.5px solid var(--status-shifted);
		outline-offset: -1.5px;
	}
	.errors-only .line.right {
		opacity: 0.28;
	}
	.number {
		flex: 0 0 2.2ch;
		text-align: right;
		font-family: var(--font-mono);
		font-size: 0.6em;
		color: var(--text-muted);
	}
	.text {
		display: flex;
		flex-wrap: wrap;
		align-items: baseline;
		column-gap: 0.5rem;
		min-width: 0;
	}
	.answer {
		color: var(--text-primary);
		font-weight: 550;
		white-space: nowrap;
	}
	.expected-small {
		color: var(--text-muted);
		font-size: 0.75em;
		white-space: nowrap;
	}
	.struck {
		color: var(--text-secondary);
		text-decoration-color: var(--status-error);
		text-decoration-thickness: 2px;
		/* A long answer typed by mistake may be cut; a right word never is. */
		overflow-wrap: anywhere;
	}
	.expected {
		color: var(--status-error);
		font-weight: 600;
		white-space: nowrap;
	}
	.blank .expected {
		color: var(--status-omitted);
	}
	.shifted .expected,
	.shifted .struck {
		color: var(--status-shifted);
		text-decoration-color: var(--status-shifted);
	}
	/* The dotted frame is the one of the word itself, which can never go out of it. */
	.line.blank .text {
		min-width: auto;
		padding: 0.05rem 0.6rem;
		outline: 1.5px dashed var(--status-omitted);
		outline-offset: -1.5px;
		border-radius: var(--cell-radius);
		background: var(--wash-omitted);
	}
	.mark {
		display: block;
		margin-top: 0.6rem;
		padding: 0.4rem 0.5rem 0 calc(0.5rem + 2.2ch + 0.9rem);
		border-top: 1px solid var(--border-subtle);
		color: var(--text-secondary);
		font-family: var(--font-mono);
		font-size: 1rem;
		font-weight: 600;
		white-space: nowrap;
	}
	.legend .mark {
		display: inline;
		margin: 0;
		padding: 0;
		border: 0;
		font-size: 1rem;
	}
	.mark small {
		color: var(--text-muted);
		font-size: 0.8em;
		font-weight: 400;
	}
	@media (max-width: 760px) {
		.sheet {
			padding: var(--s-4) var(--s-3);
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
			font-size: 0.9rem;
		}
	}
</style>
