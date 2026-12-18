import { Pressable, View } from 'react-native';
import { FIRST_ISO, formatLongDate, LAST_ISO, shiftIso } from '../content';
import { cn } from '../lib/utils';
import { PixelIcon } from './PixelIcon';
import { action } from './ReadingControls';
import { Text } from './ui/text';

function DayArrow({ before, date, onChange }: { before?: boolean; date: string; onChange: (date: string) => void }) {
	const disabled = date === (before ? FIRST_ISO : LAST_ISO);
	return (
		<Pressable role="button" accessibilityLabel={before ? 'Previous day' : 'Next day'} disabled={disabled}
			className={cn(action, disabled && 'opacity-40')} onPress={() => onChange(shiftIso(date, before ? -1 : 1))}>
			<PixelIcon name={before ? 'left' : 'right'} />
		</Pressable>
	);
}

/**
 * The day shown, with a day back and a day on either side. Pressing the date returns to today; away from today a
 * "Today" line under it says so. That line always keeps its room, so the date never moves.
 */
export function DateBar({ date, home, wide, onChange }: {
	date: string;
	/** Today, within the days Oremus covers. */
	home: string;
	wide: boolean;
	onChange: (date: string) => void;
}) {
	const away = date !== home;
	return (
		<View className={cn('flex-row items-center gap-2', wide && 'ml-8')}>
			<DayArrow before date={date} onChange={onChange} />
			<Pressable role="button" accessibilityLabel="Go to today" onPress={() => onChange(home)}
				className={cn('min-h-11 items-center justify-center rounded border border-transparent focus:border-ring', wide ? 'w-[290px]' : 'flex-1')}>
				<Text className="text-center text-[16px]">{formatLongDate(date)}</Text>
				<Text aria-hidden={!away} className={cn('h-5 text-[14px] leading-5 text-rubric', !away && 'opacity-0')}>Today</Text>
			</Pressable>
			<DayArrow date={date} onChange={onChange} />
		</View>
	);
}
