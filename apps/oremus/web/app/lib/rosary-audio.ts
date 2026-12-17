import { ROSARY_SETS, buildScript, type RosarySetId, type ScriptStep } from '@oremus/content/rosary';
import { isPublicRosaryVoice, PUBLIC_ROSARIES } from '@oremus/content/sung-rosary';
import * as v from 'valibot';

const Sets = v.picklist(['joyful', 'sorrowful', 'glorious']);
const Availability = v.object({ rosary: v.optional(v.record(v.string(), v.array(Sets))) });
const Catalog = v.object({ default: v.optional(v.string()), voices: v.array(v.unknown()) });
const Voice = v.object({
	id: v.pipe(v.string(), v.regex(/^[\w-]+$/)),
	label: v.pipe(v.string(), v.nonEmpty()),
	lang: v.picklist(['en', 'la']),
	files: v.record(v.string(), v.string())
});
const SetCues = v.object({
	duration: v.number(),
	steps: v.record(v.string(), v.array(v.nullable(v.number()))),
	extras: v.optional(v.array(v.tuple([v.number(), v.string()])))
});

export type TimedPrayer = { id: string; part: string; kind: string; start: number; said: number; label: string };
export type Recording = Pick<v.InferOutput<typeof Voice>, 'id' | 'label' | 'lang'> & {
	src: string;
	duration: number;
	prayers: TimedPrayer[];
	extras: [number, string][];
};

export function timedPrayers(script: ScriptStep[], cues: v.InferOutput<typeof SetCues>) {
	const prayers: TimedPrayer[] = [];
	for (const step of script) {
		const start = cues.steps[step.id]?.find((time) => time !== null && Number.isFinite(time) && time >= 0);
		if (start == null || start >= cues.duration || start < (prayers.at(-1)?.start ?? 0)) continue;
		const part = step.stage === 'mystery' ? `mystery-${step.mystery + 1}` : step.stage === 'closing' ? 'salve' : 'opening';
		const total = part === 'opening' ? 3 : 10;
		const key = step.id.split(':')[1];
		const kind = key.replace(/\d+$/, '');
		const said = kind === 'hm' ? Number(key.slice(2)) : kind === 'gb' ? total : 0;
		const label = step.big ? step.name : `Hail Mary ${said} of ${total}`;
		prayers.push({ id: step.id, part, kind, start, said, label });
	}
	return prayers;
}

export function prayerAt(prayers: TimedPrayer[], seconds: number) {
	if (!Number.isFinite(seconds) || seconds < 0) return;
	return prayers.findLast((prayer) => prayer.start <= seconds + 0.25);
}

export function startForPart(prayers: TimedPrayer[], part: string, said: number) {
	if (part === 'opening' && !said) return 0;
	return prayers.find((prayer) => prayer.part === part && prayer.said >= said)?.start;
}

async function recordings() {
	const signal = AbortSignal.timeout(4000);
	async function read(path: string): Promise<unknown> {
		const response = await fetch(`${import.meta.env.BASE_URL}${path}`, { signal });
		return response.ok ? response.json() : null;
	}
	const { rosary } = v.parse(Availability, await read('chant.json'));
	if (!rosary) return [];
	const catalog = v.parse(Catalog, await read('audio/rosary.json'));
	const voices = await Promise.all(catalog.voices.map(async (raw) => {
		const result = v.safeParse(Voice, raw);
		if (!result.success) return [];
		const { id, label, lang, files } = result.output;
		if (!Object.hasOwn(rosary, id) || isPublicRosaryVoice(id)) return [];
		const cues = v.safeParse(v.record(v.string(), v.unknown()), await read(`audio/cues/${id}.json`).catch(() => null));
		if (!cues.success) return [];
		return rosary[id].flatMap((set) => {
			const file = files[set];
			const timing = v.safeParse(SetCues, cues.output[set]);
			if (!timing.success || !/^audio\/[\w .-]+\.(mp3|m4a)$/i.test(file)) return [];
			const prayers = timedPrayers(buildScript(ROSARY_SETS[set]), timing.output);
			if (!prayers.length) return [];
			return [{ set, id, label, lang, duration: timing.output.duration, src: `${import.meta.env.BASE_URL}${file}`, prayers, extras: timing.output.extras ?? [] }];
		});
	}));
	return voices.flat().sort((first, second) => Number(second.id === catalog.default) - Number(first.id === catalog.default));
}

let cached: ReturnType<typeof recordings> | undefined;

export async function rosaryRecordings(set: RosarySetId): Promise<Recording[]> {
	cached ??= recordings().catch(() => []);
	const local = (await cached).filter((recording) => recording.set === set);
	return [...local, ...PUBLIC_ROSARIES.map((voice) => ({
		id: voice.id,
		// The chooser adds the language, so the label keeps the rest of the detail: "Verbum Gloriae · Gregorian".
		label: [voice.label, ...voice.detail.split(' · ').filter((part) => part !== 'Latin')].join(' · '),
		lang: voice.lang,
		duration: voice.cues[set].duration,
		src: `${import.meta.env.BASE_URL}${voice.files[set]}`,
		prayers: timedPrayers(buildScript(ROSARY_SETS[set]), v.parse(SetCues, voice.cues[set])),
		extras: []
	}))];
}
