import '../../global.css';
import { Literata_400Regular } from '@expo-google-fonts/literata/400Regular';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { useFonts } from 'expo-font';
import { Slot } from 'expo-router';
import { useEffect, useState } from 'react';
import { initializeDelivery } from '../lib/bundled-assets';
import { ReadingPreferences } from '../components/ReadingPreferences';

export default function Layout() {
	const [client] = useState(() => new QueryClient());
	const [ready, setReady] = useState(false);
	const [loaded, error] = useFonts({
		Jacquard: require('../../assets/Jacquard24.ttf'),
		Alagard: require('../../assets/AlagardLectern.ttf'),
		Literata: Literata_400Regular
	});
	useEffect(() => {
		initializeDelivery().catch(() => undefined).finally(() => setReady(true));
	}, []);
	if (error) throw error;
	if (!loaded || !ready) return null;
	return (
		<QueryClientProvider client={client}>
			<ReadingPreferences><Slot /></ReadingPreferences>
		</QueryClientProvider>
	);
}
