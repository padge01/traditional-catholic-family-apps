import { PRAYER_LANGUAGES } from '@oremus/content/prayers';
import * as Dialog from '@rn-primitives/dialog';
import { Pressable, ScrollView, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { SET_OPTIONS, type useRosary } from '../lib/use-rosary';
import { cn } from '../lib/utils';
import { PixelIcon } from './PixelIcon';
import { action, ReadingChoices } from './ReadingControls';
import { Separator } from './ui/separator';
import { Text } from './ui/text';

export function RosaryOptions({ rosary, daySet }: { rosary: ReturnType<typeof useRosary>; daySet: string }) {
	const { menuOpen, setMenuOpen, language, setLang, setId, setUserSetId, set, plan, step, jumpToStep, voiceId, chooseVoice, audioCatalog } = rosary;
	return (
		<Dialog.Root open={menuOpen} onOpenChange={setMenuOpen}>
			<Dialog.Trigger className={action} accessibilityLabel="Order and options">
				<PixelIcon name="menu" scale={1} />
				<Text className="text-[17px]">Order · {language.toUpperCase()}</Text>
			</Dialog.Trigger>
			<Dialog.Portal>
				<Dialog.Overlay focusable={false} className="absolute inset-0 bg-overlay" />
				<Dialog.Content className="absolute inset-0 mx-auto w-full max-w-[580px] bg-background">
					<SafeAreaView className="flex-1">
						<View className="flex-row items-center justify-between border-b border-border px-4 py-3">
							<Dialog.Title className="font-heading text-[30px] text-foreground">Order &amp; options</Dialog.Title>
							<Dialog.Close className={action} accessibilityLabel="Close"><PixelIcon name="close" /></Dialog.Close>
						</View>
						<ScrollView contentContainerClassName="gap-3 px-4 pb-8 pt-4">
							<Dialog.Description className="font-sans text-[17px] text-rubric">{daySet} for this day</Dialog.Description>
							<ReadingChoices compact label="Mysteries" value={setId} options={SET_OPTIONS} onChange={setUserSetId} />
							<Text className="text-[17px] text-rubric">Prayer language</Text>
							<ReadingChoices compact label="Prayer language" options={PRAYER_LANGUAGES} value={language} onChange={setLang} />
							{audioCatalog && <>
								<Text className="text-[17px] text-rubric">Recording</Text>
								<ReadingChoices compact label="Rosary recording" options={[{ value: 'off', label: 'Silent' },
									...audioCatalog.voices.map(v => ({ value: v.id, label: v.label }))]} value={voiceId} onChange={chooseVoice} />
							</>}
							<Separator />
							<View>
								{plan.parts.map((part, index) => {
									const here = index === step.partIndex;
									const title = 'mysteryIndex' in part ? `${index}. ${set.mysteries[part.mysteryIndex].title}` : part.label;
									return (
										<Pressable key={part.id} role="button" aria-current={here ? 'step' : undefined}
											className={cn(action, 'justify-start border-transparent', here && 'bg-secondary')}
											onPress={() => { jumpToStep(plan.partStartIndex[part.id]); setMenuOpen(false); }}>
											{here && <PixelIcon name="right" scale={1} />}
											<Text className="shrink text-[18px]">{title}</Text>
										</Pressable>
									);
								})}
							</View>
						</ScrollView>
					</SafeAreaView>
				</Dialog.Content>
			</Dialog.Portal>
		</Dialog.Root>
	);
}
