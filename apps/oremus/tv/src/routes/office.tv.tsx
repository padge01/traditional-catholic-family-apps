import { ReadingScreen } from '../screens/ReadingScreen';
import { backToToday, goToSection, useOpeningParams, useTV } from '../tv/state';

export default function TVOffice() {
	const tv = useTV();
	const preview = useOpeningParams();
	return (
		<ReadingScreen
			active="Office"
			date={tv.date}
			preview={preview}
			ribbonColor={tv.dayColor}
			onChangeDate={tv.setSelectedDate}
			onBack={backToToday}
			onNavigate={(to) => goToSection('Office', to)}
			mode={tv.mode}
			onToggleMode={tv.toggleMode}
		/>
	);
}
