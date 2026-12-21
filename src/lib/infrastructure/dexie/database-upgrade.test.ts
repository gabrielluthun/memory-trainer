import Dexie from 'dexie';
import { describe, expect, it } from 'vitest';
import { as, createAccount, createDatabase } from '../../../../tests/db/support/database';
import { numbersTrial } from '../../../../tests/db/support/numbers-trial';
import { TrialMapper } from '../trial-mapper';
import { MemoryTrainerDatabase } from './database';
import { DexieTrialStore } from './dexie-trial-store';

// Hotfix 0.1.2: Chrome measures times with fractions of a millisecond, which the database refuses
// (22P02). The local database of 0.1.1 is upgraded: times are rounded, and the trials refused for
// this reason go back to the upload queue, so that none is lost (ENF07).

/** The local database exactly as version 0.1.1 left it (schema version 3). */
async function databaseOf011(name: string, fill: (db: Dexie) => Promise<void>): Promise<void> {
	const db = new Dexie(name);
	db.version(1).stores({ trials: 'trial_id, started_at', outbox: 'trial_id', settings: 'id' });
	db.version(2).stores({ ongoing: 'slot' });
	db.version(3).stores({ meta: 'key' });
	await db.open();
	await fill(db);
	db.close();
}

const record = (trialId: string, extra: Record<string, unknown> = {}) => ({
	trial_id: trialId,
	discipline: 'numbers',
	mode: 'custom',
	status: 'completed',
	started_at: '2026-12-01T10:00:00.000Z',
	item_count: 8,
	memorization_limit_ms: 30_000,
	recall_limit_ms: 240_000,
	memorization_ms: 7_034.6,
	recall_ms: 41_200.4,
	score: 8,
	items: [],
	...extra
});

describe('local database 0.1.1 → 0.1.2 (hotfix)', () => {
	it('rounds the times of the stored trials', async () => {
		const name = `upgrade-${crypto.randomUUID()}`;
		await databaseOf011(name, async (db) => {
			await db.table('trials').add(record('waiting'));
			await db.table('outbox').add({ trial_id: 'waiting' });
		});

		const db = new MemoryTrainerDatabase(name);
		const trial = await db.trials.get('waiting');

		expect([trial?.memorization_ms, trial?.recall_ms]).toEqual([7_035, 41_200]);
		expect(await db.outbox.count()).toBe(1);
		db.close();
	});

	it('ENF07 — puts the refused trials back in the upload queue, without their mark', async () => {
		const name = `upgrade-${crypto.randomUUID()}`;
		await databaseOf011(name, async (db) => {
			await db.table('trials').add(record('refused', { rejected: true }));
		});

		const db = new MemoryTrainerDatabase(name);

		expect((await db.trials.get('refused'))?.rejected).toBeUndefined();
		expect(await db.outbox.get('refused')).toEqual({ trial_id: 'refused' });
		db.close();
	});

	it('rounds the times of the ongoing trial, so an interrupted trial is not refused', async () => {
		const name = `upgrade-${crypto.randomUUID()}`;
		await databaseOf011(name, async (db) => {
			await db.table('ongoing').add({ slot: 'current', memorizationMs: 12_345.67, recallMs: 0 });
		});

		const db = new MemoryTrainerDatabase(name);
		const ongoing = await db.ongoing.get('current');

		expect([ongoing?.memorizationMs, ongoing?.recallMs]).toEqual([12_346, 0]);
		db.close();
	});
});

/** The local database exactly as version 0.1.2 left it (schema version 4). */
async function databaseOf012(name: string, fill: (db: Dexie) => Promise<void>): Promise<void> {
	const db = new Dexie(name);
	db.version(1).stores({ trials: 'trial_id, started_at', outbox: 'trial_id', settings: 'id' });
	db.version(2).stores({ ongoing: 'slot' });
	db.version(3).stores({ meta: 'key' });
	db.version(4).stores({});
	await db.open();
	await fill(db);
	db.close();
}

describe('local database 0.1 → 0.2', () => {
	it('0.1 → 0.2 — a Numbers trial waiting in the outbox is converted, then sent', async () => {
		const name = `upgrade-${crypto.randomUUID()}`;
		const waiting = numbersTrial({ seed: 7 });
		await databaseOf012(name, async (db) => {
			await db.table('trials').add(waiting);
			await db.table('outbox').add({ trial_id: waiting.trial_id });
		});

		const db = new MemoryTrainerDatabase(name);
		const [queued] = await new DexieTrialStore(db, new TrialMapper()).pending();
		db.close();

		expect(queued.id).toBe(waiting.trial_id);
		expect(queued.record).toMatchObject({ discipline: 'numbers', content_language: null });
		const remote = await createDatabase();
		await createAccount(remote, 'owner-1');
		const answer = await as(remote, 'authenticated', 'owner-1', () =>
			remote.query<{ submit_trial: string }>('SELECT submit_trial($1::jsonb)', [
				JSON.stringify(queued.record)
			])
		);
		expect(answer.rows[0].submit_trial).toBe('inserted');
		await remote.close();
	});

	it('gives a null language to the stored trials and the ongoing trial, the queue is kept', async () => {
		const name = `upgrade-${crypto.randomUUID()}`;
		await databaseOf012(name, async (db) => {
			await db.table('trials').add(record('stored'));
			await db.table('outbox').add({ trial_id: 'stored' });
			await db.table('ongoing').add({ slot: 'current', memorizationMs: 1_000, recallMs: 0 });
		});

		const db = new MemoryTrainerDatabase(name);

		expect((await db.trials.get('stored'))?.content_language).toBeNull();
		expect(await db.table('outbox').get('stored')).toEqual({ trial_id: 'stored' });
		expect((await db.ongoing.get('current'))?.contentLanguage).toBeNull();
		db.close();
	});
});
