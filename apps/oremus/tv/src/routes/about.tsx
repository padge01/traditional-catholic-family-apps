import { IRISH_SOURCES } from '@oremus/content/sources';
import { Link, useLocalSearchParams } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useState, type ReactNode } from 'react';
import { View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { PageScroll } from '../components/PageScroll';
import { PaperBackground } from '../components/Paper';
import { ReadingHeader } from '../components/ReadingHeader';
import { ReadingText, useReadingPreferences } from '../components/ReadingPreferences';
import { Separator } from '../components/ui/separator';
import { Text } from '../components/ui/text';
import { todayIso, validIso } from '../content';
import { openDate } from '../local-day';

const licenses = 'https://traditionathome.com/oremus/licenses/';
const bySa = 'https://creativecommons.org/licenses/by-sa/3.0/';

function Source({ href, children }: { href: `https://${string}`; children: string }) {
	return <Link href={href} asChild><Text className="text-rubric underline">{children}</Text></Link>;
}

function Section({ title, children }: { title: string; children: ReactNode }) {
	return (
		<View className="gap-2">
			<Separator />
			<Text role="heading" aria-level={2} className="font-heading text-[28px] text-rubric">{title}</Text>
			<ReadingText>{children}</ReadingText>
		</View>
	);
}

function Line({ children }: { children: ReactNode }) {
	return <Text className="text-[18px] leading-[28px]">{children}</Text>;
}

export default function About() {
	const { dark } = useReadingPreferences();
	const params = useLocalSearchParams<{ date?: string }>();
	const [today] = useState(todayIso);
	const date = openDate(validIso(params.date), today);
	return (
		<PaperBackground>
			<SafeAreaView className="flex-1">
				<StatusBar style={dark ? 'light' : 'dark'} />
				<ReadingHeader date={date} />
				<PageScroll className="flex-1">
					<View className="mx-auto w-full max-w-[720px] gap-6 px-5 pb-16 pt-6">
						<Text role="heading" aria-level={1} className="text-center font-heading text-[40px]">About Oremus</Text>
						<Section title="Calendar, Mass and Office">
							<Line>The calendar follows the US <Source href="https://ordo.fsspx.org/">SSPX Ordo</Source> for the 1962 Missal, from 2026 to 2040.</Line>
							<Line>Mass and the Divine Office come from <Source href={`${licenses}Divinum-Officium.txt`}>Divinum Officium</Source>. The Office follows the 1960 rubrics and can differ from the Ordo.</Line>
						</Section>
						<Section title="Recordings">
							<Line>The sung Rosary and chant sets were arranged from recordings by <Source href="https://www.verbumgloriae.es/">Verbum Gloriae</Source> under the same <Source href="https://www.verbumgloriae.es/licencia-copyleft/">copyleft licence</Source>.</Line>
							<Line><Source href="https://commons.wikimedia.org/wiki/Vesperae_de_Confessore_non_Pontifice">Gregorian chants</Source> by the Schola Gregoriana of the Pallottine Seminary, Ołtarzew, under Fr Dariusz Smolarek. Converted to AAC under <Source href={bySa}>CC BY-SA 3.0</Source>.</Line>
							<Line><Source href="https://commons.wikimedia.org/wiki/File:Angelusl%C3%A4uten_Beispiel.ogg">Angelus bells</Source> at St. Mary in Lyskirchen, Cologne, recorded by Andreasdz. Converted to AAC under <Source href={bySa}>CC BY-SA 3.0</Source>.</Line>
							<Line>The performers of the Palestrina and Victoria recordings are unknown.</Line>
						</Section>
						<Section title="Pictures">
							<Line>The daily pictures come from the <Source href="https://ordo.fsspx.org/">SSPX Ordo</Source> picture library. See each picture for its artist and collection.</Line>
							<Line>Source gallica.bnf.fr / Bibliothèque nationale de France</Line>
						</Section>
						<Section title="Irish">
							{IRISH_SOURCES.map(source => <Line key={source}>{source}</Line>)}
							<Line>Vicipéid, the Irish Wikipedia · <Source href="https://creativecommons.org/licenses/by-sa/4.0/">CC BY-SA</Source></Line>
							<Line>Older texts in modern spelling. Where none was found in print, our own translation.</Line>
						</Section>
						<Section title="Fonts and licences">
							<Line>Jacquard 24 by Sarah Cadigan-Fried · <Source href={`${licenses}Jacquard24.txt`}>SIL Open Font License</Source></Line>
							<Line>Alagard by Pix3M, adapted · <Source href={`${licenses}Alagard.txt`}>CC BY 3.0</Source></Line>
							<Line>Literata by the Literata Project Authors · <Source href="https://github.com/google/fonts/blob/main/ofl/literata/OFL.txt">SIL Open Font License</Source></Line>
							<Line><Source href={`${licenses}Oremus.txt`}>Oremus licence</Source></Line>
						</Section>
					</View>
				</PageScroll>
			</SafeAreaView>
		</PaperBackground>
	);
}
