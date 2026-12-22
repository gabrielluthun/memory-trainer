<script lang="ts">
	/**
	 * The settings of one discipline (RG11, ADR 0027): the display pattern with its preview, and the
	 * preparation pauses, and the focused training (only a part of the items, never counted). Opened
	 * from the launch screen of the discipline.
	 */
	import { getApp } from '#lib/app-container.ts';
	import PausePicker from '#lib/presentation/components/pause-picker.svelte';
	import { patternSize, splitGroup } from '#lib/domain/navigation/display-pattern.ts';
	import type { DisciplineName, Focus, Suit } from '#lib/domain/disciplines/discipline.ts';
	import { SUITS, SUIT_SYMBOLS } from '#lib/presentation/focus.ts';
	import { m } from '#lib/paraglide/messages.js';
	import { viewOf } from '#lib/presentation/discipline-views.ts';
	import { cardIndex } from '#lib/presentation/cards.ts';
	import type { Card } from '#lib/domain/disciplines/cards.ts';

	type Pauses = { beforeMemorizationMs: number; beforeRecallMs: number };

	let {
		discipline,
		pauses,
		onpauses,
		focus,
		onfocus
	}: {
		discipline: DisciplineName;
		pauses: Pauses;
		/** Tells the launch screen which pauses are chosen, so both stay the same. */
		onpauses: (pauses: Pauses) => void;
		/** The focused training chosen on the launch screen, null for the whole discipline. */
		focus: Focus | null;
		/** Tells the launch screen the focus chosen. It is never stored: it is not a setting. */
		onfocus: (focus: Focus | null) => void;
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

	const focusKind = $derived(viewOf(discipline).focus);
	const tens = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9];

	// No focus is the whole discipline: tens 0 to 9 (00 to 99), all four suits. Anything narrower
	// is a focused training, never counted.
	const tensRange = $derived(focus?.kind === 'tens' ? focus : { from: 0, to: 9 });
	const chosenSuits = $derived(focus?.kind === 'suits' ? focus.suits : SUITS);

	function changeTens(update: { from?: number; to?: number }) {
		const from = update.from ?? tensRange.from;
		// The end never comes before the start: it follows the start up when needed.
		const to = Math.max(update.to ?? tensRange.to, from);
		onfocus(from === 0 && to === 9 ? null : { kind: 'tens', from, to });
	}

	/** Adds or removes a suit; the last suit left cannot be removed. */
	function toggleSuit(suit: Suit) {
		const chosen = chosenSuits.includes(suit)
			? chosenSuits.filter((other) => other !== suit)
			: SUITS.filter((other) => other === suit || chosenSuits.includes(other));
		if (chosen.length === 0) return;
		onfocus(chosen.length === SUITS.length ? null : { kind: 'suits', suits: chosen });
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

{#if focusKind}
	<div class="row focus">
		<div>
			<span id="focus-title" class="title">{m.focus_title()}</span>
			<p class="hint">{m.focus_hint()}</p>
		</div>
		<div class="focus-choice" role="group" aria-labelledby="focus-title">
			{#if focusKind === 'tens'}
				<div class="tens">
					<label>
						{m.focus_tens_from()}
						<select
							value={tensRange.from}
							onchange={(event) => changeTens({ from: Number(event.currentTarget.value) })}
						>
							{#each tens as ten (ten)}<option value={ten}>{ten}0</option>{/each}
						</select>
					</label>
					<label>
						{m.focus_tens_to()}
						<select
							value={tensRange.to}
							onchange={(event) => changeTens({ to: Number(event.currentTarget.value) })}
						>
							{#each tens as ten (ten)}
								<option value={ten} disabled={ten < tensRange.from}>{ten}9</option>
							{/each}
						</select>
					</label>
				</div>
			{:else if focusKind === 'suits'}
				<div class="suits" role="group" aria-label={m.focus_suits()}>
					{#each SUITS as suit (suit)}
						<button
							type="button"
							class="suit"
							class:red={suit === 'H' || suit === 'D'}
							aria-pressed={chosenSuits.includes(suit)}
							onclick={() => toggleSuit(suit)}
						>
							{SUIT_SYMBOLS[suit]}
						</button>
					{/each}
				</div>
			{/if}
		</div>
	</div>
{/if}

<p class="status" role="status">{saved ? m.settings_saved() : ''}</p>

<style>
	.row {
		display: flex;
		justify-content: space-between;
		align-items: center;
		gap: var(--s-5);
		padding: var(--s-4) 0;
	}
	.row + .row {
		border-top: 1px solid var(--border-subtle);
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
		font-weight: 600;
	}
	.hint {
		margin: 2px 0 0;
		color: var(--text-secondary);
		font-size: var(--fs-label);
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
		font-family: var(--font-mono);
		font-weight: 500;
		font-size: 1.4rem;
		font-variant-numeric: tabular-nums;
		white-space: pre-wrap;
	}
	select:disabled {
		opacity: 0.45;
	}
	.focus-choice {
		display: grid;
		gap: 0.9rem;
		justify-items: start;
	}
	.tens {
		display: flex;
		gap: 1rem;
	}
	.tens label {
		display: flex;
		align-items: center;
		gap: 0.5rem;
	}
	.suits {
		display: flex;
		gap: 0.6rem;
	}
	.suit {
		min-width: 3.5rem;
		min-height: 3.25rem;
		border: 1px solid var(--border-strong);
		border-radius: var(--r-2);
		background: var(--surface-raised);
		color: var(--ink-black);
		font-size: 1.5rem;
		cursor: pointer;
	}
	/* The suits keep the two inks of the cards; the choice is said by the action colour. */
	.suit.red {
		color: var(--ink-red);
	}
	.suit[aria-pressed='true'] {
		border-color: var(--accent);
		background: var(--accent-wash);
		box-shadow: inset 0 0 0 1px var(--accent);
	}
	select {
		min-width: 4.5rem;
		min-height: 3rem;
		padding: 0 var(--s-3);
		border: 1px solid var(--border-strong);
		border-radius: var(--r-2);
		background: var(--surface-raised);
		color: var(--text-primary);
		font: inherit;
		font-family: var(--font-mono);
		font-size: 1.1rem;
		text-align: center;
	}
	.status {
		min-height: 1.5rem;
		margin: 0.5rem 0 0;
		color: var(--status-correct);
	}
	@media (max-width: 760px) {
		.row {
			flex-direction: column;
			align-items: stretch;
		}
	}
</style>
