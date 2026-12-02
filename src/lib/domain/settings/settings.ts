import type { ContentLanguage, DisciplineName } from '../disciplines/discipline';
import { Format } from '../format';
import { assertDisplayPattern, type DisplayPattern } from '../navigation/display-pattern';
import type { Mode, PreparationPauses } from '../trial/trial';

export type Language = 'fr' | 'en';

/** The languages of the interface (EF20). */
export const LANGUAGES: readonly Language[] = ['fr', 'en'];

/** The only pause durations allowed: 0, 5, 10 or 20 s (RG25). */
export const PAUSE_DURATIONS_MS = [0, 5_000, 10_000, 20_000] as const;

/** Settings stored before the display pattern (ADR 0027): one group size per discipline. */
export interface LegacySettingsData {
	interfaceLanguage: Language;
	groupSizes: Partial<Record<DisciplineName, number>> & { numbers: number };
	pauses?: Partial<Record<DisciplineName, PreparationPauses>>;
	modifiedAt: Date;
}

const NO_PAUSE: PreparationPauses = { beforeMemorizationMs: 0, beforeRecallMs: 0 };

/**
 * What the launch screen proposes for a discipline (US09 CA4, ADR 0028): the last mode chosen
 * and the custom settings, kept even when going back to the standard mode.
 */
export interface LaunchSettings {
	mode: Mode;
	custom: { itemCount: number; memorizationMs: number };
	/** Language of the last Words trial (US04 CA1, RG05). Words only. */
	contentLanguage?: ContentLanguage;
}

/** The display pattern of each discipline until the practitioner changes it (RG11). */
const DEFAULT_GROUP_PATTERNS: Record<DisciplineName, DisplayPattern> = {
	numbers: [2],
	cards: [3],
	images: [2],
	words: [1]
};

/** The language Words proposes until another is chosen (RG05). */
const DEFAULT_CONTENT_LANGUAGE: ContentLanguage = 'fr';

export interface SettingsData {
	interfaceLanguage: Language;
	/** Display pattern per discipline (RG11, ADR 0027). */
	groupPatterns: Partial<Record<DisciplineName, DisplayPattern>>;
	/** Last pauses chosen per discipline (RG25). Missing in settings stored before US23. */
	pauses?: Partial<Record<DisciplineName, PreparationPauses>>;
	/** Last launch settings per discipline (ADR 0028). Missing in settings stored before US09. */
	launches?: Partial<Record<DisciplineName, LaunchSettings>>;
	modifiedAt: Date;
}

/**
 * The practitioner's settings (CU15): interface language and display pattern per discipline.
 * Every change returns new settings, dated by the device; the most recent wins (ADR 0012).
 * The pauses chosen for a discipline are both its setting and the last ones used (RG25).
 * Synchronisation comes with US21.
 */
export class Settings {
	private constructor(private readonly data: SettingsData) {}

	/** French interface, the default patterns of RG11; dated at the epoch, so any change wins. */
	static defaults(): Settings {
		return new Settings({
			interfaceLanguage: 'fr',
			groupPatterns: structuredClone(DEFAULT_GROUP_PATTERNS),
			modifiedAt: new Date(0)
		});
	}

	/**
	 * Rebuilds stored settings. Settings stored before the display pattern only had a group size:
	 * 1 to 5 becomes the matching pattern, a larger one the default "2" (ADR 0027). A discipline
	 * missing from the stored patterns, such as one added since, takes its default (RG11).
	 */
	static restore(data: SettingsData | LegacySettingsData): Settings {
		const groupPatterns =
			'groupPatterns' in data
				? data.groupPatterns
				: { numbers: data.groupSizes.numbers <= 5 ? [data.groupSizes.numbers] : [2] };
		return new Settings({
			interfaceLanguage: data.interfaceLanguage,
			groupPatterns: { ...structuredClone(DEFAULT_GROUP_PATTERNS), ...groupPatterns },
			pauses: { ...data.pauses },
			launches: { ...('launches' in data ? data.launches : {}) },
			modifiedAt: data.modifiedAt
		});
	}

	get interfaceLanguage(): Language {
		return this.data.interfaceLanguage;
	}

	get modifiedAt(): Date {
		return this.data.modifiedAt;
	}

	/** US19: only the language changes; the screens follow it without reloading (ADR 0029). */
	withLanguage(language: Language, at: Date): Settings {
		if (!LANGUAGES.includes(language)) {
			throw new RangeError(`The interface is in French or English, got ${String(language)}`);
		}
		return new Settings({ ...this.data, interfaceLanguage: language, modifiedAt: at });
	}

	groupPatternFor(discipline: DisciplineName): DisplayPattern {
		return this.data.groupPatterns[discipline] ?? DEFAULT_GROUP_PATTERNS[discipline];
	}

	withGroupPattern(discipline: DisciplineName, pattern: DisplayPattern, at: Date): Settings {
		assertDisplayPattern(pattern);
		return new Settings({
			...this.data,
			groupPatterns: { ...this.data.groupPatterns, [discipline]: [...pattern] },
			modifiedAt: at
		});
	}

	/** No pause until the practitioner chooses some (RG25, decided with US23). */
	pausesFor(discipline: DisciplineName): PreparationPauses {
		return this.data.pauses?.[discipline] ?? NO_PAUSE;
	}

	withPauses(discipline: DisciplineName, pauses: PreparationPauses, at: Date): Settings {
		for (const duration of [pauses.beforeMemorizationMs, pauses.beforeRecallMs]) {
			if (!(PAUSE_DURATIONS_MS as readonly number[]).includes(duration)) {
				throw new RangeError(`A pause lasts 0, 5, 10 or 20 s, got ${duration} ms`);
			}
		}
		return new Settings({
			...this.data,
			pauses: { ...this.data.pauses, [discipline]: { ...pauses } },
			modifiedAt: at
		});
	}

	/**
	 * The last launch settings of a discipline. Before any custom trial: standard mode, and custom
	 * settings at the standard format of the discipline (RG15, ADR 0028).
	 */
	launchFor(discipline: DisciplineName, standard: Format): LaunchSettings {
		const launch = this.data.launches?.[discipline];
		const contentLanguage =
			discipline === 'words' ? (launch?.contentLanguage ?? DEFAULT_CONTENT_LANGUAGE) : undefined;
		const language = contentLanguage ? { contentLanguage } : {};
		if (launch) return { mode: launch.mode, custom: { ...launch.custom }, ...language };
		return {
			mode: 'standard',
			custom: { itemCount: standard.itemCount, memorizationMs: standard.memorizationMs },
			...language
		};
	}

	withLaunch(discipline: DisciplineName, launch: LaunchSettings, at: Date): Settings {
		Format.custom(launch.custom.itemCount, launch.custom.memorizationMs);
		return new Settings({
			...this.data,
			launches: {
				...this.data.launches,
				[discipline]: {
					mode: launch.mode,
					custom: { ...launch.custom },
					...(launch.contentLanguage ? { contentLanguage: launch.contentLanguage } : {})
				}
			},
			modifiedAt: at
		});
	}

	toData(): SettingsData {
		return {
			...this.data,
			groupPatterns: { ...this.data.groupPatterns },
			pauses: { ...this.data.pauses },
			launches: { ...this.data.launches }
		};
	}
}
