import type { SequenceRecall } from '../../domain/recall/sequence-recall';
import Dexie from 'dexie';
import { afterEach, describe, expect, it } from 'vitest';
import { FakeMonotonicClock } from '../../../../tests/fakes/fake-monotonic-clock';
import { NumbersDiscipline, type Digit } from '../../domain/disciplines/numbers';
import { PausedBeforeMemorization, type TrialSnapshot } from '../../domain/trial/trial';
import { TrialMapper } from '../trial-mapper';
import { MemoryTrainerDatabase } from './database';
import { DexieTrialStore } from './dexie-trial-store';

const completedTrial = (id: string, startedAt = '2026-11-22T10:00:00Z') => {
	const clock = new FakeMonotonicClock();
	const recalling = PausedBeforeMemorization.begin(
		{
			id,
			discipline: new NumbersDiscipline(),
			mode: 'standard',
			format: { itemCount: 3, memorizationMs: 60_000, recallMs: 240_000 },
			pauses: { beforeMemorizationMs: 0, beforeRecallMs: 0 },
			displayPattern: [2],
			contentLanguage: null,
			items: [1, 2, 3],
			startedAt: new Date(startedAt)
		},
		clock
	)
		.startMemorization()
		.finishMemorization()
		.startRecall();
	(recalling.recall as SequenceRecall).type(1);
	return recalling.finishRecall();
};

let db: MemoryTrainerDatabase | undefined;

afterEach(async () => {
	await db?.delete();
});

describe('DexieTrialStore', () => {
	it('CU03 — closing a trial stores it on the device', async () => {
		db = new MemoryTrainerDatabase(`test-${crypto.randomUUID()}`);
		const store = new DexieTrialStore(db, new TrialMapper());

		await store.close(completedTrial('trial-a'));

		const stored = await db.trials.get('trial-a');
		expect(stored).toMatchObject({ trial_id: 'trial-a', status: 'completed', score: 1 });
		expect(stored?.items).toHaveLength(3);
	});

	it('CU03, RG22 — closing a trial adds it to the upload queue', async () => {
		db = new MemoryTrainerDatabase(`test-${crypto.randomUUID()}`);
		const store = new DexieTrialStore(db, new TrialMapper());

		await store.close(completedTrial('trial-a'));
		await store.close(completedTrial('trial-b'));

		expect((await db.outbox.toArray()).map((entry) => entry.trial_id).sort()).toEqual([
			'trial-a',
			'trial-b'
		]);
	});

	it('US12 CA1 — lists every stored trial, most recent first', async () => {
		db = new MemoryTrainerDatabase(`test-${crypto.randomUUID()}`);
		const store = new DexieTrialStore(db, new TrialMapper());
		await store.close(completedTrial('monday', '2026-11-16T09:00:00Z'));
		await store.close(completedTrial('friday', '2026-11-20T09:00:00Z'));
		await store.close(completedTrial('wednesday', '2026-11-18T09:00:00Z'));

		const trials = await store.list();

		expect(trials.map((trial) => trial.id)).toEqual(['friday', 'wednesday', 'monday']);
		expect(trials[0]).toMatchObject({ status: 'completed', score: 1, itemCount: 3 });
	});

	it('US12 CA2 — gives one stored trial with its detail', async () => {
		db = new MemoryTrainerDatabase(`test-${crypto.randomUUID()}`);
		const store = new DexieTrialStore(db, new TrialMapper());
		await store.close(completedTrial('trial-a'));

		const detail = await store.get('trial-a');

		expect(detail?.results.map((result) => result.correct)).toEqual([true, false, false]);
	});

	it('US12 CA2 — gives null for a trial the device does not have', async () => {
		db = new MemoryTrainerDatabase(`test-${crypto.randomUUID()}`);
		const store = new DexieTrialStore(db, new TrialMapper());

		expect(await store.get('unknown')).toBeNull();
	});
});

