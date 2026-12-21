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
	<title>memory-trainer</title>
</svelte:head>

<AppHeader />

<main class="home">
	<h1>{evening ? m.home_good_evening() : m.home_good_morning()}</h1>
	<p class="lead">{evening ? m.home_lead_evening() : m.home_lead_morning()}</p>

	<div class="board">
		<section class="resume" aria-labelledby="resume-title" style:--accent={look.color}>
			<img src={look.illustration} alt="" width="640" height="640" />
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
						<span aria-hidden="true">▶</span>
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
								<span
									class="dot"
									style:background={lookOf(trial.discipline).color}
									aria-hidden="true"
								></span>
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
		padding: 3rem 2.5rem;
	}
	h1 {
		font-size: 3.5rem;
	}
	.lead {
		margin: 0.75rem 0 2.5rem;
		color: var(--ink-muted);
		font-size: 1.35rem;
	}
	h2 {
		margin: 0;
		font-size: 1.6rem;
	}
	.board {
		display: grid;
		grid-template-columns: 1fr 1fr 1.15fr;
		grid-template-areas:
			'resume resume recent'
			'week regularity recent';
		gap: 1.5rem;
		align-items: start;
	}
	.board > section {
		background: var(--sheet);
		border: 1px solid var(--line);
		border-radius: 1.25rem;
		box-shadow: var(--shadow);
	}
	.resume {
		grid-area: resume;
		display: grid;
		grid-template-columns: minmax(8rem, 0.9fr) 1.4fr;
		overflow: hidden;
	}
	.resume img {
		width: 100%;
		height: 100%;
		object-fit: cover;
	}
	.resume-text {
		padding: 2rem;
	}
	.eyebrow {
		margin: 0 0 0.75rem;
		color: var(--ink-muted);
		font-weight: 700;
	}
	.resume h2 {
		font-size: 2.4rem;
	}
	.details {
		margin: 0.9rem 0 1.5rem;
		color: var(--ink-muted);
		font-size: 1.1rem;
	}
	.actions {
		display: flex;
		flex-wrap: wrap;
		gap: 0.75rem;
	}
	.play {
		background: var(--accent);
		border-color: var(--accent);
		color: #fff;
		letter-spacing: 0.06em;
		text-transform: uppercase;
	}
	.week {
		grid-area: week;
		padding: 1.75rem;
	}
	.versus {
		margin: 0.4rem 0 1rem;
		color: var(--ink-muted);
	}
	dl {
		margin: 0;
	}
	dl > div {
		display: grid;
		grid-template-columns: auto 1fr;
		align-items: baseline;
		gap: 0.15rem 1rem;
		padding: 1rem 0;
		border-top: 1px solid var(--line);
	}
	dt {
		grid-column: 1 / -1;
		color: var(--ink-muted);
	}
	dd {
		display: contents;
	}
	.figure {
		font-family: var(--font-digits);
		font-size: 2rem;
		font-weight: 700;
	}
	.delta {
		justify-self: end;
		font-family: var(--font-digits);
		font-weight: 700;
	}
	.delta.up {
		color: var(--right);
	}
	.delta.down {
		color: var(--correction);
	}
	.delta.flat {
		color: var(--ink-muted);
	}
	.regularity {
		grid-area: regularity;
		padding: 1.75rem;
	}
	.regularity-head,
	.recent-head {
		display: flex;
		justify-content: space-between;
		align-items: baseline;
		gap: 1rem;
	}
	.streak {
		margin: 0;
		font-weight: 700;
	}
	.calendar-block {
		display: grid;
		grid-template-columns: auto auto 1fr;
		gap: 0.5rem 0.6rem;
		margin-top: 1.25rem;
	}
	.weekdays {
		display: grid;
		grid-template-rows: repeat(7, 1.4rem);
		gap: 0.25rem;
		color: var(--ink-muted);
		font-size: 0.8rem;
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
		border-radius: 0.3rem;
	}
	.level-0 {
		background: var(--line);
	}
	.level-1 {
		background: color-mix(in srgb, var(--disc) 30%, var(--sheet));
	}
	.level-2 {
		background: color-mix(in srgb, var(--disc) 62%, var(--sheet));
	}
	.level-3 {
		background: var(--disc);
	}
	.legend {
		align-self: end;
		margin: 0;
		padding: 0;
		list-style: none;
		color: var(--ink-muted);
		font-size: 0.9rem;
	}
	.legend li {
		display: flex;
		align-items: center;
		gap: 0.5rem;
		margin-top: 0.3rem;
	}
	.swatch {
		width: 0.9rem;
		height: 0.9rem;
	}
	.weeks {
		margin: 1rem 0 0;
		color: var(--ink-muted);
	}
	.recent {
		grid-area: recent;
		padding: 1.5rem;
	}
	.recent-head a {
		font-weight: 700;
	}
	.recent ol {
		margin: 1rem 0 0;
		padding: 0;
		list-style: none;
	}
	.recent li + li {
		border-top: 1px solid var(--line);
	}
	.recent li a {
		display: grid;
		grid-template-columns: auto 1fr auto auto;
		align-items: center;
		gap: 0.75rem;
		padding: 0.9rem 0;
		color: inherit;
		text-decoration: none;
	}
	.dot {
		width: 0.8rem;
		height: 0.8rem;
		border-radius: 50%;
	}
	.what,
	.result {
		display: flex;
		flex-direction: column;
	}
	.what strong,
	.result strong {
		font-size: 1.2rem;
	}
	.result {
		align-items: flex-end;
		font-family: var(--font-digits);
	}
	.when,
	.time {
		color: var(--ink-muted);
		font-size: 0.95rem;
	}
	.badge {
		padding: 0.2rem 0.6rem;
		border: 1px solid var(--line);
		border-radius: var(--radius-small);
		color: var(--ink-muted);
		font-size: 0.9rem;
		font-weight: 700;
	}
	.badge.custom {
		border-color: transparent;
		background: color-mix(in srgb, var(--custom) 14%, transparent);
		color: var(--custom);
	}
	.empty {
		margin: 1rem 0 0;
		color: var(--ink-muted);
	}
	.soon {
		margin-top: 2rem;
		color: var(--ink-muted);
	}
	.soon strong {
		color: var(--ink);
	}
	@media (max-width: 760px) {
		.home {
			padding: 2rem 1rem;
		}
		h1 {
			font-size: 2.5rem;
		}
		.board {
			grid-template-columns: 1fr;
			grid-template-areas: 'resume' 'week' 'regularity' 'recent';
		}
		.resume {
			grid-template-columns: 1fr;
		}
		.resume img {
			height: 9rem;
		}
	}
</style>
