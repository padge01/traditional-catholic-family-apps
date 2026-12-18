import type { PrayerLanguage } from '@oremus/content/prayers';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useColorScheme } from 'nativewind';
import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { TextClassContext } from './ui/text';

const FONT = 'oremus.readingFont';
const THEME = 'oremus.theme';
const Preferences = createContext<{
	prayerLanguage: PrayerLanguage;
	setPrayerLanguage: (lang: PrayerLanguage) => void;
	literata: boolean;
	dark: boolean;
	toggleFont: () => void;
	toggleTheme: () => void;
} | null>(null);

export function useReadingPreferences() {
	const value = useContext(Preferences);
	if (!value) throw new Error('ReadingPreferences is missing');
	return value;
}

/** Load both preferences before the first page so that text never changes size underneath a reader. */
export function ReadingPreferences({ children }: { children: ReactNode }) {
	const { colorScheme, setColorScheme } = useColorScheme();
	const [prayerLanguage, setPrayerLanguage] = useState<PrayerLanguage>('en');
	const [literata, setLiterata] = useState<boolean | null>(null);
	useEffect(() => {
		let active = true;
		Promise.all([AsyncStorage.getItem(FONT), AsyncStorage.getItem(THEME)]).then(([font, theme]) => {
			if (!active) return;
			if (theme === 'dark' || theme === 'light') setColorScheme(theme);
			setLiterata(font === 'Literata');
		}).catch(() => { if (active) setLiterata(false); });
		return () => { active = false; };
	}, []);
	if (literata === null) return null;
	const dark = colorScheme === 'dark';
	function toggleTheme() {
		const next = dark ? 'light' : 'dark';
		setColorScheme(next);
		void AsyncStorage.setItem(THEME, next).catch(() => undefined);
	}
	function toggleFont() {
		setLiterata(!literata);
		void AsyncStorage.setItem(FONT, literata ? 'Alagard' : 'Literata').catch(() => undefined);
	}
	return <Preferences.Provider value={{ prayerLanguage, setPrayerLanguage, literata, dark, toggleTheme, toggleFont }}>{children}</Preferences.Provider>;
}

export function ReadingText({ children }: { children: ReactNode }) {
	const { literata } = useReadingPreferences();
	return <TextClassContext.Provider value={literata ? 'font-reading' : 'font-sans'}>{children}</TextClassContext.Provider>;
}
