import { readFileSync } from 'node:fs';
import type { Locator } from '@playwright/test';
import { expect, test, type Page } from './fixtures';

// US04 (S'entraîner à Words), memorization: RG44, mock-up 04. The 50 words are all on screen.

// The layout follows the width of the screen (760px, as the styles do), not the kind of device: an
// iPad is a touch device with the wide layout.
const isPhone = (page: Page) => (page.viewportSize()?.width ?? 0) <= 760;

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
	page
}) => {
	test.skip(isPhone(page), 'On a phone only two columns are shown at a time.');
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

	// The large box above the columns shows the current word, big.
	const box = page.locator('.big-box');
	await expect(box).toBeVisible();
	await expect(box.locator('.big-word')).toHaveText([first]);
	const bigSize = await box
		.locator('.big-word')
		.evaluate((element) => parseFloat(getComputedStyle(element).fontSize));
	const listSize = await current
		.locator('.word')
		.evaluate((element) => parseFloat(getComputedStyle(element).fontSize));
	expect(bigSize).toBeGreaterThanOrEqual(listSize * 3);

	await page.keyboard.press('ArrowRight');
	await expect(page.getByText('Groupe 2 sur 50')).toBeVisible();
	await expect(current.locator('.number')).toHaveText('2');
	await expect(current).toHaveCount(1);
	const second = (await current.locator('.word').innerText()).trim();
	await expect(box.locator('.big-word')).toHaveText([second]);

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
	page
}) => {
	test.skip(isPhone(page), 'The settings are checked on the desktop layout.');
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
	const pair = await current.locator('.word').allInnerTexts();
	await expect(page.locator('.big-box .big-word')).toHaveText(pair.map((word) => word.trim()));

	// The box keeps the same height from one group to the next (no jump of the page).
	const height = async () => (await page.locator('.big-box').boundingBox())?.height;
	const before = await height();
	// Group 8 holds the words 15 and 16: one at the foot of a column, one at the top of the next.
	for (let press = 0; press < 6; press++) await page.keyboard.press('ArrowRight');
	await expect(page.getByText('Groupe 8 sur 25')).toBeVisible();
	await expect(current.locator('.number')).toHaveText(['15', '16']);
	expect(await height()).toBe(before);
	for (const number of ['15', '16']) {
		await expect(word(number)).toHaveClass(/\bfirst\b/);
		await expect(word(number)).toHaveClass(/\blast\b/);
	}
});

test('mobile — only the large box shows, without the columns', async ({ page }) => {
	test.skip(!isPhone(page), 'Only the phone layout hides the columns.');
	await launch(page);

	const box = page.locator('.big-box');
	await expect(box).toBeVisible();
	await expect(box.locator('.big-word')).toHaveCount(1);
	const words = page.locator('.word-columns');
	await expect(words).toBeHidden();
	await expect(page.getByText(/Colonnes? \d/)).toHaveCount(0);

	const first = await box.locator('.big-word').innerText();
	await page.keyboard.press('ArrowRight');
	await expect(page.getByText('Groupe 2 sur 50')).toBeVisible();
	expect(await box.locator('.big-word').innerText()).not.toBe('');
	await page.getByRole('button', { name: 'Groupe précédent' }).click();
	await expect(box.locator('.big-word')).toHaveText([first]);
});

/** The words of the French list, as the application reads them. */
const pool = readFileSync('src/lib/content/words-fr.txt', 'utf8')
	.split('\n')
	.filter((line) => line.trim() !== '');
const LONGEST = pool.reduce((best, word) => (word.length > best.length ? word : best), '');

/**
 * A trial of 5 words with the pattern "2" whose first word is the longest of the list. The draw
 * is a Fisher-Yates shuffle fed by crypto.getRandomValues: while the trial starts, the generator
 * answers "no swap" at each step, except at the step that puts the longest word first. The
 * groups are then [longest, 2nd of the list], [3rd, 4th], [5th] (an incomplete last group).
 */
