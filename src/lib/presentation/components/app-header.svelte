<script lang="ts">
	import { resolve } from '$app/paths';
	import { page } from '$app/state';
	import { getApp } from '../../app-container';
	import { m } from '../../paraglide/messages';
	import { getLocale } from '../../paraglide/runtime';
	import { syncStatus } from '../sync-status';
	import { DISCIPLINES } from '../disciplines';
	import Logo from './logo.svelte';

	/**
	 * Minimal: the brand only, as on the sign-in screen (mock-up 11). `band` is the colour of the
	 * edge under the header: the platform purple outside a trial, the discipline's during one.
	 */
	let { minimal = false, band }: { minimal?: boolean; band?: string } = $props();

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
	// The menu of the disciplines (computer): only the playable ones lead to a launch.
	let menuOpen = $state(false);
	const menu = DISCIPLINES.slice(0, 4);
	const launchHref = (name: string) =>
		app.catalog.playable().some((playable) => playable === name)
			? resolve('/train/[discipline]', { discipline: name })
			: null;

	/** The trial detail opened from the history keeps the "Historique" tab active. */
	function isActive(href: string): boolean {
		const path = page.url.pathname;
		return href === home ? path === home : path === href || path.startsWith(`${href}/`);
	}

	let toggle = $state<HTMLButtonElement>();

	/** Escape closes the menu and gives the focus back to its button, so it is not lost on the body. */
	function closeOnEscape(event: KeyboardEvent) {
		if (event.key !== 'Escape' || !menuOpen) return;
		menuOpen = false;
		toggle?.focus();
	}

	// Leaving a page closes the menu.
	$effect(() => {
		void page.url.pathname;
		menuOpen = false;
	});
</script>

<svelte:window
	ononline={() => (online = true)}
	onoffline={() => (online = false)}
	onkeydown={closeOnEscape}
/>

