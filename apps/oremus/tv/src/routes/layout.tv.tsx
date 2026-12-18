import '../../global.css';

import { PortalHost } from '@rn-primitives/portal';
import { Stack, useGlobalSearchParams, usePathname } from 'expo-router';
import { useFonts } from 'expo-font';
import { StatusBar } from 'expo-status-bar';
import { colorScheme } from 'nativewind';
import { useEffect, useMemo, useState } from 'react';
import { Platform, Pressable, View, useWindowDimensions } from 'react-native';
import { mysteriesFor } from '@oremus/content/liturgy';
import type { Day } from '@oremus/content/schema';
import { ChantProvider } from '../components/ChantContext';
import { ChantDialog } from '../components/ChantDialog';
import { StagePortalContext } from '../components/ui/dialog';
import { Text } from '../components/ui/text';
import { eastertide, loadDay, todayIso, validIso } from '../content';
import { initializeDelivery } from '../lib/bundled-assets';
import { configureTVRemote, emitRemoteAction, type RemoteAction } from '../lib/remote';
import { cn } from '../lib/utils';
import { openDate, watchLocalDay } from '../local-day';
import { FONTS, PREVIEW_FRAME, type Mode } from '../theme';
import { TVStateContext, routeOfPath, type TVState } from '../tv/state';

configureTVRemote();

// A section opened from its address still has Today beneath it, so Back returns there.
export const unstable_settings = { anchor: 'index' };

const TV_WIDTH = 1280;
const TV_HEIGHT = 720;

export default function TVLayout() {
	const [fontsLoaded, fontError] = useFonts({
		[FONTS.heading]: require('../../assets/Jacquard24.ttf'),
		[FONTS.sans]: require('../../assets/AlagardLectern.ttf')
	});

	const [mode, setMode] = useState<Mode>('dark');
	const [deliveryReady, setDeliveryReady] = useState(false);
	useEffect(() => {
		initializeDelivery().catch(() => undefined).finally(() => setDeliveryReady(true));
	}, []);
	const route = routeOfPath(usePathname());
	const [today, setToday] = useState(todayIso);
	// The browser preview can open on a date (`?date=2026-12-25`); the TV always opens on today.
	const opening = useGlobalSearchParams<{ date?: string }>();
	const [selectedDate, setSelectedDate] = useState(() => validIso(opening.date));
	const date = openDate(selectedDate, today);
	useEffect(() => watchLocalDay(route, setToday), [route]);
	// The open day's liturgical colour and season, for screens that do not load the day themselves.
	const [dayColor, setDayColor] = useState<Day['color']>('albus');
	const [daySeason, setDaySeason] = useState<string>('tempus');
	const [stageEl, setStageEl] = useState<HTMLElement | null>(null);
	const [rosary, setRosary] = useState<TVState['rosary']>({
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
		document.body.style.backgroundColor = PREVIEW_FRAME.page;
		document.documentElement.classList.toggle('dark', mode === 'dark');
	}, [mode]);

	useEffect(() => {
		if (!deliveryReady) return;
		let cancelled = false;
		loadDay(date).then((d) => {
			if (cancelled || !d) return;
			setDayColor(d.color);
			setDaySeason(d.season);
			setRosary({
				set: mysteriesFor(date, d.season).id,
				month: Number(date.slice(5, 7)),
				easter: eastertide(d.season, d.feast)
			});
		});
		return () => {
			cancelled = true;
		};
	}, [date, deliveryReady]);

	const state = useMemo<TVState>(
		() => ({
			date,
			today,
			canGoToToday: selectedDate !== null && validIso(today) !== null,
			setSelectedDate,
			mode,
			toggleMode: () => setMode((m) => (m === 'dark' ? 'light' : 'dark')),
			dayColor,
			daySeason,
			rosary
		}),
		[date, today, selectedDate, mode, dayColor, daySeason, rosary]
	);

	const { width: winW, height: winH } = useWindowDimensions();

	// A font that fails to load falls back to the system font rather than leaving the TV blank.
	if (!(fontsLoaded || fontError) || !deliveryReady) {
		return <View className={cn(mode === 'dark' && 'dark', 'flex-1 bg-background')} />;
	}

	const stage = (
		<TVStateContext.Provider value={state}>
			<ChantProvider>
				<Stack
					screenOptions={{ headerShown: false, animation: 'fade', contentStyle: { backgroundColor: 'transparent' } }}
				/>
				<ChantDialog season={daySeason} />
				<PortalHost name="tv-stage" />
			</ChantProvider>
		</TVStateContext.Provider>
	);

	if (Platform.OS !== 'web') {
		// Android TV runs at 960×540 dp (xhdpi on 1080p); Apple TV runs at 1920×1080 pt.
		// Uniformly scale our 1280×720 TV stage around its center so every screen fills the TV edge-to-edge.
		const nativeScale = winW > 0 && winH > 0 ? Math.min(winW / TV_WIDTH, winH / TV_HEIGHT) : 1;
		return (
			// Keep one focusable native root view so Android TV's DecorView routes every D-pad KeyEvent into
			// ReactSurfaceView -> TVEventHandler -> LRUD.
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
					{stage}
				</View>
			</View>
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
			className="rounded-[4px] border border-preview-edge bg-preview-key px-2.5 py-1"
		>
			<Text className="text-[14px] text-preview-ink">{label}</Text>
		</Pressable>
	);

	return (
		<View className="flex-1 items-center justify-center gap-2.5 bg-preview-page p-2.5">
			<View
				style={{ width: scaledW, height: scaledH }}
				className="overflow-hidden rounded-[4px] border border-preview-edge bg-background"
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
					<StagePortalContext.Provider value={stageEl}>{stage}</StagePortalContext.Provider>
				</View>
			</View>

			<View className="flex-row flex-wrap items-center justify-center gap-1.5">
				<Text className="mr-1.5 text-[14px] text-preview-muted">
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
	);
}
