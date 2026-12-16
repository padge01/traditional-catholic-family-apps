import { useState } from 'react';
import { useLocation, useOutletContext } from 'react-router';
import { Button } from '~/components/ui/button';
import { long } from '~/lib/dates';
import type { OfflineState } from '~/lib/offline';
import { SECTIONS } from '~/lib/sections';

export function meta() {
	return [{ title: 'About · Oremus' }];
}

const readiness = {
	preparing: 'Saving prayers and readings…',
	ready: 'Ready for offline prayer',
	unavailable: 'Offline copy not confirmed'
};

function Corrections({ date }: { date: string }) {
	const { state } = useLocation();
	const section = state?.from === '/jesse-tree' ? 'Jesse Tree' : SECTIONS.find((item) => item.to === state?.from)?.label;
	const [message, setMessage] = useState('');
	const details = ['Oremus', section, long(date), `Build ${import.meta.env.OREMUS_BUILD}`].filter(Boolean).join(' · ');
	async function copy() {
		try {
			await navigator.clipboard.writeText(details);
			setMessage('Details copied.');
		} catch {
			setMessage('Select and copy the details above.');
		}
	}
	return (
		<section>
			<h3>Suggest a correction</h3>
			<p>Send these details to the person who shared Oremus with you. Include the words you saw and, if you can, a reference to your book.</p>
			<p className="my-3 text-muted-foreground select-all">{details}</p>
			<Button variant="outline" className="h-11 text-base" onClick={copy}>Copy details</Button>
			<span className="ml-3" role="status">{message}</span>
		</section>
	);
}

export default function About() {
	const { date, offline } = useOutletContext<{ date: string; offline: OfflineState }>();
	return (
		<main id="main" className="mx-auto flex max-w-[40rem] flex-col gap-7 px-4 pt-6 pb-16 text-[1.125rem] leading-relaxed sm:px-6 wide:pt-8 [&_a]:underline [&_a]:underline-offset-4 [&_h3]:mb-2 [&_h3]:font-heading [&_h3]:text-[1.625rem] [&_h3]:leading-tight [&_h3]:text-rubric">
			<h2 className="text-center font-heading text-[2.25rem] leading-none">About Oremus</h2>
			<section>
				<h3>The calendar and the Mass</h3>
				<p>Oremus follows the US calendar of the <a href="https://ordo.fsspx.org/">SSPX Ordo</a> for the 1962 Missal, from 2026 to 2040. Holy days of obligation are marked for the US. Fasting and abstinence follow the SSPX column of the Ordo. Ask your parish about local observance.</p>
				<p className="mt-3">Choose the full Mass or just the propers, the texts that change with the day. The texts come from <a href="https://github.com/DivinumOfficium/divinum-officium">Divinum Officium</a>. On the few days it gives another feast’s Mass, we put the Ordo’s feast together from Divinum Officium’s and the Ordo’s own texts, and mark any part the Ordo gives only in Latin.</p>
				<p className="mt-3">The Divine Office follows the Roman Breviary under the 1960 rubrics. Its calendar can differ from the US Ordo. Check the title above the hour, especially at first Vespers.</p>
			</section>
			<section>
				<h3>On your phone</h3>
				<p>In Safari on iPhone, use Share, then Add to Home Screen. In Chrome on Android, open the menu and choose Add to Home screen or Install app.</p>
				<p role="status" className="mt-3 text-rubric">{readiness[offline]}</p>
				<p>Open Oremus online before you go. A ready copy includes the calendar, Rosary, prayers, and the Office and available Masses for today and tomorrow. Pictures and recordings may need a connection. Close all Oremus tabs and reopen to pick up an update.</p>
			</section>
			<Corrections key={date} date={date} />
			<section>
				<h3>Privacy</h3>
				<p>Oremus has no accounts or analytics. Preferences, prayer progress and offline copies stay in your browser. Your web host may log page and file requests. Copying correction details sends nothing.</p>
			</section>
			<section className="space-y-3">
				<h3>Sources and credits</h3>
				<p>The sung Latin Rosary combines individual prayers and mystery announcements from <a href="https://www.verbumgloriae.es/cantos/santo-rosario/">Verbum Gloriae</a>. These arrangements retain the publisher’s <a href="https://www.verbumgloriae.es/licencia-copyleft/">copyleft licence</a>. The recording includes an invocation to Mary after the Fatima prayer and ends after the closing prayers.</p>
				<p>The nine sets of chant (Our Lady, the Blessed Sacrament, the seasons and the rest) join separate recordings from <a href="https://www.verbumgloriae.es/cantos/repertorio/">Verbum Gloriae’s repertoire</a>, with a short pause between them, under the same <a href="https://www.verbumgloriae.es/licencia-copyleft/">copyleft licence</a>.</p>
				<p>The six shorter Gregorian chants are from <a href="https://commons.wikimedia.org/wiki/Vesperae_de_Confessore_non_Pontifice">Vespers in honour of St Vincent Pallotti</a>, sung by Schola Gregoriana of the Pallottine Seminary in Ołtarzew, Poland, directed by Fr Dariusz Smolarek. Converted from Ogg to AAC under <a href="https://creativecommons.org/licenses/by-sa/3.0/">CC BY-SA 3.0</a>.</p>
				<p>The Gregorian Rosary sung by a monastic choir, Palestrina’s Salve Regina for twelve voices and Victoria’s Alma Redemptoris Mater came to us without tags or credits. Their performers and source are unknown.</p>
				<p>The Mass and Divine Office come from <a href={`${import.meta.env.BASE_URL}licenses/Divinum-Officium.txt`}>Divinum Officium</a>. The Jesse Tree uses the Douay-Rheims Bible. The Rosary’s meditations are Douay-Rheims verses and points from the <a href="https://archive.org/details/RosaryOfTheBlessedVirginMary">Living Rosary book of 1870</a>.</p>
				<p>The Irish prayers come from Irish prayer books, among them the Irish bishops’ <a href="https://www.catholicbishops.ie/wp-content/uploads/2024/09/Muire-Teaglaim-Teacsanna-Gaeilge-don-Urna%EF%BF%BD-agus-don-Mhachnamh-8-9-2024.pdf">Muire (2024)</a> and <a href="https://archive.org/details/sim_furrow-ie_1955-03_6_3">Na Paidreacha Coitianta (1955)</a>, with the older books put into modern spelling. Where no printed Irish was found the Irish is our own translation. Each prayer names its source.</p>
				<p>The children’s stories and picture notes were written for Oremus. They are not liturgical texts. See the picture captions for artists and collections. Pictures from the Bibliothèque nationale de France: Source gallica.bnf.fr / Bibliothèque nationale de France.</p>
				<p>The <a href="https://commons.wikimedia.org/wiki/File:Angelusl%C3%A4uten_Beispiel.ogg">Angelus bells</a> of St. Mary in Lyskirchen, Cologne, were recorded by Andreasdz. and converted to AAC under <a href="https://creativecommons.org/licenses/by-sa/3.0/">CC BY-SA 3.0</a>.</p>
				<p>Jacquard 24 by Sarah Cadigan-Fried (<a href={`${import.meta.env.BASE_URL}licenses/Jacquard24.txt`}>SIL Open Font License</a>). Alagard by Pix3M (Hewett Tsoi), adapted for Oremus (<a href={`${import.meta.env.BASE_URL}licenses/Alagard.txt`}>CC BY 3.0</a>). <a href={`${import.meta.env.BASE_URL}licenses/Oremus.txt`}>Oremus licence</a>.</p>
			</section>
		</main>
	);
}
