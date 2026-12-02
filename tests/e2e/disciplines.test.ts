import { expect, test } from './fixtures';

test('the Disciplines page shows 6 cards, Numbers playable, the others "Bientôt"', async ({
	page
}) => {
	await page.goto('/disciplines');

	await expect(page.getByRole('heading', { level: 1, name: 'Disciplines' })).toBeVisible();
	for (const name of ['Numbers', 'Cards', 'Images', 'Words', 'Names', 'International Names']) {
		await expect(page.getByRole('heading', { level: 2, name, exact: true })).toBeVisible();
	}
	await expect(page.getByRole('link', { name: /JOUER/ })).toHaveCount(1);
	await expect(page.getByText('Bientôt', { exact: true })).toHaveCount(5);
	await expect(page.getByRole('link', { name: 'Mode personnalisé' })).toHaveCount(1);
});

test('JOUER on Numbers opens its launch screen', async ({ page }) => {
	await page.goto('/disciplines');
	await page.getByRole('link', { name: /JOUER/ }).click();

	await expect(page).toHaveURL(/\/train\/numbers$/);
	await expect(
		page.getByRole('heading', { level: 1, name: 'Lancer un essai de Numbers' })
	).toBeVisible();
});

test('/train/cards goes back to the Disciplines page at step 1', async ({ page }) => {
	await page.goto('/train/cards');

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
	await page.getByRole('link', { name: 'Mode personnalisé' }).click();

	await expect(page).toHaveURL(/\/train\/numbers\?mode=custom$/);
	await expect(page.getByRole('radio', { name: 'Personnalisé' })).toBeChecked();
});
