import '../../global.css';
import { Literata_400Regular } from '@expo-google-fonts/literata/400Regular';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { setAudioModeAsync } from 'expo-audio';
import { useFonts } from 'expo-font';
import { PortalHost } from '@rn-primitives/portal';
import { ChantProvider } from '../components/ChantContext';
import { Slot, useGlobalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { initializeDelivery } from '../lib/bundled-assets';
import { ReadingPreferences } from '../components/ReadingPreferences';
import { SkipLink } from '../components/SkipLink';
import { todayIso, validIso } from '../content';
import { useOffline } from '../lib/offline';
import { openDate } from '../local-day';

/** On the website: keeps today, tomorrow and the open day for use without the network. */
function Offline() {
	const { date } = useGlobalSearchParams<{ date?: string }>();
	useOffline(openDate(validIso(date), todayIso()));
	return null;
}

export default function Layout() {
	const [client] = useState(() => new QueryClient());
	const [ready, setReady] = useState(false);
	const [loaded, error] = useFonts({
		Jacquard: require('../../assets/Jacquard24.ttf'),
		Alagard: require('../../assets/AlagardLectern.ttf'),
		Literata: Literata_400Regular
	});
	useEffect(() => {
		void setAudioModeAsync({ playsInSilentMode: true, shouldPlayInBackground: true, interruptionMode: 'doNotMix' });
		initializeDelivery().catch(() => undefined).finally(() => setReady(true));
	}, []);
	// A font that fails to load leaves the system's in its place, never an empty page.
	if (!(loaded || error) || !ready) return null;
	return (
		<QueryClientProvider client={client}>
			<ReadingPreferences>
				<ChantProvider responsive>
					<SkipLink />
					<Slot />
					<Offline />
					<PortalHost />
				</ChantProvider>
			</ReadingPreferences>
		</QueryClientProvider>
	);
}
