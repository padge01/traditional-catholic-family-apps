import type { Line } from '@oremus/content/schema';
import { cn } from '~/lib/utils';

/** A line's words; `{{ }}` marks those printed in red (in a rubric, those printed in ink). */
export function Rich({ text, rubric = false }: { text: string; rubric?: boolean }) {
	return text.split(/\{\{(.*?)\}\}/).map((part, i) =>
		i % 2 ? (
			<span key={i} className={rubric ? 'text-foreground not-italic' : 'text-rubric'}>
				{part}
			</span>
		) : (
			part
		)
	);
}

/**
 * The first line of a reading or story, opened with a gilded initial as a chapter is in a manuscript. The initial is drawn
 * at twice its 30 pixels whatever the page's scale, so its squares stay sharp.
 */
export function Initial({ text }: { text: string }) {
	const letter = /^[A-Za-z]/.test(text) ? text[0].toUpperCase() : undefined;
	if (!letter) return <Rich text={text} />;
	return (
		<>
			<img src={`${import.meta.env.BASE_URL}initials/${letter}.png`} alt="" width={60} height={60} className="float-left mt-1.5 mr-3 size-[60px] [image-rendering:pixelated]" />
			<span className="sr-only">{text[0]}</span>
			<Rich text={text.slice(1)} />
		</>
	);
}

/** Missal lines as the book prints them: text, rubrics in red italic, and ℣. ℟. marks in red. */
export function MissalText({ lines, initial = false, className }: { lines: Line[]; initial?: boolean; className?: string }) {
	const first = initial ? lines.findIndex((l) => typeof l === 'string') : -1;
	return (
		<div className={cn('flex flex-col gap-3', className)}>
			{lines.map((l, i) => {
				if (l === 0) return null;
				if (typeof l === 'string') return <p key={i}>{i === first ? <Initial text={l} /> : <Rich text={l} />}</p>;
				if (l[0] === 'r')
					return (
						<p key={i} className="text-[0.85em] text-rubric italic">
							<Rich text={l[1]} rubric />
						</p>
					);
				if (l[0] === 'm')
					return (
						<p key={i}>
							<span className="mr-1.5 text-rubric">{l[1]}</span>
							<Rich text={l[2]} />
						</p>
					);
				if (l[0] === 'h') return <p key={i} className="text-rubric">{l[1]}</p>;
				return (
					<p key={i}>
						<Rich text={l[1]} />
					</p>
				);
			})}
		</div>
	);
}
