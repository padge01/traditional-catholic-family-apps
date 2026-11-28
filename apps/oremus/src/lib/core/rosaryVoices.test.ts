import { describe, expect, it } from 'vitest';
import { GUIDED_FALLBACK_LABEL, pickVoice, voicesFrom } from './rosaryVoices.js';

const files = (name: string) => ({ joyful: `audio/rosary-${name}-joyful.mp3`, sorrowful: `audio/rosary-${name}-sorrowful.mp3`, glorious: `audio/rosary-${name}-glorious.mp3` });
const pack = {
	narrator: 'Mother Angelica',
	default: 'traditional',
	voices: [
		{ id: 'angelica', label: 'Mother Angelica', detail: 'modern wording', lang: 'en', files: { joyful: 'audio/rosary-joyful.mp3' } },
		{ id: 'traditional', label: 'Traditional Rosary', detail: 'Holy Ghost', lang: 'en', files: files('traditional') },
		{ id: 'latin', label: 'Latin Rosary', lang: 'la', files: files('latin') }
	]
};

describe('voicesFrom', () => {
	it('lists the pack’s voices, the default first', () => {
		const voices = voicesFrom(pack);
		expect(voices.map((v) => v.id)).toEqual(['traditional', 'angelica', 'latin']);
		expect(voices[0]).toEqual({ id: 'traditional', label: 'Traditional Rosary', detail: 'Holy Ghost', lang: 'en', files: files('traditional') });
		expect(voices[1].files).toEqual({ joyful: 'audio/rosary-joyful.mp3' });
		expect(voices[2].lang).toBe('la');
	});

	it('reads an older pack, which only names its narrator', () => {
		const [voice, ...rest] = voicesFrom({ narrator: 'Mother Angelica' });
		expect(rest).toEqual([]);
		expect(voice).toMatchObject({ id: 'angelica', label: 'Mother Angelica', lang: 'en' });
		expect(voice.files.sorrowful).toBe('audio/rosary-sorrowful.mp3');
		expect(voicesFrom({ narrator: '  ' })[0]).toMatchObject({ id: 'guided', label: GUIDED_FALLBACK_LABEL });
		expect(voicesFrom(null)[0].id).toBe('guided');
		expect(voicesFrom(undefined)).toHaveLength(1);
	});

	it('leaves out anything malformed, and never a path outside audio/', () => {
		const voices = voicesFrom({
			voices: [
				null,
				{ id: 'Bad Id', files: files('a') },
				{ id: 'no-files' },
				{ id: 'escape', files: { joyful: 'audio/../../etc/passwd.mp3', sorrowful: '/etc/x.mp3', glorious: 'https://example.com/a.mp3' } },
				{ id: 'not-audio', files: { joyful: 'audio/rosary.json' } },
				{ id: 'ok', files: { joyful: 'audio/a.mp3', sorrowful: 'audio/../b.mp3', lourdes: 'audio/c.mp3' }, lang: 'fr', label: ' ' },
				{ id: 'ok', label: 'A second with the same id', files: files('b') }
			]
		});
		expect(voices).toEqual([{ id: 'ok', label: GUIDED_FALLBACK_LABEL, detail: undefined, lang: 'en', files: { joyful: 'audio/a.mp3' } }]);
		expect(voicesFrom({ narrator: 'Fr. Smith', voices: [{ id: 'x' }] })[0]).toMatchObject({ id: 'guided', label: 'Fr. Smith' });
		expect(voicesFrom({ voices: 'traditional' })[0].id).toBe('guided');
	});
});

describe('pickVoice', () => {
	const voices = voicesFrom(pack);
	it('keeps the family’s choice while the pack has it, and otherwise takes the default', () => {
		expect(pickVoice(voices, 'latin').id).toBe('latin');
		expect(pickVoice(voices, 'gone').id).toBe('traditional');
		expect(pickVoice(voices, null).id).toBe('traditional');
	});
});
