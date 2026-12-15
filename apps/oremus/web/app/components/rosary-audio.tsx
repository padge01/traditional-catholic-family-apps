import { useEffect, useImperativeHandle, useRef, useState, type Ref } from 'react';
import { useChant } from '~/lib/chant';
import { prayerAt, startForPart, type Recording, type TimedPrayer } from '~/lib/rosary-audio';
import { cn } from '~/lib/utils';
import { PixelIcon } from './pixel-icon';

export type RosaryPlayer = { jump: (part: string) => void; detach: () => void };

const INTRO: TimedPrayer = { id: 'intro', part: 'opening', kind: 'intro', start: 0, said: 0, label: 'Introduction' };

type Props = {
	ref: Ref<RosaryPlayer>;
	recordings: Recording[];
	part: string;
	said: number;
	onPrayer: (prayer?: TimedPrayer) => void;
	onLanguage: (language: Recording['lang']) => void;
};

export function RosaryAudio({ ref, recordings, part, said, onPrayer, onLanguage }: Props) {
	const [voiceId, setVoiceId] = useState(recordings[0].id);
	const voice = recordings.find((recording) => recording.id === voiceId) ?? recordings[0];
	const audio = useRef<HTMLAudioElement>(null);
	const positioned = useRef(false);
	const lastPrayer = useRef<TimedPrayer | undefined>(undefined);
	const [status, setStatus] = useState('');
	const chant = useChant();

	useEffect(() => {
		const player = audio.current;
		function pauseForOtherSound(event: Event) {
			if (event.target !== player) player?.pause();
		}
		document.addEventListener('play', pauseForOtherSound, true);
		return () => {
			document.removeEventListener('play', pauseForOtherSound, true);
			player?.pause();
		};
	}, [voice.id]);

	function detach() {
		audio.current?.pause();
		positioned.current = false;
		lastPrayer.current = undefined;
		onPrayer();
		setStatus('');
	}

	useImperativeHandle(ref, () => ({
		detach,
		jump(target) {
			const player = audio.current;
			const start = startForPart(voice.prayers, target, 0);
			if (!player || player.paused || start === undefined) return detach();
			lastPrayer.current = undefined;
			player.currentTime = start;
		}
	}));

	function sync(player: HTMLAudioElement) {
		if (!positioned.current || player.seeking) return;
		const time = player.currentTime;
		const prayer = prayerAt(voice.prayers, time) ?? INTRO;
		const extra = voice.extras.findLast(([start, label]) => label && start <= time && start > prayer.start);
		setStatus(extra?.[1] || prayer.label);
		if (prayer.id === lastPrayer.current?.id) return;
		lastPrayer.current = prayer;
		onPrayer(prayer);
	}

	return (
		<div role="group" aria-label="Recorded Rosary" className={cn('-my-3 flex min-w-0 flex-col gap-2 bg-paper py-3 text-base', status && 'sticky top-(--header-h) z-10')}>
			<label className="flex items-center gap-2">
				<PixelIcon name="volume" className="shrink-0 text-rubric" />
				Recording
				<select
					className="h-10 min-w-0 flex-1 rounded-md border bg-card px-2 text-foreground"
					value={voice.id}
					onChange={(event) => {
						const next = recordings.find((recording) => recording.id === event.target.value)!;
						detach();
						setVoiceId(next.id);
						onLanguage(next.lang);
					}}
				>
					{recordings.map((recording) => (
						<option key={recording.id} value={recording.id}>
							{recording.label} · {recording.lang === 'la' ? 'Latin' : 'English'}
						</option>
					))}
				</select>
			</label>
			<audio
				key={voice.id}
				ref={audio}
				aria-label="Rosary recording"
				controls
				preload="none"
				src={voice.src}
				className="h-12 w-full min-w-0"
				onPlay={({ currentTarget: player }) => {
					if (chant.playing) chant.togglePlayPause();
					if (!positioned.current) {
						positioned.current = true;
						onLanguage(voice.lang);
						player.currentTime = startForPart(voice.prayers, part, said) ?? 0;
					}
					sync(player);
				}}
				onTimeUpdate={({ currentTarget: player }) => { if (!player.paused) sync(player); }}
				onSeeked={({ currentTarget }) => sync(currentTarget)}
				onEnded={detach}
				onError={() => {
					detach();
					setStatus('Recording unavailable');
				}}
			/>
			<p role="status" className="truncate text-sm text-muted-foreground">{status || 'Play to follow the prayers and beads.'}</p>
		</div>
	);
}
