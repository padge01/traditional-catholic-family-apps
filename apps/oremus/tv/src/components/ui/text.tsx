import * as Slot from '@rn-primitives/slot';
import { createContext, useContext } from 'react';
import { Text as RNText, type TextProps } from 'react-native';
import { cn } from '../../lib/utils';

export const TextClassContext = createContext<string | undefined>(undefined);

export function Text({ className, asChild = false, ...props }: TextProps & { asChild?: boolean }) {
	const textClass = useContext(TextClassContext);
	const Component = asChild ? Slot.Text : RNText;
	return <Component className={cn('font-sans text-foreground', textClass, className)} {...props} />;
}
