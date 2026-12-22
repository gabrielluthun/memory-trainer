<script lang="ts">
	/**
	 * Sign-in screen (mock-up 11, CU16): Hanko's <hanko-auth> element inside the card, in the
	 * interface language (ADR 0030). "Continuer hors connexion" closes it until the next opening.
	 */
	import { m } from '../../paraglide/messages';
	import { getLocale } from '../../paraglide/runtime';
	import AppHeader from './app-header.svelte';

	let { ondismiss }: { ondismiss: () => void } = $props();
</script>

<svelte:head>
	<title>{m.sign_in_title()} — Mnemora</title>
</svelte:head>

<AppHeader minimal />

<main class="sign-in">
	<section class="card" aria-labelledby="sign-in-title">
		<div class="key" aria-hidden="true">
			<svg viewBox="0 0 24 24">
				<circle cx="8" cy="12" r="3.5" /><path d="M11.5 12H21v3M17 12v2.5" />
			</svg>
		</div>
		<h1 id="sign-in-title">{m.sign_in_title()}</h1>
		<p class="lead">{m.sign_in_lead()}</p>
		<hanko-auth lang={getLocale()}></hanko-auth>
		<p class="hint">{m.sign_in_devices()}</p>
	</section>

	<button class="offline" type="button" onclick={ondismiss}>{m.sign_in_offline()}</button>
	<p class="note">{m.sign_in_offline_note()}</p>
</main>

<style>
	.sign-in {
		display: flex;
		flex-direction: column;
		align-items: center;
		padding: 5rem 1rem 3rem;
		text-align: center;
	}
	.card {
		width: min(100%, 34rem);
		padding: var(--s-7) var(--s-6) var(--s-6);
		border-radius: var(--r-3);
		background: var(--surface-elevated);
		box-shadow: var(--elev-2);
	}
	.key {
		display: grid;
		place-items: center;
		width: 4.25rem;
		height: 4.25rem;
		margin: 0 auto 1.25rem;
		border-radius: var(--r-2);
		background: var(--accent-wash);
		color: var(--accent);
	}
	.key svg {
		width: 1.75rem;
		height: 1.75rem;
		fill: none;
		stroke: currentColor;
		stroke-width: 1.8;
		stroke-linecap: round;
	}
	h1 {
		margin: 0 0 var(--s-3);
		font-size: var(--fs-display-m);
	}
	.lead {
		margin: 0 0 1.5rem;
		color: var(--text-secondary);
	}
	/* Hanko's element, in the colours of the app (variables of hanko-elements). */
	hanko-auth {
		--font-family: var(--font-ui);
		--font-size: 1rem;
		--font-weight: 600;
		--color: var(--text-primary);
		--color-shade-1: var(--text-secondary);
		--color-shade-2: var(--border-subtle);
		--brand-color: var(--text-primary);
		--brand-contrast-color: var(--surface-elevated);
		--background-color: var(--surface-elevated);
		--error-color: var(--status-error);
		--link-color: var(--accent);
		--border-radius: var(--r-2);
		--item-height: 3.5rem;
		--container-padding: 0;
		--container-max-width: 100%;
		display: block;
	}
	/* The title of the card already says it. */
	hanko-auth::part(headline1) {
		display: none;
	}
	.hint {
		margin: 1rem 0 0;
		color: var(--text-muted);
		font-size: 0.95rem;
	}
	.offline {
		margin-top: 2.5rem;
		padding: 0.5rem 1rem;
		border: 0;
		background: none;
		color: var(--text-secondary);
		font: inherit;
		font-weight: 600;
		cursor: pointer;
	}
	.note {
		max-width: 30rem;
		margin: 1.5rem 0 0;
		color: var(--text-secondary);
	}
	@media (max-width: 760px) {
		.sign-in {
			padding-top: 2.5rem;
		}
		.card {
			padding: 2rem 1.25rem 1.5rem;
		}
	}
</style>
