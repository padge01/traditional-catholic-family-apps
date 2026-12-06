import * as ToggleGroupPrimitive from '@rn-primitives/toggle-group';
import { View } from 'react-native';
import { SpatialNavigationNode, SpatialNavigationView } from 'react-tv-space-navigation';
import { cn } from '../../lib/utils';
import { Text } from './text';

export interface ToggleOption<T extends string> {
	value: T;
	label: string;
}

/**
 * Joined segmented chooser built on `@rn-primitives/toggle-group` + `react-tv-space-navigation`.
 * Uses `SpatialNavigationNode isFocusable` so `@rn-primitives/toggle-group`'s own button stays the single interactive element.
 * Active choice uses both rubric fill AND a dot marker so colour is never the only sign.
 */
export function ToggleGroup<T extends string>({
	options,
	value,
	onValueChange,
	compact = false,
	className,
	accessibilityLabel
}: {
	options: ToggleOption<T>[];
	value: T;
	onValueChange: (next: T) => void;
	compact?: boolean;
	className?: string;
	accessibilityLabel?: string;
}) {
	return (
		<ToggleGroupPrimitive.Root
			type="single"
			value={value}
			onValueChange={(next) => {
				if (next) onValueChange(next as T);
			}}
			accessibilityLabel={accessibilityLabel}
			className={cn('flex-row items-center rounded-md border border-border bg-card', className)}
		>
			<SpatialNavigationView direction="horizontal">
				{options.map((opt, idx) => {
					const selected = opt.value === value;
					const first = idx === 0;
					const last = idx === options.length - 1;
					return (
						<SpatialNavigationNode key={opt.value} isFocusable onSelect={() => onValueChange(opt.value)}>
							{({ isFocused }) => (
								<ToggleGroupPrimitive.Item
									value={opt.value}
									focusable={false}
									accessibilityLabel={opt.label}
									className={cn(
										'flex-row items-center gap-1.5 border-2 border-transparent',
										compact ? 'px-3.5 py-1.5' : 'px-4 py-2',
										!first && 'border-l border-l-border',
										first && 'rounded-l-[5px]',
										last && 'rounded-r-[5px]',
										selected ? 'bg-primary' : isFocused ? 'bg-focus-bg' : 'bg-transparent',
										isFocused && 'border-ring'
									)}
								>
									{selected && <View className="h-1.5 w-1.5 rounded-full bg-primary-foreground" />}
									<Text
										className={cn(
											compact ? 'text-[17px]' : 'text-[18px]',
											selected ? 'text-primary-foreground' : isFocused ? 'text-foreground' : 'text-muted-foreground'
										)}
									>
										{opt.label}
									</Text>
								</ToggleGroupPrimitive.Item>
							)}
						</SpatialNavigationNode>
					);
				})}
			</SpatialNavigationView>
		</ToggleGroupPrimitive.Root>
	);
}
