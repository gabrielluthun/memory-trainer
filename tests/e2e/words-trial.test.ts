import { expect, test, type Page } from './fixtures';

// US04 (S'entraîner à Words), memorization: RG44, mock-up 04. The 50 words are all on screen.

async function zeroPauses(page: Page) {
	for (const pause of ['Pause avant la mémorisation', 'Pause avant le rappel']) {
		await page
			.getByRole('radiogroup', { name: pause })
			.getByRole('radio', { name: '0 s', exact: true })
			.click();
	}
}

async function launch(page: Page) {
	await page.goto('/train/words');
	await zeroPauses(page);
	await page.getByRole('button', { name: 'Commencer' }).click();
	await expect(page.getByText('Groupe 1 sur 50')).toBeVisible();
}

test('US04 CA4 — the 50 words show in columns of 15, the current word is framed and → moves it', async ({
	page,
	isMobile
}) => {
	test.skip(isMobile, 'On a phone only two columns are shown at a time.');
	await launch(page);

	const columns = page.locator('.word-columns .column');
	await expect(columns).toHaveCount(4);
	await expect(columns.nth(0).locator('li')).toHaveCount(15);
	await expect(columns.nth(1).locator('li')).toHaveCount(15);
	await expect(columns.nth(2).locator('li')).toHaveCount(15);
	await expect(columns.nth(3).locator('li')).toHaveCount(5);
	for (let index = 0; index < 4; index++) await expect(columns.nth(index)).toBeVisible();

	// Read from top to bottom, then column after column: the numbers follow.
	const numbers = await page.locator('.word-columns li .number').allTextContents();
	expect(numbers).toEqual(Array.from({ length: 50 }, (_, index) => String(index + 1)));

	const current = page.locator('.word-columns li.current');
	await expect(current).toHaveCount(1);
	await expect(current.locator('.number')).toHaveText('1');
	const first = (await current.locator('.word').innerText()).trim();
	expect(first).not.toBe('');
	await expect(page.getByText(`Groupe 1 : ${first}`)).toBeAttached();

	await page.keyboard.press('ArrowRight');
	await expect(page.getByText('Groupe 2 sur 50')).toBeVisible();
	await expect(current.locator('.number')).toHaveText('2');
	await expect(current).toHaveCount(1);

	await page.keyboard.press('ArrowLeft');
	await expect(current.locator('.number')).toHaveText('1');

	// The 16th word is the first of the second column.
	for (let press = 0; press < 15; press++) await page.keyboard.press('ArrowRight');
	await expect(current.locator('.number')).toHaveText('16');
	await expect(columns.nth(1).locator('li.current')).toHaveCount(1);

	await page.keyboard.press('Space');
	await expect(current.locator('.number')).toHaveText('1');
});

test('US04 CA4 — with the pattern "2", the frame holds two words', async ({ page, isMobile }) => {
	test.skip(isMobile, 'The settings are checked on the desktop layout.');
	await page.goto('/train/words');
	await page.getByRole('button', { name: 'Paramètres de Words', exact: true }).click();
	await page.getByLabel('Groupe 1').selectOption('2');
	await expect(page.getByText('Enregistré sur cet appareil.')).toBeVisible();
	await page.keyboard.press('Escape');
	await zeroPauses(page);
	await page.getByRole('button', { name: 'Commencer' }).click();

	await expect(page.getByText('Groupe 1 sur 25')).toBeVisible();
	const current = page.locator('.word-columns li.current');
	await expect(current).toHaveCount(2);
	await page.keyboard.press('ArrowRight');
	await expect(page.getByText('Groupe 2 sur 25')).toBeVisible();
	await expect(current.locator('.number')).toHaveText(['3', '4']);
});

test('mobile — two columns at a time, the view follows the current word', async ({
	page,
	isMobile
}) => {
	test.skip(!isMobile, 'Only the phone layout shows two columns at a time.');
	await launch(page);

	const columns = page.locator('.word-columns .column');
	await expect(columns.nth(0)).toBeVisible();
	await expect(columns.nth(1)).toBeVisible();
	await expect(columns.nth(2)).toBeHidden();
	await expect(columns.nth(3)).toBeHidden();
	await expect(page.getByText('Colonnes 1 et 2 sur 4')).toBeVisible();

	// The 30th word is the last of the second column: the view stays.
	for (let press = 0; press < 29; press++) await page.keyboard.press('ArrowRight');
	await expect(columns.nth(1)).toBeVisible();
	await expect(columns.nth(2)).toBeHidden();

	// The 31st opens the third column: the view moves to columns 3 and 4.
	await page.keyboard.press('ArrowRight');
	await expect(page.getByText('Groupe 31 sur 50')).toBeVisible();
	await expect(columns.nth(0)).toBeHidden();
	await expect(columns.nth(2)).toBeVisible();
	await expect(columns.nth(3)).toBeVisible();
	await expect(page.getByText('Colonnes 3 et 4 sur 4')).toBeVisible();

	// ← brings the view back.
	await page.keyboard.press('ArrowLeft');
	await expect(columns.nth(0)).toBeVisible();
	await expect(columns.nth(2)).toBeHidden();
});
