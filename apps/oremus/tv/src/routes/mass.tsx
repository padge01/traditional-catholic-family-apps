import { feastName } from '@oremus/content/liturgy';
import { chosen, mainMassIndex, massName } from '@oremus/content/mass';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { router, useLocalSearchParams } from 'expo-router';
import { LiturgicalReader, useReadingDay } from '../components/LiturgicalReader';
import { ReadingChoices } from '../components/ReadingControls';
import { massQuery, type MassView } from '../data';
import { massForm, samePart } from '../reading';

const views = [{ value: 'propers', label: 'Propers' }, { value: 'full', label: 'Full Mass' }];

const partParam = (index: number) => index ? String(index + 1) : undefined;

export default function Mass() {
	const reader = useReadingDay();
	const { date } = reader;
	const day = reader.data?.day;
	const client = useQueryClient();
	const params = useLocalSearchParams<{ view?: string; mass?: string; part?: string }>();
	const view: MassView = params.view === 'full' ? 'full' : 'propers';
	const { data: mass, isPending, refetch } = useQuery(massQuery(date, view, day?.mass));
	const selected = mass && massForm(mass, params.mass ?? null);
	const parts = selected?.parts ?? [];
	const active = chosen(params.part ?? null, parts.length, 0);
	function chooseForm(value: string) {
		if (!mass) return;
		const target = massForm(mass, value);
		router.setParams({
			date, mass: target.index === mainMassIndex(mass) ? undefined : value,
			part: partParam(samePart(parts, active, target.parts))
		});
	}
	async function chooseView(value: string) {
		const next: MassView = value === 'full' ? 'full' : 'propers';
		if (next === view) return;
		const target = await client.fetchQuery(massQuery(date, next, day?.mass)).catch(() => null);
		const part = target ? samePart(parts, active, massForm(target, params.mass ?? null).parts) : 0;
		router.setParams({ date, view: next === 'full' ? next : undefined, part: partParam(part) });
	}

	return (
		<LiturgicalReader book="Mass" reader={reader} parts={parts} active={active}
			title={day ? feastName(day) : ''} subtitle={mass?.masses.length === 1 ? mass.title : undefined}
			pending={!!day?.mass && isPending} retry={day?.mass ? () => void refetch() : undefined}
			unavailable={!day?.mass ? 'Not in Oremus yet' : view === 'full' ? 'Full Mass unavailable' : 'Mass propers unavailable'}>
			{day?.mass && <ReadingChoices compact label="Mass text" value={view} options={views} onChange={chooseView} />}
			{mass && selected && mass.masses.length > 1 && (
				<ReadingChoices compact label="Which Mass" value={String(selected.index + 1)} onChange={chooseForm}
					options={mass.masses.map(({ name }, i) => ({ value: String(i + 1), label: massName(name) }))} />
			)}
		</LiturgicalReader>
	);
}
