import { COLORS, feastName, RANKS, seasonLabel } from '@oremus/content/liturgy';
import type { Day } from '@oremus/content/schema';
import { useQuery } from '@tanstack/react-query';
import { View } from 'react-native';
import { dayQuery } from '../data';
import { cn } from '../lib/utils';
import { LITURGICAL_SWATCH } from '../theme';
import { Text } from './ui/text';

/** The colour of the day, always with its name. */
export function ColourName({ color, className }: { color: Day['color']; className?: string }) {
	const swatch = LITURGICAL_SWATCH[color];
	return (
		<Text className={cn('rounded-sm border border-border px-2 py-1 text-[16px]', className)} style={{ backgroundColor: swatch.bg, color: swatch.ink }}>
			{COLORS[color]}
		</Text>
	);
}

/**
 * The day's colour and feast under every section's header: one line, its room held while the day loads. The Mass names
 * the feast in its own heading, so its line gives the class and season instead.
 */
export function DayLine({ date, feast = true }: { date: string; feast?: boolean }) {
	const { data: day } = useQuery(dayQuery(date));
	return (
		<View role="group" accessibilityLabel="The day" className="mx-auto h-9 w-full max-w-[1320px] flex-row items-center justify-center gap-2 px-3 pb-2">
			{day && <>
				<ColourName color={day.color} className="py-0 text-[15px] leading-[24px]" />
				<Text numberOfLines={1} className="shrink text-[16px]">
					{feast ? feastName(day) : `${RANKS[day.rank]} · ${seasonLabel(day)}`}
				</Text>
			</>}
		</View>
	);
}
