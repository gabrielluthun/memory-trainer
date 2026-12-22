<script lang="ts" module>
	/** A part of the reserve (a suit): the slots from `start` (included) to `end` (excluded). */
	export interface Section {
		name: string;
		symbol: string;
		red: boolean;
		start: number;
		end: number;
	}
</script>

<script lang="ts" generics="Item extends string | number | object">
	/**
	 * Recall of a placement discipline (mock-up 05, Cards and Images): a first block with the cells
	 * to fill in order (the selected one in blue pen) and the actions, a second block with the
	 * reserve of items to place. A placed item leaves an empty slot in the reserve; clicking a
	 * placed item sends it back (RG10, US02 CA2). On a phone, the reserve shows one section (a
	 * suit) at a time, with tabs. Every cell has the same size: 26 per row on a computer, 8 on a
	 * phone (mock-up 05), whatever the display pattern of the memorization.
	 */
	import { tick, type Snippet } from 'svelte';
	import { m } from '../../paraglide/messages';

	let {
		answers,
		reserve,
		selected,
		sections,
		label,
		reserveTitle,
		reserveHint,
		item,
		heading,
		actions,
		onselect,
		onplace,
		onsendback,
		oninsert,
		onremove
	}: {
		answers: (Item | null)[];
		reserve: (Item | null)[];
		selected: number;
		sections: Section[];
		/** The readable name of an item, for assistive technologies. */
		label: (item: Item) => string;
		/** Title and hint of the reserve (they depend on the discipline). */
		reserveTitle: string;
		reserveHint: string;
		/** What an item looks like, in a cell and in the reserve. */
		item: Snippet<[Item]>;
		/** Title of the first block. */
		heading: Snippet;
		/** Abandon and finish, at the end of the first block. */
		actions: Snippet;
		onselect: (index: number) => void;
		onplace: (item: Item) => void;
		onsendback: (index: number) => void;
		oninsert: () => void;
		onremove: () => void;
	} = $props();

	const PHONE_WIDTH = 760;

	let width = $state(1200);
	let tab = $state(0);
	let root: HTMLElement | undefined = $state();

	const phone = $derived(width <= PHONE_WIDTH);
	const columns = $derived(phone ? 8 : 26);
	const shown = $derived(phone ? [sections[Math.min(tab, sections.length - 1)]] : sections);

	/** A filled cell sends its item back; an empty one is selected. */
	function clickCell(index: number) {
		if (answers[index] === null) onselect(index);
		else onsendback(index);
	}

	/**
	 * The placed card leaves the page: the focus goes to the next card of the suit, or else to the
	 * selected cell, never back to the top of the page.
	 */
	async function place(slot: Item, event: MouseEvent) {
		const button = event.currentTarget as HTMLElement;
		const group = button.parentElement as HTMLElement;
		const position = [...group.querySelectorAll('button.reserve-slot')].indexOf(button);
		onplace(slot);
		await tick();
		const left = [...group.querySelectorAll<HTMLElement>('button.reserve-slot')];
		(
			left[Math.min(position, left.length - 1)] ?? root?.querySelector<HTMLElement>('.selected')
		)?.focus();
	}
</script>

<svelte:window bind:innerWidth={width} />

