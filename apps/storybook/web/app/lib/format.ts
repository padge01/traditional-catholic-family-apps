/** How the app says times and counts. */

/** A position or length on a clock face: 4:07, or 1:02:09 past the hour. */
export function clock(seconds: number): string {
	const s = Math.max(0, Math.floor(Number.isFinite(seconds) ? seconds : 0));
	const h = Math.floor(s / 3600);
	const m = Math.floor((s % 3600) / 60);
	const ss = String(s % 60).padStart(2, '0');
	return h ? `${h}:${String(m).padStart(2, '0')}:${ss}` : `${m}:${ss}`;
}

/** A length in words a parent reads at a glance: "4 min", "1 hr 5 min" (never "0 min"). */
export function length(seconds: number): string {
	const total = Math.max(1, Math.round(seconds / 60));
	const h = Math.floor(total / 60);
	const m = total % 60;
	if (!h) return `${m} min`;
	return m ? `${h} hr ${m} min` : `${h} hr`;
}

const ONES = ['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen'];
const TENS = ['', '', 'twenty', 'thirty', 'forty', 'fifty', 'sixty', 'seventy', 'eighty', 'ninety'];

/** A whole number in words, as a book would print it: "twelve", "thirty-four"; 100 and over stay as figures. */
export function inWords(n: number): string {
	if (!Number.isInteger(n) || n < 0 || n >= 100) return String(n);
	if (n < 20) return ONES[n];
	return TENS[Math.floor(n / 10)] + (n % 10 ? `-${ONES[n % 10]}` : '');
}

/** A count and its noun in words, starting with a capital: "Twelve books", "One book". */
export function countInWords(n: number, one: string, many = `${one}s`): string {
	const words = `${inWords(n)} ${n === 1 ? one : many}`;
	return words[0].toUpperCase() + words.slice(1);
}
