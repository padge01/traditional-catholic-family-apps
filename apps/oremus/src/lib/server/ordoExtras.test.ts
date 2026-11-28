import { describe, expect, it } from 'vitest';
import { extractCollect, kidSafe, pickIllumination, plainText, shortCaption } from './ordoExtras.js';

describe('Ordo extras: only plain, gentle things reach the page', () => {
	it('takes the Collect alone, without its commemorations, as plain text', () => {
		const html =
			"<h4 style=\"text-align: center\">Collect</h4><p class='oratio' data-text=\"6751\" data-lang=\"en\">Most merciful God, Who&nbsp;called <i>Sylvester</i> &amp; enriched him. Through our Lord.</p>" +
			"<p class='commemoratio'><span class='lit-rubrica'>Commemoration of St. Peter</span></p><p class='oratio'>Mercifully consider our weakness.</p>";
		expect(extractCollect(html)).toBe('Most merciful God, Who called Sylvester & enriched him. Through our Lord.');
		expect(extractCollect(undefined)).toBeUndefined();
		expect(extractCollect('<p>No collect here</p>')).toBeUndefined();
	});

	it('never lets markup through', () => {
		const text = plainText('<p onclick="x()">Hi <script>alert(1)</script><img src=x onerror=alert(1)> there &lt;b&gt;</p>');
		expect(text).toBe('Hi there b');
		expect(text).not.toMatch(/[<>]/);
	});

	it('passes over frightening scenes and pictures from elsewhere', () => {
		const url = 'https://ordo.fsspx.org/images/abc/{width}.{format}';
		const picked = pickIllumination([
			{ title: 'The Last Judgment', caption: 'Christ in majesty', url },
			{ title: 'The Martyrdom of St. Agatha', caption: '', url },
			{ title: 'The Adoration of the Magi', caption: 'Kings kneel.', url: 'https://example.com/x/{width}.{format}' },
			{ title: 'The Holy Trinity Enthroned', caption: 'The three Persons sit side by side.', url, width: 736, height: 1100 }
		]);
		expect(picked?.image.title).toBe('The Holy Trinity Enthroned');
		expect(picked?.urls).toEqual(['https://ordo.fsspx.org/images/abc/800.webp', 'https://ordo.fsspx.org/images/abc/640.webp']);
		expect(kidSafe({ title: 'David and Bathsheba' })).toBe(false);
		expect(pickIllumination('nope')).toBeNull();
	});

	it('keeps captions to one short sentence', () => {
		expect(shortCaption('Within a golden mandorla, the Father sits. Miniature by Jean Fouquet, about 1452.')).toBe('Within a golden mandorla, the Father sits.');
		expect(shortCaption('word '.repeat(80)).length).toBeLessThanOrEqual(201);
	});
});
