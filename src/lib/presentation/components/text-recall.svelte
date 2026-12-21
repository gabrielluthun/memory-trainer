<script lang="ts">
	/**
	 * Recall of Words (RG10, mock-up 05): one text field per word, in columns of 15 like the
	 * memorization. The focus follows the selected word: Enter and ↓ go to the next one, ↑ to
	 * the previous one. On a phone, one column at a time is shown, with ‹ and › to change column;
	 * the view follows the selection. Words are plain text: they are never read as markup.
	 * The keys + and − are shortcuts here too, as in Numbers and Cards (RG10): they insert and
	 * remove a word and do not write; the trial page handles them, not this component.
	 */
	import { MAX_WRITTEN_WORD } from '../../domain/disciplines/words';
	import { m } from '../../paraglide/messages';

	const COLUMN_SIZE = 15;

	let {
		answers,
		selected,
		onselect,
		onwrite,
		onnext,
		onprevious
	}: {
		answers: (string | null)[];
		selected: number;
		onselect: (index: number) => void;
		onwrite: (text: string) => void;
		onnext: () => void;
		onprevious: () => void;
	} = $props();

	const columns = $derived(
		Array.from({ length: Math.ceil(answers.length / COLUMN_SIZE) }, (_, index) =>
			Array.from(
				{ length: Math.min(COLUMN_SIZE, answers.length - index * COLUMN_SIZE) },
				(_, row) => index * COLUMN_SIZE + row
			)
		)
	);
	const columnCount = $derived(columns.length);
	const currentColumn = $derived(Math.min(columnCount - 1, Math.floor(selected / COLUMN_SIZE)));
	let fields: Record<number, HTMLInputElement | undefined> = {};

	// The focus follows the selection (typing, Enter, arrows, +, −, ‹ and ›).
	$effect(() => {
		const field = fields[selected];
		if (field && document.activeElement !== field) field.focus();
	});

	function onkeydown(event: KeyboardEvent) {
		const keys: Record<string, () => void> = {
			Enter: onnext,
			ArrowDown: onnext,
			ArrowUp: onprevious
		};
		const action = keys[event.key];
		if (!action || event.isComposing) return;
		event.preventDefault();
		action();
	}

	function toColumn(column: number) {
		if (column < 0 || column >= columnCount) return;
		onselect(column * COLUMN_SIZE);
	}

	function field(node: HTMLInputElement, index: number) {
		fields[index] = node;
		return {
			destroy() {
				if (fields[index] === node) delete fields[index];
			}
		};
	}
</script>

<div class="text-recall">
	<div class="column-nav">
		<button
			type="button"
			class="button button-secondary"
			aria-label={m.recall_previous_column()}
			disabled={currentColumn === 0}
			onpointerdown={(event) => event.preventDefault()}
			onclick={() => toColumn(currentColumn - 1)}
		>
			‹
		</button>
		<strong>{m.recall_column({ number: currentColumn + 1, count: columnCount })}</strong>
		<button
			type="button"
			class="button button-secondary"
			aria-label={m.recall_next_column()}
			disabled={currentColumn === columnCount - 1}
			onpointerdown={(event) => event.preventDefault()}
			onclick={() => toColumn(currentColumn + 1)}
		>
			›
		</button>
	</div>
	<div class="columns">
		{#each columns as column, columnIndex (columnIndex)}
			<div class="column" class:current={columnIndex === currentColumn}>
				{#each column as index (index)}
					<label class="line" class:selected={index === selected}>
						<span class="number">{index + 1}</span>
						<input
							use:field={index}
							type="text"
							maxlength={MAX_WRITTEN_WORD}
							aria-label={m.recall_word({ number: index + 1 })}
							spellcheck="false"
							autocapitalize="off"
							autocomplete="off"
							autocorrect="off"
							enterkeyhint="next"
							data-text-cell
							value={answers[index] ?? ''}
							onfocus={() => {
								if (index !== selected) onselect(index);
							}}
							oninput={(event) => onwrite(event.currentTarget.value)}
							{onkeydown}
						/>
					</label>
				{/each}
			</div>
		{/each}
	</div>
</div>

<style>
	.columns {
		display: grid;
		grid-template-columns: repeat(4, 1fr);
		gap: 0 2.5rem;
	}
	.column {
		min-width: 0;
		display: flex;
		flex-direction: column;
		gap: 0.6rem;
	}
	.line {
		display: flex;
		align-items: center;
		gap: 0.9rem;
	}
	.number {
		flex: 0 0 2.2ch;
		text-align: right;
		font-family: var(--font-digits);
		font-size: 0.8rem;
		color: var(--ink-faint);
	}
	input {
		flex: 1 1 0;
		min-width: 0;
		box-sizing: border-box;
		height: 3rem;
		padding: 0 1rem;
		border: 1.5px solid var(--line);
		border-radius: 0.6rem;
		background: var(--sheet);
		color: var(--pen);
		font: inherit;
		font-size: 1.25rem;
		font-weight: 600;
	}
	input:focus {
		outline: none;
		border: 3px solid var(--pen);
		padding: 0 calc(1rem - 1.5px);
		background: var(--pen-wash);
		box-shadow: 0 0 0 4px color-mix(in srgb, var(--pen) 18%, transparent);
	}
	.line.selected .number {
		color: var(--pen);
	}
	.column-nav {
		display: none;
	}
	@media (max-width: 1100px) {
		.columns {
			gap: 0 1.25rem;
		}
	}
	@media (max-width: 760px) {
		/* The list scrolls in its own frame: the page gives this block the visible height. */
		.text-recall {
			display: flex;
			flex-direction: column;
			flex: 1 1 0;
			min-height: 0;
		}
		.columns {
			overflow-y: auto;
			flex: 1 1 0;
			min-height: 0;
			overscroll-behavior: contain;
			padding: 0.25rem;
		}
		.column-nav .button {
			min-height: 2.5rem;
			padding: 0 1rem;
		}
		.column-nav {
			flex: none;
			display: flex;
			align-items: center;
			justify-content: space-between;
			margin-bottom: 0.5rem;
		}
		.columns {
			display: block;
		}
		.column:not(.current) {
			display: none;
		}
		input {
			height: 2.75rem;
			/* 16 px at least: a smaller text makes iOS zoom the page when a field is focused. */
			font-size: 1.1rem;
		}
	}
</style>
