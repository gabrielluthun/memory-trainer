<script lang="ts">
	import { resolve } from '$app/paths';
	import { getApp } from '#lib/app-container.ts';
	import type { TrialSummary } from '#lib/application/ports.ts';
	import {
		bestOf,
		regularity,
		resumeTarget,
		weekSummary,
		type RegularityDay
	} from '#lib/application/training-summary.ts';
	import AppHeader from '#lib/presentation/components/app-header.svelte';
	import { DISCIPLINES, lookOf } from '#lib/presentation/disciplines.ts';
	import { formatCountdown, formatTrialDate } from '#lib/presentation/format.ts';
	import { isSingular } from '#lib/presentation/plural.ts';
	import { m } from '#lib/paraglide/messages.js';
	import { getLocale } from '#lib/paraglide/runtime.js';

	/**
	 * Home (prototype of the 0.2.3 redesign): the personal dashboard. Simple counts on the history,
	 * read on the device: what to resume, this week, the streak, regularity over 15 weeks, the
	 * latest trials and the disciplines to come. No trend per discipline (lot 4).
	 */
	const app = getApp();
	const hour = new Date().getHours();
	const evening = hour >= 18 || hour < 5;
	const now = new Date();
	const timeZone = Intl.DateTimeFormat().resolvedOptions().timeZone;
	const RECENT_COUNT = 5;

	let trials = $state<TrialSummary[] | null>(null);

	// Again after each synchronisation: trials of the other devices may have arrived (US21).
	$effect(() => {
		void app.sync.lastSyncedAt;
		void app.history.list({ discipline: 'all', mode: 'all' }).then((listed) => {
			trials = listed;
		});
	});

	const week = $derived(weekSummary(trials ?? [], now, timeZone));
	const calendar = $derived(regularity(trials ?? [], now, timeZone));
	const target = $derived(
		resumeTarget(
			trials ?? [],
			app.settings.current,
			(name) => app.session.standardFormatOf(name),
			(name) => app.catalog.isPlayable(name)
		) ?? {
			discipline: 'numbers' as const,
			launch: null
		}
	);
	const look = $derived(lookOf(target.discipline));
	const resumed = $derived(target.launch !== null);
	const custom = $derived(target.launch?.mode === 'custom');
	const standard = $derived(app.session.standardFormatOf(target.discipline));
	// The format of the next trial: the last settings used, as the launch screen will propose them.
	const itemCount = $derived(
		custom && target.launch ? target.launch.custom.itemCount : standard.itemCount
	);
	const memorizationMs = $derived(
		custom && target.launch ? target.launch.custom.memorizationMs : standard.memorizationMs
	);
	const pattern = $derived(app.settings.current.groupPatternFor(target.discipline).join(' '));
	const launchPath = $derived(
		custom
			? resolve('/train/[discipline]?mode=custom', { discipline: target.discipline })
			: resolve('/train/[discipline]', { discipline: target.discipline })
	);
	const best = $derived(bestOf(trials ?? [], target.discipline));
	const last = $derived(
		(trials ?? []).find((trial) => trial.discipline === target.discipline) ?? null
	);
	const recent = $derived((trials ?? []).slice(0, RECENT_COUNT));
	const soon = DISCIPLINES.filter((look) => !app.catalog.isPlayable(look.name as never));

	const signed = (value: number) =>
		value > 0 ? `+${value}` : value < 0 ? `−${Math.abs(value)}` : '±0';

	/** Display level of a day: none, 1 trial, 2 or 3, 4 and more. */
	const level = (count: number) => (count === 0 ? 0 : count === 1 ? 1 : count < 4 ? 2 : 3);

	const dayFormat = $derived(
		new Intl.DateTimeFormat(getLocale() === 'fr' ? 'fr-FR' : 'en-GB', {
			timeZone: 'UTC',
			weekday: 'long',
			day: 'numeric',
			month: 'long'
		})
	);
	const dayLabel = (day: RegularityDay) => {
		const date = dayFormat.format(new Date(`${day.date}T00:00:00Z`));
		if (day.count === 0) return m.home_day_none({ date });
		return day.count === 1 ? m.home_day_one({ date }) : m.home_day_many({ date, count: day.count });
	};
	/** Row of a day in the calendar: Monday first. */
	const row = (day: RegularityDay) => ((new Date(`${day.date}T00:00:00Z`).getUTCDay() + 6) % 7) + 1;

	const statusLabels: Record<string, () => string> = {
		abandoned: m.status_abandoned,
		external_error: m.status_external_error
	};