const snapshot = (
	id: string,
	overrides: Partial<TrialSnapshot<Digit, Digit>> = {}
): TrialSnapshot<Digit, Digit> => ({
	id,
	discipline: 'numbers',
	mode: 'standard',
	format: { itemCount: 3, memorizationMs: 60_000, recallMs: 240_000 },
	displayPattern: [2, 3],
	contentLanguage: null,
	items: [1, 2, 3],
	startedAt: new Date('2026-11-23T21:14:00Z'),
	phase: 'recalling',
	answers: [1, null, null],
	memorizationMs: 40_000,
	recallMs: 20_000,
	...overrides
});

describe('DexieTrialStore — the ongoing trial (US10, SEQ02)', () => {
	const open = () => {
		db = new MemoryTrainerDatabase(`test-${crypto.randomUUID()}`);
		return new DexieTrialStore(db, new TrialMapper());
	};

	it('RG24 — keeps the ongoing trial on the device, dates included', async () => {
		const store = open();

		await store.saveSnapshot(snapshot('trial-a'));

		expect(await store.loadSnapshot()).toEqual(snapshot('trial-a'));
	});

	it('SEQ01 — gives null when no trial was left ongoing', async () => {
		expect(await open().loadSnapshot()).toBeNull();
	});

	it('SEQ02 — each save replaces the previous one: one ongoing trial at most', async () => {
		const store = open();
		await store.saveSnapshot(snapshot('trial-a', { recallMs: 2_000 }));
		await store.saveSnapshot(snapshot('trial-a', { recallMs: 4_000 }));
		await store.saveSnapshot(snapshot('trial-b'));

		expect(await db?.ongoing.count()).toBe(1);
		expect((await store.loadSnapshot())?.id).toBe('trial-b');
	});

	it('CU06 — the ongoing trial never joins the upload queue', async () => {
		const store = open();

		await store.saveSnapshot(snapshot('trial-a'));

		expect(await db?.outbox.count()).toBe(0);
		expect(await db?.trials.count()).toBe(0);
	});

	it('RG23 — "Ne pas garder" erases the ongoing trial, and only that one', async () => {
		const store = open();
		await store.saveSnapshot(snapshot('trial-b'));

		await store.deleteSnapshot('trial-a');
		expect(await store.loadSnapshot()).not.toBeNull();

		await store.deleteSnapshot('trial-b');
		expect(await store.loadSnapshot()).toBeNull();
	});

	it('ENF07 — closing a trial erases its ongoing save in the same transaction', async () => {
		const store = open();
		await store.saveSnapshot(snapshot('trial-a'));

		await store.close(completedTrial('trial-a'));

		expect(await store.loadSnapshot()).toBeNull();
		expect(await db?.trials.count()).toBe(1);
	});

	it('ENF07 — closing another trial keeps the ongoing save', async () => {
		const store = open();
		await store.saveSnapshot(snapshot('trial-b'));

		await store.close(completedTrial('trial-a'));

		expect((await store.loadSnapshot())?.id).toBe('trial-b');
	});

	it('RG18 — a late save of a trial already closed is ignored', async () => {
		const store = open();
		await store.close(completedTrial('trial-a'));

		await store.saveSnapshot(snapshot('trial-a'));

		expect(await store.loadSnapshot()).toBeNull();
	});
});

describe('MemoryTrainerDatabase — version 2', () => {
	it('keeps the trials, the queue and the settings of a version 1 device', async () => {
		const name = `test-${crypto.randomUUID()}`;
		const v1 = new Dexie(name);
		v1.version(1).stores({ trials: 'trial_id, started_at', outbox: 'trial_id', settings: 'id' });
		await v1.table('outbox').put({ trial_id: 'trial-a' });
		v1.close();

		db = new MemoryTrainerDatabase(name);

		expect(await db.outbox.toArray()).toEqual([{ trial_id: 'trial-a' }]);
		expect(await db.ongoing.count()).toBe(0);
	});
});

