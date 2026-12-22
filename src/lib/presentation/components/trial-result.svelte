<script lang="ts">
	import type { DisciplineName, Focus } from '../../domain/disciplines/discipline';
	import type { Correction, ItemStatus } from '../../domain/trial/correction';
	import { focusLabel, focusToParam } from '../focus';
	import { resolve } from '$app/paths';
	import { onMount } from 'svelte';
	import { m } from '../../paraglide/messages';
	import { getLocale } from '../../paraglide/runtime';
	import { formatDuration } from '../format.ts';

	/**
	 * Result of a counted trial (US01 CA3 and CA4), all visible at once (0.2.3): the score, both
	 * times to the hundredth, how the answers split (right, wrong, missed, shifted) and, after a
	 * shift, what one + or − would have given back. The corrected copy below it is CorrectedCopy.
	 * Two short animations, as in the prototype, none when the system asks for less motion: the
	 * score counts up at the end of a trial (`countUp`), the breakdown bar fills from the left.
	 */
	let {
		score,
		itemCount,
		memorizationMs,
		recallMs,
		mode,
		discipline,
		correction,
		countUp = false,
		focus = null
	}: {
		score: number;
		itemCount: number;
		memorizationMs: number;
		recallMs: number;
		mode: string;
		/** "Rejouer" starts this discipline again. */
		discipline: DisciplineName;
		correction: Correction;
		/** At the end of a trial: the score counts up from 0; not for a trial opened from the history. */
		countUp?: boolean;
		/** A focused training: said on the result, and kept by "Rejouer". Never counted. */
		focus?: Focus | null;
	} = $props();

	const replay = $derived(
		resolve('/train/[discipline]', { discipline }) +
			(focus ? `?focus=${encodeURIComponent(focusToParam(focus))}` : '')
	);

	const parts: { status: ItemStatus; label: () => string }[] = [
		{ status: 'right', label: m.result_right },
		{ status: 'wrong', label: m.result_wrong },
		{ status: 'missed', label: m.result_missed },
		{ status: 'shifted', label: m.result_shifted }
	];
	/** Length of the count-up of the score, eased out (prototype: 520 ms). */
	const COUNT_UP_MS = 520;
	let shown = $state<number | null>(null);
	onMount(() => {
		if (!countUp || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
		let frame = 0;
		let start: number | null = null;
		const step = (now: number) => {
			start ??= now;
			const progress = Math.min(1, (now - start) / COUNT_UP_MS);
			shown = Math.round(score * (1 - (1 - progress) ** 3));
			if (progress < 1) frame = requestAnimationFrame(step);
		};
		shown = 0;
		frame = requestAnimationFrame(step);
		return () => cancelAnimationFrame(frame);
	});

	const breakdown = $derived(
		parts.map(({ status, label }) => `${label()} ${correction.counts[status]}`).join(', ')
	);
</script>

<section class="result" aria-labelledby="score-title">
	{#if focus}
		<p class="focus-note">{m.focus_note({ part: focusLabel(focus) })}</p>
	{/if}

	<div class="head">
		<div class="score-block">
			<p class="label">{m.result_score()}</p>
			<h1 id="score-title" class="score">
				<!-- The figure on screen may count up; assistive technologies read the score at once. -->
				<span class="points" aria-hidden="true">{shown ?? score}</span>
				<span class="visually-hidden">{score}</span>
				<span class="out-of">{m.result_out_of({ count: itemCount })}</span>
			</h1>
		</div>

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

		<div class="actions">
			<span class="badge">{mode === 'standard' ? m.mode_standard() : m.mode_custom()}</span>
			<!-- eslint-disable-next-line svelte/no-navigation-without-resolve -- resolved above, with the focus -->
			<a class="button button-primary" href={replay}>{m.result_replay()}</a>
			<a class="button button-secondary" href={resolve('/history')}>{m.history()}</a>
		</div>
	</div>

	<div class="breakdown">
		<div class="bar" role="img" aria-label="{m.result_breakdown()} — {breakdown}">
			{#each parts as { status }, index (status)}
				{#if correction.counts[status] > 0}
					<i
						class={status}
						style:flex-grow={correction.counts[status]}
						style:animation-delay="{index * 60}ms"
					></i>
				{/if}
			{/each}
		</div>
		<ul class="keys" aria-hidden="true">
			{#each parts as { status, label } (status)}
				<li><span class="sample {status}"></span>{label()} <b>{correction.counts[status]}</b></li>
			{/each}
		</ul>
	</div>

	{#if correction.shift}
		<p class="insight">
			<span class="arrow" aria-hidden="true">↔</span>
			<span>
				<b>{m.result_shift({ position: correction.shift.from })}</b>
				{(correction.shift.edit === 'insert' ? m.result_shift_insert : m.result_shift_remove)({
					at: correction.shift.at,
					gain: correction.shift.gain,
					potential: correction.shift.potential,
					total: itemCount
				})}
			</span>
		</p>
	{/if}
</section>

<style>
	.result {
		display: grid;
		gap: var(--s-5);
		padding: var(--s-6) 0 var(--s-5);
	}
	.focus-note {
		margin: 0;
		color: var(--text-secondary);
		font-weight: 600;
	}
	.head {
		display: flex;
		flex-wrap: wrap;
		align-items: flex-end;
		gap: var(--s-4) var(--s-7);
	}
	.label {
		margin: 0 0 var(--s-1);
		color: var(--text-muted);
		font-size: var(--fs-caption);
	}
	.score {
		display: flex;
		align-items: baseline;
		gap: var(--s-2);
		margin: 0;
		font-family: var(--font-mono);
		font-weight: 500;
		font-variant-numeric: tabular-nums;
		line-height: 0.9;
	}
	.points {
		font-size: clamp(3.4rem, 8vw, 6rem);
		letter-spacing: -0.03em;
	}
	.out-of {
		color: var(--text-muted);
		font-size: clamp(1.3rem, 3vw, 2.2rem);
	}
	.times {
		display: flex;
		gap: var(--s-6);
		margin: 0;
	}
	.times div {
		display: grid;
		gap: 2px;
	}
	.times dt {
		color: var(--text-muted);
		font-size: var(--fs-caption);
	}
	.times dd {
		margin: 0;
		font: 500 1.35rem var(--font-mono);
		font-variant-numeric: tabular-nums;
	}
	.actions {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: var(--s-2);
		margin-left: auto;
	}
	.breakdown {
		display: grid;
		gap: var(--s-2);
	}
	.bar {
		display: flex;
		gap: 2px;
		height: 12px;
		overflow: hidden;
		border-radius: 2px;
		background: var(--surface-sunken);
	}
	/* Each part grows from the left, one after the other (prototype). */
	.bar i {
		flex-basis: 0;
		transform-origin: left;
		animation: grow var(--t-reveal) var(--ease-settle) both;
	}
	@keyframes grow {
		from {
			transform: scaleX(0);
		}
	}
	@media (prefers-reduced-motion: reduce) {
		.bar i {
			animation: none;
		}
	}
	.keys {
		display: flex;
		flex-wrap: wrap;
		gap: var(--s-2) var(--s-5);
		margin: 0;
		padding: 0;
		list-style: none;
		color: var(--text-secondary);
		font-size: var(--fs-label);
	}
	.keys li {
		display: inline-flex;
		align-items: center;
		gap: var(--s-2);
	}
	.keys b {
		color: var(--text-primary);
		font-family: var(--font-mono);
		font-weight: 500;
	}
	/* A small cell in the colours of the corrected copy (prototype). */
	.sample {
		width: 0.85rem;
		height: 1.1rem;
		border-radius: 2px;
	}
	.sample.right {
		background: var(--wash-correct);
		box-shadow: inset 0 0 0 1.5px var(--status-correct);
	}
	.sample.wrong {
		background: var(--wash-error);
		box-shadow: inset 0 0 0 1.5px var(--status-error);
	}
	.sample.missed {
		background: var(--wash-omitted);
		outline: 1.5px dashed var(--status-omitted);
		outline-offset: -1.5px;
	}
	.sample.shifted {
		background:
			repeating-linear-gradient(135deg, var(--wash-shifted) 0 3px, transparent 3px 5px),
			var(--surface-raised);
		box-shadow: inset 0 0 0 1.5px var(--status-shifted);
	}
	.bar .right {
		background: var(--status-correct);
	}
	.bar .wrong {
		background: var(--status-error);
	}
	.bar .missed {
		background: var(--status-omitted);
	}
	.bar .shifted {
		background: var(--status-shifted);
	}
	.insight {
		display: grid;
		grid-template-columns: auto minmax(0, 1fr);
		gap: var(--s-1) var(--s-3);
		margin: 0;
		padding: var(--s-3) var(--s-4);
		border-left: 3px solid var(--status-shifted);
		border-radius: 0 var(--r-2) var(--r-2) 0;
		background: var(--wash-shifted);
		font-size: var(--fs-label);
	}
	.insight b,
	.arrow {
		color: var(--status-shifted);
	}
	.arrow {
		font-family: var(--font-mono);
		font-weight: 700;
	}
	@media (max-width: 760px) {
		.result {
			padding-top: var(--s-5);
		}
		.actions {
			width: 100%;
			margin-left: 0;
		}
		.actions .button {
			flex: 1;
		}
	}
</style>
