import { PrayersScreen } from '../screens/PrayersScreen';
import { backToToday, goToSection, useTV } from '../tv/state';

export default function TVPrayers() {
	const tv = useTV();
	return (
		<PrayersScreen
			season={tv.daySeason}
			dayColor={tv.dayColor}
			onBack={backToToday}
			onNavigate={(to) => goToSection('Prayers', to)}
			mode={tv.mode}
			onToggleMode={tv.toggleMode}
		/>
	);
}
