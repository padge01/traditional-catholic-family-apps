import { getDay } from '#lib/core/ordo.js';
import { prayersForSeason } from '#lib/core/prayers.js';
import type { PageLoad } from './$types';

export const load: PageLoad = ({ url }) => {
	// The Regina Caeli takes the Angelus's place in Eastertide.
	return {
		prayers: prayersForSeason(getDay().seasonCode),
		initialId: url.searchParams.get('id')
	};
};
