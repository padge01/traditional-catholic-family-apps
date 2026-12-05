import { usePlayer } from '~/audio/player';
import { Cover } from '~/components/cover';
import { Scrubber } from '~/components/player/scrubber';
import { RepeatChooser } from '~/components/player/repeat-chooser';
import { SleepTimer } from '~/components/player/sleep-timer';
import { Transport } from '~/components/player/transport';
import { Sheet, SheetContent, SheetDescription, SheetTitle } from '~/components/ui/sheet';

/** The music's full controls, opened from the mini-player: the piece, the bar, the buttons, repeat and the sleep timer. */
export function NowPlayingSheet({ open, onOpenChange }: { open: boolean; onOpenChange: (open: boolean) => void }) {
	const player = usePlayer();
	const { program, track } = player;
	return (
		<Sheet open={open} onOpenChange={onOpenChange}>
			<SheetContent side="bottom" className="max-h-[92dvh] gap-0 overflow-y-auto border-t-[3px] border-double border-gold bg-paper pb-safe">
				{program && track && (
					<div className="mx-auto flex w-full max-w-xl flex-col gap-4 px-4 pt-5 pb-6">
						<div className="flex items-center gap-4 pr-10">
							<Cover path={track.cover ?? program.cover} className="size-20 shrink-0 rounded-sm" />
							<div className="min-w-0">
								<SheetTitle className="font-sans text-xl leading-tight font-normal text-foreground">{track.title}</SheetTitle>
								<SheetDescription className="text-base">
									{program.kind === 'music' ? `Music · ${player.index + 1} of ${program.tracks.length}` : program.title}
								</SheetDescription>
							</div>
						</div>
						<Scrubber />
						<Transport unit={program.kind === 'audiobook' ? 'chapter' : 'piece'} />
						{program.kind === 'music' && (
							<section aria-label="Repeat" className="flex flex-col gap-2">
								<RepeatChooser />
							</section>
						)}
						<SleepTimer unit={program.kind === 'audiobook' ? 'chapter' : 'piece'} />
					</div>
				)}
			</SheetContent>
		</Sheet>
	);
}
