<script lang="ts">
	import { getApp } from '#lib/app-container.ts';
	import AppHeader from '#lib/presentation/components/app-header.svelte';
	import DisciplineCard from '#lib/presentation/components/discipline-card.svelte';
	import { DISCIPLINES } from '#lib/presentation/disciplines.ts';
	import { m } from '#lib/paraglide/messages.js';

	const catalog = getApp().catalog;
	const playable = catalog.playable();

	/** The IAM events, announced only: a glyph and their official name. */
	const IAM = [
		['0–9', 'Numbers'],
		['01', 'Binary Digits'],
		['A♠', 'Speed Cards'],
		['A♠', 'Cards'],
		['Aa', 'Words'],
		['▢', 'Images'],
		['Ab', 'Names and Faces'],
		['31', 'Dates'],
		['♪', 'Spoken Numbers']
	] as const;

	type Filter = 'all' | 'memory-league' | 'iam';
	const FILTERS: readonly { value: Filter; label: () => string }[] = [
		{ value: 'all', label: m.disciplines_filter_all },
		{ value: 'memory-league', label: () => 'Memory League' },
		{ value: 'iam', label: () => 'IAM' }
	];
	let filter = $state<Filter>('all');
</script>

<svelte:head>
	<title>{m.disciplines()} — Mnemora</title>
</svelte:head>

<AppHeader />

<main class="disciplines">
	<div class="head">
		<div>
			<h1>{m.disciplines()}</h1>
			<p class="lead">{m.disciplines_lead()}</p>
		</div>
		<div class="filter" role="group" aria-label={m.disciplines_filter()}>
			{#each FILTERS as option (option.value)}
				<button
					type="button"
					aria-pressed={filter === option.value}
					onclick={() => (filter = option.value)}
				>
					{option.label()}
				</button>
			{/each}
		</div>
	</div>

	{#if filter !== 'iam'}
		<section aria-labelledby="memory-league">
			<h2 id="memory-league">
				Memory League <small>{m.disciplines_memory_league_note()}</small>
			</h2>
			<div class="grid">
				{#each DISCIPLINES as look (look.name)}
					<DisciplineCard
						{look}
						playable={look.name !== 'names' &&
							look.name !== 'international-names' &&
							playable.includes(look.name)}
					/>
				{/each}
			</div>
		</section>
	{/if}

	{#if filter !== 'memory-league'}
		<section aria-labelledby="iam">
			<h2 id="iam">IAM <small>{m.disciplines_iam_note()}</small></h2>
			<ul class="grid iam">
				{#each IAM as [glyph, name] (name)}
					<li>
						<span class="glyph" aria-hidden="true">{glyph}</span>
						<span class="iam-name">{name}</span>
						<span class="coming">{m.home_coming_soon()}</span>
					</li>
				{/each}
			</ul>
		</section>
	{/if}
</main>

<style>
	.disciplines {
		display: grid;
		gap: var(--s-6);
		max-width: 80rem;
		padding: var(--s-7) var(--s-6);
	}
	.head {
		display: flex;
		flex-wrap: wrap;
		justify-content: space-between;
		align-items: flex-end;
		gap: var(--s-3) var(--s-6);
	}
	h1 {
		margin: 0 0 var(--s-2);
		font-size: var(--fs-display-m);
	}
	.lead {
		max-width: 40rem;
		margin: 0;
		color: var(--text-secondary);
	}
	.filter {
		display: inline-flex;
		gap: 3px;
		padding: 3px;
		border: 1px solid var(--border-subtle);
		border-radius: var(--r-2);
		background: var(--surface-sunken);
	}
	.filter button {
		min-height: 2.4rem;
		padding: 0 var(--s-3);
		border: 0;
		border-radius: 4px;
		background: transparent;
		color: var(--text-secondary);
		font: inherit;
		font-size: var(--fs-label);
		font-weight: 550;
		cursor: pointer;
		transition:
			background-color var(--t-fast) var(--ease-snap),
			color var(--t-fast) var(--ease-snap);
	}
	.filter button:hover {
		color: var(--text-primary);
	}
	.filter button[aria-pressed='true'] {
		background: var(--surface-raised);
		color: var(--text-primary);
		box-shadow: 0 0 0 1px var(--border-strong);
	}
	section {
		display: grid;
		gap: var(--s-3);
	}
	h2 {
		display: flex;
		flex-wrap: wrap;
		align-items: baseline;
		gap: var(--s-1) var(--s-3);
		margin: 0;
		font-size: var(--fs-title);
	}
	h2 small {
		color: var(--text-muted);
		font-size: var(--fs-caption);
		font-weight: 500;
	}
	.grid {
		display: grid;
		grid-template-columns: repeat(auto-fill, minmax(min(100%, 280px), 1fr));
		gap: var(--s-3);
	}
	.iam {
		grid-template-columns: repeat(auto-fill, minmax(min(100%, 190px), 1fr));
		margin: 0;
		padding: 0;
		list-style: none;
	}
	.iam li {
		display: grid;
		grid-template-columns: auto minmax(0, 1fr);
		align-items: center;
		gap: 0 var(--s-3);
		padding: var(--s-3);
		border-radius: var(--r-3);
		box-shadow: inset 0 0 0 1px var(--border-subtle);
	}
	.glyph {
		display: grid;
		grid-row: span 2;
		place-items: center;
		width: 2.25rem;
		height: 2.25rem;
		border-radius: var(--r-2);
		background: var(--surface-sunken);
		color: var(--text-muted);
		font: 600 0.8rem var(--font-mono);
	}
	.iam-name {
		color: var(--text-secondary);
		font-size: var(--fs-label);
		font-weight: 600;
	}
	.coming {
		color: var(--text-muted);
		font-size: var(--fs-caption);
	}
	@media (max-width: 760px) {
		.disciplines {
			gap: var(--s-5);
			padding: var(--s-5) var(--s-4);
		}
	}
</style>
