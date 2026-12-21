<script lang="ts">
	import type { Snippet } from 'svelte';
	import { m } from '../../paraglide/messages';
	import type { DisciplineName } from '../../domain/disciplines/discipline';
	import { lookOf } from '../disciplines';

	type Step = 'paused-before-memorization' | 'memorizing' | 'paused-before-recall' | 'recalling';

	let {
		discipline,
		phase,
		mode,
		status,
		onabandon,
		compact = false
	}: {
		discipline: DisciplineName;
		phase: Step;
		mode: string;
		status: Snippet;
		/** The ✕ at the start of the bar: the only way to abandon, on every screen size. */
		onabandon?: () => void;
		/** On a phone, hides the title and the steps to leave room for the recall above the keyboard. */
		compact?: boolean;
	} = $props();

	const look = $derived(lookOf(discipline));

	const steps: { phase: Step; label: () => string }[] = [
		{ phase: 'paused-before-memorization', label: m.step_pause },
		{ phase: 'memorizing', label: m.step_memorization },
		{ phase: 'paused-before-recall', label: m.step_pause },
		{ phase: 'recalling', label: m.step_recall }
	];
	const currentIndex = $derived(steps.findIndex((step) => step.phase === phase));
</script>

<!-- The tunnel (Chronographe): a quiet bar, the clock is the only strong figure. -->
<header class="trial-header">
	{#if onabandon}
		<button class="close" type="button" aria-label={m.abandon()} onclick={onabandon}>✕</button>
	{/if}
	<div class="title" class:compact>
		<strong>{look.label}</strong>
		<span class="badge">{mode === 'standard' ? m.mode_standard() : m.mode_custom()}</span>
	</div>
	<ol class="steps" class:compact aria-label={m.trial_steps()}>
		{#each steps as step, index (index)}
			<li
				class:done={index < currentIndex}
				class:current={index === currentIndex}
				aria-current={index === currentIndex ? 'step' : undefined}
			>
				<span class="bar" aria-hidden="true"></span>
				<span class="name">{step.label()}</span>
			</li>
		{/each}
	</ol>
	<div class="status">{@render status()}</div>
</header>

<style>
	.trial-header {
		display: flex;
		align-items: center;
		gap: var(--s-4);
		min-height: 3.5rem;
		padding: var(--s-2) var(--s-6);
		border-bottom: 1px solid var(--border-subtle);
		background: var(--surface-canvas);
		color: var(--text-secondary);
		font-size: var(--fs-label);
	}
	.close {
		flex: none;
		width: 2.5rem;
		height: 2.5rem;
		border: 1px solid var(--border-subtle);
		border-radius: var(--r-2);
		background: transparent;
		color: var(--text-muted);
		font-size: 1rem;
		cursor: pointer;
	}
	.close:hover {
		border-color: var(--border-strong);
		color: var(--text-primary);
	}
	.title {
		display: flex;
		align-items: center;
		gap: var(--s-2);
	}
	.title strong {
		color: var(--text-primary);
		font-weight: 600;
	}
	.steps {
		display: flex;
		align-items: center;
		gap: 6px;
		margin: 0;
		padding: 0;
		list-style: none;
	}
	.steps li {
		display: flex;
		align-items: center;
		gap: var(--s-2);
	}
	.bar {
		width: 18px;
		height: 3px;
		border-radius: 2px;
		background: var(--border-subtle);
	}
	.done .bar {
		background: var(--text-muted);
	}
	.current .bar {
		width: 28px;
		background: var(--text-primary);
	}
	/* Only the current step is named on screen; the others are read by screen readers. */
	.name {
		position: absolute;
		width: 1px;
		height: 1px;
		overflow: hidden;
		clip-path: inset(50%);
		white-space: nowrap;
	}
	.current .name {
		position: static;
		width: auto;
		height: auto;
		overflow: visible;
		clip-path: none;
		margin-right: var(--s-2);
		color: var(--text-primary);
	}
	.status {
		display: flex;
		align-items: baseline;
		gap: var(--s-3);
		margin-left: auto;
		white-space: nowrap;
	}
	.status :global(strong) {
		color: var(--text-primary);
		font-weight: 600;
	}
	@media (max-width: 760px) {
		.trial-header {
			gap: var(--s-2) var(--s-3);
			padding: var(--s-2) var(--s-3);
		}
		.title,
		.steps.compact {
			display: none;
		}
		/* No room to name the step on a phone: it stays for screen readers. */
		.current .name {
			position: absolute;
			width: 1px;
			height: 1px;
			overflow: hidden;
			clip-path: inset(50%);
			margin: 0;
		}
	}
</style>
