<script lang="ts">
	/**
	 * A playing card drawn in CSS (0.2.3): its index as printed on a deck ("K♠", the ten as 10) in
	 * the corner and its suit in large, black for spades and clubs, red for hearts and diamonds.
	 * Named in the language of the interface for assistive technologies, never by its code.
	 */
	import type { Card } from '../../domain/disciplines/cards';
	import { getLocale } from '../../paraglide/runtime';
	import { cardIndex, cardLabel } from '../cards';

	let { code }: { code: Card } = $props();

	const label = $derived(cardLabel(code, getLocale() === 'fr' ? 'fr' : 'en'));
	const index = $derived(cardIndex(code));
	const red = $derived(code[1] === 'H' || code[1] === 'D');
</script>

<span class="card" class:red role="img" aria-label={label}>
	<span class="index" aria-hidden="true">
		<span>{index.slice(0, -1)}</span><span class="suit">{index.slice(-1)}</span>
	</span>
	<span class="pip" aria-hidden="true">{index.slice(-1)}</span>
</span>

<style>
	.card {
		--w: var(--item, 5rem);
		position: relative;
		display: block;
		flex: none;
		width: var(--w);
		aspect-ratio: 5 / 7;
		border-radius: calc(var(--w) * 0.09);
		background: var(--card-face);
		box-shadow:
			0 0 0 1px var(--card-edge),
			0 1px 0 var(--card-edge);
		color: var(--ink-black);
		font-family: var(--font-ui);
		font-stretch: 85%;
		line-height: 1;
		letter-spacing: 0;
		user-select: none;
	}
	.red {
		color: var(--ink-red);
	}
	.index {
		position: absolute;
		top: 6%;
		left: 8%;
		display: grid;
		justify-items: center;
		gap: 1px;
		font-size: calc(var(--w) * 0.34);
		font-weight: 700;
		letter-spacing: -0.04em;
	}
	.suit {
		font-size: 0.8em;
		line-height: 0.9;
	}
	.pip {
		position: absolute;
		right: 8%;
		bottom: 4%;
		font-size: calc(var(--w) * 0.62);
	}
</style>
