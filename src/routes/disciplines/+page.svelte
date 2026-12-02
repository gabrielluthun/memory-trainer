<script lang="ts">
	import { getApp } from '#lib/app-container.ts';
	import AppHeader from '#lib/presentation/components/app-header.svelte';
	import DisciplineCard from '#lib/presentation/components/discipline-card.svelte';
	import { DISCIPLINES } from '#lib/presentation/disciplines.ts';
	import { m } from '#lib/paraglide/messages.js';

	const catalog = getApp().catalog;
	const playable = catalog.playable();
</script>

<svelte:head>
	<title>{m.disciplines()} — memory-trainer</title>
</svelte:head>

<AppHeader />

<main class="disciplines">
	<h1>{m.disciplines()}</h1>
	<p class="lead">{m.disciplines_lead()}</p>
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
</main>

<style>
	.disciplines {
		max-width: 80rem;
		padding: 2.5rem;
	}
	h1 {
		margin: 0 0 0.75rem;
		font-size: 3rem;
	}
	.lead {
		margin: 0 0 2.5rem;
		color: var(--ink-muted);
		font-size: 1.2rem;
	}
	.grid {
		display: grid;
		grid-template-columns: repeat(3, 1fr);
		gap: 2rem;
	}
	@media (max-width: 1000px) {
		.grid {
			grid-template-columns: repeat(2, 1fr);
		}
	}
	@media (max-width: 760px) {
		.disciplines {
			padding: 1.5rem 1rem;
		}
		h1 {
			font-size: 2rem;
		}
		.grid {
			grid-template-columns: 1fr;
			gap: 1.25rem;
		}
	}
</style>
