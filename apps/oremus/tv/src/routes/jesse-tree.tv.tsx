import { JesseTreeScreen } from '../screens/JesseTreeScreen';
import { backToToday, goToSection, useTV } from '../tv/state';

export default function TVJesseTree() {
	const tv = useTV();
	return (
		<JesseTreeScreen
			date={tv.date}
			dayColor={tv.dayColor}
			onBack={backToToday}
			onNavigate={(to) => goToSection('JesseTree', to)}
			mode={tv.mode}
			onToggleMode={tv.toggleMode}
		/>
	);
}
