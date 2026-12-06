import { AudioLines, Pause, Play, Repeat } from 'lucide-react';
import type { Route } from './+types/listen';
import { usePlayer } from '~/audio/player';
import { MUSIC_ID, musicProgram } from '~/audio/programs';
import { Cover } from '~/components/cover';
import { RepeatChooser } from '~/components/player/repeat-chooser';
import { SleepTimer } from '~/components/player/sleep-timer';
import { Badge } from '~/components/ui/badge';
import { Card, CardContent } from '~/components/ui/card';
import { requireCatalog, type MusicTrack } from '~/lib/content';
import { length } from '~/lib/format';
import { cn } from '~/lib/utils';

export async function clientLoader() {
	const catalog = await requireCatalog();
	return { music: catalog.listen.music };
}

export const meta: Route.MetaFunction = () => [{ title: 'Music · Storybook' }];

/** Music: calm bedtime pieces that play at a press, with repeat and the sleep timer. */
export default function MusicPage({ loaderData }: Route.ComponentProps) {
	const { music } = loaderData;
	return (
		<main id="main" className="mx-auto flex w-full max-w-6xl flex-col gap-6 px-4 pt-5 pb-10 sm:px-6 sm:pt-8">
			<h1 className="sr-only">Music</h1>
			<MusicList music={music} />
		</main>
	);
}

/** The music: one press plays a piece, and the rest follow it round. The one playing is marked in words and by an icon. */
function MusicList({ music }: { music: MusicTrack[] }) {
	const player = usePlayer();
	const current = player.program?.kind === 'music' && player.program.id === MUSIC_ID ? player.index : -1;
	return (
		<div className="flex flex-col gap-6">
			<ul className="grid grid-cols-1 gap-3 sm:grid-cols-2" aria-label="Music">
				{music.map((m, i) => {
					const isCurrent = i === current;
					return (
						<li key={m.id} className="flex min-w-0">
							<button
								type="button"
								onClick={() => (isCurrent ? player.toggle() : player.load(musicProgram(music), i, { play: true }))}
								aria-label={isCurrent && player.playing ? `Pause ${m.title}` : `Play ${m.title}`}
								className="group flex w-full min-w-0 text-left focus-visible:outline-none"
								data-testid="music-track"
							>
								<Card
									className={cn(
										'w-full gap-0 rounded-xl border border-border bg-card p-3 shadow-lift ring-0 transition-all duration-150 group-hover:border-gold group-hover:shadow-lift-high group-focus-visible:ring-2 group-focus-visible:ring-ring',
										isCurrent && 'border-2 border-foreground'
									)}
								>
									<CardContent className="flex-row items-center gap-3 p-0">
										<Cover path={m.cover} className="size-16 shrink-0 rounded-md" />
										<div className="flex min-w-0 flex-1 flex-col">
											<span className="truncate text-lg leading-tight text-foreground">{m.title}</span>
											<span className="truncate text-[0.9375rem] text-muted-foreground">{m.subtitle}</span>
											<span className="flex items-center gap-1.5 text-sm text-muted-foreground">
												{length(m.duration)}
												{isCurrent && (
													<Badge variant="outline" className="gap-1 border-foreground text-foreground">
														<AudioLines aria-hidden="true" />
														{player.playing ? 'Playing' : 'Paused'}
													</Badge>
												)}
											</span>
										</div>
										<span className="flex size-11 shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground">
											{isCurrent && player.playing ? <Pause className="size-5" fill="currentColor" /> : <Play className="size-5 translate-x-px" fill="currentColor" />}
										</span>
									</CardContent>
								</Card>
							</button>
						</li>
					);
				})}
			</ul>
			{current >= 0 && (
				<Card className="rounded-xl border border-border bg-card p-4 shadow-lift ring-0">
					<CardContent className="grid gap-5 p-0 sm:grid-cols-2">
						<section aria-labelledby="repeat-title" className="flex flex-col gap-2">
							<h2 id="repeat-title" className="flex items-center gap-2 text-base text-muted-foreground">
								<Repeat className="size-4" aria-hidden="true" />
								Repeat
							</h2>
							<RepeatChooser />
						</section>
						<SleepTimer unit="piece" />
					</CardContent>
				</Card>
			)}
		</div>
	);
}
