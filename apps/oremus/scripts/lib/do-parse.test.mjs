import { describe, expect, it } from 'vitest';
import { parseCell, parseLine, parseOffice } from './do-parse.mjs';

// As the Divinum Officium engine prints them.
const RED = (text) => `<FONT COLOR="red"><I>${text}</I></FONT>`;

describe('Reading the Divinum Officium page into plain lines', () => {
	it('knows each kind of line', () => {
		expect(parseLine(`<FONT SIZE='+1' COLOR="red"><B><I>Psalmi</I></B></FONT> <FONT SIZE='-1' >{Psalmi &amp; antiphonæ  ex Psalterio secundum diem}</FONT>`).line).toEqual([
			'h',
			'Psalmi',
			'Psalmi & antiphonæ ex Psalterio secundum diem'
		]);
		expect(parseLine(`<FONT SIZE='+1' COLOR="red"><B><I>Incipit</I></B></FONT> `).line).toEqual(['h', 'Incipit']);
		expect(parseLine(`${RED('℣.')} Deus <span style='color:red; font-size:1.25em'>✠</span> in adiutórium meum inténde.`).line).toEqual([
			'm',
			'℣.',
			'Deus ✠ in adiutórium meum inténde.'
		]);
		expect(parseLine(`${RED('Ant.')} Dómine, * refúgium factus es nobis. <FONT SIZE='1' COLOR="red">‡</FONT>`).line).toEqual(['m', 'Ant.', 'Dómine, * refúgium factus es nobis. ‡']);
		expect(parseLine(`<FONT SIZE='+2' COLOR="red"><B><I>G</I></B></FONT>lória Patri, et Fílio, * et Spirítui Sancto.`).line).toEqual(['i', 'Glória Patri, et Fílio, * et Spirítui Sancto.']);
		expect(parseLine(`${RED('Psalmus 97')}<FONT SIZE='-1' > [1]</FONT>`).line).toEqual(['r', 'Psalmus 97']);
		expect(parseLine(`Sicut erat in princípio, et nunc, et semper.`).line).toBe('Sicut erat in princípio, et nunc, et semper.');
		expect(parseLine(` `).line).toBe(0);
	});

	it('marks psalm verses, and drops the numbers of verses and lessons', () => {
		const verse = parseLine(`<FONT SIZE='1' COLOR="red">97:1</FONT> Cantáte Dómino cánticum novum: * quia mirabília fecit.`);
		expect(verse).toEqual({ line: ['v', 'Cantáte Dómino cánticum novum: * quia mirabília fecit.'], verse: true });
		expect(parseLine(`<FONT SIZE='1' COLOR="red">2</FONT> Hæc ait Dóminus exercítuum.`)).toEqual({ line: 'Hæc ait Dóminus exercítuum.' });
	});

	it('keeps a rubric’s words in ink, and a direction inside a line in red', () => {
		expect(parseLine(`<FONT SIZE='1' COLOR="red"><span class='nigra'>Pater Noster</span> dicitur secreto</FONT>`).line).toEqual(['r', '{{Pater Noster}} dicitur secreto']);
		expect(parseLine(`Sanctus <FONT COLOR="red"><I>(Fit reverentia)</I></FONT> Dóminus`).line).toBe('Sanctus {{(Fit reverentia)}} Dóminus');
		expect(parseLine(`${RED(`Reliqua omittuntur, nisi <A HREF="#" onclick="hset('Laudes');">Laudes</A> separandæ sint.`)}`).line).toEqual([
			'r',
			'Reliqua omittuntur, nisi Laudes separandæ sint.'
		]);
	});

	it('leaves out what is not said today', () => {
		expect(parseLine(`<FONT SIZE='-1' >Preces Feriales{omittitur}</FONT>`)).toEqual({ line: 0, omitted: true });
		expect(parseCell(`<FONT SIZE='-1' >Preces Feriales{omittitur}</FONT><br/>\n`).segments).toEqual([]);
	});

	it('sets each psalm apart, so it is stored once', () => {
		const cell = parseCell(
			`<DIV ALIGN='right'><FONT SIZE='1' COLOR='green'><A HREF='#Laudestop'>Top</A>&nbsp;&nbsp;<A HREF='#Laudes3'>Next</A></FONT></DIV>\n` +
				`${RED('Ant.')} Iubiláte * in conspéctu regis Dómini.<br/>\n` +
				`${RED('Psalmus 97')}<FONT SIZE='-1' > [1]</FONT><br/>\n` +
				`<FONT SIZE='1' COLOR="red">97:1</FONT> Cantáte Dómino cánticum novum: * quia mirabília fecit.<br/>\n` +
				`<FONT SIZE='1' COLOR="red">97:1</FONT> Salvávit sibi déxtera eius: * et brácchium sanctum eius.<br/>\n` +
				`${RED('℣.')} Glória Patri, et Fílio, * et Spirítui Sancto.<br/>\n` +
				`${RED('Ant.')} Iubiláte in conspéctu regis Dómini.<br/>\n`
		);
		expect(cell.segments.map((s) => [s.psalm, s.lines.length])).toEqual([
			[false, 1],
			[true, 3],
			[false, 2]
		]);
		expect(cell.segments[1].lines[0]).toEqual(['r', 'Psalmus 97']);
		expect(JSON.stringify(cell.segments)).not.toMatch(/Top|Next|[<>]/);
	});

	it('reads a day: its office, its hours, and first Vespers of the day after', () => {
		const table = (id, la, en) =>
			`<H2 ID='${id}top'>Ad ${id}</H2>\n<TABLE BORDER='1'><TR><TD VALIGN='TOP' WIDTH='50%' ID='${id}1'>${la}<br/>\n</TD>\n<TD VALIGN='TOP' WIDTH='50%'>${en}<br/>\n</TD>\n</TR>\n</TABLE>`;
		const html =
			`Content-type: text/html; charset=utf-8\n\n<P ALIGN=CENTER><FONT COLOR="blue">Sanctæ Mariæ Sabbato</FONT>&emsp;<SPAN STYLE="font-size:82%;"><SPAN STYLE="color:maroon;">IV. classis</SPAN></SPAN><br/>\n` +
			`<I><SPAN STYLE="font-size:82%;"><SPAN STYLE="color:maroon;">Scriptura:</SPAN><FONT COLOR="green"> Sabbato infra Hebdomadam XXIV</FONT></SPAN></I></P>\n` +
			table('Nona', `${RED('℣.')} Benedicámus Dómino.`, `${RED('℣.')} Let us bless the Lord.`) +
			`<A ID='Nona66'></A><P ALIGN=CENTER><BR/><BR/><FONT COLOR="purple">Dominica I Adventus</FONT>&emsp;<SPAN STYLE="font-size:82%;"><SPAN STYLE="color:maroon;">I. classis</SPAN></SPAN></P>\n` +
			table('Vespera', `<script>alert(1)</script>Deus, in adiutórium`, `O God, come to my assistance`);
		const office = parseOffice(html);
		expect(office.title).toBe('Sanctæ Mariæ Sabbato');
		expect(office.rank).toBe('IV. classis');
		expect(office.notes).toEqual(['Scriptura: Sabbato infra Hebdomadam XXIV']);
		expect(office.evening).toEqual({ title: 'Dominica I Adventus', rank: 'I. classis', notes: [] });
		expect(Object.keys(office.hours)).toEqual(['none', 'vespers']);
		expect(office.hours.none[0][0][0].lines).toEqual([['m', '℣.', 'Benedicámus Dómino.']]);
		expect(office.hours.none[0][1][0].lines).toEqual([['m', '℣.', 'Let us bless the Lord.']]);
		expect(JSON.stringify(office.hours.vespers)).not.toMatch(/script|alert/);
	});
});
