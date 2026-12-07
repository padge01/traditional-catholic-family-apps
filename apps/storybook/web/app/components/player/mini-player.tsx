import { useState } from 'react';
import { Link, useLocation } from 'react-router';
import { Moon, Pause, Play, X } from 'lucide-react';
import { usePlayer, useCurrentTime } from '~/audio/player';
import { MUSIC_ID } from '~/audio/programs';
import { Cover } from '~/components/cover';
import { NowPlayingSheet } from '~/components/player/now-playing-sheet';
import { useSleepStatus } from '~/components/player/sleep-timer';
import { Button } from '~/components/ui/button';

/** Whether the page shown is the one that already holds the player's full controls. */
function onOwnPage(programId: string, href: string, pathname: string) {
	return programId !== MUSIC_ID && href === pathname;
}

/**
 * The player docked at the foot of the app frame whenever something is loaded on another page: its picture, what it is,
 * play or pause, and a cross to put it away. A thin bar along its top shows how far it has played.
 */
export function MiniPlayer() {
	const player = usePlayer();
	const { pathname } = useLocation();
	const [sheet, setSheet] = useState(false);
	const { program, track } = player;
	const isGlobalMusic = program?.id === MUSIC_ID;
	const visible = Boolean(program && track && !onOwnPage(program.id, program.href, pathname));
	const sleep = useSleepStatus(program?.kind === 'audiobook' ? 'chapter' : 'piece');
	return (
		<>
			{visible && program && track && (
				<section
					aria-label="Now playing"
					className="relative z-40 shrink-0 border-t-[3px] border-double border-gold bg-paper pb-safe"
					data-testid="mini-player"
				>
					<Progress />
					<div className="mx-auto flex h-dock max-w-6xl items-center gap-3 px-3 sm:px-6">
						{(() => {
							const body = (
								<>
									<Cover path={track.cover ?? program.cover} className="size-12 shrink-0 rounded-sm" />
									<span className="flex min-w-0 flex-col text-left">
										<span className="truncate text-base leading-tight text-foreground">{program.kind === 'audiobook' ? program.title : track.title}</span>
										<span className="flex min-w-0 items-center gap-1.5 text-sm text-muted-foreground">
											{sleep && <Moon className="size-3.5 shrink-0" aria-label="Sleep timer on" />}
											<span className="truncate">
												{sleep ??
													(program.kind === 'audiobook'
														? `Chapter ${player.index + 1} · ${track.title}`
														: isGlobalMusic
															? 'Music'
															: program.subtitle)}
											</span>
										</span>
									</span>
								</>
							);
							const look = 'flex min-h-12 min-w-0 flex-1 items-center gap-3 rounded-md';
							return isGlobalMusic ? (
								<button type="button" className={look} onClick={() => setSheet(true)} aria-label={`${track.title}: open the player`}>
									{body}
								</button>
							) : (
								<Link to={program.href} className={look} aria-label={`${program.title}: back to the player`}>
									{body}
								</Link>
							);
						})()}
						<Button className="size-12 shrink-0 rounded-full p-0 [&_svg:not([class*=size-])]:size-6" aria-label={player.playing ? 'Pause' : 'Play'} onClick={player.toggle}>
							{player.playing ? <Pause fill="currentColor" /> : <Play fill="currentColor" className="translate-x-px" />}
						</Button>
						<Button variant="ghost" className="size-11 shrink-0 p-0 text-muted-foreground" aria-label="Stop and close the player" onClick={player.close}>
							<X />
						</Button>
					</div>
				</section>
			)}
			{isGlobalMusic && <NowPlayingSheet open={sheet && visible} onOpenChange={setSheet} />}
		</>
	);
}

/** How far it has played, as a thin rule (the full bar is on the player's own page). */
function Progress() {
	const player = usePlayer();
	const time = useCurrentTime();
	const duration = player.duration || player.track?.duration || 1;
	return (
		<div className="absolute inset-x-0 -top-[3px] h-[3px]" aria-hidden="true">
			<div className="h-full bg-primary" style={{ width: `${Math.min(100, (time / duration) * 100)}%` }} />
		</div>
	);
}
