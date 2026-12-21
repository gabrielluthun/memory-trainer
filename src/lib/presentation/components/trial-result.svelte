<script lang="ts">
	import type { DisciplineName, Focus } from '../../domain/disciplines/discipline';
	import { focusLabel, focusToParam } from '../focus';
	import { resolve } from '$app/paths';
	import { m } from '../../paraglide/messages';
	import { getLocale } from '../../paraglide/runtime';
	import { lookOf } from '../disciplines';
	import { formatDuration } from '../format.ts';

	/**
	 * Result of a counted trial (mock-up 07, US01 CA3 and CA4): the score circled in red pen,
	 * both times to the hundredth. The corrected copy below it is CorrectedCopy (US11).
	 */
	let {
		score,
		itemCount,
		memorizationMs,
		recallMs,
		mode,
		discipline,
		focus = null
	}: {
		score: number;
		itemCount: number;
		memorizationMs: number;
		recallMs: number;
		mode: string;
		/** "Rejouer" starts this discipline again. */
		discipline: DisciplineName;
		/** A focused training: said on the result, and kept by "Rejouer". Never counted. */
		focus?: Focus | null;
	} = $props();

	// The main action takes the colour of the discipline of the trial (--disc).
	const look = $derived(lookOf(discipline));
	const replay = $derived(
		resolve('/train/[discipline]', { discipline }) +
			(focus ? `?focus=${encodeURIComponent(focusToParam(focus))}` : '')
	);
</script>

<section class="result" aria-labelledby="score-title" style:--disc={look.color}>
	<h1 id="score-title" class="score">
		<svg class="circle" viewBox="0 0 320 130" aria-hidden="true" preserveAspectRatio="none">
			<path
				d="M40 30 C 110 -5, 300 0, 312 55 C 322 110, 150 132, 60 118 C -5 105, 0 45, 70 22"
				fill="none"
				stroke="var(--correction)"
				stroke-width="4"
				stroke-linecap="round"
			/>
		</svg>
		<span class="points">{score}</span>
		<span class="out-of">{m.result_out_of({ count: itemCount })}</span>
	</h1>

	<dl class="times">
		<div>
			<dt>{m.step_memorization()}</dt>
			<dd>{formatDuration(memorizationMs, getLocale())}</dd>
		</div>
		<div>
			<dt>{m.step_recall()}</dt>
			<dd>{formatDuration(recallMs, getLocale())}</dd>
		</div>
	</dl>

	<span class="badge">{mode === 'standard' ? m.mode_standard() : m.mode_custom()}</span>
	{#if focus}
		<p class="focus-note">{m.focus_note({ part: focusLabel(focus) })}</p>
	{/if}

	<div class="actions">
		<a class="button button-secondary" href={resolve('/history')}>{m.history()}</a>
		<!-- eslint-disable-next-line svelte/no-navigation-without-resolve -- resolved above, with the focus -->
		<a class="button button-primary" href={replay}>
			<span aria-hidden="true">▶</span>
			{m.result_replay()}
		</a>
	</div>
</section>

<style>
	.focus-note {
		flex-basis: 100%;
		margin: 0;
		color: var(--ink-muted);
		font-weight: 600;
	}
	.result {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 2.5rem;
		padding: 3rem 2.5rem;
		max-width: 80rem;
	}
	.score {
		position: relative;
		display: flex;
		align-items: baseline;
		gap: 0.6rem;
		padding: 1.1rem 2.4rem 1.4rem 2.2rem;
		color: var(--correction);
	}
	.circle {
		position: absolute;
		inset: 0;
		width: 100%;
		height: 100%;
	}
	.points {
		font-family: var(--font-hand);
		font-size: 5rem;
		line-height: 1;
	}
	.out-of {
		font-size: 2.2rem;
		font-weight: 700;
	}
	.times {
		display: flex;
		gap: 3rem;
		margin: 0;
	}
	.times dt {
		color: var(--ink-muted);
	}
	.times dd {
		margin: 0.25rem 0 0;
		font-size: 2.6rem;
		font-weight: 700;
	}
	.actions {
		display: flex;
		gap: 1rem;
		margin-left: auto;
	}
	@media (max-width: 760px) {
		.result {
			flex-direction: column;
			align-items: flex-start;
			gap: 1.5rem;
			padding: 2rem 1rem;
		}
		.actions {
			margin-left: 0;
		}
	}
</style>
