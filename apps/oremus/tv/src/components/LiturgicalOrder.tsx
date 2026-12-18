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

function Sections({ book, parts, active, onSelect, wide }: OrderProps & { wide?: boolean }) {
	const list = useRef<ComponentRef<typeof ScrollView>>(null);
	const [height, setHeight] = useState(0);
	const offsets = useRef<number[]>([]);
	const reveal = useCallback(() => {
		const center = offsets.current[active];
		if (height && center !== undefined) list.current?.scrollTo({ y: Math.max(0, center - height / 2), animated: false });
	}, [height, active]);
	useEffect(reveal, [reveal]);

	return (
		<ScrollView ref={list} role="navigation" accessibilityLabel={'The order of the ' + book}
			onLayout={e => setHeight(e.nativeEvent.layout.height)} contentContainerClassName={wide ? 'flex-row flex-wrap' : 'p-3'}>
			{parts.map((item, i) => (
				<View key={i} className={wide ? 'w-1/2' : 'w-full'}
					onLayout={event => {
						const row = event.nativeEvent.layout;
						offsets.current[i] = row.y + row.height / 2;
						if (i === active) reveal();
					}}>
					<Pressable role="button" aria-current={i === active ? 'step' : undefined} accessibilityLabel={item.title}
						onPress={() => onSelect(i)} className={cn(action, 'justify-start border-transparent', i === active && 'bg-secondary')}>
						{i === active && <PixelIcon name="right" scale={1} />}
						<Text className="shrink text-[17px] leading-5">{item.title}</Text>
					</Pressable>
				</View>
			))}
		</ScrollView>
	);
}

export function LiturgicalOrder({ wide, ...props }: OrderProps & { wide: boolean }) {
	const [open, setOpen] = useState(false);
	const { parts, active, book, onSelect } = props;
	const title = book === 'Mass' ? 'Parts of Mass' : 'Sections of the Office';
	const progress = (active + 1) + ' of ' + parts.length;
	if (wide) return (
		<View className="min-h-0 flex-1 gap-2">
			<Text className="text-[17px] text-rubric">{title} · {progress}</Text>
			<Sections {...props} wide />
		</View>
	);
	return (
		<Dialog.Root open={open} onOpenChange={setOpen}>
			<Dialog.Trigger className={action} accessibilityLabel={progress + ' ' + parts[active].title}>
				<PixelIcon name="menu" scale={1} />
				<Text className="text-[16px]">{progress}</Text>
			</Dialog.Trigger>
			<ReadingDialog title={title} description={progress + ' · ' + parts[active].title}>
				<Sections {...props} onSelect={i => { onSelect(i); setOpen(false); }} />
			</ReadingDialog>
		</Dialog.Root>
	);
}
