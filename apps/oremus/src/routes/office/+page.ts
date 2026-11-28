import { validHour } from '#lib/core/breviary.js';
import { getDay } from '#lib/core/ordo.js';
import type { PageLoad } from './$types';

export const load: PageLoad = ({ url }) => {
	const day = getDay(url.searchParams.get('date'));
	const asked = url.searchParams.get('view');
	return {
		day,
		view: asked === 'breviary' ? ('breviary' as const) : asked === 'mass' ? ('mass' as const) : null,
		hour: validHour(url.searchParams.get('hour'))
	};
};
