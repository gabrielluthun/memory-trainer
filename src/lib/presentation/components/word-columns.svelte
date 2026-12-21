<script lang="ts">
	/**
	 * Memorization of Words (RG44, mock-up 04): all the words at once, in columns of 15 read from
	 * top to bottom then column after column. The current group is framed with the blue pen; on a
	 * phone only two columns are shown, and the view moves on when the current word reaches the
	 * next two.
	 */
	import { patternSize, type DisplayPattern } from '../../domain/navigation/display-pattern';
	import { m } from '../../paraglide/messages';

	const COLUMN_SIZE = 15;
	const COLUMNS_PER_VIEW = 2;

	let {
		words,
		pattern,
		groupIndex
	}: {
		words: readonly string[];
		pattern: DisplayPattern;
		groupIndex: number;
	} = $props();

	const groupSize = $derived(patternSize(pattern));
	const start = $derived(groupIndex * groupSize);
	const end = $derived(Math.min(start + groupSize, words.length));
	const columns = $derived(
		Array.from({ length: Math.ceil(words.length / COLUMN_SIZE) }, (_, index) =>
			words.slice(index * COLUMN_SIZE, (index + 1) * COLUMN_SIZE)
		)
	);

	// The phone view: the pair of columns (1-2, then 3-4) holding the whole current group. A group
	// across two pairs (29 to 32 with a pattern of 4) shows its first column and the next one.
	const firstWordColumn = $derived(Math.floor(start / COLUMN_SIZE));
	const lastWordColumn = $derived(Math.floor((Math.max(end, start + 1) - 1) / COLUMN_SIZE));
	const viewStart = $derived.by(() => {
		const pairStart = Math.floor(firstWordColumn / COLUMNS_PER_VIEW) * COLUMNS_PER_VIEW;
		return lastWordColumn >= pairStart + COLUMNS_PER_VIEW ? firstWordColumn : pairStart;
	});
	const firstColumn = $derived(viewStart + 1);
	const lastColumn = $derived(Math.min(viewStart + COLUMNS_PER_VIEW, columns.length));
</script>

<div class="words">
	<div class="sheet" aria-hidden="true">
		<div class="word-columns">
			{#each columns as column, columnIndex (columnIndex)}
				<ol
					class="column"
					class:in-view={columnIndex >= viewStart && columnIndex < viewStart + COLUMNS_PER_VIEW}
					start={columnIndex * COLUMN_SIZE + 1}
				>
					{#each column as word, row (row)}
						{@const index = columnIndex * COLUMN_SIZE + row}
						{@const current = index >= start && index < end}
						<li
							class:current
							class:first={current && (index === start || row === 0)}
							class:last={current && (index === end - 1 || row === column.length - 1)}
						>
							<span class="number">{index + 1}</span>
							<span class="word">{word}</span>
						</li>
					{/each}
				</ol>
			{/each}
		</div>
	</div>
	<p class="where" aria-hidden="true">
		<span>
			{firstColumn === lastColumn
				? m.words_column_shown({ column: firstColumn, count: columns.length })
				: m.words_columns_shown({ first: firstColumn, last: lastColumn, count: columns.length })}
		</span>
		<span class="dots">
			{#each Array.from({ length: columns.length }, (_, number) => number) as dot (dot)}
				<span class="dot" class:on={dot >= viewStart && dot < viewStart + COLUMNS_PER_VIEW}></span>
			{/each}
		</span>
	</p>
	<p class="visually-hidden" aria-live="polite">
		{m.trial_group_announcement({
			number: groupIndex + 1,
			digits: words.slice(start, end).join(', ')
		})}
	</p>
</div>

<style>
	.sheet {
		padding: 2.5rem 2.75rem;
		background: var(--sheet);
		border: 1px solid var(--line);
		border-radius: 1.25rem;
		box-shadow: var(--shadow);
	}
	.word-columns {
		display: grid;
		grid-template-columns: repeat(4, 1fr);
		gap: 0 1.5rem;
		font-size: 1.5rem;
		font-weight: 700;
		color: var(--ink);
	}
	.column {
		min-width: 0;
		margin: 0;
		padding: 0;
		list-style: none;
	}
	li {
		display: flex;
		align-items: baseline;
		gap: 0.9rem;
		/* The frame is drawn on the sides in every case, so the text never moves. */
		margin: 0.1rem 0;
		padding: 0.25rem 0.9rem 0.25rem 0.5rem;
		border: 2px solid transparent;
		border-radius: 0.6rem;
		line-height: 1.3;
	}
	.word {
		min-width: 0;
		overflow-wrap: anywhere;
	}
	.number {
		flex: 0 0 2.2ch;
		text-align: right;
		font-family: var(--font-digits);
		font-size: 0.8rem;
		font-weight: 400;
		color: var(--ink-faint);
	}
	li.current {
		background: var(--pen-wash);
		border-left-color: var(--pen);
		border-right-color: var(--pen);
	}
	li.current .number {
		color: var(--pen);
	}
	li.first {
		border-top-color: var(--pen);
		border-top-left-radius: 0.6rem;
		border-top-right-radius: 0.6rem;
	}
	li.last {
		border-bottom-color: var(--pen);
		border-bottom-left-radius: 0.6rem;
		border-bottom-right-radius: 0.6rem;
	}
	li.current:not(.first) {
		border-top-left-radius: 0;
		border-top-right-radius: 0;
		margin-top: 0;
	}
	li.current:not(.last) {
		border-bottom-left-radius: 0;
		border-bottom-right-radius: 0;
		margin-bottom: 0;
	}
	.where {
		display: none;
	}
	@media (max-width: 760px) {
		.sheet {
			padding: 1.25rem 0.5rem;
		}
		.word-columns {
			grid-template-columns: repeat(2, 1fr);
			gap: 0 0.5rem;
			font-size: 1.1rem;
		}
		.column:not(.in-view) {
			display: none;
		}
		li {
			gap: 0.5rem;
			padding: 0.25rem 0.3rem 0.25rem 0.3rem;
		}
		.where {
			display: flex;
			justify-content: center;
			align-items: center;
			gap: 1.25rem;
			margin: 1.5rem 0 0;
			color: var(--ink-muted);
		}
		.dots {
			display: flex;
			gap: 0.5rem;
		}
		.dot {
			width: 0.7rem;
			height: 0.7rem;
			border-radius: 50%;
			background: var(--line);
		}
		.dot.on {
			background: var(--pen);
		}
	}
</style>
