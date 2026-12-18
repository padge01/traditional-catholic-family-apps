import { chosen } from '@oremus/content/mass';
import { HOURS, loadOffice } from '@oremus/content/office';
import * as Toggle from '@rn-primitives/toggle-group';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { router, useLocalSearchParams } from 'expo-router';
import { LiturgicalReader, useReadingDay } from '../components/LiturgicalReader';
import { Text } from '../components/ui/text';
import { readBundledJson } from '../lib/bundled-assets';
import { cn } from '../lib/utils';

export default function Office() {
	const reader = useReadingDay();
	const { date } = reader;
	const params = useLocalSearchParams<{ hour?: string; section?: string }>();
	const hour = HOURS.find(item => item.id === params.hour) ?? HOURS[1];
	const client = useQueryClient();
	// The hours of one month share the same dictionaries. Reuse them while stepping between hours.
	const { data: office, isPending, refetch } = useQuery({
		queryKey: ['office', date, hour.id], enabled: !!reader.data, staleTime: Infinity, retry: 1,
		queryFn: async () => await loadOffice(date, hour.id, path => client.fetchQuery({
			queryKey: ['office-file', path], staleTime: Infinity, queryFn: () => readBundledJson(path)
		})) ?? null
	});
	const parts = office?.parts ?? [];
	const active = chosen(params.section ?? null, parts.length, 0);

	return (
		<LiturgicalReader book="Office" reader={reader} parts={parts} active={active} pending={isPending}
			title={hour.name + ' · ' + hour.when} subtitle={office ? [office.title, office.rank].filter(Boolean).join(' · ') : undefined}
			unavailable="Divine Office unavailable" retry={() => {
				client.removeQueries({ queryKey: ['office-file'] });
				void refetch();
			}}>
			<Toggle.Root type="single" accessibilityLabel="Hour" value={hour.id}
				onValueChange={value => { if (value) router.setParams({ date, hour: value, section: undefined }); }}
				className="w-full flex-row flex-wrap rounded-md border border-border bg-card p-1">
				{HOURS.map(item => (
					<Toggle.Item key={item.id} value={item.id} accessibilityLabel={item.name}
						className={cn('min-h-11 w-1/4 items-center justify-center rounded border-2 border-transparent focus:border-ring',
							item === hour && 'bg-primary')}>
						<Text className={cn('text-[16px]', item === hour && 'text-primary-foreground')}>{item.name}</Text>
					</Toggle.Item>
				))}
			</Toggle.Root>
		</LiturgicalReader>
	);
}
