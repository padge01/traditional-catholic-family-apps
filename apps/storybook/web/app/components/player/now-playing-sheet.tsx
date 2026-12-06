import { XIcon } from 'lucide-react';
import { usePlayer } from '~/audio/player';
import { Cover } from '~/components/cover';
import { RepeatChooser } from '~/components/player/repeat-chooser';
import { Scrubber } from '~/components/player/scrubber';
import { SleepTimer } from '~/components/player/sleep-timer';
import { Transport } from '~/components/player/transport';
import { Button } from '~/components/ui/button';
import { Drawer, DrawerClose, DrawerContent, DrawerDescription, DrawerHeader, DrawerTitle } from '~/components/ui/drawer';

/** The music's full controls, opened from the mini-player in a swipeable Base UI Drawer. */
export function NowPlayingSheet({ open, onOpenChange }: { open: boolean; onOpenChange: (open: boolean) => void }) {
	const player = usePlayer();
	const { program, track } = player;
	return (
		<Drawer open={open} onOpenChange={onOpenChange} swipeDirection="down" showSwipeHandle>
			<DrawerContent className="mx-auto w-full max-w-2xl border-t-[3px] border-x border-double border-t-gold border-x-border bg-paper pb-safe shadow-lift-high data-[swipe-direction=down]:rounded-t-2xl">
				{program && track && (
					<div className="mx-auto flex w-full max-w-xl flex-col gap-4 overflow-y-auto px-4 pt-2 pb-6">
						<DrawerHeader className="relative flex-row items-center gap-4 p-0 pr-10 text-left">
							<Cover path={track.cover ?? program.cover} className="size-20 shrink-0 rounded-md" />
							<div className="min-w-0">
								<DrawerTitle className="font-sans text-xl leading-tight font-normal text-foreground">{track.title}</DrawerTitle>
								<DrawerDescription className="text-base">
									{program.kind === 'music' ? `Music · ${player.index + 1} of ${program.tracks.length}` : program.title}
								</DrawerDescription>
							</div>
							<DrawerClose render={<Button variant="ghost" size="icon-sm" className="absolute top-0 right-0" />}>
								<XIcon />
								<span className="sr-only">Close</span>
							</DrawerClose>
						</DrawerHeader>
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
			</DrawerContent>
		</Drawer>
	);
}