async function startWithLongestWord(page: Page) {
	await page.goto('/train/words');
	await page.getByRole('button', { name: 'Paramètres de Words', exact: true }).click();
	await page.getByLabel('Groupe 1').selectOption('2');
	await expect(page.getByText('Enregistré sur cet appareil.')).toBeVisible();
	await page.keyboard.press('Escape');
	await page.getByRole('radio', { name: 'Personnalisé' }).click();
	await page.locator('#item-count').fill('5');
	await zeroPauses(page);

	await page.evaluate(
		({ count, target }) => {
			const real = crypto.getRandomValues.bind(crypto);
			let step = 0;
			crypto.getRandomValues = ((buffer: Uint32Array<ArrayBuffer>) => {
				if (!(buffer instanceof Uint32Array) || buffer.length !== 1) return real(buffer);
				const i = count - 1 - step++;
				buffer[0] = i === target ? 0 : i;
				return buffer;
			}) as typeof crypto.getRandomValues;
			(window as unknown as { restoreRandom: () => void }).restoreRandom = () => {
				crypto.getRandomValues = real;
			};
		},
		{ count: pool.length, target: pool.indexOf(LONGEST) }
	);
	await page.getByRole('button', { name: 'Commencer' }).click();
	await expect(page.getByText('Groupe 1 sur 3')).toBeVisible();
	await page.evaluate(() => (window as unknown as { restoreRandom: () => void }).restoreRandom());
}

test('the large box never cuts a word and keeps its height, with the longest word of the list', async ({
	page
}) => {
	expect(LONGEST).toBe('imperméabilisation');
	await startWithLongestWord(page);

	const box = page.locator('.big-box');
	const measure = async () =>
		box.evaluate((element) => {
			const lines = Array.from(element.querySelectorAll('.big-word')).map((word) => {
				const range = document.createRange();
				range.selectNodeContents(word);
				return { lines: range.getClientRects().length, width: word.scrollWidth };
			});
			const inner = element.clientWidth - 2 * parseFloat(getComputedStyle(element).paddingLeft);
			return {
				height: element.getBoundingClientRect().height,
				overflowing: lines.some((line) => line.width > inner + 0.5),
				oneLine: lines.every((line) => line.lines === 1),
				fits: element.scrollWidth <= element.clientWidth,
				inner
			};
		});

	// Group 1: the longest word and a short one.
	await expect(box.locator('.big-word')).toHaveText([LONGEST, pool[1]]);
	const long = await measure();
	expect(long.oneLine).toBe(true);
	expect(long.overflowing).toBe(false);
	expect(long.fits).toBe(true);
	// Square corners, unlike the rounded cards around it.
	await expect(box).toHaveCSS('border-radius', '0px');
	if (!isPhone(page)) {
		// The list below does not cut it either.
		const listed = page.locator('.word-columns li.current .word').first();
		await expect(listed).toHaveText(LONGEST);
		const lines = await listed.evaluate((element) => {
			const range = document.createRange();
			range.selectNodeContents(element);
			return range.getClientRects().length;
		});
		expect(lines).toBe(1);
	}

	// Group 2: two short words. Group 3: a single word, the last (incomplete) group.
	await page.keyboard.press('ArrowRight');
	await expect(page.getByText('Groupe 2 sur 3')).toBeVisible();
	const short = await measure();
	await page.keyboard.press('ArrowRight');
	await expect(page.getByText('Groupe 3 sur 3')).toBeVisible();
	await expect(box.locator('.big-word')).toHaveCount(1);
	const last = await measure();

	expect(short.height).toBe(long.height);
	expect(last.height).toBe(long.height);
	expect(short.oneLine && last.oneLine).toBe(true);
});

