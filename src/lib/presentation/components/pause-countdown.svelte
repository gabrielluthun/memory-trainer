<script lang="ts">
	import { m } from '../../paraglide/messages';
	import type { DisciplineName } from '../../domain/disciplines/discipline';
	import { viewOf } from '../discipline-views';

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
	// The bar fills as the pause runs out (prototype).
	const elapsed = $derived(durationMs > 0 ? 1 - remainingMs / durationMs : 1);
</script>

<section class="pause" aria-labelledby="pause-title">
	<h1 id="pause-title">
		{next === 'memorization' ? m.pause_memorization_starts_in() : m.pause_recall_starts_in()}
	</h1>

	<div class="count" role="timer" aria-live="polite" aria-label={m.pause_seconds({ seconds })}>
		<strong>{seconds}</strong>
		<span class="bar" aria-hidden="true">
			<i style:width="{Math.min(100, elapsed * 100)}%"></i>
		</span>
	</div>

	<p class="hint">
		{#if next === 'recall'}
			{m.pause_recall_hint()}
		{:else}
			{viewOf(discipline).hiddenDuringPause()}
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
		align-content: center;
		gap: var(--s-4);
		min-height: 60vh;
		padding: var(--s-7) var(--s-4);
		text-align: center;
	}
	h1 {
		margin: 0;
		color: var(--text-secondary);
		font-family: var(--font-ui);
		font-size: var(--fs-body);
		font-weight: 400;
		font-stretch: 100%;
	}
	.count {
		display: grid;
		justify-items: center;
		gap: var(--s-3);
	}
	strong {
		font-family: var(--font-ui);
		font-size: clamp(5rem, 14vw, 8rem);
		font-weight: 500;
		font-variant-numeric: tabular-nums;
		line-height: 1;
	}
	.bar {
		display: block;
		width: min(20rem, 70vw);
		height: 3px;
		overflow: hidden;
		border-radius: 2px;
		background: var(--border-subtle);
	}
	.bar i {
		display: block;
		height: 100%;
		background: var(--text-primary);
	}
	.hint {
		margin: 0;
		color: var(--text-muted);
		font-size: var(--fs-label);
	}
	@media (max-width: 760px) {
		.skip {
			width: 100%;
		}
	}
</style>
