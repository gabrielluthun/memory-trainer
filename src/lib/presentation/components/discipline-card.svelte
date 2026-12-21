<script lang="ts">
	import { resolve } from '$app/paths';
	import { m } from '../../paraglide/messages';
	import type { DisciplineLook } from '../disciplines';

	/** `playable`: leads to the launch of the discipline; otherwise "Bientôt", not activable. */
	let { look, playable }: { look: DisciplineLook; playable: boolean } = $props();

	const launch = $derived(
		playable ? resolve('/train/[discipline]', { discipline: look.name }) : null
	);
	const customLaunch = $derived(
		playable ? resolve('/train/[discipline]?mode=custom', { discipline: look.name }) : null
	);
</script>

<article class="event" class:soon={!playable}>
	<!-- Decorative: the title below names the discipline. The drawings stay as drawn, on white paper. -->
	<div class="picture" class:empty={!look.illustration} aria-hidden="true">
		{#if look.illustration}
			<img src={look.illustration} alt="" loading="lazy" />
		{:else}
			{look.glyph}
		{/if}
	</div>
	<span class="glyph" aria-hidden="true">{look.glyph}</span>
	<div class="text">
		<h3>{look.label}</h3>
		<p>{look.description()}</p>
	</div>
	<div class="actions">
		{#if launch}
			<a class="button button-primary" href={launch}>{m.discipline_play()}</a>
			<a class="button button-secondary" href={customLaunch}>{m.discipline_custom_mode()}</a>
		{:else}
			<p class="coming">{m.home_coming_soon()}</p>
		{/if}
	</div>
</article>

<style>
	.event {
		display: grid;
		grid-template-columns: auto minmax(0, 1fr);
		align-content: start;
		gap: var(--s-3) var(--s-4);
		padding: var(--s-4);
		border-radius: var(--r-3);
		background: var(--surface-elevated);
		box-shadow: var(--elev-1);
	}
	.picture {
		grid-column: 1 / -1;
		overflow: hidden;
		aspect-ratio: 16 / 9;
		margin: calc(var(--s-4) * -1) calc(var(--s-4) * -1) 0;
		border-bottom: 1px solid var(--border-subtle);
		border-radius: var(--r-3) var(--r-3) 0 0;
		/* White paper, whatever the theme: the ink drawings are made for it. */
		background: #ffffff;
	}
	.picture img {
		display: block;
		width: 100%;
		height: 100%;
		object-fit: cover;
		object-position: 50% 52%;
		transform: scale(1.2);
	}
	.picture.empty {
		display: grid;
		place-items: center;
		background: var(--surface-sunken);
		color: var(--text-muted);
		font: 600 2rem var(--font-mono);
	}
	.glyph {
		display: grid;
		place-items: center;
		width: 3rem;
		height: 3rem;
		border-radius: var(--r-2);
		background: var(--text-primary);
		color: var(--surface-canvas);
		font: 600 1rem var(--font-mono);
	}
	h3 {
		margin: 0;
		font-size: 1.15rem;
	}
	.text p {
		margin: var(--s-1) 0 0;
		color: var(--text-secondary);
		font-size: var(--fs-label);
	}
	.actions {
		display: flex;
		flex-wrap: wrap;
		grid-column: 1 / -1;
		gap: var(--s-2);
	}
	/* Small buttons: two of them share a card of 280 px. */
	.actions .button {
		flex: 1 1 auto;
		min-height: 2.75rem;
		padding: 0 var(--s-3);
		font-size: var(--fs-label);
	}
	.coming {
		margin: 0;
		color: var(--text-muted);
		font-size: var(--fs-caption);
	}
	.soon {
		background: transparent;
		box-shadow: inset 0 0 0 1px var(--border-subtle);
	}
	.soon .picture {
		opacity: 0.55;
	}
	.soon .glyph {
		background: var(--surface-sunken);
		color: var(--text-muted);
	}
	.soon h3 {
		color: var(--text-secondary);
	}
</style>
