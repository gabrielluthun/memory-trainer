import type { Language } from '../domain/settings/settings';

/** True when the language words this count in the singular: 0 and 1 in French, only 1 in English. */
export function isSingular(count: number, language: Language): boolean {
	return new Intl.PluralRules(language).select(count) === 'one';
}
