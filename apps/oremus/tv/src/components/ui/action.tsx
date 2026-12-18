import { cva, type VariantProps } from 'class-variance-authority';
import type { ComponentProps, ReactNode } from 'react';
import { Pressable } from 'react-native';
import { cn } from '../../lib/utils';
import { PixelIcon, type PixelIconName } from '../PixelIcon';
import { Text, TextClassContext } from './text';

/** A ring round whatever the keyboard is on, the same on every button, link and picture. */
export const FOCUS = 'web:focus-visible:outline web:focus-visible:outline-2 web:focus-visible:outline-offset-2 web:focus-visible:outline-ring native:focus:border-ring';

const actionVariants = cva(`min-h-11 min-w-11 flex-row items-center justify-center gap-2 rounded-[4px] border px-3 ${FOCUS}`, {
	variants: {
		variant: {
			outline: 'border-border bg-card hover:bg-muted active:bg-secondary',
			primary: 'border-primary bg-primary hover:opacity-90 active:opacity-80',
			ghost: 'border-transparent hover:bg-muted active:bg-secondary'
		}
	},
	defaultVariants: { variant: 'outline' }
});

type ActionProps = Omit<ComponentProps<typeof Pressable>, 'children'> & VariantProps<typeof actionVariants> & {
	/** Drawn before the words, or alone. */
	icon?: PixelIconName;
	/** Drawn small after the words: where the button leads, or that it opens a list. */
	end?: PixelIconName;
	iconClass?: string;
	children?: ReactNode;
};

/** The one button of the phone and web pages. With `<Link asChild>` it is a link, with `<Dialog.Trigger asChild>` a trigger. */
export function Action({ variant, icon, end, iconClass, className, disabled, children, ...props }: ActionProps) {
	const ink = variant === 'primary' ? 'bg-primary-foreground' : 'bg-foreground';
	return (
		<Pressable role="button" disabled={disabled} className={cn(actionVariants({ variant }), disabled && 'opacity-40', className)} {...props}>
			<TextClassContext.Provider value={cn('font-sans text-label', variant === 'primary' && 'text-primary-foreground')}>
				{icon && <PixelIcon name={icon} className={cn(ink, iconClass)} />}
				{typeof children === 'string' ? <Text className="shrink text-center">{children}</Text> : children}
				{end && <PixelIcon name={end} scale={1} className={cn(ink, end === 'down' && 'bg-muted-foreground')} />}
			</TextClassContext.Provider>
		</Pressable>
	);
}
