import {
	MediaController, MediaControlBar, MediaMuteButton, MediaPlaybackRateButton, MediaPlayButton,
	MediaTimeDisplay, MediaTimeRange, MediaVolumeRange
} from 'media-chrome/react';
import { En } from 'media-chrome/dist/lang/en.js';
import { addTranslation } from 'media-chrome/dist/utils/i18n.js';

// Voice control should recognise the same speed shown on the button, including the “x”.
addTranslation('en', { ...En, 'Playback rate {playbackRate}': 'Playback rate {playbackRate}x' });

/** The slotted audio remains the source of playback events and prayer timings. */
export function AudioPlayer({ duration, children }: { duration: number; children: React.ReactElement }) {
	return (
		<MediaController
			audio
			defaultDuration={duration}
			noVolumePref
			noMutedPref
			className="h-12 w-full min-w-0 rounded-md border [--media-background-color:var(--card)] [--media-control-background:transparent] [--media-control-hover-background:var(--accent)] [--media-font-family:var(--font-sans)] [--media-font-weight:normal] [--media-icon-color:var(--rubric)] [--media-primary-color:var(--foreground)] [--media-range-bar-color:var(--rubric)] [--media-range-track-background:var(--border)]"
		>
			{children}
			<MediaControlBar className="h-full w-full items-center gap-1 sm:gap-2">
				<MediaPlayButton className="h-full min-w-11" />
				<MediaTimeDisplay showDuration noToggle />
				<MediaTimeRange className="min-w-0 flex-1" />
				<MediaMuteButton className="h-full min-w-11" />
				<MediaVolumeRange className="hidden w-20 sm:inline-flex" />
				<MediaPlaybackRateButton className="h-full min-w-11" />
			</MediaControlBar>
		</MediaController>
	);
}
