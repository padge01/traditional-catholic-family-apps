import type { PrayerSound } from '@oremus/content/prayers';
import { useEffect, useRef, useState } from 'react';
import { PixelIcon } from '~/components/pixel-icon';
import { Button } from '~/components/ui/button';
import { useChant } from '~/lib/chant';

/**
 * A recording that goes with a prayer, such as the Angelus bells: one button that rings it and, while it plays, stops it.
 * Playing is shown by the words and the icon changing as well as the fill, never by colour alone. Any chant playing is
 * paused first, so the bells are heard on their own.
 */
export function PrayerSoundButton({ sound }: { sound: PrayerSound }) {
	const audioRef = useRef<HTMLAudioElement>(null);
	const [playing, setPlaying] = useState(false);
	const chant = useChant();

	// Any other sound starting on the page (the chant, most often) stops the bells, so two never play at once; leaving
	// the prayer stops them too. A media element's play event does not bubble, so it is caught on its way down.
	useEffect(() => {
		const bells = audioRef.current;
		const onOtherPlay = (e: Event) => {
			if (e.target !== bells) bells?.pause();
		};
		document.addEventListener('play', onOtherPlay, true);
		return () => {
			document.removeEventListener('play', onOtherPlay, true);
			bells?.pause();
		};
	}, []);

	const toggle = () => {
		const audio = audioRef.current;
		if (!audio) return;
		if (playing) {
			audio.pause();
			audio.currentTime = 0;
			return;
		}
		if (chant.playing) chant.togglePlayPause();
		audio.currentTime = 0;
		void audio.play().catch(() => setPlaying(false));
	};

	return (
		<>
			<Button
				type="button"
				variant={playing ? 'default' : 'outline'}
				onClick={toggle}
				className="h-11 w-fit gap-2.5 px-4 text-base"
			>
				<PixelIcon name={playing ? 'mute' : 'volume'} scale={2} className="shrink-0" />
				{playing ? 'Stop the bells' : sound.label}
			</Button>
			<audio
				ref={audioRef}
				src={`${import.meta.env.BASE_URL}media/${sound.file}`}
				preload="none"
				onPlay={() => setPlaying(true)}
				onPause={() => setPlaying(false)}
				onEnded={() => setPlaying(false)}
				onError={() => setPlaying(false)}
			/>
		</>
	);
}
