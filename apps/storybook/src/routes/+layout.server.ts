import { recordingEnabled } from '#lib/server/recordings.js';
import { readState } from '#lib/server/store.js';

export const load = () => ({
	serverState: import.meta.env.VITE_OFFLINE === '1' ? null : readState(),
	recordingEnabled: recordingEnabled()
});
