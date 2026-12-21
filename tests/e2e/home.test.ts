import { expect, test, type Page } from './fixtures';

test('the home page offers to launch a Numbers trial', async ({ page }) => {
	await page.goto('/');

	await expect(page).toHaveTitle('memory-trainer');
	await expect(page.getByRole('heading', { level: 2, name: 'Numbers' })).toBeVisible();
	await expect(page.getByRole('link', { name: 'Lancer un essai' })).toBeVisible();
});

// The menu "Disciplines ▾" exists on a wide screen only: under 760 px, the tab bar replaces it.
const PHONE_WIDTH = 760;

test('the menu of the disciplines leads to Numbers, Cards and Words, the others are marked as coming soon', async ({
	page
}) => {
	test.skip((page.viewportSize()?.width ?? 0) <= PHONE_WIDTH, 'phone: tab bar');
	await page.goto('/');
	const navigation = page.getByRole('navigation', { name: 'Navigation principale' });

	await expect(navigation.getByRole('link', { name: 'Accueil' })).toHaveAttribute(
		'aria-current',
		'page'
	);
	await page.getByRole('button', { name: 'Menu des épreuves' }).click();
	await expect(navigation.getByRole('link', { name: 'Cards' })).toHaveCount(1);
	await expect(navigation.getByRole('link', { name: 'Words' })).toHaveCount(1);
	await expect(navigation.getByText('Bientôt')).toHaveCount(1);
	await navigation.getByRole('link', { name: 'Numbers' }).click();

	await expect(page).toHaveURL(/\/train\/numbers$/);
});

test('the menu of the disciplines closes with Escape', async ({ page }) => {
	test.skip((page.viewportSize()?.width ?? 0) <= PHONE_WIDTH, 'phone: tab bar');
	await page.goto('/');
	const toggle = page.getByRole('button', { name: 'Menu des épreuves' });

	await toggle.click();
	await expect(toggle).toHaveAttribute('aria-expanded', 'true');
	// The focus is inside the menu when Escape is pressed; it must come back to the button.
	await page
		.getByRole('navigation', { name: 'Navigation principale' })
		.getByRole('link', { name: 'Numbers' })
		.focus();
	await page.keyboard.press('Escape');

	await expect(toggle).toHaveAttribute('aria-expanded', 'false');
	await expect(toggle).toBeFocused();
});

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
	await page.getByRole('button', { name: 'Finished' }).click();
	await expect(
		page.getByRole('heading', { name: new RegExp(`^${right}\\s*sur 80`) })
	).toBeVisible();
}

test('the home shows Reprendre, Cette semaine, Régularité and Derniers essais', async ({
	page
}) => {
	await playTrial(page, 3);
	await page.goto('/');

	await expect(page.getByText('Reprendre là où vous en étiez')).toBeVisible();
	await expect(page.getByRole('heading', { level: 2, name: 'Numbers' })).toBeVisible();
	const week = page.getByRole('region', { name: 'Cette semaine' });
	await expect(week.getByText('essai', { exact: true })).toBeVisible();
	await expect(week.getByText('jour entraîné', { exact: true })).toBeVisible();
	await expect(week.getByText('1', { exact: true })).toBeVisible();
	await expect(week).toContainText('1 / 7');
	const regularity = page.getByRole('region', { name: 'Régularité' });
	await expect(regularity).toContainText('Série : 1 jour');
	await expect(
		regularity.getByRole('list', { name: /8 dernières semaines/ }).getByRole('listitem')
	).toHaveCount(56);
	await expect(regularity.getByText(/: 1 essai$/)).toHaveCount(1);
	const latest = page.getByRole('region', { name: 'Derniers essais' });
	await expect(latest.getByRole('listitem')).toHaveCount(1);
	await expect(latest.getByRole('listitem')).toContainText('Numbers');
	await expect(latest.getByRole('link', { name: 'Tout voir' })).toBeVisible();
});

test('an empty device shows an invitation instead of figures', async ({ page }) => {
	await page.goto('/');

	await expect(page.getByRole('region', { name: 'Derniers essais' })).toContainText(
		'Aucun essai pour le moment.'
	);
	await expect(page.getByRole('region', { name: 'Régularité' })).toContainText('Série : 0 jour');
});

test('JOUER on Reprendre launches the last discipline', async ({ page }) => {
	await playTrial(page, 0);
	await page.goto('/');

	await page
		.getByRole('region', { name: /Numbers/ })
		.getByRole('link', { name: /^Jouer/ })
		.click();

	await expect(page).toHaveURL(/\/train\/numbers$/);
	await expect(page.getByRole('heading', { name: 'Lancer un essai de Numbers' })).toBeVisible();
});
