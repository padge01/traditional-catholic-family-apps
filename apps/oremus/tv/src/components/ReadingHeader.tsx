import { router } from 'expo-router';
import { useWide } from '../lib/layout';
import { cn } from '../lib/utils';
import { Pressable, View } from 'react-native';
import { DayLine, DayRibbon, headerRow } from './DayLine';
import { PixelIcon } from './PixelIcon';
import { ReadingControls } from './ReadingControls';
import { GoldRule } from './ui/separator';
import { Text } from './ui/text';

export function ReadingHeader({ date, onBack, prayer = false }: {
	/** The day whose colour and feast the header names; none where there is no day. */
	date: string | null;
	onBack?: () => void;
	prayer?: boolean;
}) {
	const wide = useWide();
	function back() {
		if (onBack) onBack();
		else if (router.canGoBack()) router.back();
		else router.replace({ pathname: '/', params: date ? { date } : {} });
	}
	return (
		<>
			<View className={cn(headerRow(wide), 'flex-row items-center justify-between')}>
				{date && <DayRibbon date={date} />}
				<Pressable role="button" accessibilityLabel={prayer ? 'All Prayers' : 'Back to Today'} onPress={back}
					className="min-h-11 flex-row items-center rounded border border-transparent focus:border-ring">
					<PixelIcon name="left" className="bg-rubric" />
					<Text className="font-heading text-[32px] leading-[46px] text-rubric">{prayer ? 'Prayers' : 'Today'}</Text>
				</Pressable>
				<ReadingControls />
			</View>
			{date && <DayLine date={date} />}
			<GoldRule />
		</>
	);
}