</script>

<svelte:head>
	<title>Mnemora</title>
</svelte:head>

<AppHeader />

<main class="home">
	<div class="greet">
		<h1>{evening ? m.home_good_evening() : m.home_good_morning()}</h1>
		<p class="lead">{evening ? m.home_lead_evening() : m.home_lead_morning()}</p>
	</div>

	<div class="board">
		<div class="column">
			<section class="card resume" aria-labelledby="resume-title">
				<p class="eyebrow">{resumed ? m.home_resume_label() : m.home_resume_first()}</p>
				<h2 id="resume-title">
					{look.label} · {custom ? m.mode_custom() : m.mode_standard()}
				</h2>
				<dl class="specs">
					<div>
						<dt>{m.home_items()}</dt>
						<dd>{itemCount}</dd>
					</div>
					<div>
						<dt>{m.step_memorization()}</dt>
						<dd>{formatCountdown(memorizationMs)}</dd>
					</div>
					<div>
						<dt>{m.step_recall()}</dt>
						<dd>{formatCountdown(standard.recallMs)}</dd>
					</div>
					<div>
						<dt>{m.settings_pattern()}</dt>
						<dd>{pattern}</dd>
					</div>
				</dl>
				<div class="actions">
					<a
						class="button button-primary"
						href={launchPath}
						aria-label={m.home_resume_play_label({ discipline: look.label })}
					>
						{m.home_resume_play()}
					</a>
					<a
						class="button button-secondary"
						href={resolve('/train/[discipline]?mode=custom', { discipline: target.discipline })}
					>
						{m.discipline_custom_mode()}
					</a>
					<a class="button button-quiet" href={resolve('/disciplines')}>
						{m.home_change_discipline()}
					</a>
				</div>
				{#if best && last}
					<p class="record">
						{m.home_best({ score: best.score, total: best.itemCount })} · {m.home_last({
							day: formatTrialDate(last.startedAt, now, getLocale()).day.toLowerCase()
						})}
					</p>
				{/if}
			</section>

			<div class="pair">
				<section class="card week" aria-labelledby="week-title">
					<h2 id="week-title">{m.home_week_title()}</h2>
					<dl class="kpis">
						<div>
							<dd>{week.trials}</dd>
							<dt>
								{isSingular(week.trials, getLocale())
									? m.home_week_trials_one()
									: m.home_week_trials()}
							</dt>
						</div>
						<div>
							<dd>{week.daysTrained}<small>/7</small></dd>
							<dt>
								{isSingular(week.daysTrained, getLocale())
									? m.home_week_days_one()
									: m.home_week_days()}
							</dt>
						</div>
						<div>
							<dd>{Math.round(week.trainingMs / 60_000)}</dd>
							<dt>min {m.home_week_training()}</dt>
						</div>
					</dl>
					<p class="caption">
						{m.home_week_versus_trials({ delta: signed(week.trials - week.previous.trials) })}
					</p>
				</section>

				<section class="card streak" aria-labelledby="streak-title">
					<h2 id="streak-title">{m.home_streak_title()}</h2>
					<p class="big">{calendar.streak}</p>
					<p class="caption">
						{calendar.streak === 0
							? m.home_streak_zero()
							: calendar.streak === 1
								? m.home_streak_caption_one()
								: m.home_streak_caption_many({ days: calendar.streak })}
					</p>
				</section>
			</div>

			<section class="card regularity" aria-labelledby="regularity-title">
				<div class="card-head">
					<h2 id="regularity-title">{m.home_regularity_title()}</h2>
					<span class="caption">{m.home_regularity_weeks()}</span>
				</div>
				<ol class="calendar" role="list" aria-label={m.home_regularity_calendar()}>
					{#each calendar.days as day, index (day.date)}
						<li
							class="level-{level(day.count)}"
							style:grid-row={index === 0 ? row(day) : undefined}
						>
							<span class="visually-hidden">{dayLabel(day)}</span>
						</li>
					{/each}
				</ol>
				<p class="legend" aria-hidden="true">
					{m.home_less()}
					{#each [0, 1, 2, 3] as index (index)}<span class="swatch level-{index}"></span>{/each}
					{m.home_more()}
				</p>
			</section>
		</div>

		<div class="column">
			<section class="card recent" aria-labelledby="recent-title">
				<div class="card-head">
					<h2 id="recent-title">{m.home_recent_title()}</h2>
					<a href={resolve('/history')}>{m.home_recent_all()} <span aria-hidden="true">→</span></a>
				</div>
				{#if trials !== null && recent.length === 0}
					<p class="empty">{m.history_empty()}</p>
				{:else}
					<ol>
						{#each recent as trial (trial.id)}
							{@const date = formatTrialDate(trial.startedAt, now, getLocale())}
							{@const excluded = trial.score === null}
							<li>
								<a href={resolve('/history/[id]', { id: trial.id })}>
									<span class="what">
										{lookOf(trial.discipline).label} · {trial.mode === 'custom'
											? m.mode_custom()
											: m.mode_standard()}
										<small>
											{date.day.toLowerCase()}{excluded
												? ` · ${statusLabels[trial.status]?.() ?? ''}`
												: ''}
										</small>
									</span>
									<span class="score">
										{excluded ? '—' : `${trial.score} / ${trial.itemCount}`}
									</span>
									<span class="meter" aria-hidden="true">
										<i style:width="{excluded ? 0 : (100 * (trial.score ?? 0)) / trial.itemCount}%"
										></i>
									</span>
								</a>
							</li>
						{/each}
					</ol>
				{/if}
			</section>

			<section class="card soon" aria-labelledby="soon-title">
				<h2 id="soon-title">{m.home_coming_soon()}</h2>
				<ul>
					{#each soon as look (look.name)}
						<li><span class="glyph" aria-hidden="true">{look.glyph}</span>{look.label}</li>
					{/each}
				</ul>
			</section>
		</div>
	</div>
</main>

<style>
	.home {
		display: grid;
		gap: var(--s-5);
		max-width: 75rem;
		padding: var(--s-7) var(--s-6);
	}
	.greet h1 {
		font-size: var(--fs-display-m);
	}
	.lead {
		margin: var(--s-1) 0 0;
		color: var(--text-secondary);
	}
	h2 {
		margin: 0;
		font-size: var(--fs-title);
	}
	.board {
		display: grid;
		grid-template-columns: minmax(0, 1.5fr) minmax(0, 1fr);
		gap: var(--s-5);
		align-items: start;
	}
	.column {
		display: grid;
		gap: var(--s-5);
	}
	.pair {
		display: grid;
		grid-template-columns: 1fr 1fr;
		gap: var(--s-5);
	}
	.card {
		display: grid;
		align-content: start;
		gap: var(--s-3);
		padding: var(--s-5);
		border-radius: var(--r-3);
		background: var(--surface-elevated);
		box-shadow: var(--elev-1);
	}
	.card-head {
		display: flex;
		justify-content: space-between;
		align-items: baseline;
		gap: var(--s-3);
	}
	.caption,
	.eyebrow {
		margin: 0;
		color: var(--text-muted);
		font-size: var(--fs-caption);
	}
	/* What to resume: the main card, a step above the others. */
	.resume {
		gap: var(--s-5);
		padding: var(--s-6);
		box-shadow: var(--elev-2);
	}
	.resume h2 {
		font-size: var(--fs-display-m);
	}
	.specs {
		display: flex;
		flex-wrap: wrap;
		gap: var(--s-2) var(--s-6);
		margin: 0;
	}
	.specs div {
		display: grid;
		gap: 2px;
	}
	.specs dt {
		color: var(--text-muted);
		font-size: var(--fs-caption);
	}
	.specs dd {
		margin: 0;
		font: 500 1.15rem var(--font-mono);
		font-variant-numeric: tabular-nums;
	}
	.actions {
		display: flex;
		flex-wrap: wrap;
		gap: var(--s-2);
	}
	.record {
		margin: 0;
		color: var(--text-secondary);
		font-size: var(--fs-label);
	}
	.kpis {
		display: grid;
		grid-template-columns: repeat(3, minmax(0, 1fr));
		gap: var(--s-3);
		margin: 0;
	}
	.kpis div {
		display: flex;
		flex-direction: column;
		gap: 2px;
	}
	.kpis dd {
		margin: 0;
		font: 500 1.6rem / 1 var(--font-mono);
		font-variant-numeric: tabular-nums;
	}
	.kpis small {
		color: var(--text-muted);
		font-size: 0.55em;
	}
	.kpis dt {
		color: var(--text-muted);
		font-size: var(--fs-caption);
		line-height: 1.25;
	}
	.big {
		margin: 0;
		font: 500 2.4rem / 1 var(--font-mono);
		font-variant-numeric: tabular-nums;
	}
	.calendar {
		display: grid;
		grid-template-rows: repeat(7, 0.75rem);
		grid-auto-flow: column;
		grid-auto-columns: minmax(0, 1fr);
		gap: 3px;
		margin: 0;
		padding: 0;
		list-style: none;
	}
	.calendar li,
	.swatch {
		border-radius: 2px;
	}
	/* Ink levels: events have no colour, the calendar neither. */
	.level-0 {
		background: var(--surface-sunken);
		box-shadow: inset 0 0 0 1px var(--border-subtle);
	}
	.level-1 {
		background: color-mix(in srgb, var(--text-primary) 30%, var(--surface-elevated));
	}
	.level-2 {
		background: color-mix(in srgb, var(--text-primary) 62%, var(--surface-elevated));
	}
	.level-3 {
		background: var(--text-primary);
	}
	.legend {
		display: flex;
		justify-content: flex-end;
		align-items: center;
		gap: 4px;
		margin: 0;
		color: var(--text-muted);
		font-size: var(--fs-caption);
	}
	.swatch {
		display: inline-block;
		width: 0.75rem;
		height: 0.75rem;
	}
	.recent .card-head a {
		color: var(--accent);
		font-size: var(--fs-label);
		font-weight: 600;
		text-decoration: none;
	}
	.recent ol {
		margin: 0;
		padding: 0;
		list-style: none;
	}
	.recent li {
		border-top: 1px solid var(--border-subtle);
	}
	.recent li a {
		display: grid;
		grid-template-columns: minmax(0, 1fr) auto;
		gap: 2px var(--s-3);
		padding: var(--s-3) 0;
		color: inherit;
		font-size: var(--fs-label);
		text-decoration: none;
	}
	.recent li a:hover .what {
		text-decoration: underline;
	}
	.what {
		display: flex;
		flex-direction: column;
	}
	.what small {
		color: var(--text-muted);
		font-size: var(--fs-caption);
	}
	.score {
		font-family: var(--font-mono);
		font-variant-numeric: tabular-nums;
	}
	.meter {
		grid-column: 1 / -1;
		height: 4px;
		overflow: hidden;
		border-radius: 2px;
		background: var(--surface-sunken);
	}
	.meter i {
		display: block;
		height: 100%;
		background: var(--text-primary);
	}
	.empty {
		margin: 0;
		color: var(--text-muted);
	}
	.soon ul {
		display: grid;
		gap: var(--s-2);
		margin: 0;
		padding: 0;
		list-style: none;
	}
	.soon li {
		display: flex;
		align-items: center;
		gap: var(--s-3);
		color: var(--text-secondary);
		font-size: var(--fs-label);
	}
	.glyph {
		display: grid;
		place-items: center;
		width: 2rem;
		height: 2rem;
		border-radius: var(--r-1);
		background: var(--surface-sunken);
		color: var(--text-muted);
		font: 600 0.75rem var(--font-mono);
	}
	@media (max-width: 900px) {
		.board {
			grid-template-columns: 1fr;
		}
	}
	@media (max-width: 760px) {
		.home {
			padding: var(--s-5) var(--s-4);
		}
		.card,
		.resume {
			padding: var(--s-4);
		}
		.actions .button {
			flex: 1 1 100%;
		}
	}
</style>