test('US04 CA4 — at 834 px (iPad in portrait), the longest word stays in its frame and in its column', async ({
	page
}) => {
	test.skip(isPhone(page), 'The list of 4 columns is not shown on a phone.');
	await page.setViewportSize({ width: 834, height: 1194 });
	await startWithLongestWord(page);

	const current = page.locator('.word-columns li.current').first();
	await expect(current.locator('.word')).toHaveText(LONGEST);
	const fit = await current.evaluate((item) => {
		const word = item.querySelector('.word') as HTMLElement;
		const column = item.closest('.column') as HTMLElement;
		const box = item.getBoundingClientRect();
		const wordBox = word.getBoundingClientRect();
		const columnBox = column.getBoundingClientRect();
		return {
			wordFits: word.scrollWidth <= word.clientWidth,
			wordInFrame: wordBox.right <= box.right + 0.5 && wordBox.left >= box.left - 0.5,
			frameInColumn: box.left >= columnBox.left - 0.5 && box.right <= columnBox.right + 0.5,
			lines: (() => {
				const range = document.createRange();
				range.selectNodeContents(word);
				return range.getClientRects().length;
			})()
		};
	});
	expect(fit).toEqual({ wordFits: true, wordInFrame: true, frameInColumn: true, lines: 1 });
	// The 4 columns stay side by side, none going out of the card.
	const columns = page.locator('.word-columns .column');
	const sheet = await page.locator('.words .sheet').boundingBox();
	const last = await columns.last().boundingBox();
	expect(last!.x + last!.width).toBeLessThanOrEqual(sheet!.x + sheet!.width);

	await page.screenshot({
		path: '.superpowers/sdd/2026-12-03-lot-2-words/captures/final/memorisation-words-834px-plus-long-mot.png'
	});
});

// US04 (S'entraîner à Words), recall: RG10, mock-up 05. One text field per word.

async function startRecall(page: Page) {
	await launch(page);
	await page.getByRole('button', { name: 'Terminer' }).click();
	await expect(page.getByRole('heading', { name: 'Votre rappel' })).toBeAttached();
}

const wordField = (page: Page, number: number) =>
	page.getByRole('textbox', { name: `Mot ${number}`, exact: true });

test('US04 CA2 — typing words in order, Enter goes to the next word', async ({ page }) => {
	await startRecall(page);

	// The field of the first word has the focus; the browser helpers are off.
	await expect(wordField(page, 1)).toBeFocused();
	for (const [name, value] of [
		['spellcheck', 'false'],
		['autocapitalize', 'off'],
		['autocomplete', 'off'],
		['autocorrect', 'off']
	]) {
		await expect(wordField(page, 1)).toHaveAttribute(name, value);
	}

	await page.keyboard.type('chaise');
	await page.keyboard.press('Enter');
	await expect(wordField(page, 2)).toBeFocused();
	await page.keyboard.type('bateau');
	await page.keyboard.press('ArrowDown');
	await expect(wordField(page, 3)).toBeFocused();
	await page.keyboard.press('ArrowUp');
	await expect(wordField(page, 2)).toBeFocused();
	await expect(wordField(page, 1)).toHaveValue('chaise');
	await expect(wordField(page, 2)).toHaveValue('bateau');
	await expect(page.getByText('Mot 2 sur 50')).toBeVisible();

	// A click selects a field; what is typed replaces nothing else.
	await wordField(page, 1).click();
	await expect(page.getByText('Mot 1 sur 50')).toBeVisible();
	// A tap puts the caret where it lands: go to the end of the word first.
	await wordField(page, 1).evaluate((input: HTMLInputElement) =>
		input.setSelectionRange(input.value.length, input.value.length)
	);
	await page.keyboard.type('s');
	await expect(wordField(page, 1)).toHaveValue('chaises');
	await expect(wordField(page, 2)).toHaveValue('bateau');

	// A word that looks like markup is shown as text (ES12).
	await wordField(page, 3).click();
	await page.keyboard.type('<script>');
	await expect(wordField(page, 3)).toHaveValue('<script>');

	if (!isPhone(page)) {
		// Desktop: the 50 fields are in columns of 15.
		const columns = page.locator('.text-recall .column');
		await expect(columns).toHaveCount(4);
		await expect(columns.nth(0).locator('input')).toHaveCount(15);
		await expect(columns.nth(3).locator('input')).toHaveCount(5);
		for (let index = 0; index < 4; index++) await expect(columns.nth(index)).toBeVisible();
	}
});

test('US04 CA2 — Enter on the 15th word goes to the 16th, in the next column', async ({ page }) => {
	await startRecall(page);
	await wordField(page, 15).click();
	await page.keyboard.press('Enter');
	await expect(wordField(page, 16)).toBeFocused();
	await expect(wordField(page, 16)).toBeVisible();
});

