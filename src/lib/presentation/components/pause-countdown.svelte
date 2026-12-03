<script lang="ts">
	import { m } from '../../paraglide/messages';
	import type { DisciplineName } from '../../domain/disciplines/discipline';

	/**
	 * Preparation pause (mock-up 03, US23): only the countdown is shown, the digits or cards stay hidden.
	 * "Commencer maintenant" (or Enter) cuts the pause short.
	 */
	let {
		discipline,
		next,
		remainingMs,
		durationMs,
		onskip
	}: {
		discipline: DisciplineName;
		next: 'memorization' | 'recall';
		remainingMs: number;
		durationMs: number;
		onskip: () => void;
	} = $props();

	const seconds = $derived(Math.ceil(remainingMs / 1_000));
	const progress = $derived(durationMs > 0 ? remainingMs / durationMs : 0);
	const circumference = 2 * Math.PI * 90;
</script>

<section class="pause" aria-labelledby="pause-title">
	<h1 id="pause-title">
		{next === 'memorization' ? m.pause_memorization_starts_in() : m.pause_recall_starts_in()}
	</h1>

	<div class="ring" role="timer" aria-live="polite" aria-label={m.pause_seconds({ seconds })}>
		<svg viewBox="0 0 200 200" aria-hidden="true">
			<circle class="ring-background" cx="100" cy="100" r="90" />
			<circle
				class="left"
				cx="100"
				cy="100"
				r="90"
				stroke-dasharray={circumference}
				stroke-dashoffset={circumference * (1 - progress)}
			/>
		</svg>
		<strong>{seconds}</strong>
	</div>

	<p class="hint">
		{#if next === 'recall'}
			{m.pause_recall_hint()}
		{:else if discipline === 'cards'}
			{m.pause_cards_hidden()}
		{:else}
			{m.pause_digits_hidden()}
		{/if}
	</p>

	<button class="button button-secondary skip" type="button" onclick={onskip}>
		{m.pause_start_now()}
	</button>
</section>

<style>
	.pause {
		display: grid;
		justify-items: center;
		gap: 2rem;
		padding: 4rem 1rem;
	}
	h1 {
		color: var(--ink-muted);
		font-size: 2rem;
		font-weight: 500;
		text-align: center;
	}
	.ring {
		position: relative;
		display: grid;
		place-items: center;
		width: min(20rem, 70vw);
		aspect-ratio: 1;
	}
	svg {
		position: absolute;
		inset: 0;
		transform: rotate(-90deg);
	}
	circle {
		fill: none;
		stroke-width: 10;
	}
	.ring-background {
		stroke: var(--line);
	}
	.left {
		stroke: var(--pen);
		stroke-linecap: round;
		transition: stroke-dashoffset 120ms linear;
	}
	strong {
		font-size: clamp(5rem, 18vw, 9rem);
		line-height: 1;
	}
	.hint {
		margin: 0;
		color: var(--ink-muted);
		text-align: center;
	}
	.skip {
		min-width: 22rem;
		min-height: 4.25rem;
		font-size: 1.3rem;
	}
	@media (max-width: 760px) {
		.skip {
			width: 100%;
			min-width: 0;
		}
	}
</style>
