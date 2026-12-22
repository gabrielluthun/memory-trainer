import { expect, test, type Page } from './fixtures';

test('the home page offers to launch a Numbers trial', async ({ page }) => {
	await page.goto('/');

	await expect(page).toHaveTitle('Mnemora');
	await expect(page.getByRole('heading', { level: 2, name: 'Numbers' })).toBeVisible();
	await expect(page.getByRole('link', { name: 'Lancer un essai' })).toBeVisible();
});

// Under 760 px, the tab bar replaces the links of the top bar.
const PHONE_WIDTH = 760;

test('an unknown path is served by the app, which shows its own 404 page (SPA mode)', async ({
	page
}) => {
	// The HTTP status depends on the server (vite preview answers 404, Cloudflare Pages 200):
	// what matters is that the app itself loads and shows its 404 page.
	await page.goto('/does-not-exist');

	await expect(page.getByRole('heading', { name: '404' })).toBeVisible();
});

test('on a phone, the tab bar leads to the Disciplines page', async ({ page }) => {
	await page.goto('/');
	test.skip((page.viewportSize()?.width ?? 0) > PHONE_WIDTH, 'wide screen: top bar');

	await page
		.getByRole('navigation', { name: 'Navigation principale' })
		.getByRole('link', { name: 'Disciplines' })
		.click();

	await expect(page).toHaveURL(/\/disciplines$/);
});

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

test('the home shows Reprendre, Cette semaine, Série, Régularité, Derniers essais and Bientôt', async ({
	page
}) => {
	await playTrial(page, 3);
	await page.goto('/');

	await expect(page.getByText('Reprendre là où vous en étiez')).toBeVisible();
	await expect(page.getByRole('heading', { level: 2, name: 'Numbers · Standard' })).toBeVisible();
	const resume = page.getByRole('region', { name: /Numbers/ });
	await expect(resume).toContainText('Meilleur : 3 / 80 · Dernier : aujourd');
	await expect(resume.getByRole('link', { name: 'Mode personnalisé' })).toHaveAttribute(
		'href',
		'/train/numbers?mode=custom'
	);
	await expect(resume.getByRole('link', { name: 'Changer d’épreuve' })).toHaveAttribute(
		'href',
		'/disciplines'
	);
	const week = page.getByRole('region', { name: 'Cette semaine' });
	await expect(week.getByText('essai', { exact: true })).toBeVisible();
	await expect(week.getByText('jour entraîné', { exact: true })).toBeVisible();
	await expect(week.getByText('1', { exact: true })).toBeVisible();
	await expect(week).toContainText('1/7');
	await expect(page.getByRole('region', { name: 'Série' })).toContainText('1 jour');
	const regularity = page.getByRole('region', { name: 'Régularité' });
	await expect(
		regularity.getByRole('list', { name: /15 dernières semaines/ }).getByRole('listitem')
	).toHaveCount(105);
	await expect(regularity.getByText(/: 1 essai$/)).toHaveCount(1);
	const latest = page.getByRole('region', { name: 'Derniers essais' });
	await expect(latest.getByRole('listitem')).toHaveCount(1);
	await expect(latest.getByRole('listitem')).toContainText('Numbers · Standard');
	await expect(latest.getByRole('listitem')).toContainText('3 / 80');
	await expect(latest.getByRole('link', { name: 'Tout l’historique' })).toBeVisible();
	await expect(page.getByRole('region', { name: 'Bientôt' })).toContainText('Images');
});

test('an empty device shows an invitation instead of figures', async ({ page }) => {
	await page.goto('/');

	await expect(page.getByRole('region', { name: 'Derniers essais' })).toContainText(
		'Aucun essai pour le moment.'
	);
	await expect(page.getByRole('region', { name: 'Série' })).toContainText('Pas encore de série');
});

test('Jouer on Reprendre launches the last discipline', async ({ page }) => {
	await playTrial(page, 0);
	await page.goto('/');

	await page
		.getByRole('region', { name: /Numbers/ })
		.getByRole('link', { name: /^Jouer/ })
		.click();

	await expect(page).toHaveURL(/\/train\/numbers$/);
	await expect(page.getByRole('heading', { name: 'Lancer un essai de Numbers' })).toBeVisible();
});