test('RG10 — the buttons insert and remove a word cell, named by their visible label', async ({
	page
}) => {
	await startRecall(page);
	await page.keyboard.type('chaise');
	await page.keyboard.press('Enter');
	await page.keyboard.type('bateau');

	// The accessible name takes up the visible label (WCAG 2.5.3): not "une case" for a word.
	const insert = page.getByRole('button', { name: 'Insérer' });
	const remove = page.getByRole('button', { name: 'Supprimer' });
	if (!isPhone(page)) {
		await expect(insert).toHaveAccessibleName('+ Insérer un mot');
		await expect(remove).toHaveAccessibleName('− Supprimer le mot');
	}

	// Insert at the selected word: it is empty and has the focus; "bateau" moves down (still 50 cells).
	await insert.click();
	await expect(page.getByText('Mot 2 sur 50')).toBeVisible();
	await expect(wordField(page, 2)).toHaveValue('');
	await expect(wordField(page, 2)).toBeFocused();
	await expect(wordField(page, 3)).toHaveValue('bateau');

	await remove.click();
	await expect(page.getByText('Mot 2 sur 50')).toBeVisible();
	await expect(wordField(page, 2)).toHaveValue('bateau');
	await expect(wordField(page, 2)).toBeFocused();
});

test('RG10 — the keys + and − are shortcuts in a word field: they insert and remove, and do not write', async ({
	page
}) => {
	await startRecall(page);
	await page.keyboard.type('chaise');
	await page.keyboard.press('Enter');
	await page.keyboard.type('bateau');

	// + inserts a blank word at the selection (the focus is in the field of "bateau").
	await page.keyboard.press('+');
	await expect(page.getByText('Mot 2 sur 50')).toBeVisible();
	await expect(wordField(page, 2)).toHaveValue('');
	await expect(wordField(page, 2)).toBeFocused();
	await expect(wordField(page, 3)).toHaveValue('bateau');
	await expect(wordField(page, 1)).toHaveValue('chaise');

	// − removes the selected word and brings the rest back: nothing was written either time.
	await page.keyboard.press('-');
	await expect(wordField(page, 2)).toHaveValue('bateau');
	await expect(wordField(page, 2)).toBeFocused();
	await expect(wordField(page, 3)).toHaveValue('');
	await expect(page.getByText('Mot 2 sur 50')).toBeVisible();
});

test('RG10 — a word field takes 60 characters at most', async ({ page }) => {
	await startRecall(page);
	await expect(wordField(page, 1)).toHaveAttribute('maxlength', '60');
	await page.keyboard.type('a'.repeat(80));
	await expect(wordField(page, 1)).toHaveValue('a'.repeat(60));
});

test('mobile — one column at a time with ‹ and ›', async ({ page }) => {
	test.skip(!isPhone(page), 'Only the phone shows one column at a time.');
	await startRecall(page);

	await expect(page.getByText('Colonne 1 sur 4')).toBeVisible();
	await expect(wordField(page, 1)).toBeVisible();
	await expect(wordField(page, 16)).toBeHidden();

	await page.getByRole('button', { name: 'Colonne suivante' }).click();
	await expect(page.getByText('Colonne 2 sur 4')).toBeVisible();
	await expect(wordField(page, 16)).toBeVisible();
	await expect(wordField(page, 16)).toBeFocused();
	await expect(wordField(page, 1)).toBeHidden();

	await page.getByRole('button', { name: 'Colonne précédente' }).click();
	await expect(page.getByText('Colonne 1 sur 4')).toBeVisible();
	await expect(wordField(page, 1)).toBeVisible();

	// Enter on the 15th word moves the view to the next column.
	await wordField(page, 15).click();
	await page.keyboard.press('Enter');
	await expect(page.getByText('Colonne 2 sur 4')).toBeVisible();
	await expect(wordField(page, 16)).toBeFocused();

	// The current field stays within the screen.
	const box = await wordField(page, 16).boundingBox();
	const height = page.viewportSize()?.height ?? 0;
	expect(box && box.y >= 0 && box.y + box.height <= height).toBe(true);
});

