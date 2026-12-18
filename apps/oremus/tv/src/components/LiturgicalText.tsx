import type { Part } from '@oremus/content/mass';
import { View } from 'react-native';
import { inLanguage } from '../lib/language';
import { cn } from '../lib/utils';
import { liftHeading, type ReadingLanguage } from '../reading';
import { MissalBlock } from './MissalBlock';
import { ReadingText } from './ReadingPreferences';
import { Text } from './ui/text';

export type Language = ReadingLanguage | 'both';

function ParallelText({ part, wide }: { part: Part; wide: boolean }) {
	const { lines: la, title } = liftHeading(part, 'la');
	const latin = title === part.title ? 'Latin' : 'Latin · ' + title;
	const { lines: en } = liftHeading(part, 'en');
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
						<View key={lang} {...inLanguage(lang)} className={cn('gap-1', wide && 'min-w-0 flex-1')}>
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
	const { title, lines } = liftHeading(part, language === 'la' ? 'la' : 'en');
	return (
		<View className="gap-3" accessibilityLiveRegion="polite">
			<Text role="heading" aria-level={2} className="font-heading text-[32px] leading-[36px]">{title}</Text>
			<ReadingText>
				{language === 'both' ? <ParallelText part={part} wide={wide} /> : (
					<View {...inLanguage(language)}>
						{lines.length ? <MissalBlock lines={lines} withInitial /> : (
							<Text className="text-[18px] text-muted-foreground">No {language === 'la' ? 'Latin' : 'English'} text for this section.</Text>
						)}
					</View>
				)}
			</ReadingText>
		</View>
	);
}
