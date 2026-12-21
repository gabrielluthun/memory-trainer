<script lang="ts">
	import { resolve } from '$app/paths';
	import { goto } from '$app/navigation';
	import { page } from '$app/state';
	import { getApp } from '#lib/app-container.ts';
	import { onMount } from 'svelte';
	import AppHeader from '#lib/presentation/components/app-header.svelte';
	import DisciplineSettings from '#lib/presentation/components/discipline-settings.svelte';
	import PausePicker from '#lib/presentation/components/pause-picker.svelte';
	import type { DisciplineName, Focus } from '#lib/domain/disciplines/discipline.ts';
	import { focusFromParam, focusLabel } from '#lib/presentation/focus.ts';
	import { CUSTOM_LIMITS } from '#lib/domain/format.ts';
	import type { Mode } from '#lib/domain/trial/trial.ts';
	import {
		formatDurationField,
		parseDurationField,
		stepDown,
		stepUp
	} from '#lib/presentation/custom-duration.ts';
	import { viewOf } from '#lib/presentation/discipline-views.ts';
	import { lookOf } from '#lib/presentation/disciplines.ts';
	import { formatCountdown } from '#lib/presentation/format.ts';
	import { m } from '#lib/paraglide/messages.js';

	// The discipline is a playable one (+page.ts). SvelteKit reuses the page between two addresses
	// of the same route, so the page mounts this screen again under a key: the name, the proposed
	// settings and the mode asked in the address do not change during the life of the screen.
	let { discipline }: { discipline: DisciplineName } = $props();
	const app = getApp();
	// Focused training (only a part of the items, never counted): never stored, it starts off at
	// each visit; "Rejouer" brings it back through the address (?focus=tens-2-4).
	// svelte-ignore state_referenced_locally
	let focus = $state<Focus | null>(
		focusFromParam(page.url.searchParams.get('focus'), viewOf(discipline).focus)
	);
	const standard = $derived(app.session.standardFormatOf(discipline, focus ?? undefined));
	const maxItems = $derived(app.session.maxCustomItemsOf(discipline, focus ?? undefined));
	// svelte-ignore state_referenced_locally
	const texts = viewOf(discipline).launch;
	let starting = $state(false);
	let startError = $state(false);

	// The last pauses, mode and custom settings last used are proposed for the discipline (RG25, US09 CA4).
	// svelte-ignore state_referenced_locally
	let pauses = $state(app.settings.current.pausesFor(discipline));
	let mode = $state<Mode>('standard');
	let itemCountText = $state('');
	let durationText = $state('');
	let changed = false;

	function proposeLastLaunch() {
		const launch = app.settings.current.launchFor(discipline, standard);
		pauses = app.settings.current.pausesFor(discipline);
		mode = launch.mode;
		itemCountText = String(launch.custom.itemCount);
		durationText = formatDurationField(launch.custom.memorizationMs / 1_000);
		// "Mode personnalisé" on a card of the Disciplines page opens the launch in that mode.
		if (page.url.searchParams.get('mode') === 'custom') mode = 'custom';
	}
	proposeLastLaunch();

	onMount(() => {
		// The stored settings may load after a first click: never overwrite a choice just made.
		void app.ready.then(() => {
			if (!changed) proposeLastLaunch();
		});
	});

	let settingsDialog: HTMLDialogElement | undefined = $state();
	let settingsButton: HTMLButtonElement | undefined = $state();
	// svelte-ignore state_referenced_locally
	const disciplineName = discipline.charAt(0).toUpperCase() + discipline.slice(1);

	function openSettings() {
		settingsDialog?.showModal();
	}

	// Escape closes the dialog natively; the focus goes back to the button either way.
	function closeSettings() {
		settingsDialog?.close();
		settingsButton?.focus();
	}

	function choosePauses(update: Partial<typeof pauses>) {
		changed = true;
		pauses = { ...pauses, ...update };
	}

	function chooseMode(chosen: Mode) {
		changed = true;
		mode = chosen;
	}

	// Custom settings (RG15): 1 to 500 digits (52 cards, 200 words), 0:01 to 60:00, whole seconds.
	const itemCount = $derived.by(() => {
		const count = /^\d{1,3}$/.test(itemCountText.trim()) ? Number(itemCountText) : NaN;
		return count >= CUSTOM_LIMITS.minItems && count <= maxItems ? count : null;
	});
	const durationS = $derived(parseDurationField(durationText));
	const customValid = $derived(itemCount !== null && durationS !== null);
	const canStart = $derived(mode === 'standard' || customValid);

	/** − and + by a step that grows with the time (ADR 0028). */
	function stepDuration(step: (seconds: number) => number) {
		changed = true;
		durationText = formatDurationField(step(durationS ?? standard.memorizationMs / 1_000));
	}

	/** A readable time is shown back as m:ss ("90" becomes "1:30"). */
	function tidyDuration() {
		if (durationS !== null) durationText = formatDurationField(durationS);
	}

	const format = $derived(
		mode === 'custom' && customValid
			? {
					itemCount: itemCount ?? 0,
					memorizationMs: (durationS ?? 0) * 1_000,
					recallMs: standard.recallMs
				}
			: standard
	);

	// Derived: the texts are messages, so the plan follows the language too (ADR 0029).
	const pauseHint = (ms: number) => (ms === 0 ? m.launch_no_pause() : texts.hiddenInPlan());
	const steps = $derived([
		{
			name: m.step_pause(),
			hint: pauseHint(pauses.beforeMemorizationMs),
			value: `${pauses.beforeMemorizationMs / 1_000} s`
		},
		{
			name: m.step_memorization(),
			hint: m.launch_stop_anytime(),
			value: formatCountdown(format.memorizationMs)
		},
		{
			name: m.step_pause(),
			hint: pauseHint(pauses.beforeRecallMs),
			value: `${pauses.beforeRecallMs / 1_000} s`
		},
		{
			name: m.step_recall(),
			hint: texts.recallInOrder(),
			value: formatCountdown(format.recallMs)
		}
	]);

	async function start() {
		if (starting || !canStart) return;
		starting = true;
		startError = false;
		try {
			await app.ready;
			// In standard mode, the custom settings kept are the last valid ones (US09 CA4). One
			// received from another device may be out of the bounds: the launch then refuses it.
			const last = app.settings.current.launchFor(discipline, standard).custom;
			const custom = customValid
				? { itemCount: itemCount ?? 0, memorizationMs: (durationS ?? 0) * 1_000 }
				: last;
			try {
				app.session.launch(discipline, {
					pauses,
					launch: { mode, custom },
					focus: focus ?? undefined
				});
			} catch {
				startError = true;
				return;
			}
			await goto(resolve('/trial'));
		} finally {
			starting = false;
		}
	}

	function onkeydown(event: KeyboardEvent) {
		// Enter inside the settings dialog must not start the trial, nor on a control
		// that has its own action (the Start button itself keeps starting it).
		if (event.key !== 'Enter' || event.repeat || settingsDialog?.open) return;
		const target = event.target instanceof Element ? event.target : null;
		const control = target?.closest('button, a[href], select, textarea, input, summary');
		// The text fields of the custom mode have no action of their own: Enter starts the trial.
		const startsTrial =
			!control ||
			control.classList.contains('start') ||
			(control instanceof HTMLInputElement && control.type === 'text');
		if (startsTrial) {
			event.preventDefault();
			void start();
		}
	}
