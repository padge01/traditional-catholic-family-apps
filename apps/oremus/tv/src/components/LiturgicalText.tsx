import type { Part } from '@oremus/content/mass';
import { View } from 'react-native';
import { cn } from '../lib/utils';
import type { ReadingLanguage } from '../reading';
import { MissalBlock } from './MissalBlock';
import { ReadingText } from './ReadingPreferences';
import { Text } from './ui/text';

export type Language = ReadingLanguage | 'both';

/** Lift the printed opening heading into the title, keeping the source's own Latin title when available. */
function section(part: Part, language: ReadingLanguage) {
	const lines = part[language];
	const first = lines[0];
	const english = part.en[0];
	if (Array.isArray(english) && english[0] === 'h' && english[1] === part.title &&
		Array.isArray(first) && first[0] === 'h' && first.length === 2) {
		return { title: first[1], lines: lines.slice(1) };
	}
	return { title: part.title, lines };
}

function ParallelText({ part, wide }: { part: Part; wide: boolean }) {
	const { lines: la, title } = section(part, 'la');
	const latin = title === part.title ? 'Latin' : 'Latin · ' + title;
	const { lines: en } = section(part, 'en');
	const paired = la.length === en.length;
	// Some rubrics appear in only one language. Keep those sections intact instead of pairing unrelated lines.
	const rows = paired
		? la.map((line, i) => ({ la: [line], en: [en[i]] })).filter(row => row.la[0] !== 0 || row.en[0] !== 0)
		: [{ la, en }];
	return (
		<View className="gap-4">
			{rows.map((row, i) => (
				<View key={i} className={wide ? 'flex-row gap-6' : 'gap-2 border-l-2 border-gold pl-3'}>
					{(['la', 'en'] as const).map(lang => (
						<View key={lang} accessibilityLanguage={lang} className={cn('gap-1', wide && 'min-w-0 flex-1')}>
							{i === 0 && <Text className="text-[16px] text-rubric">{lang === 'la' ? latin : 'English'}</Text>}
							<MissalBlock lines={row[lang]} />
						</View>
					))}
				</View>
			))}
		</View>
	);
}

export function LiturgicalText({ part, language, wide }: { part: Part; language: Language; wide: boolean }) {
	const { title, lines } = section(part, language === 'la' ? 'la' : 'en');
	return (
		<View className="gap-3" accessibilityLiveRegion="polite">
			<Text role="heading" aria-level={2} className="font-heading text-[32px] leading-[36px]">{title}</Text>
			<ReadingText>
				{language === 'both' ? <ParallelText part={part} wide={wide} /> : (
					<View accessibilityLanguage={language}>
						{lines.length ? <MissalBlock lines={lines} withInitial /> : (
							<Text className="text-[18px] text-muted-foreground">No {language === 'la' ? 'Latin' : 'English'} text for this section.</Text>
						)}
					</View>
				)}
			</ReadingText>
		</View>
	);
}
