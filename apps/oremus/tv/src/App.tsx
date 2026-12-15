import '../global.css';

import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator, type NativeStackNavigationProp } from '@react-navigation/native-stack';
import { PortalHost } from '@rn-primitives/portal';
import { useFonts } from 'expo-font';
import { StatusBar } from 'expo-status-bar';
import { colorScheme } from 'nativewind';
import { useEffect, useState } from 'react';
import { Platform, Pressable, View, useWindowDimensions } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { mysteriesFor } from '@oremus/content/liturgy';
import type { Day } from '@oremus/content/schema';
import { ChantProvider } from './components/ChantContext';
import { ChantDialog } from './components/ChantDialog';
import type { TVRoute } from './components/TVHeader';
import { StagePortalContext } from './components/ui/dialog';
import { Text } from './components/ui/text';
import { loadDay, todayIso, validIso } from './content';
import { initializeDelivery } from './lib/bundled-assets';
import { configureTVRemote, emitRemoteAction, type RemoteAction } from './lib/remote';
import { cn } from './lib/utils';
import { openDate, watchLocalDay } from './local-day';
import { CalendarScreen } from './screens/CalendarScreen';
import { JesseTreeScreen } from './screens/JesseTreeScreen';
import { PrayersScreen } from './screens/PrayersScreen';
import { ReadingScreen } from './screens/ReadingScreen';
import { RosaryScreen } from './screens/RosaryScreen';
import { TodayScreen } from './screens/TodayScreen';
import { FONTS, type Mode } from './theme';

configureTVRemote();

const TV_WIDTH = 1280;
const TV_HEIGHT = 720;

const eastertide = (season: string, feast: string) =>
	['paschatis', 'ascensionis', 'pentecostes'].includes(season) || feast === 'Holy Saturday';

const preview = Platform.OS === 'web' && typeof window !== 'undefined' ? new URLSearchParams(window.location.search) : undefined;

function initialScreenFromUrl(): keyof RootStackParamList {
	const screen = preview?.get('screen');
	if (screen === 'rosary') return 'Rosary';
	if (screen === 'mass') return 'Mass';
	if (screen === 'office') return 'Office';
	if (screen === 'prayers') return 'Prayers';
	if (screen === 'calendar') return 'Calendar';
	if (screen === 'jesse-tree') return 'JesseTree';
	return 'Today';
}

type RootStackParamList = Record<TVRoute, undefined>;

const Stack = createNativeStackNavigator<RootStackParamList>();

type StackNav = NativeStackNavigationProp<RootStackParamList>;

/**
 * The sections stand side by side, not on top of one another: the stack is only ever Today, or Today with one section
 * above it, so Back from any section returns to Today. (In React Navigation 7, `navigate` to a screen that is not on
 * top pushes another copy, so a switch between two sections replaces the one open instead.)
 */
function goToSection(navigation: StackNav, from: TVRoute, to: TVRoute) {
	if (to === from) return;
	if (to === 'Today') navigation.popTo('Today');
	else if (from === 'Today') navigation.navigate(to);
	else navigation.replace(to);
}

/** Back to Today, whatever the stack holds (a section opened from the address has no Today beneath it yet). */
const backToToday = (navigation: StackNav) => navigation.popTo('Today');

