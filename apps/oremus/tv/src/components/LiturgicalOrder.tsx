import type { Part } from '@oremus/content/mass';
import * as Dialog from '@rn-primitives/dialog';
import { useCallback, useEffect, useRef, useState, type ComponentRef } from 'react';
import { Pressable, ScrollView, View } from 'react-native';
import { cn } from '../lib/utils';
import { ReadingDialog } from './ReadingDialog';
import { PixelIcon } from './PixelIcon';
import { action } from './ReadingControls';
import { Text } from './ui/text';

type OrderProps = {
	book: 'Mass' | 'Office';
	parts: Part[];
	active: number;
	onSelect: (index: number) => void;
};

/** A list to move through, the one open marked with an arrow and kept in view; `numbered` counts them in red. */
export function OrderList({ label, items, active, onSelect, wide, numbered }: {
	label: string;
	items: { title: string }[];
	active: number;
	onSelect: (index: number) => void;
	wide?: boolean;
	numbered?: boolean;
}) {
	const list = useRef<ComponentRef<typeof ScrollView>>(null);
	const [height, setHeight] = useState(0);
	const offsets = useRef<number[]>([]);
	const reveal = useCallback(() => {
		const center = offsets.current[active];
		if (height && center !== undefined) list.current?.scrollTo({ y: Math.max(0, center - height / 2), animated: false });
	}, [height, active]);
	useEffect(reveal, [reveal]);

	return (
		<ScrollView ref={list} role="navigation" accessibilityLabel={label}
			onLayout={e => setHeight(e.nativeEvent.layout.height)} contentContainerClassName={wide ? 'flex-row flex-wrap' : 'p-3'}>
			{items.map((item, i) => (
				<View key={i} className={wide ? 'w-1/2' : 'w-full'}
					onLayout={event => {
						const row = event.nativeEvent.layout;
						offsets.current[i] = row.y + row.height / 2;
						if (i === active) reveal();
					}}>
					<Pressable role="button" aria-current={i === active ? 'step' : undefined} accessibilityLabel={numbered ? `${i + 1} ${item.title}` : item.title}
						onPress={() => onSelect(i)} className={cn(action, 'justify-start border-transparent', i === active && 'bg-secondary')}>
						{i === active && <PixelIcon name="right" scale={1} />}
						{numbered && <Text className="w-6 text-right text-[17px] leading-5 text-rubric">{i + 1}</Text>}
						<Text className="shrink text-[17px] leading-5">{item.title}</Text>
					</Pressable>
				</View>
			))}
		</ScrollView>
	);
}

export function LiturgicalOrder({ wide, parts, active, book, onSelect }: OrderProps & { wide: boolean }) {
	const [open, setOpen] = useState(false);
	const title = book === 'Mass' ? 'Parts of Mass' : 'Sections of the Office';
	const list = { label: 'The order of the ' + book, items: parts, active };
	const progress = (active + 1) + ' of ' + parts.length;
	if (wide) return (
		<View className="min-h-0 flex-1 gap-2">
			<Text className="text-[17px] text-rubric">{title} · {progress}</Text>
			<OrderList {...list} onSelect={onSelect} wide />
		</View>
	);
	return (
		<Dialog.Root open={open} onOpenChange={setOpen}>
			<Dialog.Trigger className={action} accessibilityLabel={progress + ' ' + parts[active].title}>
				<PixelIcon name="menu" scale={1} />
				<Text className="text-[16px]">{progress}</Text>
			</Dialog.Trigger>
			<ReadingDialog title={title} description={progress + ' · ' + parts[active].title}>
				<OrderList {...list} onSelect={i => { onSelect(i); setOpen(false); }} />
			</ReadingDialog>
		</Dialog.Root>
	);
}
