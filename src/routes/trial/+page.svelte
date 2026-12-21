<script lang="ts">
	import type { Card } from '#lib/domain/disciplines/cards.ts';
	import type { Digit } from '#lib/domain/disciplines/numbers.ts';
	import { goto } from '$app/navigation';
	import { resolve } from '$app/paths';
	import { onMount, tick } from 'svelte';
	import { getApp } from '#lib/app-container.ts';
	import AppHeader from '#lib/presentation/components/app-header.svelte';
	import type { AbandonChoice } from '#lib/application/trial-session.svelte.ts';
	import CardFace from '#lib/presentation/components/card-face.svelte';
	import CorrectedCopy from '#lib/presentation/components/corrected-copy.svelte';
	import FateDialog from '#lib/presentation/components/fate-dialog.svelte';
	import MemorizationCarousel from '#lib/presentation/components/memorization-carousel.svelte';
	import WordColumns from '#lib/presentation/components/word-columns.svelte';
	import TextRecall from '#lib/presentation/components/text-recall.svelte';
	import RecallGrid from '#lib/presentation/components/recall-grid.svelte';
	import PlayingCard from '#lib/presentation/components/playing-card.svelte';
	import PlacementRecall from '#lib/presentation/components/placement-recall.svelte';
	import { cardLabel } from '#lib/presentation/cards.ts';
	import { lookOf } from '#lib/presentation/disciplines.ts';
	import { viewOf } from '#lib/presentation/discipline-views.ts';
	import TrialHeader from '#lib/presentation/components/trial-header.svelte';
	import PauseCountdown from '#lib/presentation/components/pause-countdown.svelte';
	import TrialResult from '#lib/presentation/components/trial-result.svelte';
	import { formatClock, formatCountdown } from '#lib/presentation/format.ts';
	import { m } from '#lib/paraglide/messages.js';
	import { getLocale } from '#lib/paraglide/runtime.js';

	const session = getApp().session;
	const trial = $derived(session.current);

	// The stopwatch is read on the monotonic clock; this tick only refreshes the display.
	let now = $state(0);
	const memorizationElapsed = $derived.by(() => {
		void now;
		return trial?.phase === 'memorizing' ? trial.elapsedMs() : 0;
	});
	const recallRemaining = $derived.by(() => {
		void now;
		return trial?.phase === 'recalling' ? trial.format.recallMs - trial.elapsedMs() : 0;
	});
	const pauseRemaining = $derived.by(() => {
		void now;
		return trial?.phase === 'paused-before-memorization' || trial?.phase === 'paused-before-recall'
			? trial.countdown.remainingMs()
			: 0;
	});

	onMount(() => {
		if (!session.current) {
			void goto(resolve('/'));
			return;
		}
		let frame = requestAnimationFrame(function tick() {
			now = performance.now();
			frame = requestAnimationFrame(tick);
		});

		// Keep the screen on during the trial: 4 minutes of recall on a phone (technical constraints).
		let wakeLock: WakeLockSentinel | null = null;
		navigator.wakeLock
			?.request('screen')
			.then((lock) => (wakeLock = lock))
			.catch(() => {});

		// Tab hidden (another app, screen locked, tab closing): save now, not in 2 s (SEQ02).
		const saveWhenHidden = () => {
			if (document.visibilityState === 'hidden') session.saveNow();
		};
		document.addEventListener('visibilitychange', saveWhenHidden);

		return () => {
			cancelAnimationFrame(frame);
			void wakeLock?.release();
			document.removeEventListener('visibilitychange', saveWhenHidden);
		};
	});

	// How the answer is given (digits, placement, text) comes from the table of the disciplines.
	const view = $derived(trial ? viewOf(trial.discipline.name) : undefined);
	const typesDigits = $derived(view?.input === 'digits');
	const placesItems = $derived(view?.input === 'placement');
	const typesText = $derived(view?.input === 'text');
	// On a phone the recall of Words must fit above the system keyboard: the height of the visible
	// part of the screen (visualViewport, which the keyboard shrinks) and the top of the sheet go to
	// CSS variables; without the API, the sheet falls back to 100dvh.
	let visibleHeight = $state<number | undefined>();
	let sheetTop = $state(0);
	let recallSheet: HTMLElement | undefined = $state();
	function measureVisible() {
		const viewport = window.visualViewport;
		if (!viewport) return;
		// Pinch-zoom also resizes the visual viewport: nothing to do then.
		if (Math.abs(viewport.scale - 1) > 0.01) return;
		if (viewport.height < window.innerHeight - 100) window.scrollTo(0, 0);
		visibleHeight = viewport.height;
		if (recallSheet) sheetTop = recallSheet.getBoundingClientRect().top + window.scrollY;
		// The keyboard just opened or closed: the word being written stays in view.
		const active = document.activeElement as HTMLElement | null;
		if (active?.dataset.textCell !== undefined) {
			void tick().then(() => active.scrollIntoView({ block: 'nearest' }));
		}
	}
	// Only the recall of a text discipline (Words) fits the keyboard; Numbers and Cards are left alone.
	const fitsKeyboard = $derived(typesText && trial?.phase === 'recalling');
	$effect(() => {
		if (!fitsKeyboard) return;
		measureVisible();
		window.visualViewport?.addEventListener('resize', measureVisible);
		return () => window.visualViewport?.removeEventListener('resize', measureVisible);
	});
	$effect(() => {
		void recallSheet;
		if (fitsKeyboard) measureVisible();
	});

	const language = $derived(getLocale() === 'fr' ? 'fr' : 'en');
	/** The reserve of Cards is the deck, one suit after the other (RG03). */
	const suits = $derived([
		{ name: m.suit_spades(), symbol: '♠', red: false, start: 0, end: 13 },
		{ name: m.suit_hearts(), symbol: '♥', red: true, start: 13, end: 26 },
		{ name: m.suit_diamonds(), symbol: '♦', red: true, start: 26, end: 39 },
		{ name: m.suit_clubs(), symbol: '♣', red: false, start: 39, end: 52 }
	]);

	/** Abandon (CU05): during the first pause, nothing kept and back home (RG25); later, three choices. */
	function abandon() {
		session.abandon();
		if (!session.current) void goto(resolve('/'));
	}

	/** "Compter tel quel" shows the result; the two other choices go back home (RG23). */
	async function choose(choice: AbandonChoice) {
		await session.decide(choice);
		if (!session.current) await goto(resolve('/'));
	}

	// While the choice is pending, the steps stay on the phase the trial was abandoned in (mock-up 06).
	type Step = 'paused-before-memorization' | 'memorizing' | 'paused-before-recall' | 'recalling';
	let lastStep = $state<Step>('paused-before-memorization');
	$effect(() => {
		const phase = trial?.phase;
		if (phase && phase !== 'pending-decision' && phase !== 'completed') lastStep = phase;
	});

	function onkeydown(event: KeyboardEvent) {
		if (event.repeat && event.key !== 'ArrowRight' && event.key !== 'ArrowLeft') return;
		if (trial?.phase === 'paused-before-memorization' || trial?.phase === 'paused-before-recall') {
			if (event.key === 'Enter') {
				event.preventDefault();
				session.skipPause();
			}
		} else if (trial?.phase === 'memorizing') {
			const actions: Record<string, () => void> = {
				ArrowRight: () => session.next(),
				ArrowLeft: () => session.previous(),
				' ': () => session.toStart(),
				ArrowUp: () => session.toStart(),
				Enter: () => session.finishMemorization()
			};
			const action = actions[event.key];
			if (action) {
				event.preventDefault();
				action();
			}
		} else if (trial?.phase === 'recalling') {
			// The word fields (Words) handle their own keys (Enter, ↑, ↓); + and − are shortcuts there
			// too (RG10): the key does not write. Not during a composition (IME), not with Ctrl or ⌘
			// (browser zoom).
			if ((event.target as HTMLElement | null)?.dataset?.textCell !== undefined) {
				if (event.isComposing || event.ctrlKey || event.metaKey) return;
				if (event.key === '+') {
					event.preventDefault();
					session.insert();
				} else if (event.key === '-') {
					event.preventDefault();
					session.remove();
				}
				return;
			}
			// The hidden field of the grid handles its own input (touch screens).
			if ((event.target as HTMLElement | null)?.dataset?.recallField !== undefined) {
				if (event.key === 'ArrowRight' || event.key === 'ArrowLeft') event.preventDefault();
				else return;
			}
			const edits: Record<string, () => void> = {
				'+': () => session.insert(),
				'-': () => session.remove()
			};
			if (typesDigits) edits.Backspace = () => session.backspace();
			if (typesDigits && /^[0-9]$/.test(event.key)) {
				event.preventDefault();
				session.type(Number(event.key));
			} else if (edits[event.key]) {
				event.preventDefault();
				edits[event.key]();
			} else if (event.key === 'ArrowRight') {
				event.preventDefault();
				session.moveSelection(1);
			} else if (event.key === 'ArrowLeft') {
				event.preventDefault();
				session.moveSelection(-1);
			}
		}
	}
