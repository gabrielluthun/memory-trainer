<script lang="ts">
	import type { Snippet } from 'svelte';
	import type { AbandonChoice } from '../../application/trial-session.svelte';
	import { m } from '../../paraglide/messages';

	/**
	 * The three choices of RG23 (mock-ups 06 and 09), in a modal window with no "Annuler" and no
	 * Escape: they are the only way out (decision CU05).
	 */
	let {
		title,
		intro,
		countAsIsHint,
		badge,
		onchoose
	}: {
		title: string;
		intro: string;
		countAsIsHint: string;
		badge?: Snippet;
		onchoose: (choice: AbandonChoice) => void;
	} = $props();

	let dialog: HTMLDialogElement | undefined = $state();
	let chosen = $state(false);

	$effect(() => {
		dialog?.showModal();
	});

	// Labels and hints are read in the template, so they follow the language (ADR 0029).
	const options: {
		choice: AbandonChoice;
		label: () => string;
		hint: () => string;
		tone: string;
	}[] = [
		{
			choice: 'keep-out-of-stats',
			label: m.fate_keep_out,
			hint: m.fate_keep_out_hint,
			tone: 'neutral'
		},
		{ choice: 'count-as-is', label: m.fate_count, hint: () => countAsIsHint, tone: 'right' },
		{ choice: 'discard', label: m.fate_discard, hint: m.fate_discard_hint, tone: 'wrong' }
	];

	function choose(choice: AbandonChoice) {
		if (chosen) return;
		chosen = true;
		onchoose(choice);
	}
</script>

<dialog
	bind:this={dialog}
	aria-labelledby="fate-title"
	oncancel={(event) => event.preventDefault()}
>
	{#if badge}{@render badge()}{/if}
	<h2 id="fate-title">{title}</h2>
	<p class="intro">{intro}</p>
	<div class="options">
		{#each options as option (option.choice)}
			<button type="button" class="option" disabled={chosen} onclick={() => choose(option.choice)}>
				<span class="dot {option.tone}" aria-hidden="true"></span>
				<span class="text">
					<strong>{option.label()}</strong>
					<span class="hint">{option.hint()}</span>
				</span>
			</button>
		{/each}
	</div>
</dialog>

<style>
	dialog {
		width: min(36rem, calc(100vw - 2rem));
		padding: var(--s-6);
		border: 0;
		border-radius: var(--r-3);
		background: var(--surface-raised);
		color: var(--text-primary);
		box-shadow: var(--elev-3);
	}
	dialog::backdrop {
		background: color-mix(in srgb, var(--gr-900) 45%, transparent);
	}
	h2 {
		margin: 0;
		font-size: var(--fs-title);
	}
	.intro {
		margin: 0.9rem 0 1.25rem;
		color: var(--text-secondary);
	}
	.options {
		display: grid;
		gap: var(--s-2);
	}
	.option {
		display: flex;
		align-items: flex-start;
		gap: 1rem;
		padding: 1.1rem 1.25rem;
		border: 1px solid var(--border-subtle);
		border-radius: var(--r-2);
		background: var(--surface-elevated);
		color: var(--text-primary);
		font: inherit;
		text-align: left;
		cursor: pointer;
	}
	.option:hover:not(:disabled) {
		border-color: var(--border-strong);
		background: var(--surface-sunken);
	}
	.option:disabled {
		cursor: wait;
	}
	.dot {
		flex: 0 0 auto;
		width: 0.9rem;
		height: 0.9rem;
		margin-top: 0.35rem;
		border-radius: 50%;
		background: var(--status-omitted);
	}
	.dot.right {
		background: var(--status-correct);
	}
	.dot.wrong {
		background: var(--status-error);
	}
	.text {
		display: grid;
		gap: 0.3rem;
	}
	.text strong {
		font-weight: 600;
	}
	.hint {
		color: var(--text-secondary);
		font-size: var(--fs-label);
	}
	@media (max-width: 760px) {
		dialog {
			padding: 1.5rem 1.25rem;
		}
	}
</style>
