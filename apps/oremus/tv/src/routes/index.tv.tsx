import { TodayScreen } from '../screens/TodayScreen';
import { goToSection, useTV } from '../tv/state';

export default function TVToday() {
	const tv = useTV();
	return (
		<TodayScreen
			date={tv.date}
			canGoToToday={tv.canGoToToday}
			onChangeDate={tv.setSelectedDate}
			onOpenRosary={() => goToSection('Today', 'Rosary')}
			onOpenJesseTree={() => goToSection('Today', 'JesseTree')}
			onNavigate={(to) => goToSection('Today', to)}
			mode={tv.mode}
			onToggleMode={tv.toggleMode}
		/>
	);
}
