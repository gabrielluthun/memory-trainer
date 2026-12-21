<script lang="ts">
	import { resolve } from '$app/paths';
	import { getApp } from '#lib/app-container.ts';
	import type { HistoryFilter } from '#lib/application/history-query.ts';
	import type { TrialSummary } from '#lib/application/ports.ts';
	import AppHeader from '#lib/presentation/components/app-header.svelte';
	import { lookOf } from '#lib/presentation/disciplines.ts';
	import { formatDuration, formatTrialDate } from '#lib/presentation/format.ts';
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
		<div class="filters">
			<select aria-label={m.history_discipline()} bind:value={discipline}>
				<option value="all">{m.history_all_disciplines()}</option>
				<option value="numbers">Numbers</option>
				<option value="cards">Cards</option>
				<option value="words">Words</option>
			</select>
			<select aria-label={m.history_mode()} bind:value={mode}>
				<option value="all">{m.history_all_modes()}</option>
				<option value="standard">{m.mode_standard()}</option>
				<option value="custom">{m.mode_custom()}</option>
			</select>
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
			<section class="sheet">
				<div class="columns" aria-hidden="true">
					<span>{m.history_date()}</span><span>{m.history_discipline()}</span><span>
						{m.history_mode()}
					</span><span>
						{m.history_score()}
					</span><span>{m.step_memorization()}</span><span>{m.history_status()}</span>
				</div>
				<ol class="trials" aria-label={m.history_trials()}>
					{#each trials as trial (trial.id)}
						{@const date = formatTrialDate(trial.startedAt, now, getLocale())}
						<li>
							<a class="trial" href={resolve('/history/[id]', { id: trial.id })}>
								<span class="date"><strong>{date.day}</strong> {date.time}</span>
								<span class="discipline">
									<i aria-hidden="true">{lookOf(trial.discipline).glyph}</i>{lookOf(
										trial.discipline
									).label}
								</span>
								<span class="mode">
									<span class="badge" class:custom={trial.mode === 'custom'}>
										{trial.mode === 'custom'
											? m.history_custom({ count: trial.itemCount })
											: m.mode_standard()}
									</span>
								</span>
								<span class="score">
									{#if trial.score === null}
										<span class="none">—</span>
									{:else}
										<span class="points">{trial.score} / {trial.itemCount}</span>
										<span class="gauge" aria-hidden="true">
											<span style:width="{(100 * trial.score) / trial.itemCount}%"></span>
										</span>
									{/if}
								</span>
								<span class="memorization">
									{trial.score === null || trial.memorizationMs === null
										? '—'
										: formatDuration(trial.memorizationMs, getLocale())}
								</span>
								<!-- Refused by the database (ES07): never sent, shown instead of its status (SEQ05). -->
								{#if trial.rejected}
									<span class="status status-rejected">{m.status_rejected()}</span>
								{:else}
									<span class="status status-{trial.status}">
										{statusLabels[trial.status]?.() ?? trial.status}
									</span>
								{/if}
								<span class="chevron" aria-hidden="true">›</span>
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
		max-width: 110rem;
		margin: 0 auto;
		padding: var(--s-7) var(--s-6);
	}
	.head {
		display: flex;
		flex-wrap: wrap;
		justify-content: space-between;
		align-items: center;
		gap: var(--s-4);
		margin-bottom: var(--s-5);
	}
	h1 {
		margin: 0;
		font-size: var(--fs-display-m);
	}
	.filters {
		display: flex;
		gap: var(--s-2);
	}
	.filters select {
		min-height: 2.75rem;
		padding: 0 var(--s-4);
		border: 1px solid var(--border-strong);
		border-radius: var(--r-2);
		background: var(--surface-raised);
		color: var(--text-primary);
		font: inherit;
		font-size: var(--fs-label);
		font-weight: 550;
	}
	.empty {
		display: flex;
		flex-direction: column;
		align-items: flex-start;
		gap: var(--s-4);
		color: var(--text-secondary);
	}
	.sheet {
		padding: var(--s-1) var(--s-4);
		border-radius: var(--r-3);
		background: var(--surface-elevated);
		box-shadow: var(--elev-1);
	}
	.columns,
	.trial {
		display: grid;
		grid-template-columns: 1.3fr 1.2fr 1.3fr 1.3fr 1fr 1fr 2rem;
		align-items: center;
		gap: var(--s-4);
		padding: var(--s-3) var(--s-2);
	}
	.columns {
		color: var(--text-muted);
		font-size: var(--fs-caption);
		font-weight: 600;
	}
	.trials {
		margin: 0;
		padding: 0;
		list-style: none;
	}
	.trials li,
	.columns {
		border-bottom: 1px solid var(--border-subtle);
	}
	.trials li:last-child {
		border-bottom: none;
	}
	/* Events have no colour: a glyph and the name tell them apart. */
	.trial {
		color: var(--text-primary);
		text-decoration: none;
	}
	.trial:hover {
		background: var(--surface-sunken);
	}
	.date {
		color: var(--text-secondary);
		font-size: var(--fs-label);
		font-variant-numeric: tabular-nums;
	}
	.date strong {
		color: var(--text-primary);
	}
	.discipline {
		display: inline-flex;
		justify-self: start;
		align-items: center;
		gap: var(--s-2);
		font-weight: 600;
	}
	.discipline i {
		display: grid;
		place-items: center;
		width: 1.75rem;
		height: 1.75rem;
		border-radius: var(--r-1);
		background: var(--surface-sunken);
		color: var(--text-secondary);
		font: normal 600 0.7rem var(--font-mono);
	}
	.badge.custom {
		border-color: var(--border-strong);
		color: var(--text-primary);
	}
	.score {
		display: flex;
		flex-direction: column;
		gap: 0.35rem;
	}
	.points {
		font-family: var(--font-mono);
		font-weight: 500;
		font-variant-numeric: tabular-nums;
	}
	.gauge {
		width: 9rem;
		max-width: 100%;
		height: 4px;
		border-radius: 2px;
		background: var(--surface-sunken);
		overflow: hidden;
	}
	.gauge span {
		display: block;
		height: 100%;
		background: var(--text-primary);
	}
	.none {
		color: var(--text-secondary);
	}
	.memorization {
		color: var(--text-secondary);
		font-family: var(--font-mono);
		font-variant-numeric: tabular-nums;
	}
	/* The status, as a small pill; a counted trial is said in green, the others are set apart. */
	.status {
		justify-self: start;
		padding: 0.1rem 0.6rem;
		border-radius: var(--r-pill);
		font-size: var(--fs-caption);
		font-weight: 600;
	}
	.status-completed {
		background: var(--wash-correct);
		color: var(--status-correct);
	}
	.status-abandoned {
		border: 1px dashed var(--border-strong);
		color: var(--text-secondary);
	}
	.status-external_error {
		background: var(--wash-omitted);
		color: var(--status-omitted);
	}
	.status-rejected {
		background: var(--wash-error);
		color: var(--status-error);
	}
	.chevron {
		color: var(--text-secondary);
		font-size: 1.6rem;
		justify-self: end;
	}
	/* Mock-up 08 on a phone: cards with the score first, the date under it. */
	@media (max-width: 760px) {
		.history {
			padding: var(--s-5) var(--s-4);
		}
		.filters {
			width: 100%;
		}
		.filters select {
			flex: 1 1 0;
			min-width: 0;
		}
		.sheet {
			padding: 0 var(--s-3);
		}
		.columns,
		.chevron,
		.gauge,
		.status-completed,
		.badge:not(.custom) {
			display: none;
		}
		.trial {
			grid-template-columns: 1fr auto auto;
			grid-template-areas:
				'discipline discipline discipline'
				'score mode memorization'
				'date  mode memorization';
			gap: 0.3rem 1rem;
			padding: 1.25rem 0.25rem;
		}
		.score {
			grid-area: score;
		}
		.date {
			grid-area: date;
		}
		.discipline {
			grid-area: discipline;
		}
		.mode {
			grid-area: mode;
		}
		.memorization {
			grid-area: memorization;
		}
		.status {
			grid-area: mode;
		}
	}
</style>