test('mobile — zooming with two fingers at the recall does not bring the page back to the top', async ({
	page
}) => {
	test.skip(!isPhone(page), 'Only the phone zooms with a pinch.');
	await startRecall(page);
	await page.evaluate(() => {
		const spacer = document.createElement('div');
		spacer.style.height = '3000px';
		document.body.append(spacer);
		window.scrollTo(0, 200);
	});
	expect(await page.evaluate(() => window.scrollY)).toBeGreaterThan(100);

	// The visual viewport shrinks because of the zoom (scale 2), not because of a keyboard.
	await page.evaluate(() => {
		const viewport = window.visualViewport!;
		Object.defineProperty(viewport, 'height', { configurable: true, get: () => 300 });
		Object.defineProperty(viewport, 'scale', { configurable: true, get: () => 2 });
		viewport.dispatchEvent(new Event('resize'));
	});
	await page.waitForTimeout(150);

	expect(await page.evaluate(() => window.scrollY)).toBeGreaterThan(100);
});

test('mobile — the recall fits above the system keyboard, buttons included', async ({ page }) => {
	test.skip(!isPhone(page), 'Only the phone has a system keyboard.');
	await startRecall(page);

	// The keyboard hides about 300 px of the screen: the window gets as much shorter.
	// The word being written (the 15th, at the foot of the list) stays in view.
	await wordField(page, 15).click();
	const size = page.viewportSize()!;
	await page.setViewportSize({ width: size.width, height: size.height - 300 });
	const visible = async (locator: Locator) => {
		await expect(locator).toBeVisible();
		const box = await locator.boundingBox();
		expect(box).not.toBeNull();
		expect(box!.y).toBeGreaterThanOrEqual(0);
		expect(box!.y + box!.height).toBeLessThanOrEqual(size.height - 300 + 0.5);
	};

	await visible(wordField(page, 15));
	await wordField(page, 1).click();
	await page.keyboard.type('chaise');
	await visible(wordField(page, 1));
	// The frame of the list is tall enough for several words, not a sliver.
	const listHeight = await page.locator('.text-recall .columns').evaluate((el) => el.clientHeight);
	expect(listHeight).toBeGreaterThanOrEqual(120);
	await visible(page.getByRole('button', { name: 'Insérer' }));
	await visible(page.getByRole('button', { name: 'Supprimer' }));
	await visible(page.getByRole('button', { name: 'Terminer' }));
	const right = await page.getByRole('button', { name: 'Terminer' }).boundingBox();
	expect(right!.x + right!.width).toBeLessThanOrEqual(size.width);

	// Down to the 15th word, then Enter: column 2, its first field visible.
	await wordField(page, 15).click();
	await visible(wordField(page, 15));
	await page.keyboard.press('Enter');
	await expect(page.getByText('Colonne 2 sur 4')).toBeVisible();
	await expect(wordField(page, 16)).toBeFocused();
	await visible(wordField(page, 16));
	await visible(page.getByRole('button', { name: 'Terminer' }));
	// The list scrolls in its own frame.
	const frame = page.locator('.text-recall .columns');
	expect(await frame.evaluate((el) => el.scrollHeight > el.clientHeight)).toBe(true);
});

// US04 (S'entraîner à Words), result: RG12, RG43, mock-up 07 (platform variant).

/**
 * A trial of 20 words (columns of 15 and 5) whose first word is the longest of the list, written
 * as follows: 1 right, 2 right but in capitals (counts, shown with "≈"), 3 wrong, 4 left blank,
 * the others right. Returns the words of the trial.
 */
