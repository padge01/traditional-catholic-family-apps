import * as Dialog from '@rn-primitives/dialog';
import { Link } from 'expo-router';
import { useState } from 'react';
import { Pressable, ScrollView, useWindowDimensions, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { formatLongDate } from '../content';
import { WIDE } from '../lib/layout';
import { cn } from '../lib/utils';
import { PixelIcon } from './PixelIcon';
import { action } from './ReadingControls';
import { Text } from './ui/text';

const sections = [
	{ path: '/mass', label: 'Mass' },
	{ path: '/office', label: 'Divine Office' },
	{ path: '/calendar', label: 'Calendar' },
	{ path: '/about', label: 'About' }
] as const;

export function TodaySections({ date, mysteries }: { date: string; mysteries?: string }) {
	const { width } = useWindowDimensions();
	const wide = width >= WIDE;
	const [open, setOpen] = useState(false);
	const links = sections.map(({ path, label }) => (
		<Link key={path} href={{ pathname: path, params: { date } }} asChild>
			<Pressable onPress={() => setOpen(false)} className={cn(action, wide ? 'px-5' : 'justify-between px-4 py-3')}>
				<Text className="text-[19px]">{label}</Text>
				{!wide && <PixelIcon name="right" scale={1} />}
			</Pressable>
		</Link>
	));
	return (
		<View className="mx-auto w-full max-w-[1100px] flex-row justify-center gap-2 px-3 py-2">
			<Link href={{ pathname: '/rosary', params: { date } }} asChild>
				<Pressable accessibilityLabel="Rosary" className={cn(action, 'flex-1 px-1')}>
					{width >= 370 && <PixelIcon name="beads" className="bg-rubric" />}
					<Text className="text-[19px]">Rosary</Text>
					{width >= 540 && <Text className="text-[16px] text-muted-foreground">{mysteries}</Text>}
				</Pressable>
			</Link>
			<Link href={{ pathname: '/prayers', params: { date } }} asChild>
				<Pressable accessibilityLabel="Daily Prayers" className={cn(action, width >= 540 ? 'px-5' : 'flex-1 px-1')}>
					{width >= 370 && <PixelIcon name="cross" className="bg-rubric" />}
					<Text className="text-[19px]">Prayers</Text>
				</Pressable>
			</Link>
			{wide ? links : (
				<Dialog.Root open={open} onOpenChange={setOpen}>
					<Dialog.Trigger className={action} accessibilityLabel="More sections">
						<PixelIcon name="menu" scale={1} /><Text className="text-[18px]">More</Text>
					</Dialog.Trigger>
					<Dialog.Portal>
						<Dialog.Overlay focusable={false} className="absolute inset-0 bg-overlay opacity-70" />
						<Dialog.Content className="absolute inset-x-0 bottom-0 mx-auto max-h-full w-full max-w-[540px] rounded-t-xl border-t border-gold bg-background">
							<SafeAreaView className="shrink">
								<View className="flex-row items-center justify-between px-4 pt-3">
									<Dialog.Title className="font-heading text-[30px] text-rubric">More sections</Dialog.Title>
									<Dialog.Close className={action} accessibilityLabel="Close"><PixelIcon name="close" /></Dialog.Close>
								</View>
								<Dialog.Description className="px-4 font-sans text-[17px] text-muted-foreground">{formatLongDate(date)}</Dialog.Description>
								<ScrollView contentContainerClassName="gap-2 p-4">{links}</ScrollView>
							</SafeAreaView>
						</Dialog.Content>
					</Dialog.Portal>
				</Dialog.Root>
			)}
		</View>
	);
}
