// See https://svelte.dev/docs/kit/types#app.d.ts
declare global {
	namespace App {
		interface PageState {
			/**
			 * Where the Rosary is: the prayer room (one decade or all five), or the prayers after the
			 * Hail Holy Queen. Each is a history entry, so Back leaves it.
			 */
			rosaryMode?: 'one' | 'full' | 'after';
			/** The prayer after the Rosary that is open to read, and which of its pages. */
			rosaryRead?: { item: number; page: number };
			/** The month (or year's wheel) the Calendar was left on, so Back from a day returns to it. */
			calendar?: { year: number; month: number; view: 'month' | 'wheel' };
		}
	}
}

export {};
