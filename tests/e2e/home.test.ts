import { expect, test } from './fixtures';

test('the home page offers to launch a Numbers trial', async ({ page }) => {
	await page.goto('/');

	await expect(page).toHaveTitle('memory-trainer');
	await expect(page.getByRole('heading', { level: 2, name: 'Numbers' })).toBeVisible();
	await expect(page.getByRole('link', { name: 'Lancer un essai' })).toBeVisible();
});

// The menu "Disciplines ▾" exists on a wide screen only: under 760 px, the tab bar replaces it.
const PHONE_WIDTH = 760;

test('the menu of the disciplines leads to Numbers only, the others are marked as coming soon', async ({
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
	await expect(navigation.getByRole('link', { name: 'Cards' })).toHaveCount(0);
	await expect(navigation.getByText('Bientôt')).toHaveCount(3);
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
	await page.getByRole('link', { name: 'Numbers' }).focus();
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
