import { Pause, Play, RotateCcw, RotateCw, SkipBack, SkipForward } from 'lucide-react';
import { SKIP, usePlayer } from '~/audio/player';
import { Button } from '~/components/ui/button';
import { cn } from '~/lib/utils';

/**
 * The controls, big enough for a thumb in the dark: the chapter (or piece) before, back 15 seconds, play or pause,
 * on 15 seconds, the next. Every button says what it does to a screen reader; play and pause also by shape.
 */
export function Transport({ unit = 'chapter', className }: { unit?: 'chapter' | 'piece'; className?: string }) {
	const player = usePlayer();
	const count = player.program?.tracks.length ?? 0;
	const repeating = player.repeat === 'all';
	const side = 'size-12 p-0 text-foreground [&_svg:not([class*=size-])]:size-6';
	return (
		<div className={cn('flex items-center justify-center gap-2 sm:gap-4', className)}>
			<Button variant="ghost" className={side} aria-label={`Previous ${unit}`} onClick={player.previous} disabled={!player.track}>
				<SkipBack />
			</Button>
			<Button variant="ghost" className={cn(side, 'relative')} aria-label={`Back ${SKIP} seconds`} onClick={() => player.skip(-SKIP)} disabled={!player.track}>
				<RotateCcw />
				<span className="absolute text-[0.5625rem] font-bold" aria-hidden="true">{SKIP}</span>
			</Button>
			<Button
				className="size-16 rounded-full p-0 shadow-lift [&_svg:not([class*=size-])]:size-8"
				aria-label={player.playing ? 'Pause' : 'Play'}
				onClick={player.toggle}
				disabled={!player.track}
				data-testid="play-pause"
			>
				{player.playing ? <Pause fill="currentColor" /> : <Play fill="currentColor" className="translate-x-0.5" />}
			</Button>
			<Button variant="ghost" className={cn(side, 'relative')} aria-label={`On ${SKIP} seconds`} onClick={() => player.skip(SKIP)} disabled={!player.track}>
				<RotateCw />
				<span className="absolute text-[0.5625rem] font-bold" aria-hidden="true">{SKIP}</span>
			</Button>
			<Button
				variant="ghost"
				className={side}
				aria-label={`Next ${unit}`}
				onClick={player.next}
				disabled={!player.track || (!repeating && player.index >= count - 1)}
			>
				<SkipForward />
			</Button>
		</div>
	);
}