describe('DexieTrialStore — upload queue (SEQ05)', () => {
	async function storeWith(...trials: [string, string][]) {
		db = new MemoryTrainerDatabase(`test-${crypto.randomUUID()}`);
		const store = new DexieTrialStore(db, new TrialMapper());
		for (const [id, startedAt] of trials) await store.close(completedTrial(id, startedAt));
		return { store, db };
	}

	it('SEQ05 — gives the queued trials oldest first, each with its stored record', async () => {
		const { store } = await storeWith(
			['trial-late', '2026-11-22T12:00:00Z'],
			['trial-early', '2026-11-22T08:00:00Z']
		);

		const pending = await store.pending();

		expect(pending.map((trial) => trial.id)).toEqual(['trial-early', 'trial-late']);
		expect(pending[0].record).toMatchObject({ trial_id: 'trial-early', status: 'completed' });
	});

	it('CU17 — a trial received by the database leaves the queue, and stays on the device', async () => {
		const { store, db } = await storeWith(['trial-a', '2026-11-22T10:00:00Z']);

		await store.remove('trial-a');

		expect(await store.pending()).toEqual([]);
		expect(await db.trials.get('trial-a')).toBeDefined();
	});

	it('ES07 — a refused trial leaves the queue, stays on the device, and the history shows it', async () => {
		const { store } = await storeWith(
			['trial-a', '2026-11-22T10:00:00Z'],
			['trial-b', '2026-11-22T11:00:00Z']
		);

		await store.markRejected('trial-a');

		expect((await store.pending()).map((trial) => trial.id)).toEqual(['trial-b']);
		const listed = await store.list();
		expect(listed.find((trial) => trial.id === 'trial-a')?.rejected).toBe(true);
		expect(listed.find((trial) => trial.id === 'trial-b')?.rejected).toBe(false);
	});
});

describe('DexieTrialStore — reception (SEQ05, ADR 0011)', () => {
	const remoteRecord = (id: string, startedAt: string) => ({
		...new TrialMapper().toRecord(completedTrial(id, startedAt))
	});

	it('ADR 0011 — the cursor is 0 before the first reception', async () => {
		db = new MemoryTrainerDatabase(`test-${crypto.randomUUID()}`);

		expect(await new DexieTrialStore(db, new TrialMapper()).readCursor()).toBe(0);
	});

	it('US21 CA1 — received trials join the history, and the cursor moves on', async () => {
		db = new MemoryTrainerDatabase(`test-${crypto.randomUUID()}`);
		const store = new DexieTrialStore(db, new TrialMapper());

		await store.addReceived(
			[
				{
					id: 'remote-a',
					sequenceNumber: 3,
					record: remoteRecord('remote-a', '2026-11-20T10:00:00Z')
				},
				{
					id: 'remote-b',
					sequenceNumber: 5,
					record: remoteRecord('remote-b', '2026-11-21T10:00:00Z')
				}
			],
			5
		);

		expect((await store.list()).map((trial) => trial.id)).toEqual(['remote-b', 'remote-a']);
		expect(await store.readCursor()).toBe(5);
		// Already in the database: never queued again (RG22).
		expect(await store.pending()).toEqual([]);
	});

	it('RG18 — a trial already on the device is left as it is', async () => {
		db = new MemoryTrainerDatabase(`test-${crypto.randomUUID()}`);
		const store = new DexieTrialStore(db, new TrialMapper());
		await store.close(completedTrial('trial-a'));
		await store.markRejected('trial-a');

		await store.addReceived(
			[
				{
					id: 'trial-a',
					sequenceNumber: 1,
					record: { ...remoteRecord('trial-a', '2026-11-22T10:00:00Z'), score: 3 }
				}
			],
			1
		);

		const [stored] = await store.list();
		expect(stored).toMatchObject({ id: 'trial-a', score: 1, rejected: true });
	});
});

describe('MemoryTrainerDatabase — version 3', () => {
	it('keeps the trials and the queue of a version 2 device, and starts the cursor at 0', async () => {
		const name = `test-${crypto.randomUUID()}`;
		const v2 = new Dexie(name);
		v2.version(1).stores({ trials: 'trial_id, started_at', outbox: 'trial_id', settings: 'id' });
		v2.version(2).stores({ ongoing: 'slot' });
		await v2.table('outbox').put({ trial_id: 'trial-a' });
		v2.close();

		db = new MemoryTrainerDatabase(name);

		expect(await db.outbox.toArray()).toEqual([{ trial_id: 'trial-a' }]);
		expect(await new DexieTrialStore(db, new TrialMapper()).readCursor()).toBe(0);
	});
});
