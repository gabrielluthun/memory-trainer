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
	const current = page.locator('.track li.current .card');
	await expect(current).toHaveCount(3);
	const names = await current.evaluateAll((cards) =>
		cards.map((card) => card.getAttribute('aria-label'))
	);
	for (const name of names) {
		expect(name).toMatch(/^(As|Deux|Trois|Quatre|Cinq|Six|Sept|Huit|Neuf|Dix|Valet|Dame|Roi) de /);
	}
	// The cards show their index as printed ("K♠", "10♥"), never their code ("KS", "TH").
	expect(await page.locator('.track li.current').innerText()).not.toMatch(/\b[2-9TAJQK][SHDC]\b/);

	await page.keyboard.press('ArrowRight');
	await expect(page.getByText('Groupe 2 sur 2')).toBeVisible();
	const next = await page
		.locator('.track li.current .card')
		.evaluateAll((cards) => cards.map((card) => card.getAttribute('aria-label')));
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
	const finished = await page.getByRole('button', { name: 'Terminer' }).boundingBox();
	const reserve = await page.getByRole('heading', { name: 'Cartes à placer' }).boundingBox();
	expect(insert!.y).toBeLessThan(reserve!.y);
	expect(finished!.y).toBeLessThan(reserve!.y);
});

// Cards result, detail and history: the corrected copy never shows a card code.

/** A standard Cards trial: the first `right` cards placed right, the next one wrong, the rest blank. */
async function playCardsTrial(page: Page, right: number) {
	await page.goto('/train/cards');
	await zeroPauses(page);
	await page.getByRole('button', { name: 'Commencer' }).click();
	await expect(page.getByText('Groupe 1 sur 18')).toBeVisible();
	const names: string[] = [];
	for (let group = 0; group < 18; group++) {
		const group_ = await page
			.locator('.track li.current .card')
			.evaluateAll((cards) => cards.map((card) => card.getAttribute('aria-label') ?? ''));
		names.push(...group_);
		if (group < 17) await page.keyboard.press('ArrowRight');
	}
	expect(names).toHaveLength(52);
	await page.keyboard.press('Enter');
	await expect(page.getByRole('heading', { name: 'Votre rappel' })).toBeVisible();
	const place = async (name: string) => {
		// On a phone, the cards to place show one suit at a time.
		const tab = { pique: 'Piques', cœur: 'Cœurs', carreau: 'Carreaux', trèfle: 'Trèfles' }[
			name.split(' de ')[1]
		];
		if ((await page.getByRole('tab').count()) > 0) {
			await page.getByRole('tab', { name: tab }).click();
		}
		await page.getByRole('button', { name, exact: true }).click();
	};
	for (const name of names.slice(0, right)) await place(name);
	// A wrong card: the one that belongs to the cell after the next.
	await place(names[right + 1]);
	await page.getByRole('button', { name: 'Terminer' }).click();
	await expect(
		page.getByRole('heading', { name: new RegExp(`^${right}\\s*sur 52`) })
	).toBeVisible();
	return names;
}

test('US02 CA3 — the result counts the cards at the right position, wrong cards struck out with the right one in red', async ({
	page
}) => {
	const names = await playCardsTrial(page, 20);

	await expect(page).toHaveTitle(/Essai Cards/);
	await expect(page.getByRole('heading', { name: 'Copie corrigée' })).toBeVisible();
	await expect(page.getByLabel(`Case 1 : ${names[0]}, juste`)).toBeVisible();
	await expect(page.getByLabel(`Case 21 : ${names[21]} au lieu de ${names[20]}`)).toBeVisible();
	await expect(page.getByLabel(`Case 22 : vide, attendu ${names[21]}`)).toBeVisible();
	// 13 cards per row on a computer, 8 on a phone.
	await expect(page.getByLabel(/^Ligne 1 : (13 sur 13|8 sur 8)$/)).toBeVisible();

	const wrong = page.locator('.cell.wrong');
	await expect(wrong).toHaveCount(1);
	await expect(wrong.locator('s')).toHaveText(/^\s*(10|[2-9AJQK])\s*[♠♥♦♣]\s*$/);
	await expect(wrong.locator('.expected')).toHaveText(/^\s*(10|[2-9AJQK])\s*[♠♥♦♣]\s*$/);
	await expect(page.locator('.cell.blank')).toHaveCount(31);

	// A card code is never shown nor read as is ("TS" for the ten of spades).
	const sheet = page.locator('section.sheet');
	expect(await sheet.innerText()).not.toMatch(/\b[2-9TAJQK][SHDC]\b/);
	const labels = await sheet
		.locator('[aria-label]')
		.evaluateAll((nodes) => nodes.map((node) => node.getAttribute('aria-label') ?? ''));
	for (const label of labels) expect(label).not.toMatch(/\b[2-9TAJQK][SHDC]\b/);
});

