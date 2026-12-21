<script lang="ts">
	import { resolve } from '$app/paths';
	import { m } from '../../paraglide/messages';
	import type { DisciplineLook } from '../disciplines';
	import DisciplineBand from './discipline-band.svelte';

	/** `playable`: leads to the launch of the discipline; otherwise "Bientôt", not activable. */
	let { look, playable }: { look: DisciplineLook; playable: boolean } = $props();

	// The faces of Names are not drawn yet: two dashed cards with first names stand in (mock-up 14).
	const placeholder = $derived(
		look.name === 'names'
			? ['Chloé', 'Lucas']
			: look.name === 'international-names'
				? ['Chloé', 'Yuki']
				: null
	);
	const launch = $derived(
		playable ? resolve('/train/[discipline]', { discipline: look.name }) : null
	);
	const customLaunch = $derived(
		playable ? resolve('/train/[discipline]?mode=custom', { discipline: look.name }) : null
	);
</script>

<article class="card" class:soon={!playable} style:--color={look.color}>
	<DisciplineBand {look} />
	<!-- Decorative: the title below names the discipline. -->
	<div class="picture" aria-hidden="true">
		{#if placeholder}
			<div class="faces">
				{#each placeholder as name (name)}<span>{name}</span>{/each}
			</div>
		{:else}
			<img src={look.illustration} alt="" loading="lazy" />
		{/if}
		<span class="label">MEMORY LEAGUE</span>
		<span class="label tag">{look.tag()}</span>
	</div>
	<div class="body">
		<h2>{look.label}</h2>
		<p>{look.description()}</p>
		{#if launch}
			<a class="play" href={launch}>
				<span aria-hidden="true">▶</span>
				{m.discipline_play()}
			</a>
			<a class="custom" href={customLaunch}>{m.discipline_custom_mode()}</a>
		{:else}
			<p class="coming" aria-disabled="true">{m.home_coming_soon()}</p>
		{/if}
	</div>
</article>

<style>
	.card {
		display: flex;
		flex-direction: column;
		overflow: hidden;
		border: 1px solid var(--line);
		border-radius: 1rem;
		background: var(--sheet);
		box-shadow: var(--shadow);
	}
	.picture {
		position: relative;
		display: grid;
		place-items: center;
		height: 14rem;
		/* Ruled paper, whatever the theme: the drawings are made for it. */
		background: repeating-linear-gradient(#f6f0e2 0 1.45rem, #e4dcc8 1.45rem 1.5rem);
	}
	.picture img {
		max-width: 70%;
		max-height: 10rem;
		object-fit: contain;
	}
	.faces {
		display: flex;
		gap: 1rem;
	}
	.faces span {
		display: grid;
		align-items: end;
		justify-items: center;
		width: 4.5rem;
		height: 6.5rem;
		padding-bottom: 0.5rem;
		border: 1.5px dashed #9aa3c4;
		border-radius: 0.5rem;
		background: #e6e9f4;
		color: #6b7399;
		font-family: var(--font-hand);
		font-weight: 700;
	}
	.label {
		position: absolute;
		bottom: 0.75rem;
		left: 0.75rem;
		padding: 0.3rem 0.65rem;
		border-radius: 0.4rem;
		background: #23262f;
		color: #ffffff;
		font-size: 0.8rem;
		font-weight: 700;
		letter-spacing: 0.08em;
	}
	.label.tag {
		right: 0.75rem;
		left: auto;
	}
	.soon .label {
		background: #8a8fa0;
	}
	.body {
		display: flex;
		flex: 1;
		flex-direction: column;
		padding: 1.25rem 1.5rem 1.5rem;
	}
	h2 {
		margin: 0 0 0.5rem;
		font-size: 1.6rem;
	}
	.body p {
		margin: 0 0 1.25rem;
		color: var(--ink-muted);
	}
	.soon h2,
	.soon .body p {
		color: var(--ink-faint);
	}
	.play {
		display: flex;
		justify-content: center;
		align-items: center;
		gap: 0.6rem;
		min-height: 3.25rem;
		border-radius: var(--radius-small);
		background: var(--color);
		color: #ffffff;
		font-weight: 700;
		letter-spacing: 0.08em;
		text-decoration: none;
	}
	.custom {
		margin-top: 1rem;
		color: var(--ink-muted);
		font-weight: 700;
		text-align: center;
		text-decoration: none;
	}
	.coming {
		display: grid;
		place-items: center;
		min-height: 3.25rem;
		margin: auto 0 0 !important;
		border: 1.5px dashed var(--line);
		border-radius: var(--radius-small);
		font-weight: 700;
		letter-spacing: 0.08em;
		text-transform: uppercase;
	}
</style>
