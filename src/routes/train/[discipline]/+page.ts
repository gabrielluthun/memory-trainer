import { redirect } from '@sveltejs/kit';
import { resolve } from '$app/paths';
import { getApp } from '#lib/app-container.ts';
import type { DisciplineName } from '#lib/domain/disciplines/discipline.ts';
import type { PageLoad } from './$types';

// The application is rendered in the browser only (+layout.ts), so the catalogue is at hand here.
// An unknown discipline, or one not playable yet (Cards, Images, Words at step 1 of lot 2), goes
// back to the list of disciplines, without error.
export const load: PageLoad = ({ params }) => {
	const catalog = getApp().catalog;
	const name = params.discipline as DisciplineName;
	if (!catalog.playable().includes(name)) redirect(307, resolve('/disciplines'));
	return { discipline: name };
};
