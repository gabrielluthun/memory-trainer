<script lang="ts">
	import { resolve } from '$app/paths';
	import { page } from '$app/state';
	import { getApp } from '../../app-container';
	import { m } from '../../paraglide/messages';
	import { getLocale } from '../../paraglide/runtime';
	import { syncStatus } from '../sync-status';

	/** Minimal: the brand only, as on the sign-in screen. */
	let { minimal = false }: { minimal?: boolean } = $props();

	// Synchronisation status (mock-up 10, CU17); "Non connecté" opens the sign-in screen (CU16).
	const app = getApp();
	let online = $state(navigator.onLine);
	let now = $state(new Date());
	$effect(() => {
		// "il y a 2 min" moves on while the screen stays open.
		const timer = setInterval(() => (now = new Date()), 30_000);
		return () => clearInterval(timer);
	});
	const status = $derived(
		syncStatus({
			online,
			connection: app.connection.status,
			state: app.sync.state,
			lastSyncedAt: app.sync.lastSyncedAt,
			now,
			language: getLocale()
		})
	);
	// Labels are messages, read in the template so they follow the language (ADR 0029).
	const disciplinesHref = resolve('/disciplines');
	const accountHref = resolve('/account');
	const links = [
		{ href: resolve('/'), label: m.home, icon: 'home' },
		{ href: disciplinesHref, label: m.disciplines, icon: 'grid' },
		{ href: resolve('/history'), label: m.history, icon: 'list' },
		{ href: resolve('/settings'), label: m.settings_title, icon: 'gear' }
	] as const;

	const home = resolve('/');

	/** The trial detail opened from the history keeps the "Historique" tab active. */
	function isActive(href: string): boolean {
		const path = page.url.pathname;
		return href === home ? path === home : path === href || path.startsWith(`${href}/`);
	}
</script>

<svelte:window ononline={() => (online = true)} onoffline={() => (online = false)} />

