import { expect, test, type Page } from './fixtures';

// US12 (Consulter mon historique), CU07. Each test starts on an empty device.

/** A standard Numbers trial where only the first `right` digits are recalled. */
async function playTrial(page: Page, right: number) {
	await page.goto('/');
	await page.getByRole('link', { name: 'Lancer un essai' }).click();
	await page.getByRole('button', { name: 'Commencer' }).click();
	await expect(page.getByText(/^Groupe \d+ sur \d+$/)).toBeVisible();
	const digits = (await page.locator('.track li').allTextContents()).join('');
	await page.keyboard.press('Enter');
	await expect(page.getByRole('heading', { name: 'Votre rappel' })).toBeVisible();
	await page.keyboard.type(digits.slice(0, right));
	await page.getByRole('button', { name: 'Terminer' }).click();
	await expect(
		page.getByRole('heading', { name: new RegExp(`^${right}\\s*sur 80`) })
	).toBeVisible();
}

const trials = (page: Page) => page.getByRole('list', { name: 'Essais' }).getByRole('link');

test('US12 CA1, CA2 — lists the trials most recent first, and opens one on its corrected copy', async ({
	page
}) => {
	await playTrial(page, 0);
	await playTrial(page, 3);

	await page.getByRole('link', { name: 'Historique' }).first().click();

	await expect(page.getByRole('heading', { name: 'Historique', level: 1 })).toBeVisible();
	await expect(trials(page)).toHaveCount(2);
	await expect(trials(page).nth(0)).toContainText('3 / 80');
	await expect(trials(page).nth(1)).toContainText('0 / 80');
	await expect(trials(page).nth(0)).toContainText('Compté');

	await trials(page).nth(0).click();

	await expect(page.getByRole('heading', { name: /^3\s*sur 80/ })).toBeVisible();
	await expect(page.getByRole('heading', { name: 'Copie corrigée' })).toBeVisible();
});

test('US12 CA1 — opens on all the disciplines, and filters by discipline', async ({ page }) => {
	await playTrial(page, 2);
	await page.goto('/history');
	await expect(page.getByLabel('Discipline')).toHaveValue('all');
	await expect(trials(page)).toHaveCount(1);

	await page.getByLabel('Discipline').selectOption({ label: 'Cards' });
	await expect(trials(page)).toHaveCount(0);
	await page.getByLabel('Discipline').selectOption({ label: 'Numbers' });
	await expect(trials(page)).toHaveCount(1);
});

test('US12 CA1 — filters by mode', async ({ page }) => {
	await playTrial(page, 2);
	await page.goto('/history');
	await expect(trials(page)).toHaveCount(1);

	await page.getByLabel('Mode').selectOption({ label: 'Personnalisé' });
	await expect(trials(page)).toHaveCount(0);
	await expect(page.getByText('Aucun essai pour ces filtres.')).toBeVisible();

	await page.getByLabel('Mode').selectOption({ label: 'Tous les modes' });
	await expect(trials(page)).toHaveCount(1);
});

test('CU07 1a — an empty history invites to launch a first trial', async ({ page }) => {
	await page.goto('/history');

	await expect(page.getByText('Aucun essai pour le moment.')).toBeVisible();
	await page.getByRole('main').getByRole('link', { name: 'Lancer un essai' }).click();
	await expect(page.getByRole('button', { name: 'Commencer' })).toBeVisible();
});

/** A custom Cards trial of 5 cards, finished at once with no card placed. */
async function playCardsTrial(page: Page) {
	await page.goto('/train/cards');
	await page.getByRole('radio', { name: 'Personnalisé' }).click();
	await page.locator('#item-count').fill('5');
	for (const pause of ['Pause avant la mémorisation', 'Pause avant le rappel']) {
		await page
			.getByRole('radiogroup', { name: pause })
			.getByRole('radio', { name: '0 s', exact: true })
			.click();
	}
	await page.getByRole('button', { name: 'Commencer' }).click();
	await expect(page.getByText('Groupe 1 sur 2')).toBeVisible();
	await page.keyboard.press('Enter');
	await expect(page.getByRole('heading', { name: 'Votre rappel' })).toBeVisible();
	await page.getByRole('button', { name: 'Terminer' }).click();
	await expect(page.getByRole('heading', { name: /sur 5/ })).toBeVisible();
}

test('each trial names its discipline with its glyph, without a colour (Chronographe)', async ({
	page
}) => {
	await playTrial(page, 1);
	await playCardsTrial(page);
	await page.goto('/history');

	await expect(trials(page)).toHaveCount(2);
	// Most recent first: Cards, then Numbers. Events have no colour: a glyph and the name.
	const expected = [
		{ name: 'Cards', glyph: 'A♠' },
		{ name: 'Numbers', glyph: '0–9' }
	];
	for (const [index, { name, glyph }] of expected.entries()) {
		const row = trials(page).nth(index);
		const discipline = row.locator('.discipline');
		await expect(discipline).toContainText(name);
		await expect(discipline.locator('i')).toHaveText(glyph);
		await expect(discipline).toHaveCSS('background-color', 'rgba(0, 0, 0, 0)');
		await expect(row).toHaveCSS('border-left-width', '0px');
	}
});

test('the discipline filter offers Words, and a trial opened from the history leads back to it', async ({
	page
}) => {
	await playTrial(page, 1);
	await page.goto('/history');

	await page.getByLabel('Discipline').selectOption({ label: 'Words' });
	await expect(page.getByText('Aucun essai pour ces filtres.')).toBeVisible();
	await page.getByLabel('Discipline').selectOption({ label: 'Numbers' });
	await trials(page).first().click();
	await expect(page.getByRole('heading', { name: /^1\s*sur 80/ })).toBeVisible();

	await page.getByRole('main').getByRole('link', { name: 'Historique' }).first().click();
	await expect(page.getByRole('heading', { name: 'Historique', level: 1 })).toBeVisible();
});
