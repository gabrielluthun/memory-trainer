<script lang="ts">
	/** A playing card: the image of its face, named in the language of the interface (never its code). */
	import type { Card } from '../../domain/disciplines/cards';
	import { getLocale } from '../../paraglide/runtime';
	import { cardLabel } from '../cards';

	let { code }: { code: Card } = $props();

	const label = $derived(cardLabel(code, getLocale() === 'fr' ? 'fr' : 'en'));
</script>

<!-- A plain image: the files carry internal links (href="#…") that only work in an <img>. -->
<img class="card" src="/content/cards/{code}.svg" alt={label} draggable="false" />

<style>
	.card {
		display: block;
		flex: none;
		width: var(--item, 5rem);
		aspect-ratio: 240 / 334;
		height: auto;
		/* The face stays light in both themes. */
		background: #e9edf5;
		border-radius: 0.6rem;
		user-select: none;
	}
</style>
