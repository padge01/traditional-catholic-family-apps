import { chosen } from '@oremus/content/mass';
import { HOURS } from '@oremus/content/office';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { router, useLocalSearchParams } from 'expo-router';
import { LiturgicalReader, useReadingDay } from '../components/LiturgicalReader';
import { Chooser } from '../components/ui/chooser';
import { officeQuery, retryOffice } from '../data';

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
			<Chooser label="Hour" value={hour.id} options={HOURS.map(item => ({ value: item.id, label: item.name, note: item.when }))}
				onChange={value => router.setParams({ date, hour: value, section: undefined })} />
		</LiturgicalReader>
	);
}
