import { expect, test, type Page } from './fixtures';

// The trial tunnel of the 0.2.3 redesign ("Chronographe"): one ✕ to abandon, "Terminer" pinned at
// the bottom of a phone screen for every discipline, the number pad of Numbers on a phone.

const PHONE_WIDTH = 760;
const isPhone = (page: Page) => (page.viewportSize()?.width ?? 0) <= PHONE_WIDTH;

async function start(page: Page, discipline: 'numbers' | 'cards' | 'words') {
	await page.goto(`/train/${discipline}`);
	await page.getByRole('button', { name: 'Commencer' }).click();
	await expect(page).toHaveURL(/\/trial$/);
}

/** "Terminer" sits against the bottom edge of the screen. */
async function expectPinned(page: Page) {
	const finish = page.getByRole('button', { name: 'Terminer' });
	await expect(finish).toBeVisible();
	const box = await finish.boundingBox();
	const height = page.viewportSize()?.height ?? 0;
	expect(box).not.toBeNull();
	expect(height - (box!.y + box!.height)).toBeLessThan(48);
}

test('the ✕ of the bar is the only way to abandon, on every screen size', async ({ page }) => {
	await start(page, 'numbers');

	await expect(page.getByRole('button', { name: 'Abandonner' })).toHaveCount(1);
	await page.getByRole('button', { name: 'Abandonner' }).click();
	await expect(page.getByRole('dialog')).toBeVisible();
});

for (const discipline of ['numbers', 'cards', 'words'] as const) {
	test(`phone — "Terminer" is pinned at the bottom of the memorization of ${discipline}`, async ({
		page
	}) => {
		test.skip(!isPhone(page), 'wide screen: in the flow of the page');
		await start(page, discipline);

		await expectPinned(page);
	});
}

for (const discipline of ['numbers', 'cards'] as const) {
	test(`phone — "Terminer" is pinned at the bottom of the recall of ${discipline}`, async ({
		page
	}) => {
		test.skip(!isPhone(page), 'wide screen: in the flow of the page');
		await start(page, discipline);
		await page.getByRole('button', { name: 'Terminer' }).click();
		await expect(page.getByRole('heading', { name: 'Votre rappel' })).toBeVisible();

		await expectPinned(page);
	});
}

test('phone — the recall of Numbers is typed on the number pad, without the system keyboard', async ({
	page
}) => {
	test.skip(!isPhone(page), 'wide screen: the keyboard');
	await start(page, 'numbers');
	await page.getByRole('button', { name: 'Terminer' }).click();

	const keypad = page.getByRole('group', { name: 'Pavé numérique' });
	await expect(keypad).toBeVisible();
	await expect(page.getByLabel('Saisir un chiffre')).toHaveAttribute('inputmode', 'none');

	await keypad.getByRole('button', { name: '4', exact: true }).click();
	await keypad.getByRole('button', { name: '2', exact: true }).click();
	await keypad.getByRole('button', { name: 'Effacer' }).click();
	await keypad.getByRole('button', { name: '7', exact: true }).click();
	await expect(page.getByRole('button', { name: 'Case 1, 4' })).toBeVisible();
	await expect(page.getByRole('button', { name: 'Case 2, 7' })).toBeVisible();

	// ← goes back to the first cell, + inserts an empty cell there.
	await keypad.getByRole('button', { name: 'Case précédente' }).click();
	await keypad.getByRole('button', { name: 'Case précédente' }).click();
	await keypad.getByRole('button', { name: 'Insérer une case' }).click();
	await expect(page.getByRole('button', { name: 'Case 1, vide' })).toBeVisible();
	await expect(page.getByRole('button', { name: 'Case 2, 4' })).toBeVisible();

	// The pad and "Terminer" stay at the bottom of the screen.
	await expectPinned(page);
});

test('wide screen — no number pad: the digits come from the keyboard', async ({ page }) => {
	test.skip(isPhone(page), 'phone: the number pad');
	await start(page, 'numbers');
	await page.keyboard.press('Enter');
	await expect(page.getByRole('heading', { name: 'Votre rappel' })).toBeVisible();

	await expect(page.getByRole('group', { name: 'Pavé numérique' })).toHaveCount(0);
	await expect(page.getByLabel('Saisir un chiffre')).toHaveAttribute('inputmode', 'numeric');
});

test('Escape abandons the trial, as the ✕ of the bar', async ({ page }) => {
	await start(page, 'numbers');

	await page.keyboard.press('Escape');
	await expect(page.getByRole('dialog')).toBeVisible();
});

test('wide screen — the recall of Numbers keeps its tools in a bar at the bottom of the screen', async ({
	page
}) => {
	test.skip(isPhone(page), 'phone: the number pad');
	await start(page, 'numbers');
	await page.keyboard.press('Enter');
	await expect(page.getByRole('heading', { name: 'Votre rappel' })).toBeAttached();

	await expectPinned(page);
	await expect(page.getByRole('button', { name: 'Insérer une case' })).toBeVisible();
});
