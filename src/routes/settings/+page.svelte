<script lang="ts">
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

	<div class="card">
		<div class="row">
			<div>
				<span id="language-title" class="title">{m.settings_language()}</span>
				<p class="hint">{m.settings_language_hint()}</p>
			</div>
			<div class="languages" role="radiogroup" aria-labelledby="language-title">
				{#each languages as option (option.value)}
					<button
						type="button"
						role="radio"
						lang={option.value}
						aria-label={option.name}
						aria-checked={language === option.value}
						class:selected={language === option.value}
						onclick={() => save(() => app.settings.setLanguage(option.value))}
					>
						{option.short}
					</button>
				{/each}
			</div>
		</div>
	</div>

	<div class="card">
		<div class="row">
			<div>
				<span class="title">{m.settings_account()}</span>
				<p class="hint">
					{connection.status === 'signed-in'
						? m.settings_signed_in()
						: connection.status === 'signed-out'
							? m.settings_signed_out()
							: m.settings_connection_unknown()}
				</p>
			</div>
			{#if connection.status === 'signed-in'}
				<button class="button button-secondary" type="button" onclick={() => connection.signOut()}>
					{m.settings_sign_out()}
				</button>
			{:else if connection.status === 'signed-out'}
				<button class="button button-secondary" type="button" onclick={() => connection.ask()}>
					{m.sign_in_title()}
				</button>
			{/if}
		</div>

		<div class="row">
			<div>
				<span class="title">{m.settings_sync()}</span>
				<p class="hint">{lastSync}</p>
			</div>
			<button
				class="button button-secondary"
				type="button"
				disabled={connection.status !== 'signed-in' || app.sync.state === 'running'}
				onclick={() => app.sync.sync()}
			>
				{m.settings_sync_now()}
			</button>
		</div>
	</div>

	<p class="status" role="status">{saved ? m.settings_saved() : ''}</p>
</main>

<style>
	.settings {
		max-width: 52rem;
		padding: var(--s-7) var(--s-6);
	}
	h1 {
		margin-bottom: var(--s-5);
		font-size: var(--fs-display-m);
	}
	.card {
		padding: var(--s-1) var(--s-5);
		border-radius: var(--r-3);
		background: var(--surface-elevated);
		box-shadow: var(--elev-1);
	}
	.card + .card {
		margin-top: var(--s-4);
	}
	.row {
		display: flex;
		justify-content: space-between;
		align-items: center;
		gap: var(--s-5);
		padding: var(--s-4) 0;
	}
	.row + .row {
		border-top: 1px solid var(--border-subtle);
	}
	.title {
		display: block;
		font-weight: 600;
	}
	.hint {
		margin: 2px 0 0;
		color: var(--text-secondary);
		font-size: var(--fs-label);
	}
	/* The same segmented control as the filters of the app. */
	.languages {
		display: grid;
		grid-template-columns: 1fr 1fr;
		gap: 3px;
		min-width: 10rem;
		padding: 3px;
		border: 1px solid var(--border-subtle);
		border-radius: var(--r-2);
		background: var(--surface-sunken);
	}
	.languages button {
		min-height: 2.5rem;
		border: 0;
		border-radius: 4px;
		background: transparent;
		color: var(--text-secondary);
		font: inherit;
		font-family: var(--font-mono);
		font-weight: 500;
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
		margin: var(--s-3) 0 0;
		color: var(--status-correct);
		font-size: var(--fs-label);
	}
	@media (max-width: 760px) {
		.settings {
			padding: var(--s-5) var(--s-4);
		}
		.card {
			padding: var(--s-1) var(--s-4);
		}
		.row {
			flex-wrap: wrap;
			gap: var(--s-3);
		}
	}
</style>
