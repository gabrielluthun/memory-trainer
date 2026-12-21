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
		compact = false
	}: {
		discipline: DisciplineName;
		phase: Step;
		mode: string;
		status: Snippet;
		/** On a phone, hides the title and the steps to leave room for the recall above the keyboard. */
		compact?: boolean;
	} = $props();

	// The edge takes the colour of the discipline of the trial.
	const look = $derived(lookOf(discipline));

	const steps: { phase: Step; label: () => string }[] = [
		{ phase: 'paused-before-memorization', label: m.step_pause },
		{ phase: 'memorizing', label: m.step_memorization },
		{ phase: 'paused-before-recall', label: m.step_pause },
		{ phase: 'recalling', label: m.step_recall }
	];
	const currentIndex = $derived(steps.findIndex((step) => step.phase === phase));
</script>

<header class="trial-header" style:--edge={look.edge}>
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
				<span class="pill">
					{#if index < currentIndex}<span aria-hidden="true">✓</span>{/if}
					{step.label()}
				</span>
			</li>
		{/each}
	</ol>
	<div class="status">{@render status()}</div>
</header>

<style>
	.trial-header {
		display: flex;
		align-items: center;
		gap: 2rem;
		padding: 0.9rem 2.5rem;
		/* Black in both themes; the edge below is the colour of the discipline (mock-up 04). */
		background: var(--head);
		border-bottom: 5px solid var(--edge);
		color: #ffffff;
	}
	.badge {
		border-color: #3a3f58;
		background: #1c2033;
		color: #e4e7f3;
	}
	.title {
		display: flex;
		align-items: center;
		gap: 0.75rem;
		font-size: 1.4rem;
	}
	.steps {
		display: flex;
		align-items: center;
		gap: 0.4rem;
		margin: 0 0 0 1.5rem;
		padding: 0;
		list-style: none;
		color: #8f94ab;
		font-weight: 700;
	}
	.steps li {
		display: flex;
		align-items: center;
	}
	/* The dash sits between the steps, outside the highlighted pill. */
	.steps li + li::before {
		content: '—';
		margin-right: 0.4rem;
		color: #3a3f58;
	}
	.pill {
		padding: 0.35rem 0.9rem;
		border-radius: 999px;
	}
	.steps li.done {
		color: #c9cde0;
	}
	.steps li.current .pill {
		background: var(--edge);
		color: #ffffff;
	}
	.status {
		margin-left: auto;
		display: flex;
		align-items: baseline;
		gap: 1rem;
		color: #c9cde0;
	}
	.status :global(.button-quiet) {
		color: #c9cde0;
	}
	@media (max-width: 900px) {
		.trial-header {
			flex-wrap: wrap;
			gap: 0.5rem 1rem;
			padding: 0.75rem 1rem;
		}
		.steps {
			order: 3;
			width: 100%;
			margin: 0;
			font-size: 0.9rem;
		}
		.pill {
			padding: 0.25rem 0.5rem;
		}
		.steps.compact,
		.title.compact {
			display: none;
		}
	}
</style>
