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
 * The chosen one is filled AND carries a dot, so colour is never the only sign. Every choice keeps the dot's space and a
 * 2px ring's space, so nothing changes width or shifts when the choice or the focus moves.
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
			className={cn('flex-row items-center self-start rounded-md border border-border bg-card p-[3px]', className)}
		>
			<SpatialNavigationView direction="horizontal" style={{ gap: 3 }}>
				{options.map((opt) => {
					const selected = opt.value === value;
					return (
						<SpatialNavigationNode key={opt.value} isFocusable onSelect={() => onValueChange(opt.value)}>
							{({ isFocused }) => (
								<ToggleGroupPrimitive.Item
									value={opt.value}
									focusable={false}
									accessibilityLabel={opt.label}
									className={cn(
										'rounded-[6px] border-2 p-[2px]',
										isFocused ? 'border-ring' : 'border-transparent'
									)}
								>
									<View
										className={cn(
											'flex-row items-center gap-1.5 rounded-[3px]',
											compact ? 'px-2.5 py-0.5' : 'px-3 py-1',
											selected ? 'bg-primary' : isFocused ? 'bg-focus-bg' : 'bg-transparent'
										)}
									>
										<View className={cn('h-1.5 w-1.5 rounded-full bg-primary-foreground', !selected && 'opacity-0')} />
										<Text
											className={cn(
												compact ? 'text-[17px]' : 'text-[18px]',
												selected ? 'text-primary-foreground' : isFocused ? 'text-foreground' : 'text-muted-foreground'
											)}
										>
											{opt.label}
										</Text>
										{/* The dot's space again on the right, so the label sits centred in the focus ring. */}
										<View className="h-1.5 w-1.5" />
									</View>
								</ToggleGroupPrimitive.Item>
							)}
						</SpatialNavigationNode>
					);
				})}
			</SpatialNavigationView>
		</ToggleGroupPrimitive.Root>
	);
}
