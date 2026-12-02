import type { Discipline, DisciplineName } from '../domain/disciplines/discipline';

/** The order disciplines are listed in. */
const ORDER: readonly DisciplineName[] = ['numbers', 'cards', 'images', 'words'];

/**
 * The disciplines the application can play. A discipline missing here is known but not playable
 * yet: its screens send the practitioner back to the list of disciplines.
 */
export class DisciplineCatalog {
	constructor(
		private readonly disciplines: Partial<Record<DisciplineName, Discipline<unknown, unknown>>>
	) {}

	get(name: DisciplineName): Discipline<unknown, unknown> {
		const discipline = this.disciplines[name];
		if (!discipline) throw new Error(`The ${name} discipline is not playable yet`);
		return discipline;
	}

	isPlayable(name: DisciplineName): boolean {
		return this.disciplines[name] !== undefined;
	}

	playable(): DisciplineName[] {
		return ORDER.filter((name) => this.isPlayable(name));
	}
}
