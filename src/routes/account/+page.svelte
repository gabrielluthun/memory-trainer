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
	<title>{m.my_space()} — memory-trainer</title>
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
				<button class="button" type="button" onclick={() => connection.ask()}>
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
				class="button"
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
	.title {
		margin: 0;
		font-size: 1.2rem;
	}
	.state {
		margin: 0.25rem 0 0;
		font-weight: 700;
	}
	.hint {
		margin: 0.25rem 0 0;
		color: var(--ink-muted);
	}
	@media (max-width: 760px) {
		.account {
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
