import { COLORS, feastName, RANKS, seasonLabel } from '@oremus/content/liturgy';
import { useQuery } from '@tanstack/react-query';
import { View } from 'react-native';
import { dayQuery } from '../data';
import { useWide } from '../lib/layout';
import { cn } from '../lib/utils';
import { Ribbon } from './Ribbon';
import { Text } from './ui/text';

/** A page's header: the first row of every page, above the page it hangs its ribbon over, with the ribbon's room kept. */
export const headerRow = (wide: boolean) => cn('z-10 mx-auto w-full max-w-[1320px] py-2', wide ? 'pl-20 pr-8' : 'pl-9 pr-3');

/** The ribbon in the day's colour, at the left of every page's header (see headerRow). */
export function DayRibbon({ date }: { date: string }) {
	const wide = useWide();
	const { data: day } = useQuery(dayQuery(date));
	return day ? <Ribbon color={day.color} tab={!wide} /> : null;
}

/**
 * The day's feast under every section's header, its room held while the day loads: one line on a computer, two on a
 * phone for the longer names. The phone's ribbon is too small for its colour's name, so the phone writes it here. The
 * Mass names the feast in its own heading, so its line gives the class and season instead.
 */
export function DayLine({ date, feast = true }: { date: string; feast?: boolean }) {
	const { data: day } = useQuery(dayQuery(date));
	const wide = useWide();
	return (
		<View role="group" accessibilityLabel="The day" className={cn('mx-auto w-full max-w-[1320px] items-center justify-center px-3 pb-2', wide ? 'h-9' : 'h-11')}>
			{day && (
				<Text numberOfLines={wide ? 1 : 2} className="text-center text-[16px] leading-[18px]">
					{!wide && <Text className="text-[16px] leading-[18px] text-rubric">{COLORS[day.color]} · </Text>}
					{feast ? feastName(day) : `${RANKS[day.rank]} · ${seasonLabel(day)}`}
				</Text>
			)}
		</View>
	);
}
