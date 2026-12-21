import { expect, test, type DataApiState, type Page } from './fixtures';

// Focused training (0.2.1, no design phase by the developer's choice): only some tens of Numbers or
// some suits of Cards, chosen in the settings of the discipline. Such a trial is never written:
// not in the history, never sent to the database.

async function zeroPauses(page: Page) {
	for (const pause of ['Pause avant la mémorisation', 'Pause avant le rappel']) {
		await page
			.getByRole('radiogroup', { name: pause })
			.getByRole('radio', { name: '0 s', exact: true })
			.click();
	}
}

const trialCalls = (dataApi: DataApiState) =>
	dataApi.calls.filter((call) => call.fn === 'submit_trial');

async function finishAndCheckNothingKept(page: Page, dataApi: DataApiState) {
	await page.keyboard.press('Enter');
	await expect(page.getByRole('heading', { name: 'Votre rappel' })).toBeVisible();
	await page.getByRole('button', { name: 'Terminer' }).click();
	await expect(page.getByText(/non compté dans l'historique/)).toBeVisible();

	await page.goto('/history');
	await expect(page.getByText(/^Aucun essai/)).toBeVisible();
	expect(trialCalls(dataApi)).toHaveLength(0);
}

test('Numbers focused on tens 20 to 49 draws only those numbers and is never kept', async ({
	page,
	dataApi
}) => {
	await page.goto('/train/numbers');
	await zeroPauses(page);
	await page.getByRole('button', { name: 'Paramètres de Numbers', exact: true }).click();
	await page.getByRole('combobox', { name: 'De' }).selectOption('2');
	await page.getByRole('combobox', { name: 'à' }).selectOption('4');
	await page.getByRole('button', { name: 'Fermer' }).click();
	await expect(
		page.getByText("Entraînement ciblé : 20–49 — non compté dans l'historique")
	).toBeVisible();

	await page.getByRole('button', { name: 'Commencer' }).click();
	await expect(page.getByText(/^Groupe 1 sur 40$/)).toBeVisible();
	const digits = (await page.locator('.track li').allTextContents()).join('');
	expect(digits).toMatch(/^[0-9]{80}$/);
	for (let i = 0; i < 80; i += 2) expect(Number(digits.slice(i, i + 2))).toBeGreaterThanOrEqual(20);
	for (let i = 0; i < 80; i += 2) expect(Number(digits.slice(i, i + 2))).toBeLessThanOrEqual(49);

	await finishAndCheckNothingKept(page, dataApi);
});

test('Cards focused on hearts plays the 13 hearts and is never kept; Rejouer keeps the focus', async ({
	page,
	dataApi
}) => {
	await page.goto('/train/cards');
	await zeroPauses(page);
	await page.getByRole('button', { name: 'Paramètres de Cards', exact: true }).click();
	// The four suits are chosen at first (the whole deck): leave all but hearts.
	for (const suit of ['♦', '♣', '♠']) await page.getByRole('button', { name: suit }).click();
	await page.getByRole('button', { name: 'Fermer' }).click();
	await expect(page.getByText(/Entraînement ciblé : ♥ — non compté/)).toBeVisible();

	await page.getByRole('button', { name: 'Commencer' }).click();
	await expect(page.getByText('Groupe 1 sur 5')).toBeVisible();
	const names = await page
		.locator('.track li .card')
		.evaluateAll((cards) => cards.map((card) => card.getAttribute('aria-label') ?? ''));
	expect(names).toHaveLength(13);
	for (const name of names) expect(name.toLowerCase()).toMatch(/cœur$/);

	await page.keyboard.press('Enter');
	await expect(page.getByRole('heading', { name: 'Votre rappel' })).toBeVisible();
	await page.getByRole('button', { name: 'Terminer' }).click();
	await expect(page.getByText(/Entraînement ciblé : ♥ — non compté/)).toBeVisible();
	await page.getByRole('link', { name: 'Rejouer' }).click();
	await expect(page).toHaveURL(/\/train\/cards\?focus=suits-H$/);
	await expect(page.getByText(/Entraînement ciblé : ♥ — non compté/)).toBeVisible();

	await page.goto('/history');
	await expect(page.getByText(/^Aucun essai/)).toBeVisible();
	expect(trialCalls(dataApi)).toHaveLength(0);
});

test('the focus is never kept: a new visit of the launch screen starts with the whole discipline', async ({
	page
}) => {
	await page.goto('/train/numbers');
	await page.getByRole('button', { name: 'Paramètres de Numbers', exact: true }).click();
	await page.getByRole('combobox', { name: 'à' }).selectOption('0');
	await page.getByRole('button', { name: 'Fermer' }).click();
	await expect(page.getByText(/Entraînement ciblé : 00–09/)).toBeVisible();

	await page.goto('/train/numbers');
	await expect(page.getByText(/Entraînement ciblé :/)).toHaveCount(0);
	await page.getByRole('button', { name: 'Paramètres de Numbers', exact: true }).click();
	await expect(page.getByRole('combobox', { name: 'De' })).toHaveValue('0');
	await expect(page.getByRole('combobox', { name: 'à' })).toHaveValue('9');
});
