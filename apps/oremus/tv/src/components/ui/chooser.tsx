import * as Select from '@rn-primitives/select';
import { StyleSheet } from 'react-native';
import { cn } from '../../lib/utils';
import { PixelIcon, type PixelIconName } from '../PixelIcon';
import { Action } from './action';
import { Text } from './text';

/** A small button naming the choice made, which opens the list of choices; a tick marks the one in use. */
export function Chooser<T extends string>({ label, icon, options, value, onChange }: {
	label: string;
	icon?: PixelIconName;
	options: { value: T; label: string; note?: string }[];
	value: T;
	onChange: (value: T) => void;
}) {
	const chosen = options.find(option => option.value === value) ?? options[0];
	return (
		<Select.Root value={chosen} onValueChange={option => { if (option && option.value !== value) onChange(option.value as T); }}>
			<Select.Trigger asChild accessibilityLabel={`${label}: ${chosen.label}`}>
				<Action role="combobox" icon={icon} iconClass="bg-rubric" end="down">{chosen.label}</Action>
			</Select.Trigger>
			<Select.Portal>
				<Select.Overlay style={StyleSheet.absoluteFill}>
					<Select.Content sideOffset={4} className="z-50 rounded-md border border-border bg-popover p-1 shadow-lg">
						{options.map(option => (
							<Select.Item key={option.value} value={option.value} label={option.label}
								className={cn('min-h-11 cursor-pointer flex-row items-center gap-2 rounded pl-9 pr-4 web:flex web:outline-none web:focus:bg-secondary active:bg-secondary')}>
								<Select.ItemIndicator className="absolute left-1.5"><PixelIcon name="check" className="bg-rubric" /></Select.ItemIndicator>
								<Select.ItemText className="font-sans text-label text-foreground" />
								{option.note && <Text className="text-label text-muted-foreground">{option.note}</Text>}
							</Select.Item>
						))}
					</Select.Content>
				</Select.Overlay>
			</Select.Portal>
		</Select.Root>
	);
}
