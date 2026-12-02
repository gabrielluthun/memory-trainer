import { expect, test, type Page } from './fixtures';

// Cards memorization: groups of 3 cards shown as images named in words, never as raw codes.

async function zeroPauses(page: Page) {
	for (const pause of ['Pause avant la mémorisation', 'Pause avant le rappel']) {
		await page
			.getByRole('radiogroup', { name: pause })
			.getByRole('radio', { name: '0 s', exact: true })
			.click();
	}
}

test('a custom Cards trial shows 3 named cards per group and → moves to the next group', async ({
	page
}) => {
	await page.goto('/train/cards');
	await page.getByRole('radio', { name: 'Personnalisé' }).click();
	await page.locator('#item-count').fill('6');
	await zeroPauses(page);
	await page.getByRole('button', { name: 'Commencer' }).click();

	await expect(page.getByText('Groupe 1 sur 2')).toBeVisible();
	const current = page.locator('.track li.current img');
	await expect(current).toHaveCount(3);
	const names = await current.evaluateAll((images) =>
		images.map((image) => image.getAttribute('alt'))
	);
	for (const name of names) {
		expect(name).toMatch(/^(As|Deux|Trois|Quatre|Cinq|Six|Sept|Huit|Neuf|Dix|Valet|Dame|Roi) de /);
	}
	expect(await page.locator('.track li.current').innerText()).toBe('');

	await page.keyboard.press('ArrowRight');
	await expect(page.getByText('Groupe 2 sur 2')).toBeVisible();
	const next = await page
		.locator('.track li.current img')
		.evaluateAll((images) => images.map((image) => image.getAttribute('alt')));
	expect(next).toHaveLength(3);
	expect(next).not.toEqual(names);
});

test('digits and Backspace do nothing during a Cards recall (no error)', async ({ page }) => {
	const errors: string[] = [];
	page.on('pageerror', (error) => errors.push(error.message));
	await page.goto('/train/cards');
	await page.getByRole('radio', { name: 'Personnalisé' }).click();
	await page.locator('#item-count').fill('6');
	await zeroPauses(page);
	await page.getByRole('button', { name: 'Commencer' }).click();
	await expect(page.getByText('Groupe 1 sur 2')).toBeVisible();
	await page.keyboard.press('Enter');
	await expect(page.getByRole('heading', { name: 'Votre rappel' })).toBeVisible();

	await page.keyboard.press('5');
	await page.keyboard.press('Backspace');
	await page.keyboard.press('+');

	expect(errors).toEqual([]);
});
