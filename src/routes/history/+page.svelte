<script lang="ts">
	import { resolve } from '$app/paths';
	import { getApp } from '#lib/app-container.ts';
	import type { HistoryFilter } from '#lib/application/history-query.ts';
	import type { TrialSummary } from '#lib/application/ports.ts';
	import AppHeader from '#lib/presentation/components/app-header.svelte';
	import { lookOf } from '#lib/presentation/disciplines.ts';
	import { formatDuration, formatTrialDate } from '#lib/presentation/format.ts';
	import { isSingular } from '#lib/presentation/plural.ts';
	import { m } from '#lib/paraglide/messages.js';
	import { getLocale } from '#lib/paraglide/runtime.js';

	/**
	 * History (mock-up 08, US12, CU07): every trial, most recent first, read on the device.
	 * One list of links: a table on a computer, cards on a phone. Nothing here can change or
	 * delete a trial (RG18).
	 */
	const app = getApp();

	// All the disciplines by default: a trial of any discipline is listed without touching the filter.
	let discipline = $state<HistoryFilter['discipline']>('all');
	let mode = $state<HistoryFilter['mode']>('all');
	let trials = $state<TrialSummary[] | null>(null);
	let hasAny = $state(false);
	const now = new Date();

	// Both lists arrive together: an empty device and empty filters say different things (CU07 1a).
	// And again after each synchronisation: trials of the other devices may have arrived (US21).
	$effect(() => {
		void app.sync.lastSyncedAt;
		const filter: HistoryFilter = { discipline, mode };
		void Promise.all([
			app.history.list(filter),
			app.history.list({ discipline: 'all', mode: 'all' })
		]).then(([listed, all]) => {
			hasAny = all.length > 0;
			trials = listed;
		});
	});

	const disciplines: { value: HistoryFilter['discipline']; label: () => string }[] = [
		{ value: 'all', label: m.history_all_disciplines },
		{ value: 'numbers', label: () => 'Numbers' },
		{ value: 'cards', label: () => 'Cards' },
		{ value: 'words', label: () => 'Words' }
	];
	const modes: { value: HistoryFilter['mode']; label: () => string }[] = [
		{ value: 'all', label: m.history_all_modes },
		{ value: 'standard', label: m.mode_standard },
		{ value: 'custom', label: m.mode_custom }
	];

	// Excluded trials: labels of mock-up 08; their score and time show as "—" (RG23, RG24).
	const statusLabels: Record<string, () => string> = {
		completed: m.status_completed,
		abandoned: m.status_abandoned,
		external_error: m.status_external_error
	};
</script>

<svelte:head>
	<title>{m.history()} — Mnemora</title>
</svelte:head>

<AppHeader />

