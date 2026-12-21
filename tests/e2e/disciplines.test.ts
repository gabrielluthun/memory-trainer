import { expect, test } from './fixtures';

test('the Disciplines page shows 6 cards, Numbers, Cards and Words playable, the others "Bientôt"', async ({
	page
}) => {
	await page.goto('/disciplines');

	await expect(page.getByRole('heading', { level: 1, name: 'Disciplines' })).toBeVisible();
	const names = ['Numbers', 'Cards', 'Words', 'Images', 'Names', 'International Names'];
	for (const name of names) {
		await expect(page.getByRole('heading', { level: 2, name, exact: true })).toBeVisible();
	}
	// What is playable comes first: Words before Images.
	const titles = (await page.getByRole('heading', { level: 2 }).allTextContents()).map((title) =>
		title.trim()
	);
	expect(titles.filter((title) => names.includes(title))).toEqual(names);
	await expect(page.getByRole('link', { name: /JOUER/ })).toHaveCount(3);
	await expect(page.getByText('Bientôt', { exact: true })).toHaveCount(3);
	await expect(page.getByRole('link', { name: 'Mode personnalisé' })).toHaveCount(3);
});

test('JOUER on Numbers opens its launch screen', async ({ page }) => {
	await page.goto('/disciplines');
	await page.getByRole('link', { name: /JOUER/ }).first().click();

	await expect(page).toHaveURL(/\/train\/numbers$/);
	await expect(
		page.getByRole('heading', { level: 1, name: 'Lancer un essai de Numbers' })
	).toBeVisible();
});

test('Words is playable from the Disciplines page, without a language choice', async ({ page }) => {
	await page.goto('/disciplines');
	await page
		.locator('article')
		.filter({ has: page.getByRole('heading', { level: 2, name: 'Words', exact: true }) })
		.getByRole('link', { name: /JOUER/ })
		.click();

	await expect(page).toHaveURL(/\/train\/words$/);
	await expect(
		page.getByRole('heading', { level: 1, name: 'Lancer un essai de Words' })
	).toBeVisible();
	await expect(page.getByText('50 mots, 1 min de mémorisation, 4 min de rappel')).toBeVisible();
	// No choice of language: the words are in French only.
	const main = page.getByRole('main');
	await expect(main.getByText(/langue|anglais|english/i)).toHaveCount(0);
	await expect(main.getByRole('combobox')).toHaveCount(0);

	await page.getByRole('button', { name: 'Commencer' }).click();

	await expect(page).toHaveURL(/\/trial$/);
	// The default pauses are 0 s: the memorization of Words starts at once, all words on screen.
	await expect(page.getByText('Groupe 1 sur 50')).toBeVisible();
	await expect(page.locator('.word-columns li')).toHaveCount(50);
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
