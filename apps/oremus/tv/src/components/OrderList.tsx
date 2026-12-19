import * as Dialog from '@rn-primitives/dialog';
import { useCallback, useEffect, useRef, useState, type ComponentRef, type ReactNode } from 'react';
import { Pressable, ScrollView, View } from 'react-native';
import { useLayout } from '../lib/layout';
import { cn } from '../lib/utils';
import { PixelIcon } from './PixelIcon';
import { ReadingDialog } from './ReadingDialog';
import { Action, FOCUS } from './ui/action';
import { Text } from './ui/text';

type OrderListProps = {
	label: string;
	items: string[];
	active: number;
	onSelect: (index: number) => void;
	/** Under a painting on a computer: two columns, or three for a long order where they fit, each read down before the next. */
	columns?: boolean;
};

/** A list to move through, the one open marked with an arrow and kept in view. */
export function OrderList({ label, items, active, onSelect, columns }: OrderListProps) {
	const list = useRef<ComponentRef<typeof ScrollView>>(null);
	const [height, setHeight] = useState(0);
	const offsets = useRef<number[]>([]);
	const reveal = useCallback(() => {
		const center = offsets.current[active];
		if (height && center !== undefined) list.current?.scrollTo({ y: Math.max(0, center - height / 2), animated: false });
	}, [height, active]);
	useEffect(reveal, [reveal]);
	const { width } = useLayout();
	const three = !!columns && items.length > 14 && width >= 1024;
	const rows = columns ? Math.ceil(items.length / (three ? 3 : 2)) : items.length;

	return (
		<ScrollView ref={list} role="navigation" accessibilityLabel={label} className="shrink"
			onLayout={e => setHeight(e.nativeEvent.layout.height)} contentContainerClassName={columns ? cn('flex-row p-0.5', three ? 'gap-2' : 'gap-3') : 'p-3'}>
			{Array.from({ length: Math.ceil(items.length / rows) }, (_, c) => items.slice(c * rows, (c + 1) * rows)).map((column, c) => (
				<View key={c} className="flex-1">
					{column.map((item, row) => {
						const i = c * rows + row;
						const here = i === active;
						return (
							<Pressable key={i} role="button" aria-current={here ? 'step' : undefined} accessibilityLabel={item} onPress={() => onSelect(i)}
								onLayout={event => {
									const { y, height: h } = event.nativeEvent.layout;
									offsets.current[i] = y + h / 2;
									if (here) reveal();
								}}
								className={cn('flex-row items-center gap-1.5 rounded border border-transparent px-1 hover:bg-muted active:bg-secondary', FOCUS,
									!columns ? 'min-h-12' : rows >= 6 ? 'min-h-7' : 'min-h-8', here && 'bg-secondary')}>
								<View className="w-3">{here && <PixelIcon name="right" scale={1} className="bg-rubric" />}</View>
								<Text numberOfLines={three ? 1 : undefined} className={cn('shrink text-label', columns && !here && 'text-muted-foreground')}>{item}</Text>
							</Pressable>
						);
					})}
				</View>
			))}
		</ScrollView>
	);
}

/** The same list behind a button, where there is no room to keep it in view. `children` are choices set above it. */
export function OrderButton({ title, button, description, children, open, onOpenChange, variant, ...list }: Omit<OrderListProps, 'columns'> & {
	title: string;
	button: string;
	description: string;
	children?: ReactNode;
	open: boolean;
	onOpenChange: (open: boolean) => void;
	variant?: 'ghost';
}) {
	return (
		<Dialog.Root open={open} onOpenChange={onOpenChange}>
			<Dialog.Trigger asChild accessibilityLabel={button === description ? button : `${button}: ${description}`}>
				<Action variant={variant} end="down" className={variant && 'px-1'}>{button}</Action>
			</Dialog.Trigger>
			<ReadingDialog title={title} description={description}>
				{children}
				<OrderList {...list} onSelect={i => { list.onSelect(i); onOpenChange(false); }} />
			</ReadingDialog>
		</Dialog.Root>
	);
}
