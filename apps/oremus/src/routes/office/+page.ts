import { redirect } from '@sveltejs/kit';
import { url as appUrl } from '@family/web-shell/paths';
import { validHour } from '#lib/core/breviary.js';
import { getDay } from '#lib/core/ordo.js';
import type { PageLoad } from './$types';

export const load: PageLoad = ({ url }) => {
	// The Missal and the Breviary are for reading at a desk or in the hand, not on the TV.
	if (url.searchParams.has('tv')) redirect(307, appUrl('/?tv'));
	const day = getDay(url.searchParams.get('date'));
	const asked = url.searchParams.get('view');
	return {
		day,
		view: asked === 'breviary' ? ('breviary' as const) : asked === 'mass' ? ('mass' as const) : null,
		hour: validHour(url.searchParams.get('hour'))
	};
};
