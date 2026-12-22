<script lang="ts">
	/**
	 * Number pad of the recall of Numbers on a phone (0.2.3): the digits, the edits (+ insert,
	 * − remove, ⌫ erase) and the moves (← →), always at the same place under the thumb, instead of
	 * the system keyboard, which hides half of the grid.
	 */
	import { m } from '../../paraglide/messages';

	let {
		ontype,
		onbackspace,
		oninsert,
		onremove,
		onmove
	}: {
		ontype: (digit: number) => void;
		onbackspace: () => void;
		oninsert: () => void;
		onremove: () => void;
		onmove: (step: 1 | -1) => void;
	} = $props();

	type Key = { text: string; label?: string; operation?: boolean; press: () => void };
	const digit = (value: number): Key => ({ text: String(value), press: () => ontype(value) });
	const keys: Key[] = [
		digit(1),
		digit(2),
		digit(3),
		{ text: '+', label: m.recall_insert_cell(), operation: true, press: () => oninsert() },
		digit(4),
		digit(5),
		digit(6),
		{ text: '−', label: m.recall_remove_cell(), operation: true, press: () => onremove() },
		digit(7),
		digit(8),
		digit(9),
		{ text: '⌫', label: m.recall_erase(), operation: true, press: () => onbackspace() },
		{ text: '←', label: m.recall_previous_cell(), operation: true, press: () => onmove(-1) },
		digit(0),
		{ text: '→', label: m.recall_next_cell(), operation: true, press: () => onmove(1) }
	];
</script>

<div class="keypad" role="group" aria-label={m.recall_keypad()}>
	{#each keys as key (key.text)}
		<!-- pointerdown keeps the focus where it is: no system keyboard opens. -->
		<button
			type="button"
			class:operation={key.operation}
			aria-label={key.label}
			onpointerdown={(event) => event.preventDefault()}
			onclick={key.press}
		>
			{key.text}
		</button>
	{/each}
</div>

<style>
	.keypad {
		display: grid;
		grid-template-columns: repeat(3, minmax(0, 1fr)) minmax(0, 0.8fr);
		gap: 6px;
	}
	button {
		min-height: 3.1rem;
		border: 1px solid var(--border-subtle);
		border-radius: var(--r-2);
		background: var(--surface-raised);
		color: var(--text-primary);
		font: 500 1.25rem var(--font-mono);
		cursor: pointer;
		touch-action: manipulation;
	}
	button:active {
		background: var(--surface-sunken);
	}
	.operation {
		background: var(--surface-sunken);
		font-size: 1rem;
	}
</style>
