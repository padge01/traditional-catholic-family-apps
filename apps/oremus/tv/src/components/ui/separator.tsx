import * as SeparatorPrimitive from '@rn-primitives/separator';
import { View } from 'react-native';
import { cn } from '../../lib/utils';

export function Separator({
	className,
	orientation = 'horizontal',
	decorative = true,
	...props
}: SeparatorPrimitive.RootProps) {
	return (
		<SeparatorPrimitive.Root
			decorative={decorative}
			orientation={orientation}
			className={cn(
				'shrink-0 bg-border',
				orientation === 'horizontal' ? 'h-[1px] w-full' : 'h-full w-[1px]',
				className
			)}
			{...props}
		/>
	);
}

/** Double-gold missal rule matching `apps/oremus/web` header and bottom rail. */
export function GoldRule({ className }: { className?: string }) {
	return (
		<View className={cn('w-full gap-[2px]', className)}>
			<SeparatorPrimitive.Root decorative className="h-[1px] w-full bg-gold" />
			<SeparatorPrimitive.Root decorative className="h-[1px] w-full bg-gold opacity-55" />
		</View>
	);
}
