import { getDay } from '#lib/core/ordo.js';
import { getJesseView } from '#lib/core/jesseTree.js';
import type { PageLoad } from './$types';

export const load: PageLoad = ({ url }) => {
	const day = getDay(url.searchParams.get('date'));
	const jesse = getJesseView(day.date, url.searchParams.get('day'));
	return { day, jesse };
};
