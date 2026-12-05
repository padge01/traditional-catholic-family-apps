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

	// Keep Lectern's pixel fonts razor-sharp on web preview, matching apps/oremus/web/app/app.css.
	useEffect(() => {
		if (Platform.OS !== 'web' || typeof document === 'undefined') return;
		document.documentElement.style.setProperty('-webkit-font-smoothing', 'none');
		document.body.style.backgroundColor = '#0e0911';
	}, []);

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

	if (Platform.OS !== 'web') {
		return (
			<View style={{ flex: 1, backgroundColor: palette.bg }}>
				<StatusBar hidden />
				{appContent}
			</View>
		);
	}

	// Render at crisp 1:1 native pixels whenever the window fits 1280×720; only scale down on smaller screens.
	const remoteBarH = 52;
	const pad = 20;
	const scale = Math.min((winW - pad) / TV_WIDTH, (winH - remoteBarH - pad) / TV_HEIGHT, 1);
	const scaledW = Math.floor(TV_WIDTH * scale);
	const scaledH = Math.floor(TV_HEIGHT * scale);

	const remoteBtn = (label: string, onPress: () => void) => (
		<Pressable
			key={label}
			onPress={onPress}
			style={{
				paddingHorizontal: 11,
				paddingVertical: 5,
				borderRadius: 4,
				borderWidth: 1,
				borderColor: '#3a2b42',
				backgroundColor: '#1c1220'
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
				gap: 10,
				padding: 10
			}}
		>
			<View
				style={{
					width: scaledW,
					height: scaledH,
					overflow: 'hidden',
					borderRadius: 4,
					borderWidth: 1,
					borderColor: '#3a2b42',
					backgroundColor: palette.bg
				}}
			>
				<View
					style={
						scale === 1
							? { width: TV_WIDTH, height: TV_HEIGHT }
							: ({
									width: TV_WIDTH,
									height: TV_HEIGHT,
									transformOrigin: 'top left',
									transform: [{ scale }]
								} as any)
					}
				>
					{appContent}
				</View>
			</View>

			<View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, flexWrap: 'wrap', justifyContent: 'center' }}>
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