</script>

{#snippet digit(value: unknown)}{value}{/snippet}
{#snippet playingCard(code: unknown)}<PlayingCard code={code as Card} />{/snippet}
{#snippet cardFace(code: Card)}<CardFace {code} />{/snippet}

{#snippet heading()}
	<div class="sheet-head">
		<h1 id="recall-title">{m.recall_title()}</h1>
		<span>
			{view?.itemsLabel(trial?.items.length ?? 0)}
		</span>
	</div>
{/snippet}
{#snippet cardActions()}
	<div class="ends">
		<button class="button button-quiet abandon" type="button" onclick={abandon}>
			{m.abandon()}
		</button>
		<button
			class="button button-primary finished"
			type="button"
			onclick={() => session.finishRecall()}
		>
			{m.finished()}
		</button>
	</div>
{/snippet}

<svelte:head>
	<title>{view?.trialTitle() ?? m.numbers_trial()} — memory-trainer</title>
</svelte:head>

<svelte:window {onkeydown} />

{#if trial?.phase === 'completed'}
	<AppHeader band={lookOf(trial.discipline.name).edge} />
	<main class="result">
		<TrialResult
			score={trial.score}
			itemCount={trial.items.length}
			memorizationMs={trial.memorizationMs}
			recallMs={trial.recallMs}
			mode={trial.mode}
			discipline={trial.discipline.name}
			focus={trial.discipline.focus ?? null}
		/>
		<CorrectedCopy
			results={trial.results}
			pattern={trial.displayPattern}
			discipline={trial.discipline.name}
		/>
	</main>
{:else if trial}
	<TrialHeader
		discipline={trial.discipline.name}
		phase={trial.phase === 'pending-decision' ? lastStep : trial.phase}
		mode={trial.mode}
		compact={typesText && trial.phase === 'recalling'}
	>
		{#snippet status()}
			{#if trial.phase === 'memorizing' || trial.phase === 'recalling'}
				<!-- On a phone, abandoning is the ✕ of the header (mock-ups 04 and 05). -->
				<button class="close" type="button" aria-label={m.abandon()} onclick={abandon}>✕</button>
			{/if}
			{#if trial.phase === 'memorizing'}
				<span>
					{m.trial_group()} <strong>{session.groupIndex + 1}</strong>
					{m.trial_of({ count: session.groupCount })}
				</span>
				<span class="clock" data-testid="memorization-clock">
					{formatClock(memorizationElapsed, getLocale())}
				</span>
				<span>/ {formatCountdown(trial.format.memorizationMs)}</span>
			{:else if trial.phase === 'recalling'}
				<span>
					{typesText ? m.trial_word() : m.trial_cell()} <strong>{session.selected + 1}</strong>
					{m.trial_of({ count: trial.items.length })}
				</span>
				<span class="clock" data-testid="recall-countdown">{formatCountdown(recallRemaining)}</span>
				<span>{m.trial_left()}</span>
			{:else if trial.phase === 'paused-before-memorization' || trial.phase === 'paused-before-recall'}
				<button class="button button-quiet" type="button" onclick={abandon}>{m.abandon()}</button>
			{/if}
		{/snippet}
	</TrialHeader>

	<main
		class="trial"
		class:text-recall={typesText && trial.phase === 'recalling'}
		style:--disc={lookOf(trial.discipline.name).color}
	>
		{#if trial.phase === 'memorizing'}
			{#if placesItems}
				<MemorizationCarousel
					items={trial.items}
					pattern={session.displayPattern}
					groupIndex={session.groupIndex}
					item={playingCard}
					describe={(group: unknown[]) =>
						group.map((code) => cardLabel(code as Card, language)).join(', ')}
					itemWidth="clamp(3.4rem, 8vw, 7.5rem)"
					itemGap="clamp(0.3rem, 0.8vw, 0.9rem)"
				/>
			{:else if typesText}
				<WordColumns
					words={trial.items as string[]}
					pattern={session.displayPattern}
					groupIndex={session.groupIndex}
				/>
			{:else}
				<MemorizationCarousel
					items={trial.items}
					pattern={session.displayPattern}
					groupIndex={session.groupIndex}
					item={digit}
					describe={(group: unknown[]) => group.join(' ')}
				/>
			{/if}
			{#if !typesText}<p class="hint">{m.trial_slide_hint()}</p>{/if}

			<div class="touch-nav" aria-label={m.trial_navigation()}>
				<button class="button button-secondary" type="button" onclick={() => session.toStart()}>
					{m.trial_to_start()}
				</button>
				<button
					class="button button-secondary"
					type="button"
					aria-label={m.trial_previous_group()}
					onclick={() => session.previous()}
				>
					←
				</button>
				<button
					class="button button-secondary"
					type="button"
					aria-label={m.trial_next_group()}
					onclick={() => session.next()}
				>
					→
				</button>
			</div>
			<div class="actions">
				<button class="button button-quiet abandon" type="button" onclick={abandon}>
					{m.abandon()}
				</button>
				<button
					class="button button-primary finished"
					type="button"
					onclick={() => session.finishMemorization()}
				>
					{m.finished()}
				</button>
			</div>
			<p class="keys">
				<kbd>→</kbd>
				{m.keys_next_group()} <kbd>←</kbd>
				{m.keys_previous()} <kbd>{m.keys_space()}</kbd>
				{m.keys_to_start()}
				<kbd>{m.keys_enter()}</kbd>
				{m.keys_finish()}
			</p>
		{:else if trial.phase === 'recalling'}
			{#if placesItems}
				<PlacementRecall
					answers={session.answers as (Card | null)[]}
					reserve={session.reserve as (Card | null)[]}
					selected={session.selected}
					sections={suits}
					label={(code: Card) => cardLabel(code, language)}
					reserveTitle={viewOf(trial.discipline.name).reserveTitle?.() ?? ''}
					reserveHint={viewOf(trial.discipline.name).reserveHint?.() ?? ''}
					item={cardFace}
					{heading}
					actions={cardActions}
					onselect={(index: number) => session.select(index)}
					onplace={(code: Card) => session.place(code)}
					onsendback={(index: number) => session.sendBack(index)}
					oninsert={() => session.insert()}
					onremove={() => session.remove()}
				/>
			{:else}
				<section
					class="sheet"
					class:text={typesText}
					bind:this={recallSheet}
					style:--visible={visibleHeight === undefined ? undefined : `${visibleHeight}px`}
					style:--sheet-top="{sheetTop}px"
					aria-labelledby="recall-title"
				>
					{@render heading()}
					{#if typesText}
						<TextRecall
							answers={session.answers as (string | null)[]}
							selected={session.selected}
							onselect={(index: number) => session.select(index)}
							onwrite={(text: string) => session.write(text)}
							onnext={() => session.nextCell()}
							onprevious={() => session.previousCell()}
						/>
					{:else}
						<RecallGrid
							answers={session.answers as (Digit | null)[]}
							selected={session.selected}
							pattern={session.displayPattern}
							onselect={(index: number) => session.select(index)}
							ontype={(digit: number) => session.type(digit)}
							onbackspace={() => session.backspace()}
							oninsert={() => session.insert()}
							onremove={() => session.remove()}
						/>
					{/if}
					<div class="sheet-actions">
						{#if typesDigits || typesText}
							<!-- pointerdown keeps the focus in the hidden field: the touch keyboard stays open. -->
							<div class="edits">
								<button
									class="button button-secondary"
									type="button"
									aria-label={typesText ? undefined : m.recall_insert_cell()}
									onpointerdown={(event) => event.preventDefault()}
									onclick={() => session.insert()}
								>
									+ {m.recall_insert()}<span class="long">
										{typesText ? m.recall_insert_word_more() : m.recall_insert_more()}
									</span>
								</button>
								<button
									class="button button-secondary"
									type="button"
									aria-label={typesText ? undefined : m.recall_remove_cell()}
									onpointerdown={(event) => event.preventDefault()}
									onclick={() => session.remove()}
								>
									− {m.recall_remove()}<span class="long">
										{typesText ? m.recall_remove_word_more() : m.recall_remove_more()}
									</span>
								</button>
							</div>
						{/if}
						<div class="ends">
							<button class="button button-quiet abandon" type="button" onclick={abandon}>
								{m.abandon()}
							</button>
							<button
								class="button button-primary finished"
								type="button"
								onclick={() => session.finishRecall()}
							>
								{m.finished()}
							</button>
						</div>
					</div>
				</section>
			{/if}
			<p class="keys">
				{#if typesDigits}
					<kbd>0</kbd>–<kbd>9</kbd>
					{m.keys_type()} <kbd>⌫</kbd>
					{m.keys_erase()} <kbd>+</kbd>
					{m.keys_insert()} <kbd>−</kbd>
					{m.keys_remove()}
					{m.keys_change_cell()}
				{:else if typesText}
					<kbd>↓</kbd>
					<kbd>{m.keys_enter()}</kbd>
					{m.keys_next_word()} <kbd>↑</kbd>
					{m.keys_previous_word()}
					{m.keys_words_edit()}
				{:else}
					<kbd>+</kbd>
					{m.keys_insert()} <kbd>−</kbd>
					{m.keys_remove()}
					{m.keys_change_cell()}
					{m.keys_card_back()}
				{/if}
			</p>
		{:else if trial.phase === 'pending-decision'}
			<FateDialog
				title={m.abandon_title()}
				intro={m.abandon_intro()}
				countAsIsHint={m.abandon_count_hint()}
				onchoose={choose}
			/>
		{:else if trial.countdown.durationMs > 0}
			<!-- A 0 s pause shows nothing: the next phase starts directly (US23 CA4). -->
			<PauseCountdown
				discipline={trial.discipline.name}
				next={trial.phase === 'paused-before-memorization' ? 'memorization' : 'recall'}
				remainingMs={pauseRemaining}
				durationMs={trial.countdown.durationMs}
				onskip={() => session.skipPause()}
			/>
		{/if}
	</main>
{/if}

<style>
	.result {
		max-width: 110rem;
		margin: 0 auto;
		padding: 0 2.5rem 3rem;
	}
	.trial {
		padding: 3rem 2.5rem;
		max-width: 110rem;
		margin: 0 auto;
	}
	.clock {
		/* In the black header of the trial. */
		color: #ffffff;
		font-size: 2.6rem;
		font-weight: 700;
		font-variant-numeric: tabular-nums;
	}
	.hint {
		text-align: center;
		color: var(--ink-muted);
	}
	.actions {
		display: flex;
		justify-content: center;
		gap: 2rem;
		margin-top: 6rem;
	}
	.finished {
		min-width: 20rem;
		min-height: 4.25rem;
		font-size: 1.4rem;
	}
	.keys {
		display: flex;
		flex-wrap: wrap;
		justify-content: center;
		align-items: center;
		gap: 0.5rem;
		margin-top: 2rem;
		color: var(--ink-muted);
	}
	.touch-nav {
		display: none;
	}
	.sheet {
		padding: 2.5rem 2.75rem;
		background: var(--sheet);
		border: 1px solid var(--line);
		border-radius: 1.25rem;
		box-shadow: var(--shadow);
	}
	.sheet-head {
		display: flex;
		justify-content: space-between;
		align-items: baseline;
		margin-bottom: 1.75rem;
		color: var(--ink-muted);
	}
	.sheet-head h1 {
		color: var(--ink);
		font-size: 1.3rem;
	}
	.sheet-actions {
		display: flex;
		justify-content: space-between;
		align-items: center;
		gap: 1rem;
		flex-wrap: wrap;
		margin-top: 2rem;
		padding-top: 2rem;
		border-top: 1px solid var(--line);
	}
	.ends {
		margin-left: auto;
	}
	.edits,
	.ends {
		display: flex;
		align-items: center;
		gap: 0.75rem;
	}
	.close {
		display: none;
		padding: 0.25rem 0.5rem;
		border: none;
		background: none;
		color: #c9cde0;
		font-size: 1.6rem;
		cursor: pointer;
	}
	/* Touch screens: navigation buttons within thumb reach (wireframes). */
	@media (pointer: coarse) {
		.touch-nav {
			display: grid;
			grid-template-columns: 1fr 1fr 1fr;
			gap: 0.75rem;
			margin-top: 3rem;
		}
		.actions {
			margin-top: 1rem;
		}
		.finished {
			width: 100%;
			min-width: 0;
		}
		.keys {
			display: none;
		}
	}
	@media (max-width: 760px) {
		.trial {
			padding: 1.5rem 1rem;
		}
		.result {
			padding: 0 1rem 2rem;
		}
		.trial.text-recall {
			padding-top: 0.75rem;
			padding-bottom: 0;
		}
		.clock {
			font-size: 1.6rem;
		}
		.sheet {
			padding: 1.25rem 1rem;
		}
		/* Recall of Words: the sheet is as high as the visible screen, so the list (which scrolls),
		   the edit buttons and "Finished" all stay above the system keyboard. */
		.sheet.text {
			display: flex;
			flex-direction: column;
			box-sizing: border-box;
			height: calc(var(--visible, 100dvh) - var(--sheet-top, 0px) - 0.75rem);
			min-height: 12rem;
		}
		.sheet.text {
			padding: 0.75rem 0.75rem 0.75rem;
		}
		/* Kept for screen readers; the header already says "Word n of 50". */
		.sheet.text .sheet-head {
			position: absolute;
			width: 1px;
			height: 1px;
			overflow: hidden;
			clip-path: inset(50%);
			margin: 0;
		}
		.sheet.text .sheet-actions {
			flex: none;
			flex-wrap: nowrap;
			margin-top: 0.5rem;
			padding-top: 0.5rem;
		}
		.sheet.text .edits {
			flex: 2 1 0;
			min-width: 0;
			gap: 0.4rem;
		}
		.sheet.text .ends {
			flex: 1 1 0;
			min-width: 0;
			margin-left: 0;
		}
		.sheet.text .finished {
			width: 100%;
			min-width: 0;
			min-height: 3rem;
			font-size: 1rem;
		}
		.sheet.text .edits .button {
			flex: 1 1 0;
			min-width: 0;
			min-height: 3rem;
			padding-inline: 0.25rem;
			font-size: 0.95rem;
			white-space: nowrap;
		}
		/* On a phone, abandoning moves to the ✕ of the header (mock-ups 04 and 05). */
		.abandon {
			display: none;
		}
		.close {
			display: inline-block;
			margin-right: auto;
		}
		/* Mock-up 05 on a phone: two wide buttons, short labels. */
		.edits {
			flex: 1 1 100%;
		}
		.edits .button {
			flex: 1 1 0;
		}
		.long {
			display: none;
		}
	}
</style>
