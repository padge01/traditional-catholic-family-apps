export function meta() {
	return [{ title: 'About · Oremus' }];
}

const BY_SA_3 = 'https://creativecommons.org/licenses/by-sa/3.0/';
const COPYLEFT = 'https://www.verbumgloriae.es/licencia-copyleft/';
const licence = (file: string) => `${import.meta.env.BASE_URL}licenses/${file}`;

const IRISH_SOURCES = [
	'Na Paidreacha Coitianta (Irish bishops, 1955)',
	'Muire (Irish bishops, 2024)',
	'The Order of Mass in Irish (Missal, 2017)',
	'Fr Peadar Ua Laoghaire’s catechism (1920)',
	'Prayers after Low Mass (Irish bishops, 1957)',
	'An Choróin Mhuire Naofa (1979)',
	'Urnaí na hOíche, an tAthair Colmcille (1974)',
	'Let us pray (Veritas, 2004)',
	'Paidreacha as Gaeilge (Diocese of Raphoe)',
	'Cumann na Sagart'
];

export default function About() {
	return (
		<main id="main" className="mx-auto flex max-w-[40rem] flex-col gap-7 px-4 pt-6 pb-16 text-[1.125rem] leading-relaxed sm:px-6 wide:pt-8 [&_a]:underline [&_a]:underline-offset-4 [&_h3]:mb-2 [&_h3]:font-heading [&_h3]:text-[1.625rem] [&_h3]:leading-tight [&_h3]:text-rubric [&_ul]:list-disc [&_ul]:space-y-1 [&_ul]:pl-6">
			<h2 className="text-center font-heading text-[2.25rem] leading-none">About Oremus</h2>
			<section>
				<h3>Calendar</h3>
				<ul>
					<li>US calendar of the <a href="https://ordo.fsspx.org/">SSPX Ordo</a>, 1962 Missal, 2026–2040</li>
					<li>The Divine Office follows the 1960 rubrics and can differ from the Ordo</li>
				</ul>
			</section>
			<section>
				<h3>Offline</h3>
				<ul>
					<li>Works without internet once opened</li>
				</ul>
			</section>
			<section>
				<h3>Mass and Office</h3>
				<ul>
					<li><a href={licence('Divinum-Officium.txt')}>Divinum Officium</a></li>
				</ul>
			</section>
			<section>
				<h3>Irish</h3>
				<ul>
					{IRISH_SOURCES.map((source) => <li key={source}>{source}</li>)}
					<li>Vicipéid, the Irish Wikipedia · <a href="https://creativecommons.org/licenses/by-sa/4.0/">CC BY-SA</a></li>
					<li>Older texts in modern spelling. Where none was found in print, our own translation.</li>
				</ul>
			</section>
			<section>
				<h3>Recordings</h3>
				<ul>
					<li>Sung Rosary and chant: <a href="https://www.verbumgloriae.es/">Verbum Gloriae</a> · <a href={COPYLEFT}>copyleft licence</a></li>
					<li><a href="https://commons.wikimedia.org/wiki/Vesperae_de_Confessore_non_Pontifice">Gregorian chants</a>: Schola Gregoriana of the Pallottine Seminary, Ołtarzew, under Fr Dariusz Smolarek · <a href={BY_SA_3}>CC BY-SA 3.0</a></li>
					<li><a href="https://commons.wikimedia.org/wiki/File:Angelusl%C3%A4uten_Beispiel.ogg">Angelus bells</a>: St. Mary in Lyskirchen, Cologne, recorded by Andreasdz. · <a href={BY_SA_3}>CC BY-SA 3.0</a></li>
				</ul>
			</section>
			<section>
				<h3>Pictures</h3>
				<ul>
					<li>Day pictures: from the <a href="https://ordo.fsspx.org/">SSPX Ordo</a>’s picture library</li>
					<li>Artists and collections named in each caption</li>
					<li>Source gallica.bnf.fr / Bibliothèque nationale de France</li>
				</ul>
			</section>
			<section>
				<h3>Fonts</h3>
				<ul>
					<li>Jacquard 24 by Sarah Cadigan-Fried · <a href={licence('Jacquard24.txt')}>SIL Open Font License</a></li>
					<li>Alagard by Pix3M, adapted · <a href={licence('Alagard.txt')}>CC BY 3.0</a></li>
				</ul>
			</section>
			<section>
				<h3><a href={licence('Oremus.txt')}>Oremus licence</a></h3>
			</section>
		</main>
	);
}
