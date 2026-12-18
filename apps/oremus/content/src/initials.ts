/** The drawings have ASCII filenames so the same paths work in APKs, on disk and on the web. */
const extra = new Map([
	['Á', 'A-acute'], ['É', 'E-acute'], ['Í', 'I-acute'], ['Ó', 'O-acute'], ['Ú', 'U-acute'],
	['Æ', 'AE'], ['Ǽ', 'AE-acute'], ['Œ', 'OE'], ['’S', 'S-apostrophe']
]);

export const initialFiles = new Set(
	[...'ABCDEFGHIJKLMNOPQRSTUVWXYZ', ...extra.values()].map((name) => `initials/${name}.png`)
);

/** Match the original spelling, including decomposed fadas. Never discard an unsupported mark. */
export function gildedInitial(text: string) {
	const match = /^([’‘“"'«]?)(\p{L}\p{M}*)/u.exec(text);
	if (!match) return null;
	const [original, punctuation, letter] = match;
	const capital = letter.normalize('NFC').toUpperCase();
	const combined = extra.get(punctuation.replace("'", '’') + capital);
	const name = combined ?? extra.get(capital) ?? (/^[A-Z]$/.test(capital) ? capital : null);
	if (!name) return null;
	return {
		path: `initials/${name}.png`,
		prefix: combined ? '' : punctuation,
		original,
		rest: text.slice(original.length)
	};
}
