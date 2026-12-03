import { expect, test } from './fixtures';

test('the Disciplines page shows 6 cards, Numbers and Cards playable, the others "Bientôt"', async ({
	page
}) => {
	await page.goto('/disciplines');

	await expect(page.getByRole('heading', { level: 1, name: 'Disciplines' })).toBeVisible();
	for (const name of ['Numbers', 'Cards', 'Images', 'Words', 'Names', 'International Names']) {
		await expect(page.getByRole('heading', { level: 2, name, exact: true })).toBeVisible();
	}
	await expect(page.getByRole('link', { name: /JOUER/ })).toHaveCount(2);
	await expect(page.getByText('Bientôt', { exact: true })).toHaveCount(4);
	await expect(page.getByRole('link', { name: 'Mode personnalisé' })).toHaveCount(2);
});

test('JOUER on Numbers opens its launch screen', async ({ page }) => {
	await page.goto('/disciplines');
	await page.getByRole('link', { name: /JOUER/ }).first().click();

	await expect(page).toHaveURL(/\/train\/numbers$/);
	await expect(
		page.getByRole('heading', { level: 1, name: 'Lancer un essai de Numbers' })
	).toBeVisible();
});

test('/train/images goes back to the Disciplines page (not playable yet)', async ({ page }) => {
	await page.goto('/train/images');

	await expect(page).toHaveURL(/\/disciplines$/);
	await expect(page.getByRole('heading', { level: 1, name: 'Disciplines' })).toBeVisible();
});

test('/train/unknown goes back to the Disciplines page', async ({ page }) => {
	await page.goto('/train/unknown');

	await expect(page).toHaveURL(/\/disciplines$/);
	await expect(page.getByRole('heading', { level: 1, name: 'Disciplines' })).toBeVisible();
});

test('the Disciplines band stands still when the user reduces motion', async ({ page }) => {
	await page.emulateMedia({ reducedMotion: 'reduce' });
	await page.goto('/disciplines');

	const track = page.locator('.track').first();
	await expect(track).toHaveCSS('animation-name', 'none');
});

test('"Mode personnalisé" on Numbers opens its launch screen in custom mode', async ({ page }) => {
	await page.goto('/disciplines');
	await page.getByRole('link', { name: 'Mode personnalisé' }).first().click();

	await expect(page).toHaveURL(/\/train\/numbers\?mode=custom$/);
	await expect(page.getByRole('radio', { name: 'Personnalisé' })).toBeChecked();
});
