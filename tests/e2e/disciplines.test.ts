import { expect, test } from './fixtures';

test('the Disciplines page shows 6 Memory League cards, Numbers, Cards and Words playable, the others "Bientôt"', async ({
	page
}) => {
	await page.goto('/disciplines');

	await expect(page.getByRole('heading', { level: 1, name: 'Disciplines' })).toBeVisible();
	const names = ['Numbers', 'Cards', 'Words', 'Images', 'Names', 'International Names'];
	for (const name of names) {
		await expect(page.getByRole('heading', { level: 3, name, exact: true })).toBeVisible();
	}
	// What is playable comes first: Words before Images.
	const titles = (await page.getByRole('heading', { level: 3 }).allTextContents()).map((title) =>
		title.trim()
	);
	expect(titles.filter((title) => names.includes(title))).toEqual(names);
	await expect(page.getByRole('link', { name: 'Jouer', exact: true })).toHaveCount(3);
	// Images, Names and International Names, then the 9 IAM events.
	await expect(page.getByText('Bientôt', { exact: true })).toHaveCount(12);
	await expect(page.getByRole('link', { name: 'Mode personnalisé' })).toHaveCount(3);
});

test('Jouer on Numbers opens its launch screen', async ({ page }) => {
	await page.goto('/disciplines');
	await page.getByRole('link', { name: 'Jouer', exact: true }).first().click();

	await expect(page).toHaveURL(/\/train\/numbers$/);
	await expect(
		page.getByRole('heading', { level: 1, name: 'Lancer un essai de Numbers' })
	).toBeVisible();
});

test('Words is playable from the Disciplines page, without a language choice', async ({ page }) => {
	await page.goto('/disciplines');
	await page
		.locator('article')
		.filter({ has: page.getByRole('heading', { level: 3, name: 'Words', exact: true }) })
		.getByRole('link', { name: 'Jouer', exact: true })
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

test('the format filter shows Memory League or IAM only', async ({ page }) => {
	await page.goto('/disciplines');
	const filter = page.getByRole('group', { name: 'Format' });
	const memoryLeague = page.getByRole('heading', { level: 2, name: /^Memory League/ });
	const iam = page.getByRole('heading', { level: 2, name: /^IAM/ });

	await expect(filter.getByRole('button', { name: 'Toutes' })).toHaveAttribute(
		'aria-pressed',
		'true'
	);
	await expect(memoryLeague).toBeVisible();
	await expect(iam).toBeVisible();

	await filter.getByRole('button', { name: 'IAM' }).click();
	await expect(memoryLeague).toHaveCount(0);
	await expect(page.getByText('Binary Digits')).toBeVisible();

	await filter.getByRole('button', { name: 'Memory League' }).click();
	await expect(iam).toHaveCount(0);
	await expect(page.getByRole('link', { name: 'Jouer', exact: true })).toHaveCount(3);
});

test('"Mode personnalisé" on Numbers opens its launch screen in custom mode', async ({ page }) => {
	await page.goto('/disciplines');
	await page.getByRole('link', { name: 'Mode personnalisé' }).first().click();

	await expect(page).toHaveURL(/\/train\/numbers\?mode=custom$/);
	await expect(page.getByRole('radio', { name: 'Personnalisé' })).toBeChecked();
});
