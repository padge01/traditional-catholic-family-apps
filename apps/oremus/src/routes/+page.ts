import { getDay } from '#lib/core/ordo.js';
import { ROSARY_SETS } from '#lib/core/rosary.js';
import { getJesseView } from '#lib/core/jesseTree.js';
import type { PageLoad } from './$types';

export const load: PageLoad = ({ url }) => {
	const day = getDay(url.searchParams.get('date'));
	const rosary = ROSARY_SETS[day.rosarySet];
	const jesse = getJesseView(day.date);
	return { day, rosary, jesse };
};
