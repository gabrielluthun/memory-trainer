import type { Digit } from '../../domain/disciplines/numbers';
import Dexie, { type EntityTable } from 'dexie';
import type { SettingsData } from '../../domain/settings/settings';
import type { TrialSnapshot } from '../../domain/trial/trial';
import type { TrialRecord } from '../trial-mapper';

/** A trial waiting to be sent to the database (SEQ05). */
export interface OutboxEntry {
	trial_id: string;
}

/**
 * The ongoing trial, saved every 2 s (SEQ02): one record at most, under a fixed key. It only
 * lives on the device and is never sent (CU06).
 */
export interface OngoingRecord extends TrialSnapshot<Digit, Digit> {
	slot: 'current';
}

/** The settings of the device: one record, under a fixed key. */
export interface SettingsRecord extends SettingsData {
	id: 'device';
	/** Changed on this device and not sent yet (SEQ05); missing before US21, so to send. */
	dirty?: boolean;
}

/** Small values of the device, under their key: the reception cursor (ADR 0011). */
export interface MetaRecord {
	key: 'reception-cursor';
	value: number;
}

/** The local database of the device (ADR 0004). Each schema change is a new version. */
export class MemoryTrainerDatabase extends Dexie {
	trials!: EntityTable<TrialRecord, 'trial_id'>;
	outbox!: EntityTable<OutboxEntry, 'trial_id'>;
	settings!: EntityTable<SettingsRecord, 'id'>;
	ongoing!: EntityTable<OngoingRecord, 'slot'>;
	meta!: EntityTable<MetaRecord, 'key'>;

	constructor(name = 'memory-trainer') {
		super(name);
		this.version(1).stores({
			trials: 'trial_id, started_at',
			outbox: 'trial_id',
			settings: 'id'
		});
		// US10: the ongoing trial, to offer the three choices after an interruption (RG24).
		this.version(2).stores({ ongoing: 'slot' });
		// US21: the cursor of the trials received from the other devices (SEQ05).
		this.version(3).stores({ meta: 'key' });
		// Hotfix 0.1.2: Chrome measured times with fractions of a millisecond, which the database
		// refuses (22P02). Times become whole, and the refused trials go back to the upload queue
		// (ENF07); one refused for another reason is simply refused again.
		this.version(4)
			.stores({})
			.upgrade(async (tx) => {
				const refused: string[] = [];
				await tx
					.table<TrialRecord>('trials')
					.toCollection()
					.modify((trial) => {
						trial.memorization_ms = Math.round(trial.memorization_ms);
						trial.recall_ms = Math.round(trial.recall_ms);
						if (trial.rejected) {
							delete trial.rejected;
							refused.push(trial.trial_id);
						}
					});
				await tx.table<OutboxEntry>('outbox').bulkPut(refused.map((trial_id) => ({ trial_id })));
				await tx
					// Raw stored rows here: the snapshot is read-only in the domain.
					.table<{ memorizationMs: number; recallMs: number }>('ongoing')
					.toCollection()
					.modify((ongoing) => {
						ongoing.memorizationMs = Math.round(ongoing.memorizationMs);
						ongoing.recallMs = Math.round(ongoing.recallMs);
					});
			});
		// 0.2: the trials carry the language of their content, present for Words only (RG05). Every
		// trial made before is a Numbers trial: its language is null, in the stored trials and in the
		// ongoing trial. The queue only holds identifiers: the trial waiting in it is read from
		// `trials`, so it is sent in the new form.
		this.version(5)
			.stores({})
			.upgrade(async (tx) => {
				await tx
					.table<{ content_language?: null }>('trials')
					.toCollection()
					.modify((trial) => {
						trial.content_language = null;
					});
				await tx
					.table<{ contentLanguage?: null }>('ongoing')
					.toCollection()
					.modify((ongoing) => {
						ongoing.contentLanguage = null;
					});
			});
	}
}
