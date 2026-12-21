import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname } from 'node:path';

/**
 * Imports the French word list of the Words discipline into src/lib/content/words-fr.txt. Run by
 * hand on the developer's machine, never in CI:
 *
 *   npm run import:words -- <source file>
 *
 * The source is the official French list of the IAM database (3 404 words, one per line), kept as
 * it is except for three typos corrected in the source file: abritre becomes arbitre, rapiécier
 * rapiécer and échalotte échalote. The output has one word per line, in the order of the source,
 * in UTF-8, ending with a line break.
 *
 * Each line is trimmed. An empty line, or a word of more than 40 characters, stops the import.
 */

const OUTPUT = 'src/lib/content/words-fr.txt';
const MAX_LENGTH = 40;

/** The words of a source text, or an error at the first empty or too long line. */
export function parseWords(source: string): string[] {
	const lines = source.replace(/\r\n?/g, '\n').split('\n');
	if (lines.at(-1) === '') lines.pop();
	return lines.map((line, index) => {
		const word = line.trim();
		if (word.length === 0) throw new Error(`line ${index + 1} is empty`);
		if (word.length > MAX_LENGTH) {
			throw new Error(`line ${index + 1}: "${word}" has more than ${MAX_LENGTH} characters`);
		}
		return word;
	});
}

/** Reads the source file and writes the word list; returns the number of words. */
export function importWords(sourceFile: string, outputFile = OUTPUT): number {
	const words = parseWords(readFileSync(sourceFile, 'utf8'));
	mkdirSync(dirname(outputFile), { recursive: true });
	writeFileSync(outputFile, `${words.join('\n')}\n`, 'utf8');
	return words.length;
}

if (import.meta.main) {
	const file = process.argv[2];
	if (!file) {
		console.error('Usage: npm run import:words -- <source file>');
		process.exit(1);
	}
	console.log(`${importWords(file)} words written to ${OUTPUT}`);
}
