import * as v from 'valibot';
import { describe, expect, it } from 'vitest';
import {
	RosaryAudioCatalogSchema,
	VoiceCuesSchema,
	audioTimeForStep,
	audioTrackUri,
	defaultVoiceId,
	extraLabelForAudioTime,
	formatAudioTime,
	stepIndexForAudioTime
} from './audio';
import { buildRosaryPlan } from './rosary-steps';
import { SUNG_CUES } from '@oremus/content/sung-rosary';

describe('Rosary audio helpers', () => {
	it('round-trips each playable step of all three bundled recordings', () => {
		const { steps } = buildRosaryPlan(12, false);
		for (const cues of Object.values(SUNG_CUES)) {
			steps.forEach((step, index) => {
				if (!step.cueId) return;
				const time = audioTimeForStep(step, cues);
				expect(time).not.toBeNull();
				expect(stepIndexForAudioTime(steps, cues, time!)).toBe(index);
			});
		}
	});

	it('validates a dynamic audio catalog and resolves track URIs', () => {
		const catalog = v.parse(RosaryAudioCatalogSchema, {
			default: 'reader',
			voices: [
				{
					id: 'reader',
					label: 'Reader',
					detail: 'English · Spoken',
					lang: 'en',
					files: {
						joyful: 'audio/rosary-reader.mp3',
						sorrowful: 'audio/rosary-reader.mp3',
						glorious: 'audio/rosary-reader.mp3'
					}
				}
			]
		});
		expect(defaultVoiceId(catalog)).toBe('reader');
		expect(audioTrackUri(catalog.voices[0], 'sorrowful')).toBe('/audio/rosary-reader.mp3');
	});

	it('formats playback durations cleanly', () => {
		expect(formatAudioTime(0)).toBe('0:00');
		expect(formatAudioTime(65)).toBe('1:05');
		expect(formatAudioTime(3723)).toBe('1:02:03');
		expect(formatAudioTime(-4)).toBe('0:00');
	});

	it('maps playback timestamps to Rosary steps and steps back to seek timestamps', () => {
		const plan = buildRosaryPlan(12, false);
		const cues = v.parse(VoiceCuesSchema, {
			sorrowful: {
				duration: 1650,
				beadsOnly: true,
				steps: {
					'o:sign': [30.0],
					'o:of': [92.0, null],
					'o:hm1': [119.0],
					'o:hm2': [137.5],
					'o:hm3': [156.0],
					'o:gb': [174.0],
					'm1:of': [180.5],
					'm1:hm1': [234.5],
					'm1:hm2': [255.0],
					'm1:gb': [423.0],
					'm2:of': [448.0]
				},
				extras: [[205.0, 'Meditation']]
			}
		});
		const setCues = cues.sorrowful!;

		// Intro before first cue stays on step 0
		expect(stepIndexForAudioTime(plan.steps, setCues, 5)).toBe(0);
		// Exact start of First Decade Our Father
		expect(stepIndexForAudioTime(plan.steps, setCues, 181)).toBe(plan.partStartIndex['mystery-1']);
		// Spoken meditation extra between m1:of (180.5) and m1:hm1 (234.5)
		expect(extraLabelForAudioTime(plan.steps, setCues, 210)).toBe('Meditation');
		expect(extraLabelForAudioTime(plan.steps, setCues, 240)).toBeNull();
		// Hail Mary 2 of Decade 1
		expect(stepIndexForAudioTime(plan.steps, setCues, 260)).toBe(plan.partStartIndex['mystery-1'] + 2);
		// Seeking to Second decade jumps straight to 448s
		const secondDecadeStep = plan.steps[plan.partStartIndex['mystery-2']];
		expect(audioTimeForStep(secondDecadeStep, setCues)).toBe(448.0);
		// After-the-Rosary steps (after Hail Holy Queen) return null so playback pauses cleanly
		const stMichaelStep = plan.steps[plan.partStartIndex['st-michael']];
		expect(audioTimeForStep(stMichaelStep, setCues)).toBeNull();
	});

	it('ignores cues past the end of the recording or earlier than the prayer before, as the website does', () => {
		const plan = buildRosaryPlan(12, false);
		const at = (id: string) => plan.steps.find((step) => step.cueId === id)!;
		const setCues = { duration: 500, steps: { 'o:creed': [12], 'o:of': [10], 'o:hm1': [40], 'm1:of': [600] } };
		expect(audioTimeForStep(at('o:sign'), setCues)).toBe(12);
		expect(audioTimeForStep(at('o:of'), setCues)).toBeNull();
		expect(audioTimeForStep(at('o:hm1'), setCues)).toBe(40);
		expect(audioTimeForStep(at('m1:of'), setCues)).toBeNull();
		expect(stepIndexForAudioTime(plan.steps, setCues, 550)).toBe(plan.steps.indexOf(at('o:hm1')));
	});
});
