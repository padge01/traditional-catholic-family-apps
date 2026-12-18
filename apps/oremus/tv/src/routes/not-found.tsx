import { FIRST_YEAR, LAST_YEAR } from '@oremus/content/range';
import { Link } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { Pressable } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { PageScroll } from '../components/PageScroll';
import { PaperBackground } from '../components/Paper';
import { action } from '../components/ReadingControls';
import { ReadingHeader } from '../components/ReadingHeader';
import { useReadingPreferences } from '../components/ReadingPreferences';
import { Text } from '../components/ui/text';

/** An address Oremus does not have, with a way back. */
export default function NotFound() {
	const { dark } = useReadingPreferences();
	return (
		<PaperBackground>
			<SafeAreaView className="flex-1">
				<StatusBar style={dark ? 'light' : 'dark'} />
				<ReadingHeader date={null} />
				<PageScroll className="flex-1" contentContainerClassName="mx-auto w-full max-w-[560px] items-center gap-6 px-5 py-16">
					<Text role="heading" aria-level={1} className="text-center font-heading text-[40px]">Not found</Text>
					<Text className="text-center text-[18px] leading-[28px]">
						That page is not in Oremus. It keeps the days from {FIRST_YEAR} to {LAST_YEAR}.
					</Text>
					<Link href="/" replace asChild>
						<Pressable className={action}><Text className="text-[18px]">Go to today</Text></Pressable>
					</Link>
				</PageScroll>
			</SafeAreaView>
		</PaperBackground>
	);
}
