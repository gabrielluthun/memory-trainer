<script lang="ts">
	import { resolve } from '$app/paths';
	import { getApp } from '#lib/app-container.ts';
	import AppHeader from '#lib/presentation/components/app-header.svelte';
	import type { Language } from '#lib/domain/settings/settings.ts';
	import { m } from '#lib/paraglide/messages.js';
	import { getLocale } from '#lib/paraglide/runtime.js';
	import { daysBetween, formatTrialDate } from '#lib/presentation/format.ts';

	const app = getApp();
	let saved = $state(false);

	// Interface language (US19, mock-up 10): each name in its own language, for screen readers.
	const language = $derived(app.settings.current.interfaceLanguage);
	const languages: { value: Language; short: string; name: string }[] = [
		{ value: 'fr', short: 'FR', name: 'Français' },
		{ value: 'en', short: 'EN', name: 'English' }
	];

	// Account (mock-up 10, CU16): sign out, or sign in when not signed in.
	const connection = app.connection;

	// Synchronisation (mock-up 10, CU17): the last one since the app was opened, and a button.
	const lastSync = $derived.by(() => {
		const last = app.sync.lastSyncedAt;
		if (!last) return m.settings_sync_never();
		const now = new Date();
		const { day, time } = formatTrialDate(last, now, getLocale());
		return daysBetween(last, now) === 0
			? m.settings_sync_today({ time })
			: m.settings_sync_on({ day, time });
	});

	// Synchronisation between devices comes with US21.
	async function save(change: () => Promise<void>) {
		saved = false;
		await app.ready;
		await change();
		saved = true;
	}
</script>

<svelte:head>
	<title>{m.settings_title()} — Mnemora</title>
</svelte:head>

<AppHeader />

<main class="settings">
	<h1>{m.settings_title()}</h1>

	<!-- Sections stacked as the prototype: a title, a text, then the choice or the action. -->
	<section class="card" aria-labelledby="language-title">
		<h2 id="language-title">{m.settings_language()}</h2>
		<p class="hint">{m.settings_language_hint()}</p>
		<div class="languages" role="radiogroup" aria-labelledby="language-title">
			{#each languages as option (option.value)}
				<button
					type="button"
					role="radio"
					lang={option.value}
					aria-checked={language === option.value}
					class:selected={language === option.value}
					onclick={() => save(() => app.settings.setLanguage(option.value))}
				>
					{option.name}
				</button>
			{/each}
		</div>
	</section>

	<section class="card" aria-labelledby="account-title">
		<h2 id="account-title">{m.settings_account()}</h2>
		<p class="hint">
			{connection.status === 'signed-in'
				? m.settings_signed_in()
				: connection.status === 'signed-out'
					? m.settings_signed_out()
					: m.settings_connection_unknown()}
		</p>
		{#if connection.status === 'signed-out'}
			<button class="button button-primary" type="button" onclick={() => connection.ask()}>
				{m.sign_in_title()}
			</button>
		{:else}
			<a class="button button-secondary" href={resolve('/account')}>{m.my_space()}</a>
		{/if}
	</section>

	<section class="card" aria-labelledby="sync-title">
		<h2 id="sync-title">{m.settings_sync()}</h2>
		<p class="hint">{lastSync}</p>
		<button
			class="button button-secondary"
			type="button"
			disabled={connection.status !== 'signed-in' || app.sync.state === 'running'}
			onclick={() => app.sync.sync()}
		>
			{m.settings_sync_now()}
		</button>
	</section>

	<p class="status" role="status">{saved ? m.settings_saved() : ''}</p>
</main>

<style>
	.settings {
		display: grid;
		gap: var(--s-4);
		max-width: 44rem;
		margin: 0 auto;
		padding: var(--s-7) var(--s-6);
	}
	h1 {
		margin-bottom: var(--s-2);
		font-size: var(--fs-display-m);
	}
	.card {
		display: grid;
		justify-items: start;
		gap: var(--s-2);
		padding: var(--s-5);
		border-radius: var(--r-3);
		background: var(--surface-elevated);
		box-shadow: var(--elev-1);
	}
	h2 {
		margin: 0;
		font-family: var(--font-ui);
		font-size: var(--fs-body);
		font-weight: 600;
		font-stretch: 100%;
	}
	.hint {
		margin: 0;
		color: var(--text-secondary);
		font-size: var(--fs-label);
	}
	.card .button {
		min-height: 2.5rem;
		margin-top: var(--s-1);
		padding: 0 var(--s-4);
		font-size: var(--fs-label);
	}
	/* The same segmented control as the filters of the app, across the card. */
	.languages {
		display: flex;
		justify-self: stretch;
		gap: 3px;
		padding: 3px;
		border: 1px solid var(--border-subtle);
		border-radius: var(--r-2);
		background: var(--surface-sunken);
	}
	.languages button {
		min-height: 2.5rem;
		padding: 0 var(--s-3);
		border: 0;
		border-radius: 4px;
		background: transparent;
		color: var(--text-secondary);
		font: inherit;
		font-size: var(--fs-label);
		font-weight: 550;
		cursor: pointer;
	}
	.languages button:hover {
		color: var(--text-primary);
	}
	.languages button.selected {
		background: var(--surface-raised);
		color: var(--text-primary);
		box-shadow: 0 0 0 1px var(--border-strong);
	}
	.status {
		min-height: 1.5rem;
		margin: 0;
		color: var(--status-correct);
		font-size: var(--fs-label);
	}
	@media (max-width: 760px) {
		.settings {
			padding: var(--s-5) var(--s-4);
		}
		.card {
			padding: var(--s-4);
		}
	}
</style>
