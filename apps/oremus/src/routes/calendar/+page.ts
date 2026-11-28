import { getMonth, todayIso } from '#lib/core/ordo.js';
import { FAVORITE_SAINTS } from '#lib/core/saints.js';
import type { PageLoad } from './$types';

export const load: PageLoad = ({ url }) => {
	const mParam = url.searchParams.get('month');
	let year: number;
	let month: number;
	if (mParam && /^\d{4}-\d{2}$/.test(mParam)) {
		const [y, m] = mParam.split('-').map(Number);
		year = y;
		month = m;
	} else {
		const [y, m] = todayIso().split('-').map(Number);
		year = y;
		month = m;
	}
	return {
		cal: getMonth(year, month),
		favorites: FAVORITE_SAINTS
	};
};
