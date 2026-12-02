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

// Cards recall: cards taken from the deck, placed in cells, never shown as raw codes.

const PHONE_WIDTH = 760;

async function startCardsRecall(page: Page) {
	await page.goto('/train/cards');
	await page.getByRole('radio', { name: 'Personnalisé' }).click();
	await page.locator('#item-count').fill('5');
	await zeroPauses(page);
	await page.getByRole('button', { name: 'Commencer' }).click();
	await expect(page.getByText('Groupe 1 sur 2')).toBeVisible();
	await page.keyboard.press('Enter');
	await expect(page.getByRole('heading', { name: 'Votre rappel' })).toBeVisible();
}

test('US02 CA2 — clicking a card places it in the selected cell and leaves an empty slot below', async ({
	page
}) => {
	await startCardsRecall(page);
	await expect(page.getByRole('button', { name: 'Position 1', exact: true })).toHaveAttribute(
		'aria-current',
		'true'
	);
	const empty = page.locator('.reserve-slot.empty');
	await expect(empty).toHaveCount(0);

	await page.getByRole('button', { name: 'As de pique', exact: true }).click();

	await expect(page.getByRole('button', { name: 'Position 1 : As de pique' })).toBeVisible();
	await expect(page.getByRole('button', { name: 'As de pique', exact: true })).toHaveCount(0);
	await expect(empty).toHaveCount(1);
	// The empty slot is neither a button nor focusable.
	await expect(empty.first()).toHaveJSProperty('tagName', 'SPAN');
	expect(await empty.first().evaluate((slot) => (slot as HTMLElement).tabIndex)).toBe(-1);
	// After the placing, the focus moved on to the next card of the suit, and cannot go to the slot.
	const next = page.getByRole('button', { name: 'Deux de pique', exact: true });
	await expect(next).toBeFocused();
	await empty.first().focus();
	await expect(next).toBeFocused();
	await expect(page.getByRole('button', { name: 'Position 2', exact: true })).toHaveAttribute(
		'aria-current',
		'true'
	);
});

test('RG10 — clicking a placed card sends it back to its slot', async ({ page }) => {
	await startCardsRecall(page);
	await page.getByRole('button', { name: 'As de pique', exact: true }).click();
	await page.getByRole('button', { name: 'Position 1 : As de pique' }).click();

	await expect(page.getByRole('button', { name: 'Position 1', exact: true })).toBeVisible();
	await expect(page.getByRole('button', { name: 'As de pique', exact: true })).toBeVisible();
	await expect(page.locator('.reserve-slot.empty')).toHaveCount(0);
});

test('RG10 — + and − insert and remove a cell', async ({ page }) => {
	await startCardsRecall(page);
	await page.getByRole('button', { name: 'Position 3', exact: true }).click();
	await page.getByRole('button', { name: 'Trois de pique', exact: true }).click();
	await page.getByRole('button', { name: 'Position 1', exact: true }).click();

	await page.keyboard.press('+');
	await expect(page.locator('.recall-cell')).toHaveCount(5);
	await expect(page.getByRole('button', { name: 'Position 4 : Trois de pique' })).toBeVisible();

	await page.keyboard.press('-');
	await expect(page.locator('.recall-cell')).toHaveCount(5);
	await expect(page.getByRole('button', { name: 'Position 3 : Trois de pique' })).toBeVisible();
});

test('mobile — the cards to place show one suit at a time, with ♠ ♥ ♦ ♣ tabs', async ({ page }) => {
	test.skip((page.viewportSize()?.width ?? 0) > PHONE_WIDTH, 'wide screen: four rows');
	await startCardsRecall(page);
	const tabs = page.getByRole('tab');
	await expect(tabs).toHaveCount(4);
	await expect(tabs.first()).toHaveAttribute('aria-selected', 'true');
	await expect(page.getByRole('button', { name: 'As de pique', exact: true })).toBeVisible();
	await expect(page.getByRole('button', { name: 'As de cœur', exact: true })).toHaveCount(0);

	await page.getByRole('tab', { name: 'Cœurs' }).click();
	await expect(page.getByRole('button', { name: 'As de cœur', exact: true })).toBeVisible();
	await expect(page.getByRole('button', { name: 'As de pique', exact: true })).toHaveCount(0);
});

test('wide screen — the four suits show in rows', async ({ page }) => {
	test.skip((page.viewportSize()?.width ?? 0) <= PHONE_WIDTH, 'phone: tabs');
	await startCardsRecall(page);
	await expect(page.getByRole('tab')).toHaveCount(0);
	await expect(page.getByRole('button', { name: 'As de trèfle', exact: true })).toBeVisible();
	await expect(page.getByRole('button', { name: 'Roi de pique', exact: true })).toBeVisible();
});

async function cellWidths(page: Page) {
	const boxes = await page
		.locator('.recall-cell')
		.evaluateAll((cells) => cells.map((cell) => cell.getBoundingClientRect()));
	return boxes;
}

async function startFullRecall(page: Page) {
	await page.goto('/train/cards');
	await zeroPauses(page);
	await page.getByRole('button', { name: 'Commencer' }).click();
	await expect(page.getByText('Groupe 1 sur 18')).toBeVisible();
	await page.keyboard.press('Enter');
	await expect(page.getByRole('heading', { name: 'Votre rappel' })).toBeVisible();
}

test('wide screen — the 52 cells have the same width, 26 on the first row', async ({ page }) => {
	test.skip((page.viewportSize()?.width ?? 0) <= PHONE_WIDTH, 'phone: 8 per row');
	await startFullRecall(page);
	const boxes = await cellWidths(page);
	expect(boxes).toHaveLength(52);
	for (const box of boxes) expect(Math.abs(box.width - boxes[0].width)).toBeLessThan(0.5);
	expect(boxes.filter((box) => Math.abs(box.top - boxes[0].top) < 1)).toHaveLength(26);
	expect(boxes[26].top).toBeGreaterThan(boxes[0].top);
	expect(Math.abs(boxes[51].top - boxes[26].top)).toBeLessThan(1);
});

test('mobile — the 52 cells have the same width, 8 per row', async ({ page }) => {
	test.skip((page.viewportSize()?.width ?? 0) > PHONE_WIDTH, 'wide screen: 26 per row');
	await startFullRecall(page);
	const boxes = await cellWidths(page);
	expect(boxes).toHaveLength(52);
	for (const box of boxes) expect(Math.abs(box.width - boxes[0].width)).toBeLessThan(0.5);
	expect(boxes.filter((box) => Math.abs(box.top - boxes[0].top) < 1)).toHaveLength(8);
	const remove = await page.getByRole('button', { name: 'Supprimer la case' }).boundingBox();
	const insert = await page.getByRole('button', { name: 'Insérer une case' }).boundingBox();
	expect(remove?.height).toBeCloseTo(insert?.height ?? 0, 0);
});

test('wide screen — insert, remove and finish sit under the cells, above the cards to place', async ({
	page
}) => {
	test.skip((page.viewportSize()?.width ?? 0) <= PHONE_WIDTH, 'phone: under the reserve');
	await startCardsRecall(page);
	const insert = await page.getByRole('button', { name: 'Insérer une case' }).boundingBox();
	const finished = await page.getByRole('button', { name: 'Finished' }).boundingBox();
	const reserve = await page.getByRole('heading', { name: 'Cartes à placer' }).boundingBox();
	expect(insert!.y).toBeLessThan(reserve!.y);
	expect(finished!.y).toBeLessThan(reserve!.y);
});
