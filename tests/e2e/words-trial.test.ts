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

async function setPattern(page: Page, size: string) {
	await page.goto('/train/words');
	await page.getByRole('button', { name: 'Paramètres de Words', exact: true }).click();
	await page.getByLabel('Groupe 1').selectOption(size);
	await expect(page.getByText('Enregistré sur cet appareil.')).toBeVisible();
	await page.keyboard.press('Escape');
	await zeroPauses(page);
	await page.getByRole('button', { name: 'Commencer' }).click();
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

test('US04 CA4 — with the pattern "2", the frame holds two words, also across two columns', async ({
	page,
	isMobile
}) => {
	test.skip(isMobile, 'The settings are checked on the desktop layout.');
	await setPattern(page, '2');

	await expect(page.getByText('Groupe 1 sur 25')).toBeVisible();
	const current = page.locator('.word-columns li.current');
	await expect(current).toHaveCount(2);
	const word = (number: string) =>
		page
			.locator('.word-columns li')
			.filter({ has: page.locator('.number', { hasText: new RegExp(`^${number}$`) }) });
	// Inside a column: the first word opens the frame, the second closes it.
	await expect(word('1')).toHaveClass(/\bfirst\b/);
	await expect(word('1')).not.toHaveClass(/\blast\b/);
	await expect(word('2')).toHaveClass(/\blast\b/);
	await expect(word('2')).not.toHaveClass(/\bfirst\b/);

	await page.keyboard.press('ArrowRight');
	await expect(page.getByText('Groupe 2 sur 25')).toBeVisible();
	await expect(current.locator('.number')).toHaveText(['3', '4']);

	// Group 8 holds the words 15 and 16: one at the foot of a column, one at the top of the next.
	for (let press = 0; press < 6; press++) await page.keyboard.press('ArrowRight');
	await expect(page.getByText('Groupe 8 sur 25')).toBeVisible();
	await expect(current.locator('.number')).toHaveText(['15', '16']);
	for (const number of ['15', '16']) {
		await expect(word(number)).toHaveClass(/\bfirst\b/);
		await expect(word(number)).toHaveClass(/\blast\b/);
	}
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

test('mobile — a group across two views shows its columns, then the view comes back', async ({
	page,
	isMobile
}) => {
	test.skip(!isMobile, 'Only the phone layout shows two columns at a time.');
	await setPattern(page, '4');
	await expect(page.getByText('Groupe 1 sur 13')).toBeVisible();

	const columns = page.locator('.word-columns .column');
	const shown = async (...visible: number[]) => {
		for (let index = 0; index < 4; index++) {
			if (visible.includes(index)) await expect(columns.nth(index)).toBeVisible();
			else await expect(columns.nth(index)).toBeHidden();
		}
	};
	await shown(0, 1);

	// Group 8 is the words 29 to 32: columns 2 and 3, so that all four words are on screen.
	for (let press = 0; press < 7; press++) await page.keyboard.press('ArrowRight');
	await expect(page.getByText('Groupe 8 sur 13')).toBeVisible();
	await shown(1, 2);
	await expect(page.getByText('Colonnes 2 et 3 sur 4')).toBeVisible();
	const current = page.locator('.word-columns li.current');
	await expect(current.locator('.number')).toHaveText(['29', '30', '31', '32']);
	for (const number of ['29', '30', '31', '32'])
		await expect(current.filter({ hasText: number }).first()).toBeVisible();

	// Group 9 (33 to 36) is in column 3: back to the pair 3 and 4.
	await page.keyboard.press('ArrowRight');
	await expect(page.getByText('Groupe 9 sur 13')).toBeVisible();
	await shown(2, 3);
	await expect(page.getByText('Colonnes 3 et 4 sur 4')).toBeVisible();

	// Backwards: 2-3, then 1-2.
	await page.keyboard.press('ArrowLeft');
	await shown(1, 2);
	await page.keyboard.press('ArrowLeft');
	await expect(page.getByText('Groupe 7 sur 13')).toBeVisible();
	await shown(0, 1);
	await expect(page.getByText('Colonnes 1 et 2 sur 4')).toBeVisible();
});
