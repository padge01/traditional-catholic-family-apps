import { useEventListener } from 'expo';
import type { AudioPlayer } from 'expo-audio';
import { useCallback, useState } from 'react';

export function usePlaybackError(player: AudioPlayer) {
	const [failed, setFailed] = useState(false);
	useEventListener(player, 'playbackStatusUpdate', status => {
		if (status.error) setFailed(true);
		else if (status.playing && status.isLoaded) setFailed(false);
	});
	const clearError = useCallback(() => setFailed(false), []);
	return { failed, clearError };
}
