import type {
	ContentLanguage,
	Discipline,
	DisciplineName
} from '../../domain/disciplines/discipline';
import { Settings, type Language, type SettingsData } from '../../domain/settings/settings';
import type { Mode } from '../../domain/trial/trial';

/** What the settings need to know of a discipline: its name and its standard format (RG15). */
export type DisciplineDefaults = Pick<Discipline<unknown, unknown>, 'name' | 'standardFormat'>;

/** What save_settings receives (MPD, ADR 0012): the database stores pauses in seconds. */
export interface SettingsPayload {
	interface_language: string;
	settings_modified_at: string;
	disciplines: {
		discipline: string;
		group_pattern: number[];
		pause_before_memorization_s: number;
		pause_before_recall_s: number;
		launch_mode: string;
		custom_item_count: number;
		custom_memorization_s: number;
		/** Words only (RG05): `fr` or `en`; null for the other disciplines, which the base refuses otherwise. */
		content_language: string | null;
	}[];
}

/** Every discipline is sent, with its defaults when never changed (RG15, RG25, ADR 0028). */
export function settingsPayload(
	settings: Settings,
	disciplines: DisciplineDefaults[]
): SettingsPayload {
	return {
		interface_language: settings.interfaceLanguage,
		settings_modified_at: settings.modifiedAt.toISOString(),
		disciplines: disciplines.map((discipline) => {
			const pauses = settings.pausesFor(discipline.name);
			const launch = settings.launchFor(discipline.name, discipline.standardFormat());
			return {
				discipline: discipline.name,
				group_pattern: [...settings.groupPatternFor(discipline.name)],
				pause_before_memorization_s: pauses.beforeMemorizationMs / 1_000,
				pause_before_recall_s: pauses.beforeRecallMs / 1_000,
				launch_mode: launch.mode,
				custom_item_count: launch.custom.itemCount,
				custom_memorization_s: launch.custom.memorizationMs / 1_000,
				content_language: launch.contentLanguage ?? null
			};
		})
	};
}

/** The account row read from the Data API, with the settings of each discipline embedded. */
export interface ApiSettingsRow {
	interface_language: string;
	settings_modified_at: string;
	discipline_settings: SettingsPayload['disciplines'];
}

const DISCIPLINE_NAMES: readonly DisciplineName[] = ['numbers', 'cards', 'images', 'words'];

function isDisciplineName(name: string): name is DisciplineName {
	return (DISCIPLINE_NAMES as readonly string[]).includes(name);
}

/**
 * Settings read from the Data API, or null when no device ever sent any ('-infinity', ADR 0012).
 * Every known discipline with a row is restored (pattern, pauses, last launch, language of Words);
 * one without a row keeps its defaults, and an unknown discipline is ignored.
 */
export function settingsFromApi(row: ApiSettingsRow): Settings | null {
	const modifiedAt = new Date(row.settings_modified_at);
	if (Number.isNaN(modifiedAt.getTime())) return null;
	const data: SettingsData = {
		interfaceLanguage: row.interface_language as Language,
		groupPatterns: {},
		pauses: {},
		launches: {},
		modifiedAt
	};
	for (const entry of row.discipline_settings) {
		if (!isDisciplineName(entry.discipline)) continue;
		const name = entry.discipline;
		data.groupPatterns[name] = entry.group_pattern;
		data.pauses = {
			...data.pauses,
			[name]: {
				beforeMemorizationMs: entry.pause_before_memorization_s * 1_000,
				beforeRecallMs: entry.pause_before_recall_s * 1_000
			}
		};
		data.launches = {
			...data.launches,
			[name]: {
				mode: entry.launch_mode as Mode,
				custom: {
					itemCount: entry.custom_item_count,
					memorizationMs: entry.custom_memorization_s * 1_000
				},
				...(name === 'words' && entry.content_language
					? { contentLanguage: entry.content_language as ContentLanguage }
					: {})
			}
		};
	}
	return Settings.restore(data);
}
