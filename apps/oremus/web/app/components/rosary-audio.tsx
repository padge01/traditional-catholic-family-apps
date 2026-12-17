import { useEffect, useImperativeHandle, useRef, useState, type Ref } from 'react';
import { useChant } from '~/lib/chant';
import { prayerAt, startForPart, type Recording, type TimedPrayer } from '~/lib/rosary-audio';
import { cn } from '~/lib/utils';
import { AudioPlayer } from './audio-player';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from './ui/select';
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
	const items = recordings.map(({ id, label, lang }) => ({
		value: id, label: `${label} · ${lang === 'la' ? 'Latin' : 'English'}`
	}));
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
			<div className="flex items-center gap-2">
				<PixelIcon name="volume" className="hidden shrink-0 text-rubric min-[24.375rem]:block" />
				<span className="hidden sm:inline">Recording</span>
				<Select
					items={items}
					value={voice.id}
					onValueChange={(id) => {
						const next = recordings.find((recording) => recording.id === id);
						if (!next || next.id === voice.id) return;
						detach();
						setVoiceId(next.id);
						onLanguage(next.lang);
					}}
				>
					<SelectTrigger aria-label="Recording" className="min-w-0 flex-1 bg-card text-sm sm:text-base data-[size=default]:h-11">
						<SelectValue />
					</SelectTrigger>
					<SelectContent portalLabel="Rosary recordings" alignItemWithTrigger={false}>
						{items.map(({ value, label }) => (
							<SelectItem key={value} value={value} className="min-h-11 text-sm sm:text-base">{label}</SelectItem>
						))}
					</SelectContent>
				</Select>
			</div>
			<AudioPlayer key={voice.id} duration={voice.duration}>
				<audio
					ref={audio}
					aria-label="Rosary recording"
					slot="media"
					preload="none"
					src={voice.src}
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
			</AudioPlayer>
			<p role="status" className="truncate text-sm text-muted-foreground">{status || 'Play to follow the prayers and beads.'}</p>
		</div>
	);
}