export default function App() {
	const [fontsLoaded] = useFonts({
		[FONTS.heading]: require('../assets/Jacquard24.ttf'),
		[FONTS.sans]: require('../assets/AlagardLectern.ttf')
	});

	const [mode, setMode] = useState<Mode>('dark');
	const [deliveryReady, setDeliveryReady] = useState(false);
	useEffect(() => {
		initializeDelivery().catch(() => undefined).finally(() => setDeliveryReady(true));
	}, []);
	const [route, setRoute] = useState(initialScreenFromUrl);
	const [today, setToday] = useState(todayIso);
	const [selectedDate, setSelectedDate] = useState(() => validIso(preview?.get('date')));
	const date = openDate(selectedDate, today);
	useEffect(() => watchLocalDay(route, setToday), [route]);
	// The open day's liturgical colour and season, for screens that do not load the day themselves.
	const [dayColor, setDayColor] = useState<Day['color']>('albus');
	const [daySeason, setDaySeason] = useState<string>('tempus');
	const [stageEl, setStageEl] = useState<HTMLElement | null>(null);
	const [rosaryMeta, setRosaryMeta] = useState<{ set: 'joyful' | 'sorrowful' | 'glorious'; month: number; easter: boolean }>({
		set: 'sorrowful',
		month: Number(date.slice(5, 7)),
		easter: false
	});

	// Sync Evening / Day pages with NativeWind on native TV and documentElement on web preview.
	useEffect(() => {
		if (Platform.OS !== 'web') {
			colorScheme.set(mode);
			return;
		}
		if (typeof document === 'undefined') return;
		document.documentElement.style.setProperty('-webkit-font-smoothing', 'none');
		document.body.style.backgroundColor = '#0e0911';
		document.documentElement.classList.toggle('dark', mode === 'dark');
	}, [mode]);

	useEffect(() => {
		if (!deliveryReady) return;
		let cancelled = false;
		loadDay(date).then((d) => {
			if (cancelled || !d) return;
			setDayColor(d.color);
			setDaySeason(d.season);
			setRosaryMeta({
				set: mysteriesFor(date, d.season).id,
				month: Number(date.slice(5, 7)),
				easter: eastertide(d.season, d.feast)
			});
		});
		return () => {
			cancelled = true;
		};
	}, [date, deliveryReady]);

	const { width: winW, height: winH } = useWindowDimensions();
	const toggleMode = () => setMode((m) => (m === 'dark' ? 'light' : 'dark'));

	if (!fontsLoaded || !deliveryReady) {
		return <View className={cn(mode === 'dark' && 'dark', 'flex-1 bg-background')} />;
	}

	const navigator = (
		<NavigationContainer>
			<Stack.Navigator
				initialRouteName={initialScreenFromUrl()}
				screenListeners={({ route }) => ({ focus: () => setRoute(route.name) })}
				screenOptions={{ headerShown: false, animation: 'fade', contentStyle: { backgroundColor: 'transparent' } }}
			>
				<Stack.Screen name="Today">
					{({ navigation }) => (
						<TodayScreen
							date={date}
							canGoToToday={selectedDate !== null && validIso(today) !== null}
							onChangeDate={setSelectedDate}
							onOpenRosary={() => goToSection(navigation, 'Today', 'Rosary')}
							onOpenJesseTree={() => goToSection(navigation, 'Today', 'JesseTree')}
							onNavigate={(to) => goToSection(navigation, 'Today', to)}
							mode={mode}
							onToggleMode={toggleMode}
						/>
					)}
				</Stack.Screen>
				<Stack.Screen name="Rosary">
					{({ navigation }) => (
						<RosaryScreen
							date={date}
							initialSet={rosaryMeta.set}
							month={rosaryMeta.month}
							eastertide={rosaryMeta.easter}
							dayColor={dayColor}
							onBackToToday={() => backToToday(navigation)}
							onNavigate={(to) => goToSection(navigation, 'Rosary', to)}
							mode={mode}
							onToggleMode={toggleMode}
						/>
					)}
				</Stack.Screen>
				{(['Mass', 'Office'] as const).map((name) => (
					<Stack.Screen name={name} key={name}>
						{({ navigation }) => (
							<ReadingScreen
								active={name}
								date={date}
								preview={initialScreenFromUrl() === name && !navigation.canGoBack() ? preview : undefined}
								ribbonColor={dayColor}
								onChangeDate={setSelectedDate}
								onBack={() => backToToday(navigation)}
								onNavigate={(to) => goToSection(navigation, name, to)}
								mode={mode}
								onToggleMode={toggleMode}
							/>
						)}
					</Stack.Screen>
				))}
				<Stack.Screen name="Prayers">
					{({ navigation }) => (
						<PrayersScreen
							season={daySeason}
							dayColor={dayColor}
							onBack={() => backToToday(navigation)}
							onNavigate={(to) => goToSection(navigation, 'Prayers', to)}
							mode={mode}
							onToggleMode={toggleMode}
						/>
					)}
				</Stack.Screen>
				<Stack.Screen name="JesseTree">
					{({ navigation }) => (
						<JesseTreeScreen
							date={date}
							dayColor={dayColor}
							onBack={() => backToToday(navigation)}
							onNavigate={(to) => goToSection(navigation, 'JesseTree', to)}
							mode={mode}
							onToggleMode={toggleMode}
						/>
					)}
				</Stack.Screen>
				<Stack.Screen name="Calendar">
					{({ navigation }) => (
						<CalendarScreen
							date={date}
							today={today}
							dayColor={dayColor}
							onOpenDay={(iso) => {
								setSelectedDate(iso);
								backToToday(navigation);
							}}
							onBack={() => backToToday(navigation)}
							onNavigate={(to) => goToSection(navigation, 'Calendar', to)}
							mode={mode}
							onToggleMode={toggleMode}
						/>
					)}
				</Stack.Screen>
			</Stack.Navigator>
		</NavigationContainer>
	);

	if (Platform.OS !== 'web') {
		// Android TV runs at 960×540 dp (xhdpi on 1080p); Apple TV runs at 1920×1080 pt.
		// Uniformly scale our 1280×720 TV stage around its center so every screen fills the TV edge-to-edge.
		const nativeScale = winW > 0 && winH > 0 ? Math.min(winW / TV_WIDTH, winH / TV_HEIGHT) : 1;
		return (
			<SafeAreaProvider>
				{/* Keep one focusable native root view so Android TV's DecorView routes every D-pad KeyEvent into ReactSurfaceView -> TVEventHandler -> LRUD. */}
				<View
					focusable
					hasTVPreferredFocus
					className={cn(mode === 'dark' && 'dark', 'flex-1 items-center justify-center bg-background')}
				>
					<StatusBar hidden />
					<View
						className={cn(mode === 'dark' && 'dark', 'relative overflow-hidden bg-background')}
						style={{
							width: TV_WIDTH,
							height: TV_HEIGHT,
							transform: nativeScale === 1 ? undefined : [{ scale: nativeScale }]
						}}
					>
						<ChantProvider>
							{navigator}
							<ChantDialog season={daySeason} />
							<PortalHost name="tv-stage" />
						</ChantProvider>
					</View>
				</View>
			</SafeAreaProvider>
		);
	}

	// Render at crisp 1:1 native pixels whenever the window fits 1280×720; only scale down on smaller screens.
	const remoteBarH = 52;
	const pad = 20;
	const scale = Math.min((winW - pad) / TV_WIDTH, (winH - remoteBarH - pad) / TV_HEIGHT, 1);
	const scaledW = Math.floor(TV_WIDTH * scale);
	const scaledH = Math.floor(TV_HEIGHT * scale);

	const remoteBtn = (label: string, action: RemoteAction) => (
		<Pressable
			key={label}
			onPress={() => emitRemoteAction(action)}
			className="rounded-[4px] border border-[#3a2b42] bg-[#1c1220] px-2.5 py-1"
		>
			<Text className="text-[14px] text-[#eadfc8]">{label}</Text>
		</Pressable>
	);

	return (
		<SafeAreaProvider>
			<View className="flex-1 items-center justify-center gap-2.5 bg-[#0e0911] p-2.5">
				<View
					style={{ width: scaledW, height: scaledH }}
					className="overflow-hidden rounded-[4px] border border-[#3a2b42] bg-background"
				>
					<View
						ref={(node) => setStageEl(node as unknown as HTMLElement | null)}
						className={cn(mode === 'dark' && 'dark', 'relative bg-background')}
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
						<StagePortalContext.Provider value={stageEl}>
							<ChantProvider>
								{navigator}
								<ChantDialog season={daySeason} />
								<PortalHost name="tv-stage" />
							</ChantProvider>
						</StagePortalContext.Provider>
					</View>
				</View>

				<View className="flex-row flex-wrap items-center justify-center gap-1.5">
					<Text className="mr-1.5 text-[14px] text-[#b9a88c]">
						Oremus TV · 16:9 Preview (Arrows · Enter = OK · Esc = Back)
					</Text>
					{remoteBtn('←', 'left')}
					{remoteBtn('↑', 'up')}
					{remoteBtn('↓', 'down')}
					{remoteBtn('→', 'right')}
					{remoteBtn('OK', 'select')}
					{remoteBtn('Back', 'back')}
				</View>
			</View>
		</SafeAreaProvider>
	);
}