<header class="app-header" style:--band={band}>
	<a class="brand" href={home}>
		<Logo />
		<span>memory-trainer</span>
	</a>
	{#if !minimal}
		<!-- On a computer, links in the top bar; on a phone, a tab bar at the bottom (mock-up 14). -->
		<nav aria-label={m.main_navigation()}>
			{#each links as link (link.href)}
				{#if link.icon === 'grid'}
					<!-- The link goes to the page; the arrow opens the menu of the disciplines (computer). -->
					<div
						class="entry"
						role="presentation"
						onfocusout={(event) => {
							if (!event.currentTarget.contains(event.relatedTarget as Node | null))
								menuOpen = false;
						}}
					>
						<a
							href={link.href}
							class:active={isActive(link.href)}
							aria-current={isActive(link.href) ? 'page' : undefined}
						>
							{@render icon(link.icon)}
							<span>{link.label()}</span>
						</a>
						<button
							bind:this={toggle}
							class="more"
							type="button"
							aria-expanded={menuOpen}
							aria-controls="disciplines-menu"
							aria-label={m.disciplines_menu()}
							onclick={() => (menuOpen = !menuOpen)}
						>
							<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m6 9 6 6 6-6" /></svg>
						</button>
						{#if menuOpen}
							<ul id="disciplines-menu" class="menu">
								{#each menu as look (look.name)}
									{@const href = launchHref(look.name)}
									<li>
										{#if href}
											<a {href}><i style:background={look.color}></i>{look.label}</a>
										{:else}
											<span class="soon" aria-disabled="true">
												<i style:background={look.color}></i>{look.label}
												<small>{m.home_coming_soon()}</small>
											</span>
										{/if}
									</li>
								{/each}
							</ul>
						{/if}
					</div>
				{:else}
					<a
						href={link.href}
						class:active={isActive(link.href)}
						aria-current={isActive(link.href) ? 'page' : undefined}
					>
						{@render icon(link.icon)}
						<span>{link.label()}</span>
					</a>
				{/if}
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
	.app-header {
		display: flex;
		align-items: center;
		gap: 2rem;
		padding: 0.9rem 2.5rem;
		/* Black in both themes; the edge below is purple, the colour of the discipline in a trial. */
		background: var(--head);
		border-bottom: 5px solid var(--band);
		color: #ffffff;
	}
	.brand {
		display: flex;
		align-items: center;
		gap: 0.65rem;
		font-weight: 700;
		font-size: 1.3rem;
		text-decoration: none;
		white-space: nowrap;
	}
	nav {
		display: flex;
		gap: 0.25rem;
	}
	nav a,
	.more {
		color: #c9cde0;
	}
	.entry {
		position: relative;
		display: flex;
		align-items: center;
	}
	.more {
		display: grid;
		place-items: center;
		width: 1.8rem;
		height: 2rem;
		margin-left: -0.6rem;
		border: 0;
		border-radius: var(--radius-small);
		background: none;
		cursor: pointer;
	}
	.more svg {
		width: 1rem;
		height: 1rem;
		fill: none;
		stroke: currentColor;
		stroke-width: 2;
		stroke-linecap: round;
		stroke-linejoin: round;
	}
	.menu {
		position: absolute;
		top: calc(100% + 0.4rem);
		left: 0;
		z-index: 20;
		min-width: 14rem;
		margin: 0;
		padding: 0.4rem;
		list-style: none;
		background: var(--head);
		border: 1px solid #2a2f45;
		border-radius: var(--radius-small);
		box-shadow: var(--shadow);
	}
	.menu a,
	.menu .soon {
		display: flex;
		align-items: center;
		gap: 0.6rem;
		padding: 0.55rem 0.8rem;
		border-radius: 0.35rem;
		color: #ffffff;
		font-weight: 500;
		text-decoration: none;
	}
	.menu a:hover {
		background: #1c2033;
	}
	.menu .soon {
		color: #9aa0b8;
	}
	.menu small {
		margin-left: auto;
		font-size: 0.8rem;
	}
	.menu i {
		width: 0.7rem;
		height: 0.7rem;
		border-radius: 50%;
	}
	.status {
		display: flex;
		align-items: center;
		gap: 0.5rem;
		margin-left: auto;
		padding: 0.45rem 1rem;
		border: 0;
		border-radius: 999px;
		font: inherit;
		font-weight: 500;
		background: transparent;
		white-space: nowrap;
	}
	button.status {
		cursor: pointer;
	}
	.status {
		color: #c9cde0;
	}
	.status.waiting .dot {
		background: #f0b85e;
	}
	.status.right .dot {
		background: #62d49c;
	}
	.dot {
		width: 0.55rem;
		height: 0.55rem;
		border-radius: 50%;
		background: #9aa0b8;
	}
	.account {
		display: flex;
		align-items: center;
		gap: 0.5rem;
		padding: 0.5rem 0.5rem;
		font-weight: 700;
		text-decoration: none;
		white-space: nowrap;
	}
	.account.alone {
		margin-left: auto;
	}
	.person {
		width: 1.5rem;
		height: 1.5rem;
		fill: none;
		stroke: currentColor;
		stroke-width: 1.7;
		stroke-linecap: round;
	}
	nav a {
		display: flex;
		align-items: center;
		gap: 0.5rem;
		padding: 0.5rem 1rem;
		border-radius: var(--radius-small);
		font-weight: 500;
		text-decoration: none;
	}
	nav a.active {
		background: #1c2033;
		color: #ffffff;
	}
	.icon {
		width: 1.3rem;
		height: 1.3rem;
		fill: none;
		stroke: currentColor;
		stroke-width: 1.7;
		stroke-linecap: round;
		stroke-linejoin: round;
	}
	/* Between the phone and the wide screen (iPad in portrait): a tighter header, and the texts of the
	   status and the account kept for screen readers only, so the header fits without scrolling. */
	@media (min-width: 761px) and (max-width: 1000px) {
		.app-header {
			gap: 0.75rem;
			padding: 0.9rem 1rem;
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
			padding: 0.45rem 0.5rem;
		}
	}
	@media (max-width: 760px) {
		.app-header {
			gap: 1rem;
			padding: 0.75rem 1rem;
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
			padding: 0.45rem 0;
		}
		.account {
			padding: 0;
		}
		.more {
			display: none;
		}
		.entry {
			display: contents;
		}
		/* Black tab bar at the bottom, within thumb reach; the active tab has a purple mark. */
		nav {
			position: fixed;
			inset: auto 0 0 0;
			z-index: 10;
			display: grid;
			grid-template-columns: repeat(4, 1fr);
			gap: 0;
			padding: 0.5rem 0 calc(0.5rem + env(safe-area-inset-bottom));
			background: var(--head);
			border-top: 1px solid #2a2f45;
		}
		nav a {
			flex-direction: column;
			gap: 0.2rem;
			padding: 0.35rem 0;
			border-top: 3px solid transparent;
			border-radius: 0;
			font-size: 0.85rem;
		}
		nav a.active {
			background: none;
			border-top-color: var(--tab);
			font-weight: 700;
		}
		.icon {
			width: 1.6rem;
			height: 1.6rem;
		}
		/* Room for the tab bar under the last content of the page. */
		:global(body) {
			padding-bottom: calc(5rem + env(safe-area-inset-bottom));
		}
	}
</style>
