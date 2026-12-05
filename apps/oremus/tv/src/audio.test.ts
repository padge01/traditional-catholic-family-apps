import * as v from 'valibot';
import { describe, expect, it } from 'vitest';
import { RosaryAudioCatalogSchema, audioTrackUri, defaultVoiceId, formatAudioTime } from './audio';

describe('Rosary audio helpers', () => {
	it('validates a dynamic audio catalog and resolves track URIs', () => {
		const catalog = v.parse(RosaryAudioCatalogSchema, {
			default: 'gregorian',
			voices: [
				{
					id: 'gregorian',
					label: 'Gregorian Chant',
					detail: 'Latin · Monastic Choir',
					lang: 'la',
					files: {
						joyful: 'audio/rosary-gregorian.mp3',
						sorrowful: 'audio/rosary-gregorian.mp3',
						glorious: 'audio/rosary-gregorian.mp3'
					}
				}
			]
		});
		expect(defaultVoiceId(catalog)).toBe('gregorian');
		expect(audioTrackUri(catalog.voices[0], 'sorrowful')).toBe('/audio/rosary-gregorian.mp3');
	});

	it('formats playback durations cleanly', () => {
		expect(formatAudioTime(0)).toBe('0:00');
		expect(formatAudioTime(65)).toBe('1:05');
		expect(formatAudioTime(3723)).toBe('1:02:03');
		expect(formatAudioTime(-4)).toBe('0:00');
	});
});
