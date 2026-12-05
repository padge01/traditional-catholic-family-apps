import { cva, type VariantProps } from 'class-variance-authority';
import { type ReactNode } from 'react';
import { View } from 'react-native';
import { DefaultFocus, SpatialNavigationFocusableView } from 'react-tv-space-navigation';
import { cn } from '../../lib/utils';
import { Text, TextClassContext } from './text';

export const buttonVariants = cva('flex-row items-center justify-center gap-2 rounded-[4px] border', {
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

export const buttonTextVariants = cva('font-sans', {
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
	defaultFocus?: boolean;
	className?: string;
	textClassName?: string;
	accessibilityLabel?: string;
}

/**
 * React Native Reusables Button wired directly to `react-tv-space-navigation`:
 * - `SpatialNavigationFocusableView` owns focus, click/select, and button accessibility role (no nested buttons).
 * - Focused buttons wear a crisp 2px outer focus ring + subtle surface lift with zero layout shift.
 */
export function Button({
	label,
	children,
	onPress,
	variant = 'ghost',
	size = 'default',
	disabled = false,
	defaultFocus = false,
	className,
	textClassName,
	accessibilityLabel
}: ButtonProps) {
	const renderInner = (isFocused: boolean) => (
		<View
			className={cn(
				'rounded-[7px] border-2 p-[2px]',
				isFocused && !disabled ? 'border-ring' : 'border-transparent',
				disabled && 'opacity-35'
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

	if (disabled) {
		return (
			<View accessibilityRole="button" accessibilityLabel={accessibilityLabel ?? label} accessibilityState={{ disabled: true }}>
				{renderInner(false)}
			</View>
		);
	}

	const node = (
		<SpatialNavigationFocusableView
			onSelect={onPress}
			viewProps={{
				accessibilityLabel: accessibilityLabel ?? label
			}}
		>
			{({ isFocused }) => renderInner(isFocused)}
		</SpatialNavigationFocusableView>
	);

	return defaultFocus ? <DefaultFocus>{node}</DefaultFocus> : node;
}
