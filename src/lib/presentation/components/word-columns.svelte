<script lang="ts">
	/**
	 * Memorization of Words (RG44, mock-up 04): a large box shows the current group in very big
	 * letters, one word per line; below it, all the words at once in columns of 15 read from top
	 * to bottom then column after column, the current group framed with the blue pen. On a phone
	 * only the large box is shown.
	 */
	import { patternSize, type DisplayPattern } from '../../domain/navigation/display-pattern';
	import { m } from '../../paraglide/messages';

	const COLUMN_SIZE = 15;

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
	// Letters of the longest word of the group: the big letters shrink until it fits on one line.
	const longest = $derived(
		Math.max(1, ...words.slice(start, end).map((word) => Array.from(word).length))
	);
	// Letters of the longest word of the whole trial: the list shrinks so that it fits in a column.
	const longestOfTrial = $derived(Math.max(1, ...words.map((word) => Array.from(word).length)));
	const columns = $derived(
		Array.from({ length: Math.ceil(words.length / COLUMN_SIZE) }, (_, index) =>
			words.slice(index * COLUMN_SIZE, (index + 1) * COLUMN_SIZE)
		)
	);
</script>

<div class="words">
	<!-- The box is as high as the largest group needs, so the page never jumps between groups. -->
	<div class="big-box" aria-hidden="true" style:--lines={groupSize} style:--longest={longest}>
		<div class="big-text">
			{#each words.slice(start, end) as word, place (place)}
				<span class="big-word">{word}</span>
			{/each}
		</div>
	</div>
	<div class="sheet" aria-hidden="true" style:--longest-of-trial={longestOfTrial}>
		<div class="word-columns">
			{#each columns as column, columnIndex (columnIndex)}
				<ol class="column" start={columnIndex * COLUMN_SIZE + 1}>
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
	<p class="visually-hidden" aria-live="polite">
		{m.trial_group_announcement({
			number: groupIndex + 1,
			digits: words.slice(start, end).join(', ')
		})}
	</p>
</div>

<style>
	.sheet {
		padding: var(--s-5) var(--s-6);
		border-radius: var(--r-3);
		background: var(--surface-elevated);
		box-shadow: var(--elev-1);
	}
	.word-columns {
		display: grid;
		grid-template-columns: repeat(4, 1fr);
		gap: 0 1.5rem;
		font-weight: 550;
		color: var(--text-primary);
	}
	.column {
		min-width: 0;
		margin: 0;
		padding: 0;
		list-style: none;
		/* The size of the text follows the width of the column (container query units). */
		container-type: inline-size;
	}
	li {
		/* Biggest size: smaller on narrow screens. Below it, the longest word of the trial (a bold
		   letter is at most about 0.68 em wide) and the room of the number and the frame (3.6 em, plus
		   the 4 px of the border) go in the column: the word is never cut nor wrapped. */
		font-size: min(
			clamp(0.95rem, 1.45vw, 1.5rem),
			calc((100cqi - 4px) / (var(--longest-of-trial) * 0.68 + 3.6))
		);
		display: flex;
		align-items: baseline;
		gap: 0.9em;
		/* The frame is drawn on the sides in every case, so the text never moves. */
		margin: 0.1rem 0;
		padding: 0.25em 0.9em 0.25em 0.5em;
		border: 2px solid transparent;
		border-radius: var(--r-1);
		line-height: 1.3;
	}
	.word {
		white-space: nowrap;
	}
	.number {
		flex: 0 0 2.2ch;
		text-align: right;
		font-family: var(--font-mono);
		font-size: 0.75em;
		font-weight: 400;
		color: var(--text-muted);
	}
	/* The current group is framed in ink, like the frame of the strip (Numbers, Cards). */
	li.current {
		border-left-color: var(--text-primary);
		border-right-color: var(--text-primary);
	}
	li.current .number {
		color: var(--text-primary);
	}
	li.first {
		border-top-color: var(--text-primary);
		border-top-left-radius: var(--r-1);
		border-top-right-radius: var(--r-1);
	}
	li.last {
		border-bottom-color: var(--text-primary);
		border-bottom-left-radius: var(--r-1);
		border-bottom-right-radius: var(--r-1);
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
	.big-box {
		/* Biggest size of the letters: about four times the list; less when a group holds many words. */
		--cap: clamp(2rem, calc(30rem / var(--lines)), 6rem);
		display: flex;
		align-items: center;
		justify-content: center;
		box-sizing: border-box;
		/* Fixed for a pattern: the words of a full group on lines of the biggest size. */
		height: calc(var(--lines) * 1.25 * var(--cap) + 3rem);
		margin-bottom: 1.5rem;
		padding: 1.5rem 2rem;
		background: var(--surface-elevated);
		border: 2px solid var(--text-primary);
		border-radius: 0;
		color: var(--text-primary);
		/* The size of the letters follows the width of the box (container query units). */
		container-type: inline-size;
	}
	.big-text {
		/* A bold letter is at most about 0.68 em wide: the longest word never goes over the box. */
		font-size: min(var(--cap), calc(100cqi / (var(--longest) * 0.68)));
		font-weight: 600;
		font-stretch: 90%;
		letter-spacing: -0.01em;
		line-height: 1.25;
		text-align: center;
	}
	.big-word {
		display: block;
		white-space: nowrap;
	}
	@media (max-width: 760px) {
		.sheet {
			display: none;
		}
		.big-box {
			--cap: clamp(1.75rem, calc(16rem / var(--lines)), 3.5rem);
			padding: 1.5rem 1rem;
			margin-bottom: 0;
		}
	}
</style>
