import type { AudioTrack } from '#lib/core/tracks.js';
import { url } from '@family/web-shell/paths';

export const music = $state({
	trackId: '' as string,
	playing: false,
	volume: 0.34
});

let el: HTMLAudioElement | undefined;

export function bindAudio(node: HTMLAudioElement | undefined) {
	el = node;
	if (el) el.volume = music.volume;
}

export async function selectTrack(id: string, tracks: AudioTrack[]) {
	if (!id || id === music.trackId) {
		if (!id) {
			stopMusic();
			return;
		}
		if (music.playing) {
			el?.pause();
			music.playing = false;
		} else {
			try {
				await el?.play();
				music.playing = true;
			} catch {}
		}
		return;
	}
	const found = tracks.find((t) => t.id === id);
	if (!found) return;
	music.trackId = id;
	try {
		localStorage.setItem('oremus:track', id);
	} catch {}
	if (el) {
		el.src = url(`/media/${found.file}`);
		el.volume = music.volume;
		el.load();
		try {
			await el.play();
			music.playing = true;
		} catch {
			music.playing = false;
		}
	}
}

export function pauseMusic() {
	el?.pause();
	music.playing = false;
}

export function stopMusic() {
	el?.pause();
	music.playing = false;
	music.trackId = '';
	try {
		localStorage.removeItem('oremus:track');
	} catch {}
}

export function setVolume(v: number) {
	music.volume = Math.max(0.05, Math.min(1, v));
	if (el) el.volume = music.volume;
}
