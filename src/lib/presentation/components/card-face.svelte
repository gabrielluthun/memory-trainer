<script lang="ts">
	/**
	 * The index of a card as printed on a deck: its value over its suit ("10" over ♥), red for hearts
	 * and diamonds. Never its code ("T" is written 10). The surrounding cell draws the card itself.
	 */
	import type { Card } from '../../domain/disciplines/cards';
	import { cardIndex } from '../cards';

	let { code, plain = false }: { code: Card; plain?: boolean } = $props();

	const index = $derived(cardIndex(code));
</script>

<span class="face" class:red={!plain && (code[1] === 'H' || code[1] === 'D')}>
	<span>{index.slice(0, -1)}</span><span>{index.slice(-1)}</span>
</span>

<style>
	.face {
		display: flex;
		flex-direction: column;
		align-items: center;
		line-height: 1.05;
	}
	.red {
		color: var(--ink-red);
	}
</style>
