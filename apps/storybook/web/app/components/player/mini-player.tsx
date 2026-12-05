import { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router';
import { Moon, Pause, Play, X } from 'lucide-react';
import { usePlayer, useCurrentTime } from '~/audio/player';
import { Cover } from '~/components/cover';
import { NowPlayingSheet } from '~/components/player/now-playing-sheet';
import { useSleepStatus } from '~/components/player/sleep-timer';
import { Button } from '~/components/ui/button';

/** Whether the page shown is the one that already holds the player's full controls. */
function onOwnPage(href: string, pathname: string) {
	return !href.includes('?') && href === pathname;
}

/**
 * The player docked at the foot of every other page while something is loaded: its picture, what it is, play or
 * pause, and a cross to put it away. Pressing the picture or title goes back to the book (the music opens its full
 * controls). A thin bar along its top shows how far it has played.
 */
export function MiniPlayer() {
	const player = usePlayer();
	const { pathname } = useLocation();
	const [sheet, setSheet] = useState(false);
	const { program, track } = player;
	const visible = Boolean(program && track && !onOwnPage(program.href, pathname));
	const sleep = useSleepStatus(program?.kind === 'audiobook' ? 'chapter' : 'piece');
	// Its height, for anything else held at the foot of the page (the reader's controls sit just above it).
	useEffect(() => {
		document.documentElement.style.setProperty('--dock-h', visible ? 'calc(var(--spacing-dock) + 3px + env(safe-area-inset-bottom, 0px))' : '0px');
	}, [visible]);
	return (
		<>
			{/* Room at the foot of the page, so the player never covers its end. */}
			{visible && <div className="h-[calc(var(--spacing-dock)+3px+env(safe-area-inset-bottom,0px))]" aria-hidden="true" />}
			{visible && program && track && (
				<section aria-label="Now playing" className="fixed inset-x-0 bottom-0 z-40 border-t-[3px] border-double border-gold bg-paper pb-safe" data-testid="mini-player">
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
														: program.kind === 'music'
															? 'Music'
															: program.subtitle)}
											</span>
										</span>
									</span>
								</>
							);
							const look = 'flex min-h-12 min-w-0 flex-1 items-center gap-3 rounded-md';
							return program.kind === 'music' ? (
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
			{program?.kind === 'music' && <NowPlayingSheet open={sheet && visible} onOpenChange={setSheet} />}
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
