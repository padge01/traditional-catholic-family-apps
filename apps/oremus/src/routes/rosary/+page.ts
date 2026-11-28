import { url as appUrl } from '@family/web-shell/paths';
import { AUDIO_TRACKS } from '#lib/core/tracks.js';
import { getDay, type RosarySetId } from '#lib/core/ordo.js';
import { ROSARY_SETS } from '#lib/core/rosary.js';
import type { RosaryAudioManifest } from '#lib/core/rosaryVoices.js';
import type { PageLoad } from './$types';

export const load: PageLoad = async ({ url, fetch }) => {
	const day = getDay(url.searchParams.get('date'));
	const requested = url.searchParams.get('set') as RosarySetId | null;
	const setId: RosarySetId = requested && Object.hasOwn(ROSARY_SETS, requested) ? requested : day.rosarySet;
	// The media pack says which recordings it has. No manifest: the page looks again in the browser,
	// and failing that offers the older single recording under a generic name.
	let manifest: RosaryAudioManifest | null = null;
	try {
		const res = await fetch(appUrl('/media/audio/rosary.json'));
		if (res.ok) manifest = (await res.json()) as RosaryAudioManifest;
	} catch {}
	return {
		day,
		setId,
		sets: ROSARY_SETS,
		tracks: AUDIO_TRACKS,
		manifest
	};
};
