import { useState } from 'react';
import { ReadingScreen } from '../screens/ReadingScreen';
import { backToToday, goToSection, takePreview, useTV } from '../tv/state';

export default function TVMass() {
	const tv = useTV();
	const [preview] = useState(() => takePreview('Mass'));
	return (
		<ReadingScreen
			active="Mass"
			date={tv.date}
			preview={preview}
			ribbonColor={tv.dayColor}
			onChangeDate={tv.setSelectedDate}
			onBack={backToToday}
			onNavigate={(to) => goToSection('Mass', to)}
			mode={tv.mode}
			onToggleMode={tv.toggleMode}
		/>
	);
}
