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
	<title>{m.settings_title()} — memory-trainer</title>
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
		max-width: 60rem;
		padding: 3rem 2.5rem;
	}
	h1 {
		font-size: 3rem;
		margin-bottom: 2rem;
	}
	.card {
		padding: 0.5rem 2rem;
		background: var(--sheet);
		border: 1px solid var(--line);
		border-radius: 1.25rem;
	}
	.card + .card {
		margin-top: 1.5rem;
	}
	.row {
		display: flex;
		justify-content: space-between;
		align-items: center;
		gap: 2rem;
		padding: 1.5rem 0;
	}
	.row + .row {
		border-top: 1px solid var(--line);
	}
	.title {
		display: block;
		font-weight: 700;
		font-size: 1.2rem;
	}
	.hint {
		margin: 0.25rem 0 0;
		color: var(--ink-muted);
	}
	.languages {
		display: grid;
		grid-template-columns: 1fr 1fr;
		min-width: 14rem;
		padding: 0.35rem;
		border: 1px solid var(--line);
		border-radius: var(--radius);
		background: var(--paper);
	}
	.languages button {
		min-height: 3.25rem;
		border: 0;
		border-radius: var(--radius-small);
		background: transparent;
		color: var(--ink-muted);
		font: inherit;
		font-weight: 700;
		font-size: 1.15rem;
		cursor: pointer;
	}
	.languages button.selected {
		background: var(--sheet);
		color: var(--ink);
		box-shadow: var(--shadow);
	}
	.status {
		min-height: 1.5rem;
		margin: 1rem 0 0;
		color: var(--right);
	}
	@media (max-width: 760px) {
		.settings {
			padding: 2rem 1rem;
		}
		h1 {
			font-size: 2.25rem;
		}
		.card {
			padding: 0.5rem 1.25rem;
		}
	}
</style>
