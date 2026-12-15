import { AppState } from 'react-native';
import type { TVRoute } from './components/TVHeader';
import { FIRST_ISO, LAST_ISO, todayIso } from './content';

export function openDate(selected: string | null, today: string) {
	if (selected) return selected;
	return today < FIRST_ISO ? FIRST_ISO : today > LAST_ISO ? LAST_ISO : today;
}

export function watchLocalDay(route: TVRoute, onDay: (iso: string) => void) {
	if (route !== 'Today' && route !== 'Calendar') return;

	let timer: ReturnType<typeof setTimeout>;
	function refresh() {
		clearTimeout(timer);
		const now = new Date();
		const midnight = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
		onDay(todayIso(now));
		timer = setTimeout(refresh, midnight.getTime() - now.getTime());
	}
	const subscription = AppState.addEventListener('change', (state) => {
		if (state === 'active') refresh();
		else clearTimeout(timer);
	});
	refresh();
	return () => {
		clearTimeout(timer);
		subscription.remove();
	};
}
