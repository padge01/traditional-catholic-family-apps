import { loadListenCatalog } from '#lib/server/listen.js';
import type { PageServerLoad } from './$types';

export const prerender = import.meta.env.VITE_OFFLINE === '1';

export const load: PageServerLoad = () => {
	return loadListenCatalog();
};
