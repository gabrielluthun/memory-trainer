import type { Digit } from '../domain/disciplines/numbers';
import type { Discipline, DisciplineName, Focus } from '../domain/disciplines/discipline';
import { Format } from '../domain/format';
import type { DisplayPattern } from '../domain/navigation/display-pattern';
import type { RandomSource } from '../domain/random';
import { PlacementRecall } from '../domain/recall/placement-recall';
import type { PositionedRecall } from '../domain/recall/recall-input';
import { SequenceRecall } from '../domain/recall/sequence-recall';
import { TextRecall } from '../domain/recall/text-recall';
import type { LaunchSettings, Settings } from '../domain/settings/settings';
import type { MonotonicClock } from '../domain/timing/timing';
import {
	PausedBeforeMemorization,
	type PreparationPauses,
	type CompletedTrial,
	type MemorizingTrial,
	type PausedBeforeRecall,
	type PendingDecision,
	type RecallingTrial
} from '../domain/trial/trial';
import type { DisciplineCatalog } from './discipline-catalog';
import type { Cancel, IdGenerator, Scheduler, TrialRepository, WallClock } from './ports';

export interface TrialSessionDependencies {
	catalog: DisciplineCatalog;
	clock: MonotonicClock;
	wallClock: WallClock;
	random: RandomSource;
	ids: IdGenerator;
	scheduler: Scheduler;
	repository: TrialRepository;
	/**
	 * The current settings, read at launch (US07 CA1bis); the pauses and launch settings chosen
	 * are kept there (RG25, US09 CA4).
	 */
	settings: {
		readonly current: Settings;
		setLaunch(
			discipline: DisciplineName,
			pauses: PreparationPauses,
			launch: LaunchSettings
		): Promise<void>;
	};
}

export type TrialPhase =
	| PausedBeforeMemorization<unknown, unknown>
	| MemorizingTrial<unknown, unknown>
	| PausedBeforeRecall<unknown, unknown>
	| RecallingTrial<unknown, unknown>
	| PendingDecision<unknown, unknown>
	| CompletedTrial<unknown, unknown>;

/** The phases saved on the device while they run (SEQ02). */
type OngoingPhase =
	| MemorizingTrial<unknown, unknown>
	| PausedBeforeRecall<unknown, unknown>
	| RecallingTrial<unknown, unknown>;

/** The ongoing trial is saved every 2 s: at most 2 s lost after an interruption (SEQ02). */
const SAVE_INTERVAL_MS = 2_000;

/** The three choices offered after an abandon (RG23). */
/** The writes of a focused trial: none. */
const NO_WRITES: Pick<TrialRepository, 'saveSnapshot' | 'deleteSnapshot' | 'close'> = {
	saveSnapshot: () => Promise.resolve(),
	deleteSnapshot: () => Promise.resolve(),
	close: () => Promise.resolve()
};

export type AbandonChoice = 'keep-out-of-stats' | 'count-as-is' | 'discard';

/**
 * Runs one trial from launch to closing (CU01 to CU04): chains the phases, stops memorization
 * and recall when their time is up, and closes the trial in the repository.
 * The rules live in the domain; this class only orchestrates and exposes state to the screens
 * (Svelte runes, ADR 0025).
 */
export class TrialSession {
	current = $state<TrialPhase | null>(null);
	answers = $state<unknown[]>([]);
	/** The cards still to place on a placement recall, null where already placed. */
	reserve = $state<unknown[]>([]);
	selected = $state(0);
	memorizationMs = $state<number | null>(null);
	/** Display pattern of the trial in progress, fixed at launch (RG11). */
	displayPattern = $state<DisplayPattern>([2]);
	groupIndex = $state(0);
	groupCount = $state(0);
	group = $state<unknown[]>([]);

