<script lang="ts">
	import { resolve } from '$app/paths';
	import { page } from '$app/state';
	import { getApp } from '#lib/app-container.ts';
	import type { TrialDetail } from '#lib/application/ports.ts';
	import AppHeader from '#lib/presentation/components/app-header.svelte';
	import CorrectedCopy from '#lib/presentation/components/corrected-copy.svelte';
	import TrialResult from '#lib/presentation/components/trial-result.svelte';
	import { correctionOf } from '#lib/domain/trial/correction.ts';
	import { lookOf } from '#lib/presentation/disciplines.ts';
	import { getLocale } from '#lib/paraglide/runtime.js';
	import { viewOf } from '#lib/presentation/discipline-views.ts';
	import { m } from '#lib/paraglide/messages.js';

	/**
	 * A trial opened from the history (US12 CA2): the same result screen as at the end of a
	 * trial (CU04). The display pattern is the current one of the settings: it is not stored
	 * with the trial, and only changes how the cells are spaced (decision during US12).
	 */
	const app = getApp();

	let detail = $state<TrialDetail | null | undefined>(undefined);

	$effect(() => {
		const id = page.params.id ?? '';
		void app.history.get(id).then((found) => (detail = found));
	});

	const playedOn = $derived(
		new Intl.DateTimeFormat(getLocale() === 'fr' ? 'fr-FR' : 'en-GB', {
			day: 'numeric',
			month: 'short',
			hour: '2-digit',
			minute: '2-digit'
		})
	);
	const pattern = $derived(
		detail ? app.settings.current.groupPatternFor(detail.discipline) : ([2] as const)
	);
</script>

<svelte:head>
	<title>
		{detail ? viewOf(detail.discipline).trialTitle() : m.numbers_trial()} — Mnemora
	</title>
</svelte:head>

<AppHeader />

<main class="result">
	<a class="back" href={resolve('/history')}><span aria-hidden="true">←</span> {m.history()}</a>
	{#if detail}
		<p class="played">
			{m.detail_played_on({
				discipline: lookOf(detail.discipline).label,
				date: playedOn.format(detail.startedAt)
			})}
		</p>
	{/if}
	{#if detail === null}
		<div class="missing">
			<p>{m.detail_missing()}</p>
			<a class="button button-secondary" href={resolve('/history')}>{m.history()}</a>
		</div>
	{:else if detail && detail.score !== null}
		{@const discipline = app.catalog.get(detail.discipline)}
		{@const correction = correctionOf(detail.results, (answer, expected) =>
			discipline.matches(answer, expected)
		)}
		<TrialResult
			score={detail.score}
			itemCount={detail.itemCount}
			memorizationMs={detail.memorizationMs ?? 0}
			recallMs={detail.recallMs ?? 0}
			mode={detail.mode}
			discipline={detail.discipline}
			{correction}
		/>
		<CorrectedCopy
			results={detail.results}
			statuses={correction.statuses}
			pattern={[...pattern]}
			discipline={detail.discipline}
		/>
	{:else if detail}
		<!-- Kept out of the statistics: never scored, so there is no corrected copy (RG23). -->
		<div class="missing">
			<p>
				{detail.status === 'abandoned' ? m.detail_abandoned() : m.detail_interrupted()}
			</p>
			<a class="button button-secondary" href={resolve('/history')}>{m.history()}</a>
		</div>
	{/if}
</main>

<style>
	.result {
		max-width: 110rem;
		margin: 0 auto;
		padding: var(--s-6) var(--s-6) var(--s-7);
	}
	.back {
		color: var(--accent);
		font-size: var(--fs-label);
		font-weight: 600;
		text-decoration: none;
	}
	.played {
		margin: var(--s-4) 0 0;
		color: var(--text-secondary);
		font-size: var(--fs-label);
	}
	.missing {
		display: flex;
		flex-direction: column;
		align-items: flex-start;
		gap: var(--s-4);
		padding-top: var(--s-6);
		color: var(--text-secondary);
	}
	@media (max-width: 760px) {
		.result {
			padding: var(--s-4) var(--s-4) var(--s-6);
		}
	}
</style>
