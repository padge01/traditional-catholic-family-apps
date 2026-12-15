/**
 * How every public recording is encoded: HE-AAC in an MP4 file (.m4a), through Apple's AudioToolbox encoder (FFmpeg's
 * `aac_at`, so these scripts run on macOS). The index goes first so a player can start and seek before the whole
 * file arrives. Prayer and chant sung by one voice part are mono at 40 kb/s, the most AudioToolbox gives mono HE-AAC;
 * recordings made in real stereo keep both channels.
 */
export const VOICE = { channels: 1, kbps: 40 };
export const STEREO = { channels: 2, kbps: 64 };
/** The long Gregorian Rosary: stereo, a little leaner, since it lasts an hour and a half. */
export const LONG_STEREO = { channels: 2, kbps: 48 };

export function aacArgs({ channels, kbps }) {
	return ['-ac', String(channels), '-c:a', 'aac_at', '-profile:a', '4', '-b:a', `${kbps}k`, '-movflags', '+faststart'];
}
