<script lang="ts">
	import { resolve } from '$app/paths';
	import { getApp } from '#lib/app-container.ts';
	import type { TrialSummary } from '#lib/application/ports.ts';
	import {
		regularity,
		resumeTarget,
		weekSummary,
		type RegularityDay
	} from '#lib/application/training-summary.ts';
	import AppHeader from '#lib/presentation/components/app-header.svelte';
	import { lookOf } from '#lib/presentation/disciplines.ts';
	import { formatDuration, formatTrialDate } from '#lib/presentation/format.ts';
	import { isSingular } from '#lib/presentation/plural.ts';
	import { m } from '#lib/paraglide/messages.js';
	import { getLocale } from '#lib/paraglide/runtime.js';

	/**
	 * Home (mock-up 01): the personal dashboard. Simple counts on the history, read on the device:
	 * what to resume, this week, regularity, the latest trials. No trend per discipline (lot 4).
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
	const launchPath = $derived(
		target.launch?.mode === 'custom'
			? resolve('/train/[discipline]?mode=custom', { discipline: target.discipline })
			: resolve('/train/[discipline]', { discipline: target.discipline })
	);
	const pauseMs = $derived(app.settings.current.pausesFor(target.discipline).beforeMemorizationMs);
	const resumeDetails = $derived(
		[
			target.launch?.mode === 'custom'
				? m.history_custom({ count: target.launch.custom.itemCount })
				: m.mode_standard(),
			...(pauseMs > 0 ? [m.home_resume_pause({ seconds: pauseMs / 1_000 })] : [])
		].join(' · ')
	);
	const recent = $derived((trials ?? []).slice(0, RECENT_COUNT));

	const minutes = (ms: number) => Math.round(ms / 60_000);
	const signed = (value: number) =>
		value > 0 ? `+${value}` : value < 0 ? `−${Math.abs(value)}` : '0';
	const trend = (value: number) => (value > 0 ? 'up' : value < 0 ? 'down' : 'flat');

	/** Display level of a day: none, 1 trial, 2 or 3, 4 and more. */
	const level = (count: number) => (count === 0 ? 0 : count === 1 ? 1 : count < 4 ? 2 : 3);
	const levels = [m.home_level_0, m.home_level_1, m.home_level_2, m.home_level_3];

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
	// Initials of the days, Monday first: 2024-01-01 was a Monday.
	const initials = $derived(
		Array.from({ length: 7 }, (_, index) =>
			new Intl.DateTimeFormat(getLocale() === 'fr' ? 'fr-FR' : 'en-GB', {
				timeZone: 'UTC',
				weekday: 'narrow'
			})
				.format(new Date(Date.UTC(2024, 0, 1 + index)))
				.toUpperCase()
		)
	);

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
	<h1>{evening ? m.home_good_evening() : m.home_good_morning()}</h1>
	<p class="lead">{evening ? m.home_lead_evening() : m.home_lead_morning()}</p>

	<div class="board">
		<section class="resume" aria-labelledby="resume-title">
			<span class="glyph" aria-hidden="true">{look.glyph}</span>
			<div class="resume-text">
				<p class="eyebrow">{resumed ? m.home_resume_label() : m.home_resume_first()}</p>
				<h2 id="resume-title">{look.label}</h2>
				<p class="details">{resumed ? resumeDetails : look.description()}</p>
				<div class="actions">
					<a
						class="button button-primary play"
						href={launchPath}
						aria-label={m.home_resume_play_label({ discipline: look.label })}
					>
						{m.home_resume_play()}
					</a>
					<a class="button button-secondary" href={resolve('/settings')}>
						{m.home_resume_change()}
					</a>
				</div>
			</div>
		</section>

		<section class="week" aria-labelledby="week-title">
			<h2 id="week-title">{m.home_week_title()}</h2>
			<p class="versus">{m.home_week_versus()}</p>
			<dl>
				<div>
					<dt>
						{isSingular(week.trials, getLocale()) ? m.home_week_trials_one() : m.home_week_trials()}
					</dt>
					<dd>
						<span class="figure">{week.trials}</span>
						<span class="delta {trend(week.trials - week.previous.trials)}">
							{signed(week.trials - week.previous.trials)}
						</span>
					</dd>
				</div>
				<div>
					<dt>{m.home_week_training()}</dt>
					<dd>
						<span class="figure">{m.home_minutes({ minutes: minutes(week.trainingMs) })}</span>
						<span class="delta {trend(week.trainingMs - week.previous.trainingMs)}">
							{signed(minutes(week.trainingMs) - minutes(week.previous.trainingMs))} min
						</span>
					</dd>
				</div>
				<div>
					<dt>
						{isSingular(week.daysTrained, getLocale())
							? m.home_week_days_one()
							: m.home_week_days()}
					</dt>
					<dd>
						<span class="figure">{m.home_days_of_week({ days: week.daysTrained })}</span>
						<span class="delta {trend(week.daysTrained - week.previous.daysTrained)}">
							{signed(week.daysTrained - week.previous.daysTrained)}
						</span>
					</dd>
				</div>
			</dl>
		</section>

		<section class="regularity" aria-labelledby="regularity-title">
			<div class="regularity-head">
				<h2 id="regularity-title">{m.home_regularity_title()}</h2>
				<p class="streak">
					{isSingular(calendar.streak, getLocale())
						? m.home_streak_one({ days: calendar.streak })
						: m.home_streak_many({ days: calendar.streak })}
				</p>
			</div>
			<div class="calendar-block">
				<div class="weekdays" aria-hidden="true">
					{#each initials as initial, index (index)}
						<span>{initial}</span>
					{/each}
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
				<ul class="legend" aria-hidden="true">
					{#each levels as label, index (index)}
						<li><span class="swatch level-{index}"></span>{label()}</li>
					{/each}
				</ul>
			</div>
			<p class="weeks">{m.home_regularity_weeks()}</p>
		</section>

		<section class="recent" aria-labelledby="recent-title">
			<div class="recent-head">
				<h2 id="recent-title">{m.home_recent_title()}</h2>
				<a href={resolve('/history')}>{m.home_recent_all()}</a>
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
								<span class="glyph small" aria-hidden="true">{lookOf(trial.discipline).glyph}</span>
								<span class="what">
									<strong>{lookOf(trial.discipline).label}</strong>
									<span class="when">{date.day}, {date.time}</span>
								</span>
								<span class="badge" class:custom={trial.mode === 'custom'}>
									{trial.mode === 'custom'
										? m.history_custom({ count: trial.itemCount })
										: m.mode_standard()}
								</span>
								<span class="result">
									{#if excluded}
										<strong>{statusLabels[trial.status]?.() ?? '—'}</strong>
									{:else}
										<strong>
											{trial.score}{trial.mode === 'custom' ? `/${trial.itemCount}` : ''}
										</strong>
										{#if trial.memorizationMs !== null}
											<span class="time">{formatDuration(trial.memorizationMs, getLocale())}</span>
										{/if}
									{/if}
								</span>
							</a>
						</li>
					{/each}
				</ol>
			{/if}
		</section>
	</div>

	<p class="soon">
		<strong>{m.home_coming_soon()}</strong> · {m.home_coming_soon_list()}
	</p>
</main>

<style>
	.home {
		max-width: 75rem;
		padding: var(--s-7) var(--s-6);
	}
	h1 {
		font-size: var(--fs-display-m);
	}
	.lead {
		margin: var(--s-2) 0 var(--s-6);
		color: var(--text-secondary);
	}
	h2 {
		margin: 0;
		font-size: var(--fs-title);
	}
	.board {
		display: grid;
		grid-template-columns: 1fr 1fr 1.15fr;
		grid-template-areas:
			'resume resume recent'
			'week regularity recent';
		gap: var(--s-5);
		align-items: start;
	}
	.board > section {
		padding: var(--s-5);
		border-radius: var(--r-3);
		background: var(--surface-elevated);
		box-shadow: var(--elev-1);
	}
	/* What to resume: the main card, a step above the others. */
	.resume {
		grid-area: resume;
		display: grid;
		grid-template-columns: auto minmax(0, 1fr);
		gap: var(--s-5);
		align-items: start;
	}
	.board > .resume {
		padding: var(--s-6);
		box-shadow: var(--elev-2);
	}
	.glyph {
		display: grid;
		place-items: center;
		width: 4rem;
		height: 4rem;
		border-radius: var(--r-2);
		background: var(--text-primary);
		color: var(--surface-canvas);
		font: 600 1.25rem var(--font-mono);
	}
	.glyph.small {
		width: 2rem;
		height: 2rem;
		border-radius: var(--r-1);
		background: var(--surface-sunken);
		color: var(--text-secondary);
		font-size: 0.75rem;
	}
	.eyebrow {
		margin: 0 0 var(--s-1);
		color: var(--text-muted);
		font-size: var(--fs-caption);
		font-weight: 600;
	}
	.resume h2 {
		font-size: var(--fs-display-m);
	}
	.details {
		margin: var(--s-2) 0 var(--s-5);
		color: var(--text-secondary);
	}
	.actions {
		display: flex;
		flex-wrap: wrap;
		gap: var(--s-2);
	}
	.week {
		grid-area: week;
	}
	.versus {
		margin: var(--s-1) 0 var(--s-3);
		color: var(--text-muted);
		font-size: var(--fs-caption);
	}
	dl {
		margin: 0;
	}
	dl > div {
		display: grid;
		grid-template-columns: auto 1fr;
		align-items: baseline;
		gap: 2px var(--s-4);
		padding: var(--s-3) 0;
		border-top: 1px solid var(--border-subtle);
	}
	dt {
		grid-column: 1 / -1;
		color: var(--text-muted);
		font-size: var(--fs-caption);
	}
	dd {
		display: contents;
	}
	.figure {
		font-family: var(--font-mono);
		font-size: 1.6rem;
		font-weight: 500;
		font-variant-numeric: tabular-nums;
		line-height: 1.1;
	}
	.delta {
		justify-self: end;
		font-family: var(--font-mono);
		font-size: var(--fs-label);
		font-weight: 500;
	}
	.delta.up {
		color: var(--status-correct);
	}
	.delta.down {
		color: var(--status-error);
	}
	.delta.flat {
		color: var(--text-muted);
	}
	.regularity {
		grid-area: regularity;
	}
	.regularity-head,
	.recent-head {
		display: flex;
		justify-content: space-between;
		align-items: baseline;
		gap: var(--s-4);
	}
	.streak {
		margin: 0;
		font-size: var(--fs-label);
		font-weight: 600;
	}
	.calendar-block {
		display: grid;
		grid-template-columns: auto auto 1fr;
		gap: var(--s-2) var(--s-2);
		margin-top: var(--s-4);
	}
	.weekdays {
		display: grid;
		grid-template-rows: repeat(7, 1.4rem);
		gap: 0.25rem;
		color: var(--text-muted);
		font-family: var(--font-mono);
		font-size: 0.75rem;
		line-height: 1.4rem;
	}
	.calendar {
		display: grid;
		grid-template-rows: repeat(7, 1.4rem);
		grid-auto-flow: column;
		grid-auto-columns: 1.4rem;
		gap: 0.25rem;
		margin: 0;
		padding: 0;
		list-style: none;
	}
	.calendar li,
	.swatch {
		border-radius: 3px;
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
		align-self: end;
		margin: 0;
		padding: 0;
		list-style: none;
		color: var(--text-muted);
		font-size: var(--fs-caption);
	}
	.legend li {
		display: flex;
		white-space: nowrap;
		align-items: center;
		gap: var(--s-2);
		margin-top: 0.3rem;
	}
	.swatch {
		width: 0.9rem;
		height: 0.9rem;
	}
	.weeks {
		margin: var(--s-3) 0 0;
		color: var(--text-muted);
		font-size: var(--fs-caption);
	}
	.recent {
		grid-area: recent;
	}
	.recent-head a {
		font-size: var(--fs-label);
		font-weight: 600;
	}
	.recent ol {
		margin: var(--s-3) 0 0;
		padding: 0;
		list-style: none;
	}
	.recent li {
		border-top: 1px solid var(--border-subtle);
	}
	.recent li a {
		display: grid;
		grid-template-columns: auto 1fr auto auto;
		align-items: center;
		gap: var(--s-3);
		padding: var(--s-3) 0;
		color: inherit;
		text-decoration: none;
	}
	.recent li a:hover strong {
		text-decoration: underline;
	}
	.what,
	.result {
		display: flex;
		flex-direction: column;
	}
	.what strong {
		font-weight: 600;
	}
	.result strong {
		font-weight: 500;
	}
	.result {
		align-items: flex-end;
		font-family: var(--font-mono);
		font-variant-numeric: tabular-nums;
	}
	.when,
	.time {
		color: var(--text-muted);
		font-size: var(--fs-caption);
	}
	.badge.custom {
		border-color: var(--border-strong);
		color: var(--text-primary);
	}
	.empty {
		margin: var(--s-3) 0 0;
		color: var(--text-muted);
	}
	.soon {
		margin-top: var(--s-6);
		color: var(--text-muted);
		font-size: var(--fs-label);
	}
	.soon strong {
		color: var(--text-primary);
	}
	@media (max-width: 1000px) {
		.board {
			grid-template-columns: 1fr 1fr;
			grid-template-areas: 'resume resume' 'week regularity' 'recent recent';
		}
	}
	@media (max-width: 760px) {
		.home {
			padding: var(--s-5) var(--s-4);
		}
		.board {
			grid-template-columns: 1fr;
			grid-template-areas: 'resume' 'week' 'regularity' 'recent';
			gap: var(--s-4);
		}
		.board > section,
		.board > .resume {
			padding: var(--s-4);
		}
		.resume {
			grid-template-columns: 1fr;
			gap: var(--s-3);
		}
		.glyph {
			width: 3rem;
			height: 3rem;
			font-size: 1rem;
		}
		.actions :global(.button) {
			flex: 1 1 auto;
		}
	}
</style>
