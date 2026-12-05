import { AspectRatio } from '~/components/ui/aspect-ratio';
import { mediaUrl } from '~/lib/media';
import { cn } from '~/lib/utils';

/**
 * A cover or painting in a frame whose shape is fixed by the frame's own class (so nothing moves as it loads), filled
 * edge to edge (or, `whole`, shown entire within it). Covers are decoration beside their title, so they are silent to a screen reader.
 */
export function Cover({ path, className, eager = false, whole = false }: { path: string; className?: string; eager?: boolean; whole?: boolean }) {
	return (
		<span className={cn('block overflow-hidden bg-muted', className)}>
			<img src={mediaUrl(path)} alt="" loading={eager ? 'eager' : 'lazy'} decoding="async" className={cn('cover-print block size-full', whole ? 'object-contain' : 'object-cover')} />
		</span>
	);
}

/**
 * A printed picture-book cover, shown whole (its title and border are part of it) inside a uniform 3:4 matted frame
 * using shadcn's AspectRatio, so portrait and landscape covers align cleanly on every shelf.
 */
export function BookCover({
	path,
	width,
	height,
	compact = false,
	className,
	eager = false
}: {
	path: string;
	width: number;
	height: number;
	compact?: boolean;
	className?: string;
	eager?: boolean;
}) {
	return (
		<AspectRatio
			ratio={3 / 4}
			className={cn(
				'w-full overflow-hidden border border-border/70 bg-leaf shadow-lift',
				compact ? 'rounded-sm p-1 shadow-xs' : 'rounded-md p-1.5',
				className
			)}
		>
			<img
				src={mediaUrl(path)}
				alt=""
				width={width}
				height={height}
				loading={eager ? 'eager' : 'lazy'}
				decoding="async"
				className="cover-print block size-full object-contain object-center"
			/>
		</AspectRatio>
	);
}
