import { COLORS, RANKS } from '@oremus/content/liturgy';
import type { Day } from '@oremus/content/schema';
import { View } from 'react-native';
import { cn } from '../lib/utils';
import { PixelIcon } from './PixelIcon';
import { Text } from './ui/text';

/** The day's class, and any holy day or fast in words. A phone's ribbon is too small for its colour's name, so `color` writes it here; `short` is for a tablet's header. */
export function DayRubric({ day, color, short, className }: { day: Day; color?: boolean; short?: boolean; className?: string }) {
	const fast = day.fast && day.abstinence ? 'Fast and abstinence' : day.fast ? 'Fast' : day.abstinence ? 'Abstinence' : null;
	return (
		<View className={cn('flex-row flex-wrap items-center gap-x-3 gap-y-1', className)}>
			<Text className="text-label text-rubric">{color && COLORS[day.color] + ' · '}{RANKS[day.rank]}</Text>
			{day.holyDay && <Text className="text-label text-rubric">{short ? '✠ US holy day' : '✠ US holy day of obligation'}</Text>}
			{fast && (
				<View className="flex-row items-center gap-1.5">
					<PixelIcon name="fish" className="bg-rubric" />
					<Text className="text-label text-rubric">{fast}</Text>
				</View>
			)}
		</View>
	);
}
