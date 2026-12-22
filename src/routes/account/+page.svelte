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

	<!-- Sections stacked as the prototype: a title, a text, then the action under it. -->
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
		{/if}
	</section>

	<section class="card" aria-labelledby="sync-title">
		<h2 id="sync-title">{m.settings_sync()}</h2>
		<p class="state" role="status">{status?.label ?? ''}</p>
		<p class="hint">{lastSync}</p>
		<button
			class="button button-secondary"
			type="button"
			disabled={connection.status !== 'signed-in' || !online || app.sync.state === 'running'}
			onclick={() => app.sync.sync()}
		>
			{m.account_sync_now()}
		</button>
	</section>

	{#if connection.status === 'signed-in'}
		<button class="button sign-out" type="button" onclick={() => connection.signOut()}>
			{m.settings_sign_out()}
		</button>
	{/if}
</main>

<style>
	.account {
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
	.state {
		margin: 0;
		font-size: var(--fs-label);
		font-weight: 600;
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
	/* Signing out, set apart in the error colour (prototype). */
	.sign-out {
		justify-self: start;
		min-height: 2.75rem;
		border-color: var(--status-error);
		background: transparent;
		color: var(--status-error);
	}
	.sign-out:hover {
		background: var(--wash-error);
	}
	@media (max-width: 760px) {
		.account {
			padding: var(--s-5) var(--s-4);
		}
		.card {
			padding: var(--s-4);
		}
	}
</style>