test('the history lists the Cards trial, filtered by Cards, and its detail opens', async ({
	page
}) => {
	await playCardsTrial(page, 3);
	await page.getByRole('link', { name: 'Historique' }).first().click();

	// The history opens on all the disciplines: the Cards trial is listed without touching the filter.
	const trials = page.getByRole('list', { name: 'Essais' }).getByRole('link');
	await expect(page.getByLabel('Discipline')).toHaveValue('all');
	await expect(trials).toHaveCount(1);
	await expect(trials.first()).toContainText('3 / 52');

	await page.getByLabel('Discipline').selectOption({ label: 'Cards' });
	await expect(trials).toHaveCount(1);

	await page.getByLabel('Discipline').selectOption({ label: 'Numbers' });
	await expect(trials).toHaveCount(0);

	await page.getByLabel('Discipline').selectOption({ label: 'Cards' });
	await trials.first().click();
	await expect(page).toHaveTitle(/Essai Cards/);
	await expect(page.getByRole('heading', { name: /^3\s*sur 52/ })).toBeVisible();
	await expect(page.getByRole('heading', { name: 'Copie corrigée' })).toBeVisible();
	await expect(page.locator('.cell')).toHaveCount(52);
});

test('Rejouer launches Cards again, in the action colour (events have no colour)', async ({
	page
}) => {
	await playCardsTrial(page, 1);
	await expect(page.getByRole('link', { name: 'Rejouer' })).toHaveCSS(
		'background-color',
		'rgb(36, 70, 211)'
	);
	// The legend of the copy shows a right card in the ink of the card, and a Cards row mark.
	// (The legend is not shown on a phone.)
	if ((page.viewportSize()?.width ?? 0) > PHONE_WIDTH) {
		const legend = page.getByRole('list', { name: 'Légende' });
		await expect(legend).toContainText('11/13');
		await expect(legend).not.toContainText('17/20');
	}
	await page.getByRole('link', { name: 'Rejouer' }).click();
	await expect(page).toHaveURL(/\/train\/cards$/);
});

// Launch screen: one screen for every discipline, with the texts and bounds of the one shown.

const PHONE_BREAKPOINT = 760;

test('the menu goes from the Numbers launch to the Cards launch', async ({ page }) => {
	test.skip((page.viewportSize()?.width ?? 0) <= PHONE_BREAKPOINT, 'phone: tab bar');
	await page.goto('/train/numbers?mode=custom');
	await expect(page.getByRole('heading', { name: 'Lancer un essai de Numbers' })).toBeVisible();
	await expect(page.getByLabel('Nombre de chiffres')).toBeEnabled();

	await page.getByRole('button', { name: 'Menu des épreuves' }).click();
	await page
		.getByRole('navigation', { name: 'Navigation principale' })
		.getByRole('link', { name: 'Cards' })
		.click();

	await expect(page).toHaveURL(/\/train\/cards$/);
	await expect(page.getByRole('heading', { name: 'Lancer un essai de Cards' })).toBeVisible();
	await expect(page.getByRole('radio', { name: 'Standard' })).toBeChecked();
	await expect(page.getByLabel('Nombre de cartes')).toHaveValue('52');
	await zeroPauses(page);
	await page.getByRole('button', { name: 'Commencer' }).click();
	await expect(page.getByText('Groupe 1 sur 18')).toBeVisible();
	await expect(page.locator('.track li.current .card')).toHaveCount(3);
});

test('a custom trial of 53 cards cannot start, 52 can', async ({ page }) => {
	await page.goto('/train/cards');
	await page.getByRole('radio', { name: 'Personnalisé' }).click();
	const count = page.getByLabel('Nombre de cartes');
	const start = page.getByRole('button', { name: 'Commencer' });

	await count.fill('53');
	await expect(count).toHaveAttribute('aria-invalid', 'true');
	await expect(page.getByText('De 1 à 52 cartes.')).toBeVisible();
	await expect(start).toBeDisabled();

	await count.fill('52');
	await expect(count).toHaveAttribute('aria-invalid', 'false');
	await expect(start).toBeEnabled();
	await zeroPauses(page);
	await start.click();
	await expect(page.getByText('Groupe 1 sur 18')).toBeVisible();
});

test('a Cards setting of 53 from another device is shown invalid, without crashing', async ({
	page,
	dataApi
}) => {
	const errors: string[] = [];
	page.on('pageerror', (error) => errors.push(error.message));
	dataApi.account = {
		interface_language: 'fr',
		settings_modified_at: '2099-01-01T00:00:00+00:00',
		discipline_settings: [
			{
				discipline: 'cards',
				group_pattern: [3],
				pause_before_memorization_s: 0,
				pause_before_recall_s: 0,
				launch_mode: 'custom',
				custom_item_count: 53,
				custom_memorization_s: 60,
				content_language: null
			}
		]
	};

	// The settings are taken once synchronised, then kept on the device for the next screen.
	await page.goto('/');
	await expect(page.getByRole('status').filter({ hasText: 'Synchronisé' })).toBeVisible();
	await page.goto('/train/cards');

	await expect(page.getByLabel('Nombre de cartes')).toHaveValue('53');
	await expect(page.getByLabel('Nombre de cartes')).toHaveAttribute('aria-invalid', 'true');
	await expect(page.getByRole('button', { name: 'Commencer' })).toBeDisabled();
	expect(errors).toEqual([]);
});
