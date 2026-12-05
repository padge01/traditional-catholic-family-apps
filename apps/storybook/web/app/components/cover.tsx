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
 * A printed picture-book cover, shown whole (its title and the line at its foot are part of it) in a 3:4 frame on the
 * leaf, at its own proportions.
 */
export function BookCover({ path, width, height, className, eager = false }: { path: string; width: number; height: number; className?: string; eager?: boolean }) {
	// A cover taller than the frame fills its height; a wider one, its width.
	const tall = width / height < 3 / 4;
	return (
		<span className={cn('flex aspect-[3/4] items-center justify-center', className)}>
			<img
				src={mediaUrl(path)}
				alt=""
				width={width}
				height={height}
				style={{ aspectRatio: `${width} / ${height}` }}
				loading={eager ? 'eager' : 'lazy'}
				decoding="async"
				className={cn('cover-print block rounded-sm bg-muted object-cover shadow-lift', tall ? 'h-full w-auto' : 'h-auto w-full')}
			/>
		</span>
	);
}
