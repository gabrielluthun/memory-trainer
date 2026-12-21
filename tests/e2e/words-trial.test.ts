import { readFileSync } from 'node:fs';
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

test('mobile — only the large box shows, without the columns', async ({ page, isMobile }) => {
	test.skip(!isMobile, 'Only the phone layout hides the columns.');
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
	page,
	isMobile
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
	if (!isMobile) {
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
