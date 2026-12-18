import * as Popover from '@rn-primitives/popover';
import { useRef, useState, type ComponentRef } from 'react';
import { Platform, StyleSheet, View } from 'react-native';
import { canShiftMonth, clampMonth, isoOf, monthOf, monthWeeks, shiftMonth, WEEKDAYS, type YearMonth } from '../calendar-grid';
import { formatDate, formatLongDate } from '../content';
import { useLayout } from '../lib/layout';
import { cn } from '../lib/utils';
import { PixelIcon } from './PixelIcon';
import { Action } from './ui/action';
import { Text } from './ui/text';

function Stepper({ name, label, months, month, onChange }: {
	name: 'month' | 'year'; label: string; months: number; month: YearMonth; onChange: (month: YearMonth) => void;
}) {
	return (
		<View className="flex-row items-center">
			<Action variant="ghost" icon="left" className="min-w-9 px-1" accessibilityLabel={'Previous ' + name} disabled={!canShiftMonth(month, -months)} onPress={() => onChange(shiftMonth(month, -months))} />
			<Text aria-live="polite" className={cn('text-center text-label', name === 'month' ? 'w-24' : 'w-11')}>{label}</Text>
			<Action variant="ghost" icon="right" className="min-w-9 px-1" accessibilityLabel={'Next ' + name} disabled={!canShiftMonth(month, months)} onPress={() => onChange(shiftMonth(month, months))} />
		</View>
	);
}

/** The date shown; pressing it opens a month to choose any day from. */
export function DatePicker({ date, home, long, onChange }: {
	date: string;
	/** Today, within the days Oremus covers. */
	home: string;
	long: boolean;
	onChange: (date: string) => void;
}) {
	const trigger = useRef<ComponentRef<typeof Popover.Trigger>>(null);
	const { width } = useLayout();
	const [month, setMonth] = useState(monthOf(date));
	const name = formatDate(date, long ? 'EEEE, MMMM d, yyyy' : 'EEE, MMM d');
	const choose = (target: string) => {
		trigger.current?.close();
		onChange(target);
	};
	return (
		<Popover.Root onOpenChange={open => { if (open) setMonth(clampMonth(monthOf(date))); }}>
			<Popover.Trigger asChild ref={trigger} accessibilityLabel={formatLongDate(date) + ': choose a day'}>
				<Action variant="ghost" className="px-1">
					<View className="border-b border-dotted border-muted-foreground"><Text numberOfLines={1}>{name}</Text></View>
					<PixelIcon name="down" scale={1} className="bg-muted-foreground" />
				</Action>
			</Popover.Trigger>
			<Popover.Portal>
				<Popover.Overlay focusable={false} style={Platform.select({ native: StyleSheet.absoluteFill })}>
					<Popover.Content align="center" sideOffset={4} role="group" aria-label="Choose a day" style={{ width: Math.min(316, width - 24) }} className="z-50 gap-1 rounded-md border border-border bg-popover p-1 shadow-lg web:outline-none">
						<View className="flex-row justify-between">
							<Stepper name="month" label={formatDate(isoOf(month.year, month.month, 1), 'MMMM')} months={1} month={month} onChange={setMonth} />
							<Stepper name="year" label={String(month.year)} months={12} month={month} onChange={setMonth} />
						</View>
						<View className="flex-row">
							{WEEKDAYS.map(day => <Text key={day} className="flex-1 text-center text-fine text-muted-foreground">{day}</Text>)}
						</View>
						<View className="h-[264px]">
							{monthWeeks(month).map((week, row) => (
								<View key={row} className="flex-row">
									{week.map((iso, column) => (
										<View key={column} className="h-11 flex-1">
											{iso && (
												<Action variant={iso === date ? 'primary' : 'ghost'} onPress={() => choose(iso)} aria-current={iso === date ? 'date' : undefined}
													accessibilityLabel={[iso === home && 'Today', formatLongDate(iso), iso === date && 'open now'].filter(Boolean).join(', ')}
													className={cn('min-w-0 px-0', iso === home && iso !== date && 'border-rubric')}>
													{String(Number(iso.slice(8)))}
												</Action>
											)}
										</View>
									))}
								</View>
							))}
						</View>
						<Action onPress={() => choose(home)} disabled={date === home}>Go to today</Action>
					</Popover.Content>
				</Popover.Overlay>
			</Popover.Portal>
		</Popover.Root>
	);
}
