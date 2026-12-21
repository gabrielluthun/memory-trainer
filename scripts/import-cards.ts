import { mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

/**
 * Imports the 52 cards of the "Classic 4-color poker deck" (Heratexx, OpenGameArt, CC0) into
 * static/content/cards/<code>.svg. Run by hand on the developer's machine, never in CI:
 *
 *   npm run import:cards -- <folder of the downloaded deck>
 *
 * The source files are named by value then suit in lower case (`As.svg`, `5d.svg`, `Th.svg`): the
 * code is the same name in upper case (`AS`, `5D`, `TH`), as in the DECK of the Cards discipline.
 *
 * Front security, section 8: the source is read by an allow-list of elements and attributes.
 * Anything else (script, style, foreignObject, image, on… attribute, outside link, text, comment)
 * stops the import instead of being silently kept.
 *
 * ADR 0033: the deck has two colours like a classic one. The suit colour of the diamonds (blue)
 * becomes the red of the hearts, the one of the clubs (green) the black of the spades. The decor
 * colours of the figures are left as drawn.
 */

const CODE = /^[A23456789TJQK][SHDC]$/;
const OUTPUT = 'static/content/cards';

const ELEMENTS = new Set(['svg', 'g', 'rect', 'symbol', 'path', 'use']);
const ATTRIBUTES = new Set([
	'xmlns',
	'viewBox',
	'width',
	'height',
	'x',
	'y',
	'rx',
	'ry',
	'd',
	'id',
	'href',
	'transform',
	'opacity',
	'preserveAspectRatio',
	'fill',
	'fill-opacity',
	'stroke',
	'stroke-width'
]);
const SVG_NAMESPACE = 'http://www.w3.org/2000/svg';
/** Plain values only: numbers, path data, transforms, colours, names. No url(), no script. */
const SAFE_VALUE = /^[A-Za-z0-9#.,\s()+\-_]*$/;

/**
 * Colours of the suit symbols and of the rank, by suit, as found in the source (checked in the
 * 13 files of each suit): `from` becomes `to`. Only the diamonds and the clubs change.
 */
const RECOLOURING: Readonly<Record<string, ReadonlyMap<string, string>>> = {
	D: new Map([
		['blue', 'red'],
		['#0000FF', '#FF0000']
	]),
	C: new Map([
		['green', 'black'],
		['#008000', '#000000']
	])
};

const TAG = /<(\/?)([A-Za-z]+)((?:\s+[A-Za-z:-]+='[^']*')*)\s*(\/?)>/y;
const ATTRIBUTE = /\s+([A-Za-z:-]+)='([^']*)'/g;

/** The code of a source file name (`5d.svg` gives `5D`), or an error when it is not a card. */
export function codeOf(fileName: string): string {
	const code = fileName.replace(/\.svg$/, '').toUpperCase();
	if (!CODE.test(code)) throw new Error(`${fileName} is not a card file`);
	return code;
}

/** The cleaned and recoloured SVG of a card, or an error at the first thing outside the allow-list. */
export function cleanCard(source: string, code: string): string {
	const recolour = RECOLOURING[code[1]];
	const open: string[] = [];
	let output = '';
	let position = 0;
	const ids = new Set<string>();
	const links: string[] = [];
	while (position < source.length) {
		TAG.lastIndex = position;
		const tag = TAG.exec(source);
		if (!tag) throw new Error(`${code}: unexpected content at ${position}`);
		position = TAG.lastIndex;
		const [, closing, name, attributeText, selfClosing] = tag;
		if (!ELEMENTS.has(name)) throw new Error(`${code}: element <${name}> is not allowed`);
		if (closing) {
			if (open.pop() !== name || attributeText || selfClosing) {
				throw new Error(`${code}: unbalanced </${name}>`);
			}
			output += `</${name}>`;
			continue;
		}
		if (open.length === 0 && (name !== 'svg' || output)) {
			throw new Error(`${code}: the root must be one <svg>`);
		}
		let attributes = '';
		for (const [, key, raw] of attributeText.matchAll(ATTRIBUTE)) {
			if (!ATTRIBUTES.has(key)) throw new Error(`${code}: attribute ${key} is not allowed`);
			if (key === 'xmlns' ? raw !== SVG_NAMESPACE : !SAFE_VALUE.test(raw)) {
				throw new Error(`${code}: value of ${key} is not allowed`);
			}
			if (key === 'xmlns' && name !== 'svg') throw new Error(`${code}: xmlns outside <svg>`);
			if (key === 'href') {
				if (!/^#[A-Za-z0-9]+$/.test(raw) || name !== 'use') {
					throw new Error(`${code}: href must be an inside link of a <use>`);
				}
				links.push(raw.slice(1));
			}
			if (key === 'id') ids.add(raw);
			const value = ((key === 'fill' || key === 'stroke') && recolour?.get(raw)) || raw;
			attributes += ` ${key}='${value}'`;
		}
		output += `<${name}${attributes}${selfClosing ? '/>' : '>'}`;
		if (!selfClosing) open.push(name);
	}
	if (open.length > 0 || !output.endsWith('</svg>')) throw new Error(`${code}: unclosed element`);
	for (const link of links) {
		if (!ids.has(link)) throw new Error(`${code}: link to #${link} has no target`);
	}
	return output;
}

/** Reads the deck folder, cleans the 52 cards and writes them in static/content/cards. */
export function importCards(sourceFolder: string, outputFolder = OUTPUT): number {
	const files = readdirSync(sourceFolder).filter((name) => name.endsWith('.svg'));
	const codes = new Set<string>();
	for (const file of files) {
		const code = codeOf(file);
		if (codes.has(code)) throw new Error(`${code} appears twice`);
		codes.add(code);
	}
	if (codes.size !== 52) throw new Error(`52 cards expected, ${codes.size} found`);
	mkdirSync(outputFolder, { recursive: true });
	for (const file of files) {
		const code = codeOf(file);
		const svg = cleanCard(readFileSync(join(sourceFolder, file), 'utf8').trim(), code);
		writeFileSync(join(outputFolder, `${code}.svg`), svg);
	}
	return codes.size;
}

if (import.meta.main) {
	const folder = process.argv[2];
	if (!folder) {
		console.error('Usage: npm run import:cards -- <folder of the downloaded deck>');
		process.exit(1);
	}
	console.log(`${importCards(folder)} cards written to ${OUTPUT}`);
}
