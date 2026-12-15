import { useState } from 'react';
import { View } from 'react-native';
import { SpatialNavigationView } from 'react-tv-space-navigation';
import { cn } from '../lib/utils';
import { PixelIcon } from './PixelIcon';
import { Button } from './ui/button';
import { TVDialog } from './ui/dialog';
import { GoldRule } from './ui/separator';
import { Text } from './ui/text';

const PER_PAGE = 16;

type ReadingIndexProps = {
	title: string;
	labels: string[];
	active: number;
	onChoose: (index: number) => void;
	onClose: () => void;
};

export function ReadingIndex({ title, labels, active, onChoose, onClose }: ReadingIndexProps) {
	const [page, setPage] = useState(() => Math.floor(active / PER_PAGE));
	const total = Math.ceil(labels.length / PER_PAGE);
	const start = page * PER_PAGE;
	const visible = labels.slice(start, start + PER_PAGE);
	return (
		<TVDialog
			open
			onOpenChange={(open) => { if (!open) onClose(); }}
			title={title}
			headerRight={
				<View className="flex-row items-center gap-3">
					{total > 1 && (
						<>
							<Button size="sm" variant="outline" label="Previous list" disabled={!page} onPress={() => setPage(page - 1)} />
							<Text accessibilityLiveRegion="polite" className="text-[18px]">List {page + 1} of {total}</Text>
							<Button size="sm" variant="outline" label="Next list" disabled={page + 1 === total} onPress={() => setPage(page + 1)} />
						</>
					)}
					<Button size="sm" variant="outline" label="Close" onPress={onClose} />
				</View>
			}
		>
			<GoldRule />
			<SpatialNavigationView direction="vertical" alignInGrid>
				<View className="gap-1 pt-4">
					{Array.from({ length: Math.ceil(visible.length / 2) }, (_, row) => (
						<SpatialNavigationView key={row} direction="horizontal">
							<View className="w-full flex-row gap-2">
								{visible.slice(row * 2, row * 2 + 2).map((label, column) => {
									const index = start + row * 2 + column;
									const selected = index === active;
									return (
										<View className="flex-1" key={column}>
											<Button
												variant={selected ? 'default' : 'outline'}
												className="h-[56px] justify-start"
												defaultFocus={selected}
												onPress={() => onChoose(index)}
												accessibilityLabel={`${index + 1}. ${label}${selected ? ', open now' : ''}`}
											>
												{selected && <PixelIcon name="right" className="bg-primary-foreground" />}
												<Text numberOfLines={2} className={cn('flex-1 text-[18px] leading-[20px]', selected && 'text-primary-foreground')}>
													{index + 1}. {label}
												</Text>
											</Button>
										</View>
									);
								})}
							</View>
						</SpatialNavigationView>
					))}
				</View>
			</SpatialNavigationView>
		</TVDialog>
	);
}
