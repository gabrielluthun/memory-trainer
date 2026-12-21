<script lang="ts">
	import { getApp } from '#lib/app-container.ts';
	import AppHeader from '#lib/presentation/components/app-header.svelte';
	import { m } from '#lib/paraglide/messages.js';
	import { getLocale } from '#lib/paraglide/runtime.js';
	import { daysBetween, formatTrialDate } from '#lib/presentation/format.ts';
	import { syncStatus } from '#lib/presentation/sync-status.ts';

	const app = getApp();
	const connection = app.connection;

	let online = $state(navigator.onLine);
	let now = $state(new Date());
	$effect(() => {
		const timer = setInterval(() => (now = new Date()), 30_000);
		return () => clearInterval(timer);
	});

	// The state as text, the same words as the header (not only a colour).
	const status = $derived(
		syncStatus({
			online,
			connection: connection.status,
			state: app.sync.state,
			lastSyncedAt: app.sync.lastSyncedAt,
			now,
			language: getLocale()
		})
	);

	const lastSync = $derived.by(() => {
		const last = app.sync.lastSyncedAt;
		if (!last) return m.settings_sync_never();
		const { day, time } = formatTrialDate(last, now, getLocale());
		return daysBetween(last, now) === 0
			? m.settings_sync_today({ time })
			: m.settings_sync_on({ day, time });
	});
</script>

<svelte:head>
	<title>{m.my_space()} — Mnemora</title>
</svelte:head>

<svelte:window ononline={() => (online = true)} onoffline={() => (online = false)} />

<AppHeader />

<main class="account">
	<h1>{m.my_space()}</h1>

	<section class="card" aria-labelledby="account-title">
		<div class="row">
			<div>
				<h2 id="account-title" class="title">{m.settings_account()}</h2>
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
				<button class="button button-primary" type="button" onclick={() => connection.ask()}>
					{m.sign_in_title()}
				</button>
			{/if}
		</div>
	</section>

	<section class="card" aria-labelledby="sync-title">
		<div class="row">
			<div>
				<h2 id="sync-title" class="title">{m.settings_sync()}</h2>
				<p class="state" role="status">{status?.label ?? ''}</p>
				<p class="hint">{lastSync}</p>
			</div>
			<button
				class="button button-secondary"
				type="button"
				disabled={connection.status !== 'signed-in' || !online || app.sync.state === 'running'}
				onclick={() => app.sync.sync()}
			>
				{m.account_sync_now()}
			</button>
		</div>
	</section>
</main>

<style>
	.account {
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
	.title {
		margin: 0;
		font-size: var(--fs-body);
		font-weight: 600;
	}
	.state {
		margin: 2px 0 0;
		font-size: var(--fs-label);
		font-weight: 600;
	}
	.hint {
		margin: 2px 0 0;
		color: var(--text-secondary);
		font-size: var(--fs-label);
	}
	@media (max-width: 760px) {
		.account {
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
