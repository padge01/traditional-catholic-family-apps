import { FIRST_YEAR, LAST_YEAR } from '@oremus/content/range';
import { Link } from 'expo-router';
import { Page } from '../components/Page';
import { PageScroll } from '../components/PageScroll';
import { Action } from '../components/ui/action';
import { Text } from '../components/ui/text';

/** An address Oremus does not have, with a way back. */
export default function NotFound() {
	return (
		<Page date={null}>
			<PageScroll className="flex-1" contentContainerClassName="mx-auto w-full max-w-[560px] items-center gap-6 px-5 py-16">
				<Text role="heading" aria-level={1} className="text-center font-heading text-display">Not found</Text>
				<Text className="text-center text-lead">That page is not in Oremus. It keeps the days from {FIRST_YEAR} to {LAST_YEAR}.</Text>
				<Link href="/" replace asChild><Action>Go to today</Action></Link>
			</PageScroll>
		</Page>
	);
}
