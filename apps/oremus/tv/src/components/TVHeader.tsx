import { useEffect, useRef } from 'react';
import { Image, View } from 'react-native';
import { SpatialNavigationNode, type SpatialNavigationNodeRef } from 'react-tv-space-navigation';
import type { Day } from '@oremus/content/schema';
import { focusOnEntry } from '../lib/focus';
import { cn } from '../lib/utils';
import type { Mode } from '../theme';
import { useChant } from './ChantContext';
import { PixelIcon } from './PixelIcon';
import { Ribbon } from './Ribbon';
import { Button } from './ui/button';
import { FocusSlot } from './ui/focus-slot';
import { GoldRule } from './ui/separator';
import { Text } from './ui/text';

const oremusO = require('../../assets/O.png');

export type TVSection = 'Today' | 'Rosary' | 'Mass' | 'Office' | 'Prayers' | 'Calendar';

/** All TV routes, including seasonal screens (Jesse Tree) opened from Today in December. */
export type TVRoute = TVSection | 'JesseTree';

const TV_SECTIONS: { id: TVSection; label: string }[] = [
	{ id: 'Today', label: 'Today' },
	{ id: 'Rosary', label: 'Rosary' },
	{ id: 'Mass', label: 'Mass' },
	{ id: 'Office', label: 'Office' },
	{ id: 'Prayers', label: 'Prayers' },
	{ id: 'Calendar', label: 'Calendar' }
];

export interface TVHeaderProps {
	/** Open section marked with ✠, or `null` on seasonal screens like Jesse Tree. */
	active: TVSection | null;
	ribbonColor: Day['color'];
	onNavigate: (section: TVSection) => void;
	mode: Mode;
	onToggleMode: () => void;
}

/**
 * The one header every TV screen shares, so nothing in it moves from screen to screen: the ribbon hanging at the top
 * left in the day's colour, the name Oremus, the sections, and Day or Evening pages, over the gold rule.
 *
 * The open section is marked three ways, never by colour alone: the ✠ beside its name, its name in full ink, and a gold
 * line under it. Every section keeps the ✠'s space and the line's space, so no name shifts when another is open.
 * Every button keeps its place in one horizontal row, so Left and Right always walk them in the order they are drawn.
 */
export function TVHeader({ active, ribbonColor, onNavigate, mode, onToggleMode }: TVHeaderProps) {
	const chant = useChant();
	const activeBtnRef = useRef<SpatialNavigationNodeRef>(null);
	const enteredRef = useRef(false);
	useEffect(() => {
		enteredRef.current = false;
	}, [active]);

	return (
		<>
			<Ribbon color={ribbonColor} />

			<SpatialNavigationNode
				orientation="horizontal"
				onActive={() => {
					if (!enteredRef.current && active) {
						enteredRef.current = true;
						focusOnEntry(activeBtnRef);
					}
				}}
			>
				<View className="w-full flex-row items-center py-2.5 pl-[76px] pr-9">
					{/* The name, a calm mark: not a button. */}
					<View className="flex-1 items-start">
						<View className="flex-row items-end gap-0.5" accessibilityLabel="Oremus">
							<Image source={oremusO} style={{ width: 30, height: 30 }} resizeMode="contain" />
							<Text className="font-heading text-[34px] leading-[32px] text-rubric">remus</Text>
						</View>
					</View>

					<View className="shrink-0 flex-row items-center gap-1">
						{TV_SECTIONS.map((s) => {
							const here = s.id === active;
							return (
								<Button
									key={s.id}
									focusRef={here ? activeBtnRef : undefined}
									variant="ghost"
									size="sm"
									className="px-1"
									onPress={() => onNavigate(s.id)}
									accessibilityLabel={here ? `${s.label}, open now` : s.label}
								>
									{/* The cross marks the page you are on. Its space is kept on both sides, so the label stays centred
									    in the focus ring and nothing moves when the page changes. */}
									<View className="flex-row items-center gap-1">
										<View className={here ? undefined : 'opacity-0'}>
											<PixelIcon name="cross" className="bg-rubric" scale={1} />
										</View>
										<View className={cn('border-b-2 pb-0.5', here ? 'border-gold' : 'border-transparent')}>
											<Text className={cn('text-[18px]', here ? 'text-foreground' : 'text-muted-foreground')}>{s.label}</Text>
										</View>
										<View className="opacity-0">
											<PixelIcon name="cross" className="bg-rubric" scale={1} />
										</View>
									</View>
								</Button>
							);
						})}
					</View>

					<View className="flex-1 flex-row items-center justify-end gap-1.5">
						<FocusSlot>
							{chant.tracks.length > 0 && (
								<Button
									variant={chant.playing ? 'outline' : 'ghost'}
									size="sm"
									className="px-1"
									onPress={chant.openDialog}
									accessibilityLabel={
										chant.playing && chant.activeTrack
											? `Sacred chant playing: ${chant.activeTrack.label}. Open chant menu`
											: 'Sacred chant and polyphony'
									}
								>
									<PixelIcon
										name={chant.playing ? 'volume' : 'music'}
										className={chant.playing ? 'bg-rubric' : 'bg-foreground'}
										scale={2}
									/>
									<Text className="text-[17px] text-foreground">{chant.playing ? 'Playing' : 'Chant'}</Text>
								</Button>
							)}
						</FocusSlot>
						<Button
							variant="ghost"
							size="sm"
							className="px-1"
							onPress={onToggleMode}
							accessibilityLabel={mode === 'dark' ? 'Switch to Day pages' : 'Switch to Evening pages'}
						>
							<PixelIcon name={mode === 'dark' ? 'sun' : 'moon'} className="bg-foreground" scale={2} />
							<Text className="text-[17px] text-foreground">{mode === 'dark' ? 'Day' : 'Evening'}</Text>
						</Button>
					</View>
				</View>
			</SpatialNavigationNode>

			<GoldRule />
		</>
	);
}
