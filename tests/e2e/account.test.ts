import { expect, test, type Page } from './fixtures';

// Mon espace (mock-up 10, CU16, CU17): the state of the synchronisation and the sign-out.
// Statistics and records come with the lot 4.

const title = (page: Page) => page.getByRole('heading', { name: 'Mon espace', level: 1 });

test('Mon espace shows the synchronisation state and its last date', async ({ page, dataApi }) => {
	await page.goto('/account');

	await expect(title(page)).toBeVisible();
	await expect(page.getByText('Connecté avec une passkey')).toBeVisible();
	await expect.poll(() => dataApi.calls.filter((call) => call.fn === 'trials').length).toBe(1);
	const sync = page.getByRole('region', { name: 'Synchronisation' });
	await expect(sync.getByRole('status')).toHaveText('Synchronisé à l’instant');
	await expect(sync.getByText(/^Dernière : aujourd'hui à \d{2}:\d{2}$/)).toBeVisible();
});

test('"Synchroniser maintenant" starts a synchronisation', async ({ page, dataApi }) => {
	await page.goto('/account');
	await expect.poll(() => dataApi.calls.filter((call) => call.fn === 'trials').length).toBe(1);

	await page.getByRole('button', { name: 'Synchroniser maintenant' }).click();

	await expect.poll(() => dataApi.calls.filter((call) => call.fn === 'trials').length).toBe(2);
});

test('offline, "Synchroniser maintenant" is disabled and the state says so', async ({
	page,
	context
}) => {
	await page.goto('/account');
	const button = page.getByRole('button', { name: 'Synchroniser maintenant' });
	await expect(button).toBeEnabled();

	await context.setOffline(true);

	await expect(button).toBeDisabled();
	await expect(
		page.getByRole('region', { name: 'Synchronisation' }).getByRole('status')
	).toHaveText('Hors connexion');

	await context.setOffline(false);

	await expect(button).toBeEnabled();
});

test('"Se déconnecter" signs out and keeps the trials on the device', async ({ page }) => {
	await page.goto('/');
	await page.getByRole('link', { name: 'Lancer un essai' }).click();
	await page.getByRole('button', { name: 'Commencer' }).click();
	await expect(page.getByText(/^Groupe \d+ sur \d+$/)).toBeVisible();
	await page.keyboard.press('Enter');
	await page.getByRole('button', { name: 'Finished' }).click();
	await expect(page.getByRole('heading', { name: /sur 80/ })).toBeVisible();
	await page.getByRole('link', { name: 'Mon espace' }).click();

	await page.getByRole('button', { name: 'Se déconnecter' }).click();

	await expect(page.getByText('Non connecté : vos essais restent sur cet appareil.')).toBeVisible();
	await expect(page.getByRole('button', { name: 'Se connecter' })).toBeVisible();
	await page.getByRole('link', { name: 'Historique' }).first().click();
	await expect(page.getByRole('list', { name: 'Essais' }).getByRole('listitem')).toHaveCount(1);
});

test.describe('without a session', () => {
	test.use({ session: 'invalid' });

	test('without a session, Mon espace offers to sign in', async ({ page }) => {
		await page.goto('/');
		await page.getByRole('button', { name: 'Continuer hors connexion' }).click();
		await page.getByRole('link', { name: 'Mon espace' }).click();

		await expect(title(page)).toBeVisible();
		await expect(page.getByRole('button', { name: 'Synchroniser maintenant' })).toBeDisabled();
		await page.getByRole('button', { name: 'Se connecter' }).click();

		await expect(page.getByRole('heading', { name: 'Se connecter', level: 1 })).toBeVisible();
	});
});