	#cancelPending: Cancel | null = null;
	#cancelSaves: Cancel | null = null;
	/** The storing of the trial being closed, if any. */
	#closing: Promise<void> | null = null;
	/**
	 * Writes to the repository, one after the other: a save started before the trial is closed
	 * or erased can never land after it and bring it back.
	 */
	#writes: Promise<void> = Promise.resolve();
	/** The current trial is a focused training: it is never written (no save, no history). */
	#focused = false;

	constructor(private readonly deps: TrialSessionDependencies) {}

	/**
	 * US01, US09: a standard or custom trial of the named discipline, which must be playable.
	 * Without a choice, the last pauses and launch
	 * settings of the discipline are used (RG25, US09 CA4). Custom settings out of bounds are
	 * refused before anything starts (RG15). With a focus (focused training), only a part of the
	 * items is drawn, and the trial is never written: no save, no history, no upload.
	 */
	launch(
		name: DisciplineName,
		options: { pauses?: PreparationPauses; launch?: LaunchSettings; focus?: Focus } = {}
	): void {
		const { random, ids, wallClock, clock } = this.deps;
		const discipline = this.#discipline(name, options.focus);
		const current = this.deps.settings.current;
		const standard = discipline.standardFormat();
		const launch = options.launch ?? current.launchFor(discipline.name, standard);
		const format =
			launch.mode === 'custom'
				? Format.custom(
						launch.custom.itemCount,
						launch.custom.memorizationMs,
						discipline.maxCustomItems
					)
				: standard;
		this.#stopSaving();
		this.displayPattern = current.groupPatternFor(discipline.name);
		const pauses = options.pauses ?? current.pausesFor(discipline.name);
		this.#focused = discipline.focus != null;
		if (!this.#focused && (options.pauses || options.launch)) {
			// RG25, US09 CA4: proposed next time. Not worth blocking the trial.
			void this.deps.settings.setLaunch(discipline.name, pauses, launch).catch(() => {});
		}
		const paused = PausedBeforeMemorization.begin(
			{
				id: ids.next(),
				discipline,
				mode: launch.mode,
				format,
				pauses,
				displayPattern: this.displayPattern,
				// Words are in French only: no choice of language, whatever the settings hold.
				contentLanguage: discipline.name === 'words' ? 'fr' : null,
				items: discipline.draw(format.itemCount, random),
				startedAt: wallClock.now()
			},
			clock
		);
		this.#show(paused);
		this.#schedule(paused.countdown.remainingMs(), () => this.#startMemorization());
	}

	/** "Commencer maintenant": the next phase starts at once (US23 CA3). */
	skipPause(): void {
		if (this.current?.phase === 'paused-before-memorization') this.#startMemorization();
		else if (this.current?.phase === 'paused-before-recall') this.#startRecall();
	}

	/**
	 * Abandon during the pause before memorization: nothing was recorded, nothing is asked
	 * (US23 CA6, RG25). Abandoning later offers three choices and comes with US10.
	 */
	cancel(): void {
		if (this.current?.phase !== 'paused-before-memorization') return;
		this.#cancelPending?.();
		this.#cancelPending = null;
		this.current = null;
	}

	/**
	 * Abandon (CU05). During the first pause, nothing was recorded: the trial is dropped, nothing
	 * is asked (RG25). Later, the timers stop for good and the trial waits for a choice (RG23).
	 */
	abandon(): void {
		const trial = this.current;
		if (trial?.phase === 'paused-before-memorization') return this.cancel();
		if (
			trial?.phase !== 'memorizing' &&
			trial?.phase !== 'paused-before-recall' &&
			trial?.phase !== 'recalling'
		)
			return;
		// Saved as it stops: closing the tab before choosing makes it an interrupted trial (RG24).
		this.#stopSaving();
		this.#save(trial);
		this.#show(trial.abandon());
	}

