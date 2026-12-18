import * as Toggle from '@rn-primitives/toggle-group';
import { cn } from '../lib/utils';
import { FOCUS } from './ui/action';
import { Text } from './ui/text';

/** A few choices side by side, the one in use filled in. */
export function ReadingChoices<T extends string>({ label, options, value, onChange }: {
	label: string;
	options: { value: T; label: string }[];
	value: T;
	onChange: (value: T) => void;
}) {
	return (
		// Each choice takes Tab and Enter like any button: React Native's press handling swallows the group's arrow keys.
		<Toggle.Root type="single" role="group" rovingFocus={false} accessibilityLabel={label} value={value} onValueChange={v => { if (v) onChange(v as T); }}
			className="max-w-full flex-row flex-wrap self-start rounded-md border border-border bg-card p-1">
			{options.map(option => (
				<Toggle.Item key={option.value} value={option.value} accessibilityLabel={option.label} aria-pressed={option.value === value}
					className={cn('min-h-11 items-center justify-center rounded border border-transparent', FOCUS,
						'px-3', option.value === value && 'bg-primary')}>
					<Text className={cn('text-label', option.value === value && 'text-primary-foreground')}>{option.label}</Text>
				</Toggle.Item>
			))}
		</Toggle.Root>
	);
}