<header class="app-header">
	<!-- The wordmark alone (prototype): the squares of the logo stay for the icon of the app. -->
	<a class="brand" href={home}>Mnemora</a>
	{#if !minimal}
		<!-- On a computer, links in the top bar; on a phone, a tab bar at the bottom (mock-up 14). -->
		<nav aria-label={m.main_navigation()}>
			{#each links as link (link.href)}
				<a
					href={link.href}
					class:active={isActive(link.href)}
					aria-current={isActive(link.href) ? 'page' : undefined}
				>
					{@render icon(link.icon)}
					<span>{link.label()}</span>
				</a>
			{/each}
		</nav>
		{#if status?.signIn}
			<button class="status waiting" type="button" onclick={() => app.connection.ask()}>
				<span class="dot" aria-hidden="true"></span>
				<span class="text">{status.label}</span>
			</button>
		{:else if status}
			<span class="status {status.tone}" role="status">
				<span class="dot" aria-hidden="true"></span>
				<span class="text">{status.label}</span>
			</span>
		{/if}
		<a
			class="account"
			class:alone={!status}
			href={accountHref}
			aria-current={isActive(accountHref) ? 'page' : undefined}
		>
			<svg class="person" viewBox="0 0 24 24" aria-hidden="true">
				<circle cx="12" cy="9" r="3.4" />
				<path d="M5.5 19.5c1-3.4 3.4-5 6.5-5s5.5 1.6 6.5 5" />
			</svg>
			<span class="text">{m.my_space()}</span>
		</a>
	{/if}
</header>

{#snippet icon(name: 'home' | 'grid' | 'list' | 'gear')}
	<svg class="icon" viewBox="0 0 24 24" aria-hidden="true">
		{#if name === 'home'}
			<path d="M4 11 12 4l8 7v9h-5v-6H9v6H4z" />
		{:else if name === 'grid'}
			<rect x="4" y="4" width="6" height="6" rx="1.5" />
			<rect x="14" y="4" width="6" height="6" rx="1.5" />
			<rect x="4" y="14" width="6" height="6" rx="1.5" />
			<rect x="14" y="14" width="6" height="6" rx="1.5" />
		{:else if name === 'list'}
			<path d="M4 6h16M4 12h16M4 18h10" />
		{:else}
			<circle cx="12" cy="12" r="3.2" />
			<path
				d="M12 2.5v3M12 18.5v3M2.5 12h3M18.5 12h3M5.3 5.3l2.1 2.1M16.6 16.6l2.1 2.1M5.3 18.7l2.1-2.1M16.6 7.4l2.1-2.1"
			/>
		{/if}
	</svg>
{/snippet}

<style>
	/* Chronographe: the header sits on the canvas, a hairline under it; nothing coloured but the
	   signals (sync dot) and the focus ring. */
	.app-header {
		display: flex;
		align-items: center;
		gap: 2rem;
		min-height: 60px;
		padding: 0 2.5rem;
		background: var(--surface-canvas);
		border-bottom: 1px solid var(--border-subtle);
		color: var(--text-primary);
	}
	.brand {
		display: flex;
		align-items: center;
		gap: 0.6rem;
		font-weight: 650;
		font-stretch: 78%;
		font-size: 1.35rem;
		letter-spacing: -0.015em;
		text-decoration: none;
		white-space: nowrap;
	}
	nav {
		display: flex;
		gap: 0.25rem;
	}
	nav a {
		color: var(--text-secondary);
	}
	.status {
		display: flex;
		align-items: center;
		gap: 0.5rem;
		margin-left: auto;
		min-height: 1.9rem;
		padding: 0 0.75rem;
		border: 1px solid var(--border-subtle);
		border-radius: var(--r-pill);
		font: inherit;
		font-size: var(--fs-caption);
		font-weight: 550;
		background: var(--surface-elevated);
		color: var(--text-secondary);
		white-space: nowrap;
	}
	button.status {
		cursor: pointer;
	}
	button.status:hover {
		border-color: var(--border-strong);
	}
	/* The shape of the dot says the state too: full when synced, a ring when waiting. */
	.dot {
		width: 0.55rem;
		height: 0.55rem;
		border-radius: 50%;
		background: var(--text-muted);
	}
	.status.right .dot {
		background: var(--status-correct);
	}
	.status.waiting .dot {
		background: none;
		box-shadow: inset 0 0 0 2px var(--status-omitted);
	}
	.account {
		display: flex;
		align-items: center;
		gap: 0.5rem;
		min-height: 2.5rem;
		padding: 0 0.75rem;
		border-radius: var(--r-2);
		color: var(--text-secondary);
		font-weight: 600;
		text-decoration: none;
		white-space: nowrap;
	}
	.account:hover,
	.account[aria-current='page'] {
		color: var(--text-primary);
		background: var(--surface-sunken);
	}
	.account.alone {
		margin-left: auto;
	}
	.person {
		width: 1.4rem;
		height: 1.4rem;
		fill: none;
		stroke: currentColor;
		stroke-width: 1.7;
		stroke-linecap: round;
	}
	nav a {
		display: flex;
		align-items: center;
		gap: 0.5rem;
		padding: 0.5rem 0.85rem;
		border-radius: var(--r-2);
		font-weight: 550;
		text-decoration: none;
	}
	nav a:hover {
		color: var(--text-primary);
	}
	nav a.active {
		background: var(--surface-sunken);
		color: var(--text-primary);
	}
	.icon {
		width: 1.25rem;
		height: 1.25rem;
		fill: none;
		stroke: currentColor;
		stroke-width: 1.7;
		stroke-linecap: round;
		stroke-linejoin: round;
	}
	/* Text alone in the top bar (prototype); the icons are for the tab bar of the phone. */
	@media (min-width: 761px) {
		nav .icon {
			display: none;
		}
	}
	/* Wide screen: "Mon espace" is written, its icon is not needed (prototype). */
	@media (min-width: 1001px) {
		.person {
			display: none;
		}
	}
	/* Between the phone and the wide screen (iPad in portrait): a tighter header, and the texts of the
	   status and the account kept for screen readers only, so the header fits without scrolling. */
	@media (min-width: 761px) and (max-width: 1000px) {
		.app-header {
			gap: 0.75rem;
			padding: 0 1rem;
		}
		nav a {
			gap: 0.35rem;
			padding: 0.5rem 0.55rem;
		}
		.account .text,
		.status .text {
			position: absolute;
			width: 1px;
			height: 1px;
			overflow: hidden;
			clip-path: inset(50%);
			white-space: nowrap;
		}
		.status {
			padding: 0 0.5rem;
		}
	}
	@media (max-width: 760px) {
		.app-header {
			gap: 1rem;
			padding: 0 1rem;
		}
		.account .text,
		.status .text {
			position: absolute;
			width: 1px;
			height: 1px;
			overflow: hidden;
			clip-path: inset(50%);
			white-space: nowrap;
		}
		.status {
			padding: 0 0.6rem;
		}
		.account {
			padding: 0 0.5rem;
		}
		/* Tab bar at the bottom, within thumb reach; the active tab is marked by a rule on top. */
		nav {
			position: fixed;
			inset: auto 0 0 0;
			z-index: 10;
			display: grid;
			grid-template-columns: repeat(4, 1fr);
			gap: 0;
			padding: 0 0 env(safe-area-inset-bottom);
			background: var(--surface-elevated);
			border-top: 1px solid var(--border-subtle);
		}
		nav a {
			flex-direction: column;
			gap: 0.2rem;
			min-height: 3.5rem;
			justify-content: center;
			padding: 0.35rem 0;
			border-top: 2px solid transparent;
			border-radius: 0;
			font-size: 0.8rem;
		}
		nav a.active {
			background: none;
			border-top-color: var(--text-primary);
			font-weight: 650;
		}
		.icon {
			width: 1.5rem;
			height: 1.5rem;
		}
		/* Room for the tab bar under the last content of the page. */
		:global(body) {
			padding-bottom: calc(4.5rem + env(safe-area-inset-bottom));
		}
	}
</style>
