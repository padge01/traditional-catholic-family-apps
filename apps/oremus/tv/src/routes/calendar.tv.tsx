import { CalendarScreen } from '../screens/CalendarScreen';
import { backToToday, goToSection, useTV } from '../tv/state';

export default function TVCalendar() {
	const tv = useTV();
	return (
		<CalendarScreen
			date={tv.date}
			today={tv.today}
			dayColor={tv.dayColor}
			onOpenDay={(iso) => {
				tv.setSelectedDate(iso);
				backToToday();
			}}
			onBack={backToToday}
			onNavigate={(to) => goToSection('Calendar', to)}
			mode={tv.mode}
			onToggleMode={tv.toggleMode}
		/>
	);
}
