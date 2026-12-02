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
	 * Recall of a placement discipline (mock-up 05, Cards and Images): the cells to fill in order,
	 * the selected one in blue pen, and below the reserve of items to place. A placed item leaves
	 * an empty slot in the reserve; clicking a placed item sends it back (RG10, US02 CA2). On a
	 * phone, the reserve shows one section (a suit) at a time, with tabs.
	 */
	import type { Snippet } from 'svelte';
	import {
		isSubgroupStart,
		patternSize,
		type DisplayPattern
	} from '../../domain/navigation/display-pattern';
	import { m } from '../../paraglide/messages';
	import { rowsOf } from '../grid-rows';

	let {
		answers,
		reserve,
		selected,
		pattern,
		sections,
		label,
		item,
		onselect,
		onplace,
		onsendback,
		oninsert,
		onremove
	}: {
		answers: (Item | null)[];
		reserve: (Item | null)[];
		selected: number;
		pattern: DisplayPattern;
		sections: Section[];
		/** The readable name of an item, for assistive technologies. */
		label: (item: Item) => string;
		/** What an item looks like, in a cell and in the reserve. */
		item: Snippet<[Item]>;
		onselect: (index: number) => void;
		onplace: (item: Item) => void;
		onsendback: (index: number) => void;
		oninsert: () => void;
		onremove: () => void;
	} = $props();

	const PHONE_WIDTH = 760;

	let width = $state(1200);
	let tab = $state(0);

	const phone = $derived(width <= PHONE_WIDTH);
	// 2 rows of 26 on a computer (mock-up 05), 8 per row on a phone, cut on whole groups (RG11).
	const rowSize = $derived.by(() => {
		const group = patternSize(pattern);
		return Math.max(group, Math.floor((phone ? 8 : 26) / group) * group);
	});
	const rows = $derived(rowsOf(answers.length, rowSize));
	const shown = $derived(phone ? [sections[Math.min(tab, sections.length - 1)]] : sections);

	/** A filled cell sends its item back; an empty one is selected. */
	function clickCell(index: number) {
		if (answers[index] === null) onselect(index);
		else onsendback(index);
	}
</script>

<svelte:window bind:innerWidth={width} />

<div class="grid" style:--row={rowSize}>
	{#each rows as row, rowIndex (rowIndex)}
		<div class="row">
			{#each row as index (index)}
				{@const answer = answers[index]}
				<button
					type="button"
					class="recall-cell"
					class:selected={index === selected}
					class:filled={answer !== null}
					class:group-start={isSubgroupStart(index, pattern) && index % rowSize !== 0}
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
	{/each}
</div>

<section class="reserve" aria-labelledby="reserve-title">
	<div class="reserve-head">
		<h2 id="reserve-title">{m.reserve_title()}</h2>
		<span>{m.reserve_hint()}</span>
	</div>
	{#if phone}
		<div class="tabs" role="tablist" aria-label={m.reserve_title()}>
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
							onclick={() => onplace(slot)}
						>
							{@render item(slot)}
						</button>
					{/if}
				{/each}
			</div>
		{/each}
	</div>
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
</section>

<style>
	.grid {
		display: flex;
		flex-direction: column;
		gap: 0.5rem;
	}
	.row {
		display: flex;
		gap: 0.35rem;
	}
	.recall-cell,
	.reserve-slot {
		position: relative;
		display: flex;
		align-items: center;
		justify-content: center;
		min-width: 0;
		aspect-ratio: 3 / 4;
		border-radius: 0.5rem;
		font-size: clamp(0.8rem, 1.5vw, 1.35rem);
		font-weight: 700;
		white-space: nowrap;
	}
	.recall-cell {
		flex: 1 1 0;
		max-width: 4.2rem;
		border: 1.5px dashed var(--line);
		background: transparent;
		cursor: pointer;
	}
	.recall-cell.filled {
		border-style: solid;
		/* The face of a card stays light in both themes. */
		background: #e9edf5;
		color: #1b2338;
	}
	.recall-cell.group-start {
		margin-left: 0.7rem;
	}
	.recall-cell.selected {
		border: 3px solid var(--pen);
		background: var(--pen-wash);
		box-shadow: 0 0 0 4px color-mix(in srgb, var(--pen) 18%, transparent);
	}
	.recall-cell.selected.filled {
		background: #e9edf5;
	}
	.number {
		position: absolute;
		top: 0.2rem;
		left: 0.3rem;
		color: var(--ink-muted);
		font-size: 0.7rem;
		font-weight: 400;
	}
	.reserve {
		margin-top: 2rem;
		padding-top: 1.5rem;
		border-top: 1px solid var(--line);
	}
	.reserve-head {
		display: flex;
		justify-content: space-between;
		align-items: baseline;
		gap: 1rem;
		margin-bottom: 1rem;
		color: var(--ink-muted);
	}
	.reserve-head h2 {
		color: var(--ink);
		font-size: 1.3rem;
	}
	.tabs {
		display: grid;
		grid-template-columns: repeat(4, 1fr);
		gap: 0.25rem;
		margin-bottom: 1rem;
		padding: 0.25rem;
		border: 1px solid var(--line);
		border-radius: 0.9rem;
	}
	.tab {
		padding: 0.6rem;
		border: none;
		border-radius: 0.7rem;
		background: transparent;
		color: var(--ink);
		font-size: 1.6rem;
		cursor: pointer;
	}
	.tab.red {
		color: #c8102e;
	}
	.tab[aria-selected='true'] {
		background: var(--sheet);
		box-shadow: var(--shadow);
	}
	.sections {
		display: flex;
		flex-direction: column;
		gap: 0.5rem;
		align-items: center;
	}
	.suit {
		display: grid;
		grid-template-columns: repeat(13, minmax(0, 4.2rem));
		gap: 0.35rem;
		width: 100%;
		justify-content: center;
	}
	.reserve-slot {
		border: 1.5px solid var(--line);
		background: #e9edf5;
		color: #1b2338;
		cursor: pointer;
	}
	.reserve-slot.empty {
		border-style: dashed;
		background: transparent;
		cursor: default;
	}
	.edits {
		display: flex;
		gap: 0.75rem;
		margin-top: 1rem;
	}
	.edits .button {
		flex: 1 1 0;
	}
	@media (max-width: 760px) {
		.row {
			gap: 0.3rem;
		}
		.recall-cell {
			max-width: none;
		}
		.recall-cell.group-start {
			margin-left: 0.4rem;
		}
		.suit {
			grid-template-columns: repeat(7, minmax(0, 1fr));
		}
		.reserve-head span {
			display: none;
		}
		.long {
			display: none;
		}
	}
</style>
