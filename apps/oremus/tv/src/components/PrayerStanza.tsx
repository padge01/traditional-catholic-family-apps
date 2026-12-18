import { prayerStanzas } from '@oremus/content/prayers';
import { View } from 'react-native';
import { cn } from '../lib/utils';
import { DropCapText } from './DropCapText';
import { Text } from './ui/text';

/** "Artist · Title (where it is kept)" split into its parts for the frame caption and full-screen art view. */
export function splitCredit(credit: string): { by: string; work: string; kept?: string } {
	const [by = '', ...rest] = credit.split(' · ');
	const tail = rest.join(' · ');
	const m = /^(.*?)\s*\(([^)]+)\)$/.exec(tail);
	return m ? { by, work: m[1], kept: m[2] } : { by, work: tail || credit };
}

/** Renders one stanza from `@oremus/content/prayers`'s shared parser with ℣./℟. markers and optional gilded initial; `text` sets the size of the words. */
export function PrayerStanza({ stanza, dropCap, text = 'text-[21px] leading-[30px]' }: { stanza: string; dropCap: boolean; text?: string }) {
	const parsed = prayerStanzas(stanza)[0] ?? [];
	const plainOnly = parsed.every((line) => line.kind === 'text');

	if (dropCap && plainOnly) {
		return <DropCapText text={stanza} className={text} />;
	}

	return (
		<View className="gap-1">
			{parsed.map((line, i) => {
				if (line.kind === 'versicle') {
					return (
						<Text key={i} className={cn(text, 'text-foreground')}>
							<Text className="text-rubric">℣. </Text>
							{line.text}
						</Text>
					);
				}
				if (line.kind === 'response') {
					return (
						<Text key={i} className={cn(text, 'text-foreground')}>
							<Text className="text-rubric">℟. </Text>
							{line.text}
						</Text>
					);
				}
				if (line.kind === 'label') {
					return (
						<Text key={i} className="text-[19px] leading-[27px] text-rubric">
							{line.text}
						</Text>
					);
				}
				return (
					<Text key={i} className={cn(text, 'text-foreground')}>
						{line.text}
					</Text>
				);
			})}
		</View>
	);
}