async function finishWithEveryCase(
	page: Page,
	withLongest = true,
	plan?: (words: string[]) => string[]
): Promise<string[]> {
	await page.goto('/train/words');
	await page.getByRole('radio', { name: 'Personnalisé' }).click();
	await page.locator('#item-count').fill('20');
	await zeroPauses(page);
	await page.evaluate(
		({ count, target }) => {
			const real = crypto.getRandomValues.bind(crypto);
			let step = 0;
			crypto.getRandomValues = ((buffer: Uint32Array<ArrayBuffer>) => {
				if (!(buffer instanceof Uint32Array) || buffer.length !== 1) return real(buffer);
				const i = count - 1 - step++;
				buffer[0] = i === target ? 0 : i;
				return buffer;
			}) as typeof crypto.getRandomValues;
			(window as unknown as { restoreRandom: () => void }).restoreRandom = () => {
				crypto.getRandomValues = real;
			};
		},
		{ count: pool.length, target: withLongest ? pool.indexOf(LONGEST) : -1 }
	);
	await page.getByRole('button', { name: 'Commencer' }).click();
	await expect(page.getByText('Groupe 1 sur 20')).toBeVisible();
	await page.evaluate(() => (window as unknown as { restoreRandom: () => void }).restoreRandom());

	const words = (await page.locator('.word-columns .word').allTextContents()).map((word) =>
		word.trim()
	);
	expect(words).toHaveLength(20);
	if (withLongest) expect(words[0]).toBe(LONGEST);
	await page.keyboard.press('Enter');
	await expect(page.getByRole('heading', { name: 'Votre rappel' })).toBeAttached();

	const written =
		plan?.(words) ??
		words.map((word, index) =>
			index === 1 ? word.toUpperCase() : index === 2 ? '<script>' : index === 3 ? '' : word
		);
	for (const word of written) {
		if (word !== '') await page.keyboard.type(word);
		await page.keyboard.press('Enter');
	}
	await page.getByRole('button', { name: 'Terminer' }).click();
	return words;
}

test('US04 CA3, CA5 — the result counts the right words, foret ≈ forêt stays in blue pen, a wrong word is struck out with the right one in red', async ({
	page
}) => {
	const words = await finishWithEveryCase(page);

	// 18 right out of 20: only the wrong word and the blank one are lost.
	await expect(page.getByRole('heading', { name: /18\s*sur 20/ })).toBeVisible();
	await expect(page.getByRole('heading', { name: 'Copie corrigée' })).toBeVisible();
	const sheet = page.locator('.words-copy');
	await expect(sheet.locator('.column')).toHaveCount(2);
	await expect(sheet.locator('.column').nth(0).locator('li')).toHaveCount(15);
	await expect(sheet.locator('.column').nth(1).locator('li')).toHaveCount(5);

	// One mark per column: 13/15 (word 3 wrong, word 4 blank), 5/5.
	await expect(page.getByLabel('Colonne 1 : 13 sur 15')).toBeVisible();
	await expect(page.getByLabel('Colonne 2 : 5 sur 5')).toBeVisible();

	// The longest word is whole, on one line, and right.
	const first = sheet.locator('.columns li').nth(0);
	await expect(first).toHaveAccessibleName(`Mot 1 : ${LONGEST}, juste`);
	const lines = await first.locator('.answer').evaluate((element) => {
		const range = document.createRange();
		range.selectNodeContents(element);
		return range.getClientRects().length;
	});
	expect(lines).toBe(1);
	expect(await sheet.evaluate((element) => element.scrollWidth <= element.clientWidth)).toBe(true);

	// Right but in capitals: still in blue pen, followed by the expected word, small.
	const accent = sheet.locator('.columns li').nth(1);
	await expect(accent).toHaveAccessibleName(
		`Mot 2 : ${words[1].toUpperCase()}, juste à un accent ou une majuscule près, attendu ${words[1]}`
	);
	await expect(accent.locator('.answer')).toHaveText(words[1].toUpperCase());
	await expect(accent.locator('.expected-small')).toHaveText(`≈ ${words[1]}`);
	await expect(accent.locator('s')).toHaveCount(0);

	// Wrong: struck out, the right word in red. Shown as text, never as markup (ES12).
	const wrong = sheet.locator('.columns li').nth(2);
	await expect(wrong).toHaveAccessibleName(`Mot 3 : <script> au lieu de ${words[2]}`);
	await expect(wrong.locator('s')).toHaveText('<script>');
	await expect(wrong.locator('.expected')).toHaveText(words[2]);
	expect(await sheet.locator('script').count()).toBe(0);

	// Blank: dashed, the expected word in red.
	const blank = sheet.locator('.columns li').nth(3);
	await expect(blank).toHaveAccessibleName(`Mot 4 : vide, attendu ${words[3]}`);
	await expect(blank.locator('.expected')).toHaveText(words[3]);
	await expect(blank).toHaveClass(/\bblank\b/);

	// The legend is the one of Words, not the one of the digits (a phone has none, mock-up 07).
	expect(await page.getByLabel(/^Ligne \d/).count()).toBe(0);
	if (isPhone(page)) return;
	const legend = page.getByRole('list', { name: 'Légende' });
	await expect(legend).toContainText('Note de la colonne');
	await expect(legend).toContainText('Juste, accents et majuscules ignorés');
	await expect(legend).not.toContainText('Note de la ligne');
});

