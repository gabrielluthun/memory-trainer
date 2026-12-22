<script lang="ts">
	/**
	 * Recall grid (mock-up 05): one cell per digit, rows cut on whole groups, the selected cell
	 * framed in the action colour. Digits come from the keyboard or, on touch screens, from the
	 * system numeric keyboard through a hidden field (wireframes); on a phone, from the number pad
	 * instead (`keypad`), and the field then opens no keyboard. The field also carries Backspace,
	 * + and − once a cell has been clicked (RG10, US08).
	 */
	import { isSubgroupStart, type DisplayPattern } from '../../domain/navigation/display-pattern';
	import { m } from '../../paraglide/messages';
	import { rowSizeFor, rowsOf } from '../grid-rows';

	let {
		answers,
		selected,
		pattern,
		onselect,
		ontype,
		onbackspace,
		oninsert,
		onremove,
		keypad = false
	}: {
		answers: (number | null)[];
		selected: number;
		pattern: DisplayPattern;
		onselect: (index: number) => void;
		ontype: (digit: number) => void;
		onbackspace: () => void;
		oninsert: () => void;
		onremove: () => void;
		/** The number pad is on screen (phone): the hidden field must not open the system keyboard. */
		keypad?: boolean;
	} = $props();

	/**
	 * The hidden field always holds this invisible character: a touch keyboard sends nothing for
	 * its delete key on an empty field, so its disappearance is how Backspace is seen.
	 */
	const SENTINEL = '\u200b';

	let width = $state(1200);
	let field: HTMLInputElement | undefined = $state();

	const rowSize = $derived(rowSizeFor(width, pattern));
	const rows = $derived(rowsOf(answers.length, rowSize));

	function choose(index: number) {
		onselect(index);
		field?.focus();
	}

	function reset(input: HTMLInputElement) {
		input.value = SENTINEL;
		input.setSelectionRange(SENTINEL.length, SENTINEL.length);
	}

	function oninput(event: Event) {
		const input = event.currentTarget as HTMLInputElement;
		if (!input.value.includes(SENTINEL)) onbackspace();
		for (const char of input.value) {
			if (char >= '0' && char <= '9') ontype(Number(char));
			else if (char === '+') oninsert();
			else if (char === '-' || char === '−') onremove();
		}
		reset(input);
	}
</script>

<svelte:window bind:innerWidth={width} />

<div class="grid" style:--row={rowSize}>
	{#each rows as row, rowIndex (rowIndex)}
		<div class="row">
			<!-- Number of the first cell of the row (prototype). -->
			<span class="no" aria-hidden="true">{row[0] + 1}</span>
			{#each row as index (index)}
				<button
					type="button"
					class="cell"
					class:selected={index === selected}
					class:group-start={isSubgroupStart(index, pattern) && index % rowSize !== 0}
					aria-label={m.recall_cell({
						number: index + 1,
						value: answers[index] ?? m.recall_cell_empty()
					})}
					aria-pressed={index === selected}
					onclick={() => choose(index)}
				>
					{answers[index] ?? ''}
					{#if index === selected && answers[index] === null}<span class="caret" aria-hidden="true"
						></span>{/if}
				</button>
			{/each}
		</div>
	{/each}
</div>

<input
	bind:this={field}
	class="visually-hidden"
	type="text"
	inputmode={keypad ? 'none' : 'numeric'}
	autocomplete="off"
	aria-label={m.recall_type_digit()}
	data-recall-field
	value={SENTINEL}
	onfocus={(event) => reset(event.currentTarget)}
	{oninput}
/>

<style>
	.grid {
		display: flex;
		flex-direction: column;
		gap: var(--s-2);
	}
	.row {
		display: flex;
		align-items: center;
		gap: 0.4rem;
	}
	.no {
		flex: 0 0 2.6em;
		color: var(--text-muted);
		font: 0.7rem var(--font-mono);
	}
	.cell {
		position: relative;
		flex: 1 1 0;
		min-width: 0;
		max-width: 2.75rem;
		aspect-ratio: 3 / 4;
		border: 0;
		border-radius: var(--cell-radius);
		background: var(--surface-raised);
		box-shadow: inset 0 0 0 1px color-mix(in srgb, var(--border-strong) 45%, var(--border-subtle));
		color: var(--text-primary);
		font-family: var(--font-mono);
		font-size: clamp(1.1rem, 1.8vw, 1.5rem);
		font-weight: 500;
		font-variant-numeric: tabular-nums;
		cursor: pointer;
	}
	.cell.group-start {
		margin-left: 0.9rem;
	}
	.cell.selected {
		background: var(--accent-wash);
		box-shadow: inset 0 0 0 2px var(--accent);
	}
	/* The caret: a short line under the empty selected cell, blinking. */
	.caret {
		position: absolute;
		left: 50%;
		bottom: 22%;
		width: 0.55em;
		height: 2px;
		margin-left: -0.275em;
		background: var(--accent);
		animation: blink 1.1s steps(1) infinite;
	}
	@keyframes blink {
		50% {
			opacity: 0;
		}
	}
	@media (prefers-reduced-motion: reduce) {
		.caret {
			animation: none;
		}
	}
	@media (max-width: 760px) {
		.no {
			display: none;
		}
		.cell {
			max-width: 4.2rem;
			font-size: clamp(1.3rem, 5vw, 2rem);
		}
		.row {
			gap: 0.3rem;
		}
		.cell.group-start {
			margin-left: 0.5rem;
		}
	}
</style>
