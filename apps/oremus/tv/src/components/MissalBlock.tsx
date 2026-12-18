import { View } from 'react-native';
import type { Line } from '@oremus/content/schema';
import { cn } from '../lib/utils';
import { DropCapText } from './DropCapText';
import { Text } from './ui/text';

/** One printed Missal line's words, with `{{ }}` set in red (in a rubric, set in ink). */
function RichLine({ text, rubric }: { text: string; rubric?: boolean }) {
	const parts = text.split(/\{\{(.*?)\}\}/);
	return (
		<>
			{parts.map((part, i) =>
				i % 2 ? (
					<Text key={i} className={rubric ? 'text-foreground' : 'text-rubric'}>
						{part}
					</Text>
				) : (
					part
				)
			)}
		</>
	);
}

/**
 * Prints Missal lines as Divinum Officium gives them (text, headings, rubrics, ℣./℟. marks, lines set apart), shared by
 * Today's Gospel and the Mass of the Day. `withInitial` opens the first plain line with the gilded
 * initial. `text` sets the size of the words.
 */
export function MissalBlock({ lines, withInitial, text = 'text-[21px] leading-[31px]' }: { lines: Line[]; withInitial?: boolean; text?: string }) {
	const firstBodyIndex = withInitial
		? lines.findIndex((l) => typeof l === 'string' || (Array.isArray(l) && l[0] === 'i'))
		: -1;
	const firstTextIndex =
		firstBodyIndex >= 0 && typeof lines[firstBodyIndex] === 'string' && !(lines[firstBodyIndex] as string).includes('{{')
			? firstBodyIndex
			: -1;
	return (
		<View className="gap-2.5">
			{lines.map((l, i) => {
				if (l === 0) return null;
				if (typeof l === 'string') {
					if (i === firstTextIndex) {
						return <DropCapText key={i} text={l} className={text} />;
					}
					return (
						<Text key={i} className={cn(text, 'text-foreground')}>
							<RichLine text={l} />
						</Text>
					);
				}
				if (l[0] === 'r') {
					return (
						<Text key={i} className="text-[18px] leading-[26px] text-rubric">
							<RichLine text={l[1]} rubric />
						</Text>
					);
				}
				if (l[0] === 'm') {
					return (
						<Text key={i} className={cn(text, 'text-foreground')}>
							<Text className="text-rubric">{l[1]} </Text>
							<RichLine text={l[2]} />
						</Text>
					);
				}
				if (l[0] === 'h') {
					return (
						<Text key={i} className="text-[18px] leading-[26px] text-rubric">
							<RichLine text={l.slice(1).join(' ')} rubric />
						</Text>
					);
				}
				return (
					<Text key={i} className={cn(text, 'text-foreground')}>
						<RichLine text={l[1]} />
					</Text>
				);
			})}
		</View>
	);
}
