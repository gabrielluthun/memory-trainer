<script lang="ts">
	/**
	 * The settings of one discipline (RG11, ADR 0027): the display pattern with its preview, and the
	 * preparation pauses. Opened from the launch screen of the discipline.
	 */
	import { getApp } from '#lib/app-container.ts';
	import PausePicker from '#lib/presentation/components/pause-picker.svelte';
	import { patternSize, splitGroup } from '#lib/domain/navigation/display-pattern.ts';
	import type { DisciplineName } from '#lib/domain/disciplines/discipline.ts';
	import { m } from '#lib/paraglide/messages.js';
	import { viewOf } from '#lib/presentation/discipline-views.ts';
	import { cardIndex } from '#lib/presentation/cards.ts';
	import type { Card } from '#lib/domain/disciplines/cards.ts';

	type Pauses = { beforeMemorizationMs: number; beforeRecallMs: number };

	let {
		discipline,
		pauses,
		onpauses
	}: {
		discipline: DisciplineName;
		pauses: Pauses;
		/** Tells the launch screen which pauses are chosen, so both stay the same. */
		onpauses: (pauses: Pauses) => void;
	} = $props();

	const app = getApp();
	const sizes = [1, 2, 3, 4, 5];
	let saved = $state(false);

	const pattern = $derived(app.settings.current.groupPatternFor(discipline));
	const digits = [4, 2, 7, 9, 1, 8, 3, 6, 0, 5, 2, 4, 7, 1, 9];
	const cards: Card[] = [
		'AS',
		'KH',
		'TD',
		'7C',
		'2S',
		'QH',
		'9D',
		'4C',
		'JS',
		'5H',
		'8D',
		'3C',
		'TS',
		'AD',
		'6H'
	];
	const words = [
		'lune',
		'jardin',
		'table',
		'rivière',
		'cheval',
		'fenêtre',
		'nuage',
		'bateau',
		'montagne',
		'livre',
		'soleil',
		'pomme',
		'chemin',
		'étoile',
		'maison'
	];
	const input = $derived(viewOf(discipline).input);
	const preview = $derived.by(() => {
		const size = patternSize(pattern);
		if (input === 'text') {
			return splitGroup(words.slice(0, size), pattern)
				.map((subgroup) => subgroup.join(' '))
				.join(' · ');
		}
		if (input === 'placement') {
			return splitGroup(cards.slice(0, size), pattern)
				.map((subgroup) => subgroup.map(cardIndex).join(' '))
				.join(' · ');
		}
		return splitGroup(digits.slice(0, size), pattern)
			.map((subgroup) => subgroup.join(''))
			.join(' ');
	});

	async function save(change: () => Promise<void>) {
		saved = false;
		await app.ready;
		await change();
		saved = true;
	}

	/** Sets subgroup `index` to `value`; an empty value removes it and the ones after. */
	function changePattern(index: number, value: string) {
		const next = pattern.slice(0, index);
		if (value !== '') next.push(Number(value), ...pattern.slice(index + 1));
		void save(() => app.settings.setGroupPattern(discipline, next));
	}

	function changePauses(update: Partial<Pauses>) {
		const next = { ...pauses, ...update };
		onpauses(next);
		void save(() => app.settings.setPauses(discipline, next));
	}
</script>

<div class="row">
	<div>
		<span id="pattern-title" class="title">{m.settings_pattern()}</span>
		<p class="hint">
			{viewOf(discipline).patternHint()}
		</p>
	</div>
	<div class="pattern" role="group" aria-labelledby="pattern-title">
		{#each [0, 1, 2] as index (index)}
			<select
				aria-label={m.settings_pattern_group({ number: index + 1 })}
				value={pattern[index] ?? ''}
				disabled={index > pattern.length}
				onchange={(event) => changePattern(index, event.currentTarget.value)}
			>
				{#if index > 0}<option value="">—</option>{/if}
				{#each sizes as size (size)}
					<option value={size}>{size}</option>
				{/each}
			</select>
		{/each}
		<output class="preview" aria-label={m.settings_preview()}>{preview}</output>
	</div>
</div>

<div class="row pauses">
	<div>
		<span class="title">{m.settings_pauses()}</span>
		<p class="hint">{m.settings_pauses_hint()}</p>
	</div>
	<div class="pickers">
		<PausePicker
			label={m.settings_pause_before_memorization()}
			valueMs={pauses.beforeMemorizationMs}
			onchange={(ms: number) => changePauses({ beforeMemorizationMs: ms })}
		/>
		<PausePicker
			label={m.settings_pause_before_recall()}
			valueMs={pauses.beforeRecallMs}
			onchange={(ms: number) => changePauses({ beforeRecallMs: ms })}
		/>
	</div>
</div>

<p class="status" role="status">{saved ? m.settings_saved() : ''}</p>

<style>
	.row {
		display: flex;
		justify-content: space-between;
		align-items: center;
		gap: 2rem;
		padding: 1.5rem 0;
	}
	.row + .row {
		border-top: 1px solid var(--line);
	}
	.pauses {
		flex-direction: column;
		align-items: stretch;
	}
	.pickers {
		display: grid;
		gap: 1.5rem;
	}
	.title {
		display: block;
		font-weight: 700;
		font-size: 1.2rem;
	}
	.hint {
		margin: 0.25rem 0 0;
		color: var(--ink-muted);
	}
	.pattern {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 0.6rem;
	}
	.preview {
		min-width: 8rem;
		margin-left: 0.75rem;
		font-family: var(--font-digits);
		font-weight: 700;
		font-size: 1.6rem;
		white-space: pre-wrap;
	}
	select:disabled {
		opacity: 0.45;
	}
	select {
		min-width: 4.5rem;
		min-height: 3.5rem;
		padding: 0 1rem;
		border: 1.5px solid var(--line);
		border-radius: var(--radius);
		background: var(--sheet);
		color: var(--ink);
		font: inherit;
		font-family: var(--font-digits);
		font-size: 1.3rem;
		text-align: center;
	}
	.status {
		min-height: 1.5rem;
		margin: 0.5rem 0 0;
		color: var(--right);
	}
	@media (max-width: 760px) {
		.row {
			flex-direction: column;
			align-items: stretch;
		}
	}
</style>
