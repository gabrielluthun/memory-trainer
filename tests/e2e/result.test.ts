import { expect, test, type Page } from './fixtures';

// The result of the 0.2.3 redesign: everything visible at once, the answers split by status,
// the shift explained, the right cells framed in green, "Erreurs seulement" on the copy.

/** A Numbers trial recalled with the given answers, from the digits drawn. */
async function numbersTrial(page: Page, answers: (digits: string) => string) {
	await page.goto('/train/numbers');
	await page.getByRole('button', { name: 'Commencer' }).click();
	await expect(page.getByText(/^Groupe \d+ sur \d+$/)).toBeVisible();
	const digits = (await page.locator('.track li').allTextContents()).join('');
	await page.keyboard.press('Enter');
	await expect(page.getByRole('heading', { name: 'Votre rappel' })).toBeVisible();
	await page.keyboard.type(answers(digits));
	await page.getByRole('button', { name: 'Terminer' }).click();
	await expect(page.getByRole('heading', { name: 'Copie corrigée' })).toBeVisible();
	return digits;
}

test('a skipped digit shifts the next ones: they are marked shifted, and a + is offered', async ({
	page
}) => {
	// The third digit is skipped: the ten typed after it are one cell early.
	await numbersTrial(page, (digits) => digits.slice(0, 2) + digits.slice(3, 13));

	await expect(page.getByText(/Décalage d.une case à partir de la position \d+\./)).toBeVisible();
	await expect(
		page.getByText(/Une case insérée \(\+\) à la position \d+ aurait rendu/)
	).toBeVisible();
	await expect(
		page.getByRole('img', { name: /Répartition des réponses — .*Décalés [1-9]/ })
	).toBeVisible();
	await expect(page.locator('.cell.shifted').first()).toBeVisible();
});

test('a right cell is framed in green, and "Erreurs seulement" dims it', async ({ page }) => {
	const digits = await numbersTrial(page, (digits) => digits.slice(0, 4));
	const right = page.getByLabel(`Case 1 : ${digits[0]}, juste`);

	await expect(right).toHaveCSS('box-shadow', /rgb\(29, 117, 70\)/);
	await expect(right).toHaveCSS('opacity', '1');

	const filter = page.getByRole('group', { name: 'Cases montrées' });
	await filter.getByRole('button', { name: 'Erreurs seulement' }).click();
	await expect(filter.getByRole('button', { name: 'Erreurs seulement' })).toHaveAttribute(
		'aria-pressed',
		'true'
	);
	await expect(right).toHaveCSS('opacity', '0.28');

	await filter.getByRole('button', { name: 'Tout' }).click();
	await expect(right).toHaveCSS('opacity', '1');
});

test('the result shows the score, both times and the breakdown at once, with no shift notice', async ({
	page
}) => {
	await numbersTrial(page, (digits) => digits.slice(0, 5));

	await expect(page.getByRole('heading', { level: 1, name: /^5\s*sur 80$/ })).toBeVisible();
	await expect(page.locator('.times dd')).toHaveCount(2);
	await expect(
		page.getByRole('img', {
			name: 'Répartition des réponses — Justes 5, Faux 0, Omis 75, Décalés 0'
		})
	).toBeVisible();
	await expect(page.getByText(/Décalage d.une case/)).toHaveCount(0);
});

test('the breakdown bar fills from the left, and the score counts up to its value', async ({
	page
}) => {
	await numbersTrial(page, (digits) => digits.slice(0, 5));

	await expect(page.locator('.bar i').first()).toHaveCSS('animation-name', /grow/);
	await expect(page.locator('.points')).toHaveText('5');
});

test('with less motion, the bar is still and the score shows at once', async ({ page }) => {
	await page.emulateMedia({ reducedMotion: 'reduce' });
	await numbersTrial(page, (digits) => digits.slice(0, 5));

	await expect(page.locator('.bar i').first()).toHaveCSS('animation-name', 'none');
	await expect(page.locator('.points')).toHaveText('5');
});
