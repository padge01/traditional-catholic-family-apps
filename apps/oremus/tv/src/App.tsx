import { useFonts } from 'expo-font';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useState } from 'react';
import { Platform, Pressable, Text, View, useWindowDimensions } from 'react-native';
import { mysteriesFor } from '@oremus/content/liturgy';
import { loadDay, validIso } from './content';
import { triggerRemoteKey, useWebRemoteKeys } from './focus';
import { RosaryScreen } from './screens/RosaryScreen';
import { TodayScreen } from './screens/TodayScreen';
import { FONTS, PALETTES, type Mode } from './theme';

const TV_WIDTH = 1280;
const TV_HEIGHT = 720;

const eastertide = (season: string, feast: string) => ['paschatis', 'ascensionis', 'pentecostes'].includes(season) || feast === 'Holy Saturday';

function initialDateFromUrl(): string {
	if (Platform.OS !== 'web' || typeof window === 'undefined') return validIso(null);
	const params = new URLSearchParams(window.location.search);
	return validIso(params.get('date'));
}

function initialScreenFromUrl(): 'today' | 'rosary' {
	if (Platform.OS !== 'web' || typeof window === 'undefined') return 'today';
	const params = new URLSearchParams(window.location.search);
	return params.get('screen') === 'rosary' ? 'rosary' : 'today';
}

export default function App() {
	const [fontsLoaded] = useFonts({
		[FONTS.heading]: require('../assets/Jacquard24.ttf'),
		[FONTS.sans]: require('../assets/AlagardLectern.ttf')
	});

	const [mode, setMode] = useState<Mode>('dark');
	const [screen, setScreen] = useState<'today' | 'rosary'>(initialScreenFromUrl);
	const [date, setDate] = useState<string>(initialDateFromUrl);
	const [rosaryMeta, setRosaryMeta] = useState<{ set: 'joyful' | 'sorrowful' | 'glorious'; month: number; easter: boolean }>({
		set: 'sorrowful',
		month: Number(date.slice(5, 7)),
		easter: false
	});

	useWebRemoteKeys();

	useEffect(() => {
		let cancelled = false;
		loadDay(date).then((d) => {
			if (cancelled || !d) return;
			setRosaryMeta({
				set: mysteriesFor(date, d.season).id,
				month: Number(date.slice(5, 7)),
				easter: eastertide(d.season, d.feast)
			});
		});
		return () => {
			cancelled = true;
		};
	}, [date]);

	const { width: winW, height: winH } = useWindowDimensions();
	const palette = PALETTES[mode];

	if (!fontsLoaded) {
		return <View style={{ flex: 1, backgroundColor: palette.bg }} />;
	}

	const appContent =
		screen === 'today' ? (
			<TodayScreen
				date={date}
				onChangeDate={setDate}
				onOpenRosary={() => setScreen('rosary')}
				mode={mode}
				onToggleMode={() => setMode((m) => (m === 'dark' ? 'light' : 'dark'))}
				palette={palette}
			/>
		) : (
			<RosaryScreen
				initialSet={rosaryMeta.set}
				month={rosaryMeta.month}
				eastertide={rosaryMeta.easter}
				onBackToToday={() => setScreen('today')}
				mode={mode}
				onToggleMode={() => setMode((m) => (m === 'dark' ? 'light' : 'dark'))}
				palette={palette}
			/>
		);

	// On native Android TV / Apple TV, fill the television screen directly.
	if (Platform.OS !== 'web') {
		return (
			<View style={{ flex: 1, backgroundColor: palette.bg }}>
				<StatusBar hidden />
				{appContent}
			</View>
		);
	}

	// On web TV preview, fit the 1280×720 16:9 TV canvas cleanly inside the browser window with a subtle remote strip below.
	const remoteBarH = 56;
	const pad = 24;
	const scale = Math.min((winW - pad) / TV_WIDTH, (winH - remoteBarH - pad) / TV_HEIGHT, 1.35);
	const scaledW = Math.floor(TV_WIDTH * scale);
	const scaledH = Math.floor(TV_HEIGHT * scale);

	const remoteBtn = (label: string, onPress: () => void) => (
		<Pressable
			key={label}
			onPress={onPress}
			style={{
				paddingHorizontal: 12,
				paddingVertical: 6,
				borderRadius: 5,
				borderWidth: 1,
				borderColor: '#4a3a4d',
				backgroundColor: '#22172a'
			}}
		>
			<Text style={{ fontFamily: FONTS.sans, fontSize: 14, color: '#eadfc8' }}>{label}</Text>
		</Pressable>
	);

	return (
		<View
			style={{
				flex: 1,
				backgroundColor: '#0e0911',
				alignItems: 'center',
				justifyContent: 'center',
				gap: 12,
				padding: 12
			}}
		>
			{/* Crisp 16:9 TV frame */}
			<View
				style={{
					width: scaledW,
					height: scaledH,
					overflow: 'hidden',
					borderRadius: 8,
					borderWidth: 2,
					borderColor: '#3a2b42',
					backgroundColor: palette.bg
				}}
			>
				<View
					style={{
						width: TV_WIDTH,
						height: TV_HEIGHT,
						transformOrigin: 'top left',
						transform: [{ scale }]
					} as any}
				>
					{appContent}
				</View>
			</View>

			{/* Subtle remote strip (works with keyboard arrows/Enter/Esc or touch taps on a phone) */}
			<View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, flexWrap: 'wrap', justifyContent: 'center' }}>
				<Text style={{ fontFamily: FONTS.sans, fontSize: 14, color: '#b9a88c', marginRight: 6 }}>
					Oremus TV · 16:9 Preview (Arrows · Enter = OK · Esc = Back)
				</Text>
				{remoteBtn('←', () => triggerRemoteKey('left'))}
				{remoteBtn('↑', () => triggerRemoteKey('up'))}
				{remoteBtn('↓', () => triggerRemoteKey('down'))}
				{remoteBtn('→', () => triggerRemoteKey('right'))}
				{remoteBtn('OK', () => triggerRemoteKey('select'))}
				{remoteBtn('Back', () => triggerRemoteKey('back'))}
			</View>
		</View>
	);
}
