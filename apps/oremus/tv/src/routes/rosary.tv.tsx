import { RosaryScreen } from '../screens/RosaryScreen';
import { backToToday, goToSection, useTV } from '../tv/state';

export default function TVRosary() {
	const tv = useTV();
	return (
		<RosaryScreen
			date={tv.date}
			initialSet={tv.rosary.set}
			month={tv.rosary.month}
			eastertide={tv.rosary.easter}
			dayColor={tv.dayColor}
			onBackToToday={backToToday}
			onNavigate={(to) => goToSection('Rosary', to)}
			mode={tv.mode}
			onToggleMode={tv.toggleMode}
		/>
	);
}
