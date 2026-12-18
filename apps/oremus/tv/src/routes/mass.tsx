import { loadFullMass } from '@oremus/content/full-mass';
import { feastName } from '@oremus/content/liturgy';
import { chosen, mainMassIndex, massName } from '@oremus/content/mass';
import { useQuery } from '@tanstack/react-query';
import { router, useLocalSearchParams } from 'expo-router';
import { LiturgicalReader, useReadingDay } from '../components/LiturgicalReader';
import { ReadingChoices } from '../components/ReadingControls';
import { loadMass } from '../content';
import { readBundledJson } from '../lib/bundled-assets';
import { massForm } from '../reading';

const views = [{ value: 'propers', label: 'Propers' }, { value: 'full', label: 'Full Mass' }];

export default function Mass() {
	const reader = useReadingDay();
	const { date } = reader;
	const day = reader.data?.day;
	const params = useLocalSearchParams<{ view?: string; mass?: string; part?: string }>();
	const view = params.view === 'full' ? 'full' : 'propers';
	const { data: mass, isPending, refetch } = useQuery({
		queryKey: ['mass', date, view], enabled: !!day?.mass, staleTime: Infinity, retry: 1,
		queryFn: async () => (await (view === 'full' ? loadFullMass(date, readBundledJson) : loadMass(day?.mass))) ?? null
	});
	const selected = mass && massForm(mass, params.mass ?? null);
	const parts = selected?.parts ?? [];
	const active = chosen(params.part ?? null, parts.length, 0);
	function chooseForm(value: string) {
		if (!mass) return;
		const target = massForm(mass, value);
		const same = target.parts.findIndex(part => part.title === parts[active]?.title);
		router.setParams({
			date, mass: target.index === mainMassIndex(mass) ? undefined : value,
			part: same > 0 ? String(same + 1) : undefined
		});
	}

	return (
		<LiturgicalReader book="Mass" reader={reader} parts={parts} active={active}
			title={day ? feastName(day) : ''} subtitle={mass?.masses.length === 1 ? mass.title : undefined}
			pending={!!day?.mass && isPending} retry={day?.mass ? () => void refetch() : undefined}
			unavailable={!day?.mass ? 'Not in Oremus yet' : view === 'full' ? 'Full Mass unavailable' : 'Mass propers unavailable'}>
			{day?.mass && <ReadingChoices compact label="Mass text" value={view} options={views}
				onChange={value => router.setParams({ date, view: value === 'full' ? value : undefined, part: undefined })} />}
			{mass && selected && mass.masses.length > 1 && (
				<ReadingChoices compact label="Which Mass" value={String(selected.index + 1)} onChange={chooseForm}
					options={mass.masses.map(({ name }, i) => ({ value: String(i + 1), label: massName(name) }))} />
			)}
		</LiturgicalReader>
	);
}