</script>

<svelte:head>
	<title>{m.launch_title({ discipline: disciplineName })} — Mnemora</title>
</svelte:head>

<svelte:window {onkeydown} />

<AppHeader />

<main class="launch">
	<a class="back" href={resolve('/')}><span aria-hidden="true">‹</span> {m.home()}</a>
	<div class="title">
		<span class="glyph" aria-hidden="true">{lookOf(discipline).glyph}</span>
		<h1>{m.launch_title({ discipline: disciplineName })}</h1>
	</div>
	<button
		bind:this={settingsButton}
		class="button button-secondary settings-button"
		type="button"
		aria-label={m.discipline_settings_title({ discipline: disciplineName })}
		onclick={openSettings}
	>
		{m.launch_settings()}
	</button>

	<dialog
		bind:this={settingsDialog}
		aria-labelledby="discipline-settings-title"
		onclose={() => settingsButton?.focus()}
	>
		<h2 id="discipline-settings-title">
			{m.discipline_settings_title({ discipline: disciplineName })}
		</h2>
		<DisciplineSettings
			{discipline}
			{pauses}
			onpauses={(next: typeof pauses) => {
				changed = true;
				pauses = next;
			}}
			{focus}
			onfocus={(next: Focus | null) => (focus = next)}
		/>
		<button class="button button-secondary" type="button" onclick={closeSettings}>
			{m.update_close()}
		</button>
	</dialog>

	{#if focus}
		<p class="focus-note" role="status">{m.focus_note({ part: focusLabel(focus) })}</p>
	{/if}

	<div class="columns">
		<section aria-labelledby="mode-title">
			<h2 id="mode-title" class="label">{m.launch_mode()}</h2>
			<div class="mode" role="radiogroup" aria-labelledby="mode-title">
				{#each [['standard', m.mode_standard], ['custom', m.mode_custom]] as const as [value, label] (value)}
					<button
						type="button"
						role="radio"
						aria-checked={mode === value}
						class:selected={mode === value}
						onclick={() => chooseMode(value)}
					>
						{label()}
					</button>
				{/each}
			</div>
			<p class="hint">
				{#if mode === 'standard'}
					{texts.standardHint({
						count: standard.itemCount,
						memorization: standard.memorizationMs / 60_000,
						recall: standard.recallMs / 60_000
					})}
				{:else}
					{texts.customHint()}
				{/if}
			</p>

			<fieldset class="custom" disabled={mode !== 'custom'} aria-label={m.launch_custom_settings()}>
				<div class="field">
					<label for="item-count">
						{texts.itemCountLabel()}
					</label>
					<input
						id="item-count"
						type="text"
						inputmode="numeric"
						autocomplete="off"
						aria-invalid={mode === 'custom' && itemCount === null}
						aria-describedby="item-count-error"
						bind:value={itemCountText}
						oninput={() => (changed = true)}
					/>
				</div>
				{#if mode === 'custom' && itemCount === null}
					<p class="error" id="item-count-error">
						{texts.itemCountError(maxItems)}
					</p>
				{/if}
				<div class="field">
					<label for="duration">{m.launch_duration()}</label>
					<div class="stepper">
						<button
							type="button"
							class="step"
							aria-label={m.launch_duration_down()}
							onclick={() => stepDuration(stepDown)}
						>
							−
						</button>
						<input
							id="duration"
							type="text"
							autocomplete="off"
							aria-invalid={mode === 'custom' && durationS === null}
							aria-describedby="duration-error"
							bind:value={durationText}
							oninput={() => (changed = true)}
							onblur={tidyDuration}
						/>
						<button
							type="button"
							class="step"
							aria-label={m.launch_duration_up()}
							onclick={() => stepDuration(stepUp)}
						>
							+
						</button>
					</div>
				</div>
				{#if mode === 'custom' && durationS === null}
					<p class="error" id="duration-error">{m.launch_duration_error()}</p>
				{/if}
				<p class="note">{m.launch_custom_recall_note()}</p>
			</fieldset>

			<div class="pauses">
				<PausePicker
					label={m.launch_pause_before_memorization()}
					valueMs={pauses.beforeMemorizationMs}
					onchange={(ms: number) => choosePauses({ beforeMemorizationMs: ms })}
				/>
				<PausePicker
					label={m.launch_pause_before_recall()}
					valueMs={pauses.beforeRecallMs}
					onchange={(ms: number) => choosePauses({ beforeRecallMs: ms })}
				/>
				<p class="hint">{m.launch_last_settings_hint({ discipline: disciplineName })}</p>
			</div>
		</section>

		<section class="plan" aria-labelledby="plan-title">
			<div class="sheet">
				<h2 id="plan-title">{m.launch_plan()}</h2>
				<ol>
					{#each steps as step, index (index)}
						<li>
							<div>
								<strong>{step.name}</strong>
								<span>{step.hint}</span>
							</div>
							<span class="value">{step.value}</span>
						</li>
					{/each}
				</ol>
			</div>
			<button
				class="button button-primary start"
				type="button"
				onclick={start}
				disabled={starting || !canStart}
			>
				{m.launch_start()}
			</button>
			{#if startError}
				<p class="error centered" role="alert">{m.launch_start_error()}</p>
			{/if}
			<p class="hint centered">{m.launch_enter_to_start()}</p>
		</section>
	</div>
</main>

<style>
	.focus-note {
		margin: 0 0 1.5rem;
		padding: 0.75rem 1rem;
		border-left: 4px solid var(--text-primary);
		border-radius: var(--r-2);
		background: var(--accent-wash);
		font-weight: 600;
	}
	.launch {
		max-width: 80rem;
		padding: 2.5rem;
	}
	.settings-button {
		margin-bottom: 2rem;
	}
	dialog {
		width: min(42rem, calc(100% - 2rem));
		padding: 1.5rem 2rem;
		border: 1px solid var(--border-subtle);
		border-radius: var(--r-3);
		background: var(--surface-elevated);
		color: var(--text-primary);
	}
	dialog::backdrop {
		background: color-mix(in srgb, var(--text-primary) 45%, transparent);
	}
	.back {
		color: var(--text-secondary);
		text-decoration: none;
		font-size: 1.1rem;
	}
	.title {
		display: flex;
		align-items: center;
		gap: var(--s-4);
		margin: var(--s-6) 0 var(--s-5);
	}
	.glyph {
		display: grid;
		flex: none;
		place-items: center;
		width: 3.5rem;
		height: 3.5rem;
		border-radius: var(--r-2);
		background: var(--text-primary);
		color: var(--surface-canvas);
		font: 600 1.1rem var(--font-mono);
	}
	h1 {
		margin: 0;
		font-size: var(--fs-display-m);
	}
	.columns {
		display: grid;
		grid-template-columns: 1fr 1fr;
		gap: 5rem;
		align-items: start;
	}
	.label {
		font-size: 1.1rem;
		margin-bottom: 0.75rem;
	}
	.mode {
		display: grid;
		grid-template-columns: 1fr 1fr;
		padding: 0.35rem;
		border: 1px solid var(--border-subtle);
		border-radius: var(--r-3);
		background: var(--surface-sunken);
	}
	.mode button {
		min-height: 3.25rem;
		border: 0;
		border-radius: var(--r-2);
		background: transparent;
		color: var(--text-secondary);
		font: inherit;
		font-weight: 600;
		cursor: pointer;
	}
	.mode button.selected {
		background: var(--surface-elevated);
		color: var(--text-primary);
		box-shadow: var(--elev-1);
	}
	.hint {
		margin: 0.75rem 0 0;
		color: var(--text-secondary);
		font-size: 0.95rem;
	}
	.custom {
		display: grid;
		/* A fieldset never shrinks below its content by default: it would widen the page on a phone. */
		min-width: 0;
		margin: 2rem 0 0;
		padding: 0.5rem 2rem 1.25rem;
		border: 1px dashed var(--border-strong);
		border-radius: var(--r-3);
		background: var(--surface-sunken);
	}
	.custom:disabled {
		opacity: 0.6;
	}
	.field {
		display: flex;
		flex-wrap: wrap;
		justify-content: space-between;
		align-items: center;
		gap: 1rem;
		padding: 1.1rem 0;
		border-bottom: 1px solid var(--border-subtle);
	}
	.field label {
		color: var(--text-secondary);
		font-size: 1.15rem;
	}
	.field input {
		width: 8rem;
		min-height: 3.25rem;
		padding: 0 1rem;
		border: 1.5px solid var(--border-subtle);
		border-radius: var(--r-2);
		background: var(--surface-elevated);
		color: var(--text-primary);
		font-family: var(--font-mono);
		font-size: 1.3rem;
		text-align: right;
	}
	.field input[aria-invalid='true'] {
		border-color: var(--status-error);
	}
	.stepper {
		display: flex;
		align-items: center;
		gap: 0.5rem;
	}
	.step {
		width: 3.25rem;
		min-height: 3.25rem;
		border: 1.5px solid var(--border-subtle);
		border-radius: var(--r-2);
		background: var(--surface-elevated);
		color: var(--text-primary);
		font-size: 1.4rem;
		font-weight: 700;
		cursor: pointer;
	}
	.custom:disabled .step {
		cursor: not-allowed;
	}
	.error {
		margin: 0.5rem 0 0;
		color: var(--status-error);
		font-size: 0.95rem;
	}
	.note {
		margin: 1rem 0 0;
		color: var(--text-secondary);
		font-size: 0.95rem;
	}
	.pauses {
		display: grid;
		gap: 2rem;
		margin-top: 2.5rem;
	}
	.pauses .hint {
		margin-top: -1rem;
	}
	.centered {
		text-align: center;
	}
	.sheet {
		padding: 1.75rem 2.5rem;
		border: 1px solid var(--border-subtle);
		border-radius: var(--r-3);
		background: var(--surface-elevated);
		box-shadow: var(--elev-1);
	}
	.sheet h2 {
		font-size: 1.15rem;
	}
	ol {
		margin: 0;
		padding: 0;
		list-style: none;
	}
	li {
		display: flex;
		justify-content: space-between;
		align-items: center;
		gap: 1rem;
		padding: 1.1rem 0;
		border-bottom: 1px solid var(--border-subtle);
	}
	li:last-child {
		border-bottom: 0;
	}
	li strong {
		display: block;
		font-size: 1.15rem;
	}
	li span {
		color: var(--text-secondary);
		font-size: 0.95rem;
	}
	li .value {
		color: var(--text-primary);
		font-family: var(--font-mono);
		font-size: 1.4rem;
		font-weight: 500;
		font-variant-numeric: tabular-nums;
	}
	.start {
		width: 100%;
		margin-top: 1.5rem;
		min-height: 4rem;
		font-size: 1.3rem;
	}
	@media (max-width: 900px) {
		.launch {
			padding: 1.5rem 1rem;
		}
		h1 {
			font-size: var(--fs-title);
		}
		.title {
			margin: var(--s-4) 0;
		}
		.glyph {
			width: 2.75rem;
			height: 2.75rem;
			font-size: 0.9rem;
		}
		.columns {
			grid-template-columns: 1fr;
			gap: 2rem;
		}
		.sheet {
			padding: 1.25rem 1.5rem;
		}
		.custom {
			padding: 0.25rem 1.25rem 1rem;
		}
		.field input {
			width: 6.5rem;
		}
		.stepper input {
			width: 5.5rem;
		}
	}
</style>
