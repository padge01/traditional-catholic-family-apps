import { AUDIO_TRACKS } from '#lib/core/tracks.js';
import { getDay } from '#lib/core/ordo.js';
import { seasonalNavFor } from '#lib/core/seasons.js';
import type { LayoutLoad } from './$types';

export const ssr = import.meta.env.VITE_OFFLINE !== '1';

export const load: LayoutLoad = ({ url }) => {
	const day = getDay(url.searchParams.get('date'));
	return {
		tracks: AUDIO_TRACKS,
		litColor: day.color,
		seasonalNav: seasonalNavFor(day)
	};
};
