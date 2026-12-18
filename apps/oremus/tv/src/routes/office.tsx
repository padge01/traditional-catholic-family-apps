import { chosen } from '@oremus/content/mass';
import { HOURS } from '@oremus/content/office';
import * as Toggle from '@rn-primitives/toggle-group';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { router, useLocalSearchParams } from 'expo-router';
import { LiturgicalReader, useReadingDay } from '../components/LiturgicalReader';
import { Text } from '../components/ui/text';
import { officeQuery, retryOffice } from '../data';
import { cn } from '../lib/utils';

export default function Office() {
	const reader = useReadingDay();
	const { date } = reader;
	const params = useLocalSearchParams<{ hour?: string; section?: string }>();
	const hour = HOURS.find(item => item.id === params.hour) ?? HOURS[1];
	const client = useQueryClient();
	const { data: office, isPending, refetch } = useQuery({ ...officeQuery(client, date, hour.id), enabled: !!reader.data });
	const parts = office?.parts ?? [];
	const active = chosen(params.section ?? null, parts.length, 0);

	return (
		<LiturgicalReader book="Office" reader={reader} parts={parts} active={active} pending={isPending}
			title={hour.name + ' · ' + hour.when} subtitle={office ? [office.title, office.rank].filter(Boolean).join(' · ') : undefined}
			unavailable="Divine Office unavailable" retry={() => retryOffice(client, refetch)}>
			<Toggle.Root type="single" role="group" rovingFocus={false} accessibilityLabel="Hour" value={hour.id}
				onValueChange={value => { if (value) router.setParams({ date, hour: value, section: undefined }); }}
				className="w-full flex-row flex-wrap rounded-md border border-border bg-card p-1">
				{HOURS.map(item => (
					<Toggle.Item key={item.id} value={item.id} accessibilityLabel={item.name} aria-pressed={item === hour}
						className={cn('min-h-11 w-1/4 items-center justify-center rounded border-2 border-transparent focus:border-ring',
							item === hour && 'bg-primary')}>
						<Text className={cn('text-[16px]', item === hour && 'text-primary-foreground')}>{item.name}</Text>
					</Toggle.Item>
				))}
			</Toggle.Root>
		</LiturgicalReader>
	);
}