<main class="history">
	<div class="head">
		<h1>{m.history()}</h1>
		{#if trials !== null}
			<span class="count">
				{isSingular(trials.length, getLocale())
					? m.history_count_one({ count: trials.length })
					: m.history_count({ count: trials.length })}
			</span>
		{/if}
	</div>
	<!-- Filters as pills (prototype): one row for the disciplines, one for the modes. -->
	<div class="filters">
		<div class="pills" role="group" aria-label={m.history_discipline()}>
			{#each disciplines as option (option.value)}
				<button
					type="button"
					aria-pressed={discipline === option.value}
					onclick={() => (discipline = option.value)}
				>
					{option.label()}
				</button>
			{/each}
		</div>
		<div class="pills" role="group" aria-label={m.history_mode()}>
			{#each modes as option (option.value)}
				<button
					type="button"
					aria-pressed={mode === option.value}
					onclick={() => (mode = option.value)}
				>
					{option.label()}
				</button>
			{/each}
		</div>
	</div>

	{#if trials !== null}
		{#if !hasAny}
			<div class="empty">
				<p>{m.history_empty()}</p>
				<a
					class="button button-primary"
					href={resolve('/train/[discipline]', {
						discipline: discipline === 'all' ? 'numbers' : discipline
					})}
				>
					{m.launch_trial()}
				</a>
			</div>
		{:else if trials.length === 0}
			<p class="empty">{m.history_no_match()}</p>
		{:else}
			<section class="table">
				<div class="columns" aria-hidden="true">
					<span>{m.history_date()}</span><span>{m.history_discipline()}</span><span class="mode">
						{m.history_mode()}
					</span><span class="num">{m.history_score()}</span><span class="num memorization">
						{m.step_memorization()}
					</span><span class="status">{m.history_status()}</span>
				</div>
				<ol class="trials" aria-label={m.history_trials()}>
					{#each trials as trial (trial.id)}
						{@const date = formatTrialDate(trial.startedAt, now, getLocale())}
						<li class:out={trial.score === null || trial.rejected}>
							<a class="trial" href={resolve('/history/[id]', { id: trial.id })}>
								<span class="date">{date.day}, {date.time}</span>
								<span class="discipline">{lookOf(trial.discipline).label}</span>
								<span class="mode">
									{trial.mode === 'custom'
										? m.history_custom({ count: trial.itemCount })
										: m.mode_standard()}
								</span>
								<span class="num score">
									{trial.score === null ? '—' : `${trial.score} / ${trial.itemCount}`}
								</span>
								<span class="num memorization">
									{trial.score === null || trial.memorizationMs === null
										? '—'
										: formatDuration(trial.memorizationMs, getLocale())}
								</span>
								<!-- Refused by the database (ES07): never sent, shown instead of its status (SEQ05). -->
								{#if trial.rejected}
									<span class="status rejected">◆ {m.status_rejected()}</span>
								{:else}
									<span class="status">{statusLabels[trial.status]?.() ?? trial.status}</span>
								{/if}
							</a>
						</li>
					{/each}
				</ol>
			</section>
		{/if}
	{/if}
</main>

<style>
	.history {
		max-width: 75rem;
		margin: 0 auto;
		padding: var(--s-7) var(--s-6);
	}
	.head {
		display: flex;
		justify-content: space-between;
		align-items: baseline;
		gap: var(--s-4);
	}
	h1 {
		margin: 0;
		font-size: var(--fs-display-m);
	}
	.count {
		color: var(--text-muted);
		font-size: var(--fs-label);
	}
	.filters {
		display: grid;
		gap: var(--s-3);
		margin: var(--s-4) 0 var(--s-5);
	}
	.pills {
		display: flex;
		flex-wrap: wrap;
		gap: var(--s-2);
	}
	.pills button {
		min-height: 2.25rem;
		padding: 0 var(--s-3);
		border: 1px solid var(--border-subtle);
		border-radius: var(--r-pill);
		background: var(--surface-raised);
		color: var(--text-secondary);
		font: inherit;
		font-size: var(--fs-label);
		font-weight: 550;
		cursor: pointer;
	}
	.pills button:hover {
		color: var(--text-primary);
	}
	.pills button[aria-pressed='true'] {
		border-color: var(--text-primary);
		background: var(--text-primary);
		color: var(--surface-canvas);
	}
	.empty {
		display: flex;
		flex-direction: column;
		align-items: flex-start;
		gap: var(--s-4);
		color: var(--text-secondary);
	}
	/* A plain table (prototype): rules between the rows, figures in monospace on the right. */
	.columns,
	.trial {
		display: grid;
		grid-template-columns: 1.4fr 1fr 1.3fr 0.9fr 1fr 1.2fr;
		align-items: baseline;
		gap: var(--s-4);
		padding: var(--s-2) var(--s-2);
	}
	.columns {
		border-bottom: 1px solid var(--text-primary);
		color: var(--text-secondary);
		font-size: var(--fs-label);
	}
	.trials {
		margin: 0;
		padding: 0;
		list-style: none;
	}
	.trials li {
		border-bottom: 1px solid var(--border-subtle);
	}
	.trial {
		color: var(--text-primary);
		font-size: var(--fs-label);
		text-decoration: none;
	}
	.trial:hover {
		background: var(--surface-sunken);
	}
	/* Trials kept out of the statistics, or refused, are set apart. */
	li.out .trial {
		color: var(--text-muted);
	}
	.num {
		justify-self: end;
		font-family: var(--font-mono);
		font-variant-numeric: tabular-nums;
	}
	.rejected {
		color: var(--status-error);
	}
	@media (max-width: 760px) {
		.history {
			padding: var(--s-5) var(--s-4);
		}
		.columns,
		.trial {
			grid-template-columns: 1.3fr 1fr auto;
			gap: var(--s-2);
		}
		.mode,
		.memorization,
		.status {
			display: none;
		}
		/* A refusal stays said on a phone (ES07), on its own line. */
		.status.rejected {
			display: block;
			grid-column: 1 / -1;
		}
	}
</style>