{#snippet edits()}
	<div class="edits">
		<button
			class="button button-secondary"
			type="button"
			aria-label={m.recall_insert_cell()}
			onclick={oninsert}
		>
			+ {m.recall_insert()}<span class="long"> {m.recall_insert_more()}</span>
		</button>
		<button
			class="button button-secondary"
			type="button"
			aria-label={m.recall_remove_cell()}
			onclick={onremove}
		>
			− {m.recall_remove()}<span class="long"> {m.recall_remove_more()}</span>
		</button>
	</div>
{/snippet}

<section class="panel" aria-labelledby="recall-title" bind:this={root}>
	{@render heading()}
	<div class="grid" style:--columns={columns}>
		{#each answers as answer, index (index)}
			<button
				type="button"
				class="recall-cell"
				class:selected={index === selected}
				class:filled={answer !== null}
				aria-label={answer === null
					? m.recall_position({ number: index + 1 })
					: m.recall_position_item({ number: index + 1, item: label(answer) })}
				aria-current={index === selected ? 'true' : undefined}
				onclick={() => clickCell(index)}
			>
				{#if answer !== null}
					{@render item(answer)}
				{:else}
					<span class="number" aria-hidden="true">{index + 1}</span>
				{/if}
			</button>
		{/each}
	</div>
	<div class="panel-actions">
		{#if !phone}{@render edits()}{/if}
		{@render actions()}
	</div>
</section>

<section class="panel" aria-labelledby="reserve-title">
	<div class="reserve-head">
		<h2 id="reserve-title">{reserveTitle}</h2>
		<span>{reserveHint}</span>
	</div>
	{#if phone}
		<div class="tabs" role="tablist" aria-label={reserveTitle}>
			{#each sections as section, sectionIndex (section.name)}
				<button
					type="button"
					role="tab"
					class="tab"
					class:red={section.red}
					aria-selected={sectionIndex === tab}
					aria-label={section.name}
					onclick={() => (tab = sectionIndex)}
				>
					<span aria-hidden="true">{section.symbol}</span>
				</button>
			{/each}
		</div>
	{/if}
	<div class="sections">
		{#each shown as section (section.name)}
			<div class="suit" role="group" aria-label={section.name}>
				{#each reserve.slice(section.start, section.end) as slot, offset (offset)}
					{#if slot === null}
						<span class="reserve-slot empty" aria-hidden="true"></span>
					{:else}
						<button
							type="button"
							class="reserve-slot"
							aria-label={label(slot)}
							onclick={(event) => place(slot, event)}
						>
							{@render item(slot)}
						</button>
					{/if}
				{/each}
			</div>
		{/each}
	</div>
	{#if phone}{@render edits()}{/if}
</section>

<style>
	.panel {
		padding: var(--s-5) var(--s-6);
		border-radius: var(--r-3);
		background: var(--surface-elevated);
		box-shadow: var(--elev-1);
	}
	.panel + .panel {
		margin-top: 1.5rem;
	}
	.grid {
		display: grid;
		grid-template-columns: repeat(var(--columns), minmax(0, 1fr));
		gap: 0.4rem;
	}
	.recall-cell,
	.reserve-slot {
		position: relative;
		display: flex;
		align-items: center;
		justify-content: center;
		min-width: 0;
		padding: 0;
		aspect-ratio: 3 / 4;
		border-radius: var(--r-1);
		font-size: clamp(0.8rem, 1.3vw, 1.2rem);
		font-weight: 700;
		white-space: nowrap;
	}
	.recall-cell {
		border: 1px dashed var(--border-strong);
		background: transparent;
		cursor: pointer;
	}
	/* The face of a card, as drawn in the memorization (two inks). */
	.recall-cell.filled,
	.reserve-slot {
		border: 1px solid var(--card-edge);
		background: var(--card-face);
		color: var(--ink-black);
	}
	.recall-cell.selected {
		border: 2px solid var(--accent);
		background: var(--accent-wash);
	}
	.recall-cell.selected.filled {
		background: var(--card-face);
	}
	.number {
		position: absolute;
		top: 0.2rem;
		left: 0.25rem;
		color: var(--text-muted);
		font-family: var(--font-mono);
		font-size: 0.65rem;
		font-weight: 400;
	}
	.panel-actions {
		display: flex;
		justify-content: space-between;
		align-items: center;
		gap: 1rem;
		flex-wrap: wrap;
		margin-top: var(--s-5);
		padding-top: var(--s-5);
		border-top: 1px solid var(--border-subtle);
	}
	.reserve-head {
		display: flex;
		justify-content: space-between;
		align-items: baseline;
		gap: 1rem;
		margin-bottom: var(--s-4);
		color: var(--text-secondary);
		font-size: var(--fs-label);
	}
	.reserve-head h2 {
		color: var(--text-primary);
		font-size: var(--fs-title);
	}
	.tabs {
		display: grid;
		grid-template-columns: repeat(4, 1fr);
		gap: 0.25rem;
		margin-bottom: 1rem;
		padding: 0.25rem;
		border: 1px solid var(--border-subtle);
		border-radius: var(--r-2);
		background: var(--surface-sunken);
	}
	.tab {
		padding: 0.6rem;
		border: none;
		border-radius: 4px;
		background: transparent;
		color: var(--text-primary);
		font-size: 1.6rem;
		cursor: pointer;
	}
	.tab.red {
		color: var(--ink-red);
	}
	.tab[aria-selected='true'] {
		background: var(--surface-raised);
		box-shadow: 0 0 0 1px var(--border-strong);
	}
	.sections {
		display: flex;
		flex-direction: column;
		gap: 0.5rem;
		align-items: center;
	}
	.suit {
		display: grid;
		grid-template-columns: repeat(13, minmax(0, 4.6rem));
		gap: 0.5rem;
		width: 100%;
		justify-content: center;
	}
	.reserve-slot {
		cursor: pointer;
		font-size: clamp(0.9rem, 1.6vw, 1.5rem);
	}
	.reserve-slot.empty {
		border: 1px dashed var(--border-subtle);
		background: transparent;
		cursor: default;
	}
	.edits {
		display: flex;
		gap: 0.75rem;
	}
	.edits :global(.button) {
		white-space: nowrap;
	}
	@media (max-width: 760px) {
		.panel {
			padding: 1.25rem 1rem;
		}
		.grid {
			gap: 0.3rem;
		}
		.reserve-head span {
			display: none;
		}
		.suit {
			grid-template-columns: repeat(7, minmax(0, 1fr));
			gap: 0.4rem;
		}
		.reserve-slot {
			font-size: 1.1rem;
		}
		.edits {
			margin-top: 1rem;
		}
		.edits :global(.button) {
			flex: 1 1 0;
			padding-inline: 0.5rem;
		}
		.long {
			display: none;
		}
	}
</style>
