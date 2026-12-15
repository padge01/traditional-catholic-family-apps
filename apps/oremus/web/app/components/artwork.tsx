import { useState } from 'react';
import { cn } from '~/lib/utils';

type ArtworkProps = { src: string; alt: string; width: number; height: number; className: string; loading?: 'lazy' | 'eager' };

export function Artwork({ src, alt, width, height, className, loading }: ArtworkProps) {
	const [failed, setFailed] = useState<string>();
	if (failed === src) {
		return (
			<span
				role={alt ? 'img' : undefined}
				aria-hidden={!alt}
				aria-label={alt ? `${alt} — picture unavailable` : undefined}
				style={{ aspectRatio: `${width}/${height}` }}
				className={cn(className, 'grid place-items-center bg-background p-2 text-center text-sm text-muted-foreground')}
			>
				Picture unavailable
			</span>
		);
	}
	return <img src={src} alt={alt} width={width} height={height} loading={loading} className={className} onError={() => setFailed(src)} />;
}
