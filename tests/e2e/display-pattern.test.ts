import { expect, test, type Page } from './fixtures';

// RG11 and ADR 0027: the display pattern ("2 3"...) shapes memorization and recall.

test.beforeEach(async ({ page }) => {
	await page.clock.install();
});

async function setPattern(page: Page, first: string, second: string, third = '') {
	await page.goto('/train/numbers');
	await page.getByRole('button', { name: 'Paramètres de Numbers', exact: true }).click();
	await page.getByLabel('Groupe 1').selectOption(first);
	await page.getByLabel('Groupe 2').selectOption(second);
	if (third) await page.getByLabel('Groupe 3').selectOption(third);
	await expect(page.getByText('Enregistré sur cet appareil.')).toBeVisible();
}

async function closeSettings(page: Page) {
	await page.keyboard.press('Escape');
}

async function launch(page: Page) {
	await page.goto('/');
	await page.getByRole('link', { name: 'Lancer un essai' }).click();
	await page.getByRole('button', { name: 'Commencer' }).click();
	await expect(page.getByText(/^Groupe \d+ sur \d+$/)).toBeVisible();
}

test('RG11 — the Paramètres button of the launch screen previews the pattern "2 3" as 42 791', async ({
	page
}) => {
	await setPattern(page, '2', '3');

	await expect(page.getByLabel('Aperçu')).toHaveText('42 791');
});

test('RG11 — with "2 3", the frame shows 5 digits split 2 + 3, and 80 digits make 16 groups', async ({
	page
}) => {
	await setPattern(page, '2', '3');
	await closeSettings(page);

	await launch(page);

	await expect(page.getByText('Groupe 1 sur 16')).toBeVisible();
	await expect(page.locator('.track li.current')).toHaveText(/^\d{2} \d{3}$/);
});

test('RG11 — the recall grid is spaced like the pattern', async ({ page }) => {
	await setPattern(page, '2', '3');
	await closeSettings(page);
	await launch(page);

	await page.keyboard.press('Enter');

	// With "2 3", subgroups start at 2, 5, 7, 10, 12, 15, 17… The start of a row is not spaced:
	// a row of 20 cells (computer) shows 7 spaces, a row of 10 cells (phone) shows 3.
	await expect(page.getByRole('heading', { name: 'Votre rappel' })).toBeVisible();
	const firstRow = page.locator('.grid .row').first();
	const cells = await firstRow.locator('.cell').count();
	await expect(firstRow.locator('.cell.group-start')).toHaveCount(cells === 20 ? 7 : 3);
});

test('RG11 — removing the second subgroup also removes the third', async ({ page }) => {
	await setPattern(page, '2', '2', '2');
	await expect(page.getByLabel('Aperçu')).toHaveText('42 79 18');

	await page.getByLabel('Groupe 2').selectOption('');

	await expect(page.getByLabel('Aperçu')).toHaveText('42');
	await expect(page.getByLabel('Groupe 3')).toBeDisabled();
});

test('RG11 — the Paramètres button of the Cards launch screen sets its pattern, used by the next trial', async ({
	page
}) => {
	await page.goto('/train/cards');
	await page.getByRole('button', { name: 'Paramètres de Cards', exact: true }).click();
	await expect(page.getByRole('heading', { name: 'Paramètres de Cards' })).toBeVisible();
	await page.getByLabel('Groupe 1').selectOption('2');
	await expect(page.getByText('Enregistré sur cet appareil.')).toBeVisible();
	await expect(page.getByLabel('Aperçu')).toHaveText('A♠ K♥');
	await page.getByRole('button', { name: 'Fermer' }).click();
	await expect(
		page.getByRole('button', { name: 'Paramètres de Cards', exact: true })
	).toBeFocused();

	await page.getByRole('radio', { name: 'Personnalisé' }).click();
	await page.locator('#item-count').fill('6');
	for (const pause of ['Pause avant la mémorisation', 'Pause avant le rappel']) {
		await page
			.getByRole('radiogroup', { name: pause })
			.getByRole('radio', { name: '0 s', exact: true })
			.click();
	}
	await page.getByRole('button', { name: 'Commencer' }).click();

	await expect(page.getByText('Groupe 1 sur 3')).toBeVisible();
	await expect(page.locator('.track li.current .card')).toHaveCount(2);
});

test('the general settings page keeps only the common settings', async ({ page }) => {
	await page.goto('/settings');

	await expect(page.getByRole('radio', { name: 'English' })).toBeVisible();
	await expect(page.getByRole('heading', { name: 'Synchronisation' })).toHaveCount(0);
	await expect(page.getByText('Synchronisation', { exact: true })).toBeVisible();
	await expect(page.getByLabel('Groupe 1')).toHaveCount(0);
	await expect(page.getByLabel('Aperçu')).toHaveCount(0);
	await expect(page.getByText(/Motif d'affichage|Pauses de préparation/)).toHaveCount(0);
});

test('the Paramètres panel closes with Escape and returns the focus to its button', async ({
	page
}) => {
	await page.goto('/train/numbers');
	const button = page.getByRole('button', { name: 'Paramètres de Numbers', exact: true });
	await button.click();
	await expect(page.getByRole('heading', { name: 'Paramètres de Numbers' })).toBeVisible();
	await page.keyboard.press('Escape');
	await expect(page.getByRole('heading', { name: 'Paramètres de Numbers' })).toBeHidden();
	await expect(button).toBeFocused();
});

test('with the keyboard, Enter on the Paramètres button opens the panel and does not start the trial', async ({
	page
}) => {
	await page.goto('/train/numbers');
	const button = page.getByRole('button', { name: 'Paramètres de Numbers', exact: true });
	await button.focus();
	await page.keyboard.press('Enter');
	await expect(page.getByRole('heading', { name: 'Paramètres de Numbers' })).toBeVisible();
	await expect(page).toHaveURL(/\/train\/numbers$/);

	await page.keyboard.press('Escape');
	await expect(button).toBeFocused();
	await page.keyboard.press('Enter');
	await expect(page.getByRole('heading', { name: 'Paramètres de Numbers' })).toBeVisible();
	await expect(page).toHaveURL(/\/train\/numbers$/);
});
