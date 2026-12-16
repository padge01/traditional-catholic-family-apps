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
	preparing: 'Saving today’s prayers for offline use…',
	ready: 'Ready for offline prayer',
	unavailable: 'Not ready for offline prayer yet'
};

const ISSUES = 'https://github.com/padge01/traditional-catholic-family-apps/issues';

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
			<h3>Found a mistake?</h3>
			<p>Please tell us <a href={ISSUES}>on GitHub</a>, or tell whoever shared Oremus with you. Copy these details into your message, along with the words you saw and, if you can, where to find them in your missal or prayer book.</p>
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
				<h3>The calendar</h3>
				<p>Oremus follows the United States calendar in the <a href="https://ordo.fsspx.org/">SSPX Ordo</a> for the 1962 Missal, for the years 2026 to 2040. Holy days of obligation are those of the United States, and fasting and abstinence follow the Ordo’s SSPX column. Your parish can tell you what applies where you live.</p>
			</section>
			<section>
				<h3>The Mass and the Office</h3>
				<p>Read each day’s Mass in full, or just the propers: the parts that change from day to day. The texts come from <a href="https://github.com/DivinumOfficium/divinum-officium">Divinum Officium</a>. On the few days when Divinum Officium has a different feast from the Ordo, we built the Ordo’s Mass from the texts of both, and we mark any part the Ordo gives only in Latin.</p>
				<p className="mt-3">The Divine Office follows the Roman Breviary under the 1960 rubrics. Its calendar doesn’t always match the Ordo, so check the title above each hour, especially at first Vespers.</p>
			</section>
			<section>
				<h3>On your phone, and offline</h3>
				<p>On an iPhone, open Oremus in Safari, tap Share, then Add to Home Screen. On Android, open it in Chrome and choose Add to Home screen or Install app from the menu.</p>
				<p role="status" className="mt-3 text-rubric">{readiness[offline]}</p>
				<p>Whenever you open Oremus online, it saves the calendar, the Rosary, the prayers, and the Office and Mass for today and tomorrow, so you can pray without a connection. The recordings, and most pictures apart from today’s, still need one. When Oremus has been updated, close all its tabs and open it again to get the new version.</p>
			</section>
			<Corrections key={date} date={date} />
			<section>
				<h3>Privacy</h3>
				<p>Oremus has no accounts, ads or analytics. Your settings, your progress and the offline copy stay in your browser and are never sent anywhere. Like any website, the server Oremus comes from may log which pages and files are requested.</p>
			</section>
			<section className="space-y-3">
				<h3>Where the texts come from</h3>
				<p>The Mass and the Divine Office come from <a href={`${import.meta.env.BASE_URL}licenses/Divinum-Officium.txt`}>Divinum Officium</a>. The Jesse Tree readings and the Rosary’s Scripture verses are from the Douay-Rheims Bible. The Rosary’s other meditations are the points from a <a href="https://archive.org/details/RosaryOfTheBlessedVirginMary">Living Rosary book of 1870</a>.</p>
				<p>The Irish prayers are taken from Irish prayer books, mainly the Irish bishops’ <a href="https://www.catholicbishops.ie/wp-content/uploads/2024/09/Muire-Teaglaim-Teacsanna-Gaeilge-don-Urna%EF%BF%BD-agus-don-Mhachnamh-8-9-2024.pdf">Muire (2024)</a> and <a href="https://archive.org/details/sim_furrow-ie_1955-03_6_3">Na Paidreacha Coitianta (1955)</a>, with the older spelling brought up to date. Where we couldn’t find the Irish in print, we translated the prayer ourselves. Each prayer says where its Irish comes from.</p>
				<p>The children’s stories, the children’s lines in the Rosary and the notes on the pictures were written for Oremus. They are not liturgical texts.</p>
			</section>
			<section className="space-y-3">
				<h3>Recordings</h3>
				<p>The sung Latin Rosary is put together from <a href="https://www.verbumgloriae.es/cantos/santo-rosario/">Verbum Gloriae’s recordings</a> of each prayer and mystery, shared under their <a href="https://www.verbumgloriae.es/licencia-copyleft/">copyleft licence</a>. Their Rosary includes an invocation to Our Lady after the Fatima prayer, and it ends after the closing prayers.</p>
				<p>The nine sets of chant, for Our Lady, the Blessed Sacrament, the seasons and more, join pieces from <a href="https://www.verbumgloriae.es/cantos/repertorio/">Verbum Gloriae’s repertoire</a> with a short pause between each, under the same <a href="https://www.verbumgloriae.es/licencia-copyleft/">copyleft licence</a>.</p>
				<p>The six shorter Gregorian chants are from <a href="https://commons.wikimedia.org/wiki/Vesperae_de_Confessore_non_Pontifice">Vespers in honour of St Vincent Pallotti</a>, sung by the Schola Gregoriana of the Pallottine Seminary in Ołtarzew, Poland, under Fr Dariusz Smolarek. The <a href="https://commons.wikimedia.org/wiki/File:Angelusl%C3%A4uten_Beispiel.ogg">Angelus bells</a> are those of St. Mary in Lyskirchen, Cologne, recorded by Andreasdz. We converted both to a smaller audio format, and both are shared under <a href="https://creativecommons.org/licenses/by-sa/3.0/">CC BY-SA 3.0</a>.</p>
				<p>We don’t know who sang the Gregorian Rosary by a monastic choir, Palestrina’s Salve Regina for twelve voices or Victoria’s Alma Redemptoris Mater. They reached us without any credits, so if you know, please <a href={ISSUES}>tell us</a>.</p>
			</section>
			<section className="space-y-3">
				<h3>Pictures and lettering</h3>
				<p>Each picture’s caption names its artist and the collection it belongs to. Pictures from the Bibliothèque nationale de France: Source gallica.bnf.fr / Bibliothèque nationale de France.</p>
				<p>The lettering is Jacquard 24 by Sarah Cadigan-Fried (<a href={`${import.meta.env.BASE_URL}licenses/Jacquard24.txt`}>SIL Open Font License</a>) and Alagard by Pix3M (Hewett Tsoi), which we adapted for Oremus (<a href={`${import.meta.env.BASE_URL}licenses/Alagard.txt`}>CC BY 3.0</a>).</p>
				<p>Oremus itself is free to use and share under the <a href={`${import.meta.env.BASE_URL}licenses/Oremus.txt`}>Oremus licence</a>.</p>
			</section>
		</main>
	);
}