	/** Saves the ongoing trial now, e.g. when the tab goes to the background (SEQ02). */
	saveNow(): void {
		const trial = this.current;
		if (
			trial?.phase === 'memorizing' ||
			trial?.phase === 'paused-before-recall' ||
			trial?.phase === 'recalling'
		)
			this.#save(trial);
	}

	/**
	 * The practitioner's choice after an abandon (RG23). "Compter tel quel" shows the result;
	 * the two others leave the trial. A stored trial is stored before anything changes on screen.
	 */
	async decide(choice: AbandonChoice): Promise<void> {
		const pending = this.current;
		if (pending?.phase !== 'pending-decision') return;
		const repository = this.#writer;
		if (choice === 'count-as-is') {
			const completed = pending.countAsIs();
			await this.#enqueue(() => repository.close(completed));
			this.#show(completed);
			return;
		}
		if (choice === 'keep-out-of-stats') {
			const excluded = pending.keepOutOfStats();
			await this.#enqueue(() => repository.close(excluded));
		} else await this.#enqueue(() => repository.deleteSnapshot(pending.id));
		this.current = null;
	}

	/** → : next group; twice quickly on the last group finishes the memorization (RG09). */
	next(): void {
		const memorizing = this.current;
		if (memorizing?.phase !== 'memorizing') return;
		if (memorizing.navigation.next() === 'finish') this.finishMemorization();
		else this.#syncNavigation(memorizing);
	}

	/** ← : previous group (RG09). */
	previous(): void {
		const memorizing = this.current;
		if (memorizing?.phase !== 'memorizing') return;
		memorizing.navigation.previous();
		this.#syncNavigation(memorizing);
	}

	/** Space or ↑ : back to the first group (RG09). */
	toStart(): void {
		const memorizing = this.current;
		if (memorizing?.phase !== 'memorizing') return;
		memorizing.navigation.toStart();
		this.#syncNavigation(memorizing);
	}

	finishMemorization(): void {
		const memorizing = this.current;
		if (memorizing?.phase !== 'memorizing') return;
		const paused = memorizing.finishMemorization();
		this.#show(paused);
		this.#save(paused);
		this.memorizationMs = paused.memorizationMs;
		this.#schedule(paused.countdown.remainingMs(), () => this.#startRecall());
	}

	type(digit: Digit): void {
		this.#editSequence((recall) => recall.type(digit));
	}

	/** Puts a card in the selected cell of a placement recall (Cards). */
	place(item: unknown): void {
		this.#editPlacement((recall) => recall.place(item));
	}

	/** Takes the card of a cell back to the reserve (Cards). */
	sendBack(index: number): void {
		this.#editPlacement((recall) => recall.sendBack(index));
	}

	/** Replaces the text of the selected cell of a text recall (Words). */
	write(text: string): void {
		this.#editText((recall) => recall.write(text));
	}

	/** Enter or ↓ on a text recall: the next cell (Words). */
	nextCell(): void {
		this.#editText((recall) => recall.next());
	}

	/** ↑ on a text recall: the previous cell (Words). */
	previousCell(): void {
		this.#editText((recall) => recall.previous());
	}

	/** Click or tap on a recall cell (RG10). */
	select(index: number): void {
		this.#editPositioned((recall) => recall.select(index));
	}

	/** Arrow keys on the recall grid; the selection stays inside the grid (RG10). */
	moveSelection(delta: number): void {
		const recalling = this.current;
		if (recalling?.phase !== 'recalling') return;
		const last = recalling.items.length - 1;
		const recall = this.#positionedRecall(recalling);
		recall.select(Math.min(last, Math.max(0, recall.selected + delta)));
		this.#syncRecall(recalling);
	}

	/** Backspace: erases the selected cell if filled, otherwise the one on its left (RG10, US08). */
	backspace(): void {
		this.#editSequence((recall) => recall.backspace());
	}

	/** + : inserts a blank cell at the selection (US08 CA2). */
	insert(): void {
		this.#editPositioned((recall) => recall.insert());
	}