test('US04 — Rejouer starts Words again, in the action colour (events have no colour)', async ({
	page
}) => {
	await finishWithEveryCase(page);
	const color = await page
		.getByRole('link', { name: /Rejouer/ })
		.or(page.getByRole('button', { name: /Rejouer/ }))
		.first()
		.evaluate((element) => getComputedStyle(element).backgroundColor);
	expect(color).toBe('rgb(36, 70, 211)');
	await page
		.getByRole('link', { name: /Rejouer/ })
		.or(page.getByRole('button', { name: /Rejouer/ }))
		.first()
		.click();
	await expect(page).toHaveURL(/\/train\/words$/);
});

test('US04 CA5 — on a phone, with no long word, the first two columns of the result sit side by side', async ({
	page
}) => {
	test.skip(!isPhone(page), 'Only the phone lays the columns out two by two.');
	// Without the forced longest word, the 20 first words of the list: none over 11 letters.
	const words = await finishWithEveryCase(page, false);
	expect(Math.max(...words.map((word) => word.length))).toBeLessThanOrEqual(11);

	const columns = page.locator('.words-copy .column');
	await expect(columns).toHaveCount(2);
	const [left, right] = await Promise.all([
		columns.nth(0).boundingBox(),
		columns.nth(1).boundingBox()
	]);
	expect(left!.y).toBeCloseTo(right!.y, 0);
	expect(right!.x).toBeGreaterThan(left!.x + left!.width - 1);
	const width = page.viewportSize()!.width;
	expect(right!.x + right!.width).toBeLessThanOrEqual(width);

	// Scrolled to the bottom, the fixed tab bar does not hide the last mark of a column.
	await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
	const bar = await page.locator('header nav').first().boundingBox();
	const mark = await page.locator('.words-copy .mark').last().boundingBox();
	expect(bar!.y).toBeGreaterThan(page.viewportSize()!.height / 2);
	expect(mark!.y + mark!.height).toBeLessThanOrEqual(bar!.y);
});

test('US04 CA5 — nothing of the copy goes over its card or its frame, with the longest word blank or struck out', async ({
	page
}) => {
	// 1: the longest word left blank; 2: a very long wrong answer; 3: a long wrong answer (18 letters).
	await finishWithEveryCase(page, true, (words) =>
		words.map((word, index) =>
			index === 0 ? '' : index === 1 ? 'x'.repeat(40) : index === 2 ? 'abcdefghijklmnopqr' : word
		)
	);
	const sheet = page.locator('.words-copy');
	await expect(sheet.locator('.columns li').nth(0)).toHaveClass(/\bblank\b/);

	const overflow = await sheet.evaluate((card) => {
		const limit = card.getBoundingClientRect();
		const outside: string[] = [];
		for (const element of card.querySelectorAll('*')) {
			const box = element.getBoundingClientRect();
			if (box.width === 0) continue;
			if (box.left < limit.left - 0.5 || box.right > limit.right + 0.5)
				outside.push(`${element.className} ${element.textContent}`);
		}
		// The handwritten word of the blank cell stays inside its dotted frame.
		const blank = card.querySelector('li.blank .text')!.getBoundingClientRect();
		const word = card.querySelector('li.blank .expected')!.getBoundingClientRect();
		return {
			outside,
			inFrame:
				word.left >= blank.left &&
				word.right <= blank.right &&
				word.top >= blank.top &&
				word.bottom <= blank.bottom,
			page: document.documentElement.scrollWidth <= document.documentElement.clientWidth
		};
	});
	expect(overflow.outside).toEqual([]);
	expect(overflow.inFrame).toBe(true);
	expect(overflow.page).toBe(true);
});
