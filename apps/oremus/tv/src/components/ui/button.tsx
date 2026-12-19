import { cva, type VariantProps } from 'class-variance-authority';
import { type ReactNode, type Ref } from 'react';
import { View } from 'react-native';
import { DefaultFocus, SpatialNavigationFocusableView, type SpatialNavigationNodeRef } from 'react-tv-space-navigation';
import { cn } from '../../lib/utils';
import { Text, TextClassContext } from './text';

const buttonVariants = cva('flex-row items-center justify-center gap-2 rounded-[4px] border', {
	variants: {
		variant: {
			default: 'border-primary bg-primary',
			outline: 'border-border bg-transparent',
			ghost: 'border-transparent bg-transparent',
			secondary: 'border-border bg-secondary'
		},
		size: {
			default: 'px-4 py-2',
			sm: 'px-3 py-1.5',
			lg: 'px-5 py-2.5'
		}
	},
	defaultVariants: {
		variant: 'ghost',
		size: 'default'
	}
});

const buttonTextVariants = cva('font-sans', {
	variants: {
		variant: {
			default: 'text-primary-foreground',
			outline: 'text-foreground',
			ghost: 'text-foreground',
			secondary: 'text-secondary-foreground'
		},
		size: {
			default: 'text-[19px]',
			sm: 'text-[17px]',
			lg: 'text-[21px]'
		}
	},
	defaultVariants: {
		variant: 'ghost',
		size: 'default'
	}
});

export interface ButtonProps extends VariantProps<typeof buttonVariants> {
	label?: string;
	children?: ReactNode;
	onPress: () => void;
	disabled?: boolean;
	/** Omit from D-pad focus when disabled (useful for 2-button pagers so Down lands straight on the active button). */
	skipFocusWhenDisabled?: boolean;
	defaultFocus?: boolean;
	focusRef?: Ref<SpatialNavigationNodeRef>;
	className?: string;
	textClassName?: string;
	accessibilityLabel?: string;
}

/**
 * React Native Reusables Button wired directly to `react-tv-space-navigation`:
 * - By default keeps its `SpatialNavigationFocusableView` mounted (even when disabled, acting as a no-op) so LRUD
 *   never reorders sibling focus slots or bounces focus unexpectedly when a control disables on the last page.
 * - Focused buttons wear a crisp 2px outer focus ring + subtle surface lift with zero layout shift.
 */
export function Button({
	label,
	children,
	onPress,
	variant = 'ghost',
	size = 'default',
	disabled = false,
	skipFocusWhenDisabled = false,
	defaultFocus = false,
	focusRef,
	className,
	textClassName,
	accessibilityLabel
}: ButtonProps) {
	const renderVisual = (isFocused: boolean) => (
		<View
			className={cn(
				'rounded-[7px] border-2 p-[2px]',
				isFocused ? 'border-ring' : 'border-transparent',
				disabled && 'opacity-45'
			)}
		>
			<TextClassContext.Provider value={cn(buttonTextVariants({ variant, size }), textClassName)}>
				<View
					className={cn(
						buttonVariants({ variant, size }),
						isFocused && !disabled && variant !== 'default' && 'border-transparent bg-focus-bg',
						className
					)}
				>
					{children ?? <Text numberOfLines={1}>{label}</Text>}
				</View>
			</TextClassContext.Provider>
		</View>
	);

	if (disabled && skipFocusWhenDisabled) {
		return (
			<View accessibilityLabel={accessibilityLabel ?? label} aria-disabled accessibilityState={{ disabled }}>
				{renderVisual(false)}
			</View>
		);
	}

	const node = (
		<SpatialNavigationFocusableView
			ref={focusRef}
			onSelect={disabled ? undefined : onPress}
			viewProps={{
				accessibilityLabel: accessibilityLabel ?? label,
				'aria-disabled': disabled,
				accessibilityState: { disabled }
			}}
		>
			{({ isFocused }) => renderVisual(isFocused)}
		</SpatialNavigationFocusableView>
	);

	return defaultFocus ? <DefaultFocus>{node}</DefaultFocus> : node;
}
