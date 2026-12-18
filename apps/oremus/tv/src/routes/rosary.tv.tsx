import { TVStatus } from '../components/TVStatus';
import { RosaryScreen } from '../screens/RosaryScreen';
import { backToToday, goToSection, useTV } from '../tv/state';

export default function TVRosary() {
	const tv = useTV();
	if (!tv.rosary) return <TVStatus failed={tv.dayFailed} onRetry={tv.retryDay} />;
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