	/** − : removes the selected cell (US08 CA2). */
	remove(): void {
		this.#editPositioned((recall) => recall.remove());
	}

	/** Format of a standard trial of the discipline, shown on the launch screen (RG01). */
	standardFormatOf(name: DisciplineName, focus?: Focus): Format {
		return this.#discipline(name, focus).standardFormat();
	}

	/** Most items of a custom trial of the discipline: 500 for Numbers, 52 for Cards, 200 for Words (RG15). */
	maxCustomItemsOf(name: DisciplineName, focus?: Focus): number {
		return this.#discipline(name, focus).maxCustomItems;
	}

	/** The discipline, limited to the focus if any; a focus it does not offer is a RangeError. */
	#discipline(name: DisciplineName, focus?: Focus): Discipline<unknown, unknown> {
		const discipline = this.deps.catalog.get(name);
		if (!focus) return discipline;
		if (!discipline.withFocus)
			throw new RangeError(`The ${name} discipline has no focused training`);
		return discipline.withFocus(focus);
	}

	/** Where the trial is written: nowhere for a focused trial, which never counts. */
	get #writer(): Pick<TrialRepository, 'saveSnapshot' | 'deleteSnapshot' | 'close'> {
		return this.#focused ? NO_WRITES : this.deps.repository;
	}

	/**
	 * Scores the trial, stores it, then shows the result (CU03 step 5): closing the tab once the
	 * result shows never loses the trial (ENF07). A second call while storing waits for the first.
	 */
	finishRecall(): Promise<void> {
		if (this.#closing) return this.#closing;
		const recalling = this.current;
		if (recalling?.phase !== 'recalling') return Promise.resolve();
		this.#cancelPending?.();
		this.#cancelPending = null;
		this.#stopSaving();
		const completed = recalling.finishRecall();
		const writer = this.#writer;
		this.#closing = this.#enqueue(() => writer.close(completed))
			.then(() => this.#show(completed))
			.finally(() => (this.#closing = null));
		return this.#closing;
	}

	#startMemorization(): void {
		const paused = this.current;
		if (paused?.phase !== 'paused-before-memorization') return;
		const memorizing = paused.startMemorization();
		this.#show(memorizing);
		// Saved from the start of memorization (decision CU01), then every 2 s.
		this.#save(memorizing);
		this.#startSaving();
		this.#syncNavigation(memorizing);
		this.#stopWhenTimeIsUp(
			() => memorizing.format.memorizationMs - memorizing.elapsedMs(),
			() => this.finishMemorization()
		);
	}

	#startRecall(): void {
		const paused = this.current;
		if (paused?.phase !== 'paused-before-recall') return;
		const recalling = paused.startRecall();
		this.#show(recalling);
		this.#save(recalling);
		this.#syncRecall(recalling);
		this.#stopWhenTimeIsUp(
			() => recalling.format.recallMs - recalling.elapsedMs(),
			() => void this.finishRecall()
		);
	}

	/** Timers can fire a little early: check the monotonic clock and wait again if needed. */
	#stopWhenTimeIsUp(remainingMs: () => number, stop: () => void): void {
		const check = () => {
			const left = remainingMs();
			if (left > 0) this.#schedule(left, check);
			else stop();
		};
		this.#schedule(remainingMs(), check);
	}

	/** A failed save is not worth stopping the trial: the next one, 2 s later, may succeed. */
	#save(trial: OngoingPhase): void {
		const snapshot = trial.snapshot();
		const writer = this.#writer;
		void this.#enqueue(() => writer.saveSnapshot(snapshot)).catch(() => {});
	}

	/** Saves whatever ongoing phase the trial is in, every 2 s, until it stops (SEQ02). */
	#startSaving(): void {
		const tick = () => {
			this.saveNow();
			this.#cancelSaves = this.deps.scheduler.after(SAVE_INTERVAL_MS, tick);
		};
		this.#cancelSaves = this.deps.scheduler.after(SAVE_INTERVAL_MS, tick);
	}

	#stopSaving(): void {
		this.#cancelSaves?.();
		this.#cancelSaves = null;
	}

	#enqueue(write: () => Promise<void>): Promise<void> {
		const run = this.#writes.then(write);
		this.#writes = run.catch(() => {});
		return run;
	}

	#show(phase: TrialPhase): void {
		this.#cancelPending?.();
		this.#cancelPending = null;
		this.current = phase;
	}

	#schedule(delayMs: number, task: () => void): void {
		this.#cancelPending = this.deps.scheduler.after(delayMs, task);
	}

	#syncNavigation(memorizing: MemorizingTrial<unknown, unknown>): void {
		this.groupIndex = memorizing.navigation.current;
		this.groupCount = memorizing.navigation.groupCount;
		this.group = memorizing.currentGroup();
	}

	/** Applies a gesture to the recall grid, only during the recall, then refreshes the screen. */
	#edit<Recall>(
		access: (recalling: RecallingTrial<unknown, unknown>) => Recall,
		change: (recall: Recall) => void
	): void {
		const recalling = this.current;
		if (recalling?.phase !== 'recalling') return;
		change(access(recalling));
		this.#syncRecall(recalling);
	}

	#editPositioned(change: (recall: PositionedRecall<unknown>) => void): void {
		this.#edit((recalling) => this.#positionedRecall(recalling), change);
	}

	#editSequence(change: (recall: SequenceRecall) => void): void {
		this.#edit((recalling) => this.#sequenceRecall(recalling), change);
	}

	#editText(change: (recall: TextRecall) => void): void {
		this.#edit((recalling) => this.#textRecall(recalling), change);
	}

	#editPlacement(change: (recall: PlacementRecall<unknown>) => void): void {
		this.#edit((recalling) => this.#placementRecall(recalling), change);
	}

	/** The recall of any discipline whose cells are selected by position (Numbers, Cards, Words). */
	#positionedRecall(recalling: RecallingTrial<unknown, unknown>): PositionedRecall<unknown> {
		const recall = recalling.recall;
		if (
			!(recall instanceof SequenceRecall) &&
			!(recall instanceof PlacementRecall) &&
			!(recall instanceof TextRecall)
		) {
			throw new Error(
				`The ${recalling.disciplineName} recall is not a sequence recall, a placement recall nor a text recall`
			);
		}
		return recall as PositionedRecall<unknown>;
	}

	/** The grid of a sequence discipline (Numbers): digits typed one after the other. */
	#sequenceRecall(recalling: RecallingTrial<unknown, unknown>): SequenceRecall {
		if (!(recalling.recall instanceof SequenceRecall)) {
			throw new Error(`The ${recalling.disciplineName} recall is not a sequence recall`);
		}
		return recalling.recall;
	}

	/** The grid of a placement discipline (Cards): items taken from a reserve. */
	#placementRecall(recalling: RecallingTrial<unknown, unknown>): PlacementRecall<unknown> {
		if (!(recalling.recall instanceof PlacementRecall)) {
			throw new Error(`The ${recalling.disciplineName} recall is not a placement recall`);
		}
		return recalling.recall;
	}

	/** The grid of a text discipline (Words): a word typed in each cell. */
	#textRecall(recalling: RecallingTrial<unknown, unknown>): TextRecall {
		if (!(recalling.recall instanceof TextRecall)) {
			throw new Error(`The ${recalling.disciplineName} recall is not a text recall`);
		}
		return recalling.recall;
	}

	#syncRecall(recalling: RecallingTrial<unknown, unknown>): void {
		this.answers = recalling.recall.answers();
		this.selected = this.#positionedRecall(recalling).selected;
		this.reserve = recalling.recall instanceof PlacementRecall ? recalling.recall.available() : [];
	}
}
