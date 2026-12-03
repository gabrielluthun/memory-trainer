import { describe, expect, it } from 'vitest';
import { NumbersDiscipline } from '../../domain/disciplines/numbers';
import { Settings } from '../../domain/settings/settings';
import { settingsFromApi, settingsPayload } from './settings-payload';

const at = new Date('2026-11-24T09:00:00Z');

describe('settingsPayload — what save_settings receives (ADR 0012, ADR 0028)', () => {
	it('ADR 0012 — the language and the device time of the change', () => {
		const payload = settingsPayload(Settings.defaults().withLanguage('en', at), [
			new NumbersDiscipline()
		]);

		expect(payload).toMatchObject({
			interface_language: 'en',
			settings_modified_at: '2026-11-24T09:00:00.000Z'
		});
	});

	it('RG11, RG25, ADR 0028 — each discipline: pattern, pauses in seconds, last launch', () => {
		const settings = Settings.defaults()
			.withGroupPattern('numbers', [2, 3], at)
			.withPauses('numbers', { beforeMemorizationMs: 5_000, beforeRecallMs: 20_000 }, at)
			.withLaunch(
				'numbers',
				{ mode: 'custom', custom: { itemCount: 40, memorizationMs: 30_000 } },
				at
			);

		expect(settingsPayload(settings, [new NumbersDiscipline()]).disciplines).toEqual([
			{
				discipline: 'numbers',
				group_pattern: [2, 3],
				pause_before_memorization_s: 5,
				pause_before_recall_s: 20,
				launch_mode: 'custom',
				custom_item_count: 40,
				custom_memorization_s: 30,
				content_language: null
			}
		]);
	});

	it('RG05 — carries the language of Words, and none for the other disciplines', () => {
		const standard = new NumbersDiscipline().standardFormat();
		const settings = Settings.defaults().withLaunch(
			'words',
			{ mode: 'standard', custom: standard, contentLanguage: 'en' },
			at
		);
		const named = (name: 'numbers' | 'cards' | 'words') => ({
			name,
			standardFormat: () => standard
		});

		const payload = settingsPayload(settings, [named('numbers'), named('cards'), named('words')]);

		expect(payload.disciplines.map((d) => [d.discipline, d.content_language])).toEqual([
			['numbers', null],
			['cards', null],
			['words', 'en']
		]);
	});

	it('RG05 — Words without a chosen language is sent in French, the default', () => {
		const standard = new NumbersDiscipline().standardFormat();

		const [words] = settingsPayload(Settings.defaults(), [
			{ name: 'words', standardFormat: () => standard }
		]).disciplines;

		expect(words.content_language).toBe('fr');
	});

	it('RG15 — before any custom trial, the custom settings are the standard format', () => {
		const [numbers] = settingsPayload(Settings.defaults(), [new NumbersDiscipline()]).disciplines;

		expect(numbers).toMatchObject({
			pause_before_memorization_s: 0,
			pause_before_recall_s: 0,
			launch_mode: 'standard',
			custom_item_count: 80,
			custom_memorization_s: 60
		});
	});
});

describe('settingsFromApi — settings read from the Data API (ADR 0012)', () => {
	const row = {
		interface_language: 'en',
		settings_modified_at: '2026-11-24T08:00:00+00:00',
		discipline_settings: [
			{
				discipline: 'numbers',
				group_pattern: [2, 3],
				pause_before_memorization_s: 5,
				pause_before_recall_s: 10,
				launch_mode: 'custom',
				custom_item_count: 40,
				custom_memorization_s: 30,
				content_language: null
			}
		]
	};

	it('ADR 0012 — every setting, with the time of the change', () => {
		const settings = settingsFromApi(row);

		expect(settings?.interfaceLanguage).toBe('en');
		expect(settings?.modifiedAt).toEqual(new Date('2026-11-24T08:00:00Z'));
		expect(settings?.groupPatternFor('numbers')).toEqual([2, 3]);
		expect(settings?.pausesFor('numbers')).toEqual({
			beforeMemorizationMs: 5_000,
			beforeRecallMs: 10_000
		});
		expect(settings?.launchFor('numbers', new NumbersDiscipline().standardFormat())).toEqual({
			mode: 'custom',
			custom: { itemCount: 40, memorizationMs: 30_000 }
		});
	});

	it('ADR 0012 — round trip: what save_settings receives comes back the same', () => {
		const sent = Settings.defaults()
			.withLanguage('en', at)
			.withGroupPattern('numbers', [4], at)
			.withPauses('numbers', { beforeMemorizationMs: 20_000, beforeRecallMs: 0 }, at);
		const payload = settingsPayload(sent, [new NumbersDiscipline()]);

		const back = settingsFromApi({
			interface_language: payload.interface_language,
			settings_modified_at: payload.settings_modified_at,
			discipline_settings: payload.disciplines
		});

		expect(back?.toData()).toEqual({
			...sent.toData(),
			launches: { numbers: { mode: 'standard', custom: { itemCount: 80, memorizationMs: 60_000 } } }
		});
	});

	it('ADR 0012 — no device ever sent settings: nothing to take', () => {
		expect(
			settingsFromApi({
				interface_language: 'fr',
				settings_modified_at: '-infinity',
				discipline_settings: []
			})
		).toBeNull();
	});

	it('RG11 — a discipline without settings yet keeps its defaults', () => {
		const settings = settingsFromApi({ ...row, discipline_settings: [] });

		expect(settings?.groupPatternFor('numbers')).toEqual([2]);
		expect(settings?.pausesFor('numbers').beforeMemorizationMs).toBe(0);
	});

	const cardsRow = {
		discipline: 'cards',
		group_pattern: [2],
		pause_before_memorization_s: 5,
		pause_before_recall_s: 10,
		launch_mode: 'custom',
		custom_item_count: 20,
		custom_memorization_s: 30,
		content_language: null
	};
	const standard = new NumbersDiscipline().standardFormat();

	it('settings from the base — the pattern, pauses and launch of Cards are read next to those of Numbers', () => {
		const numbers = { ...row.discipline_settings[0], group_pattern: [2, 2] };
		const settings = settingsFromApi({ ...row, discipline_settings: [numbers, cardsRow] });

		expect(settings?.groupPatternFor('cards')).toEqual([2]);
		expect(settings?.groupPatternFor('numbers')).toEqual([2, 2]);
		expect(settings?.pausesFor('cards')).toEqual({
			beforeMemorizationMs: 5_000,
			beforeRecallMs: 10_000
		});
		expect(settings?.launchFor('cards', standard)).toEqual({
			mode: 'custom',
			custom: { itemCount: 20, memorizationMs: 30_000 }
		});
	});

	it('settings from the base — the language of Words is read', () => {
		const words = { ...cardsRow, discipline: 'words', content_language: 'en' };
		const settings = settingsFromApi({ ...row, discipline_settings: [words] });

		expect(settings?.launchFor('words', standard).contentLanguage).toBe('en');
	});

	it('settings from the base — an unknown discipline is ignored', () => {
		const names = { ...cardsRow, discipline: 'names' };
		const settings = settingsFromApi({ ...row, discipline_settings: [names] });

		expect(settings).not.toBeNull();
		for (const name of ['numbers', 'cards', 'images', 'words'] as const) {
			expect(settings?.pausesFor(name).beforeMemorizationMs).toBe(0);
			expect(settings?.launchFor(name, standard).mode).toBe('standard');
		}
		expect(settings?.toData().pauses).toEqual({});
		expect(settings?.toData().launches).toEqual({});
	});
});
