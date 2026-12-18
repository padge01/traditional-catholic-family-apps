import * as Toggle from '@rn-primitives/toggle-group';
import { Pressable, View, useWindowDimensions } from 'react-native';
import { cn } from '../lib/utils';
import { PixelIcon } from './PixelIcon';
import { useReadingPreferences } from './ReadingPreferences';
import { ChantLibrary } from './ChantLibrary';
import { action } from './ui/button';
import { Text } from './ui/text';

export { action } from './ui/button';

export function ReadingControls() {
	const { width } = useWindowDimensions();
	// Below this width the font's name would crowd the page's title beside the ribbon.
	const named = width >= 420;
	const { dark, toggleTheme, literata, toggleFont } = useReadingPreferences();
	return (
		<View className="flex-row items-center gap-2">
			<ChantLibrary />
			<Pressable role="button" className={cn(action, named && 'min-w-28', literata && 'bg-secondary')} accessibilityLabel="Literata reading font" aria-pressed={literata} onPress={toggleFont}>
				<Text className={cn('text-[17px]', !named && literata && 'font-reading')}>Aa{named && (literata ? ' · Literata' : ' · Original')}</Text>
			</Pressable>
			<Pressable role="button" className={action} accessibilityLabel={dark ? 'Day' : 'Evening'} onPress={toggleTheme}>
				<PixelIcon name={dark ? 'sun' : 'moon'} />
			</Pressable>
		</View>
	);
}

export function ReadingChoices<T extends string>({ label, options, value, onChange, compact }: {
	label: string;
	options: { value: T; label: string }[];
	value: T;
	onChange: (value: T) => void;
	compact?: boolean;
}) {
	return (
		// Each choice takes Tab and Enter like any button: React Native's press handling swallows the group's arrow keys.
		<Toggle.Root type="single" role="group" rovingFocus={false} accessibilityLabel={label} value={value} onValueChange={v => { if (v) onChange(v as T); }}
			className="max-w-full flex-row flex-wrap self-start rounded-md border border-border bg-card p-1">
			{options.map(option => (
				<Toggle.Item key={option.value} value={option.value} accessibilityLabel={option.label} aria-pressed={option.value === value}
					className={cn('min-h-11 items-center justify-center rounded border-2 border-transparent focus:border-ring',
						compact ? 'px-2' : 'min-w-24', option.value === value && 'bg-primary')}>
					<Text className={cn(compact ? 'text-[17px]' : 'text-[18px]', option.value === value && 'text-primary-foreground')}>{option.label}</Text>
				</Toggle.Item>
			))}
		</Toggle.Root>
	);
}
