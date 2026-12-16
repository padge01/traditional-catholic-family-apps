import { useEffect, useRef, useState } from 'react';
import { cn } from '~/lib/utils';

type ArtworkProps = { src: string; alt: string; width: number; height: number; className: string; loading?: 'lazy' | 'eager' };

/** How long to wait before trying a picture a second time, after a dropped or busy connection. */
const RETRY_MS = 1500;

export function Artwork({ src, alt, width, height, className, loading }: ArtworkProps) {
	const [failed, setFailed] = useState<string>();
	const [attempt, setAttempt] = useState(0);
	const retried = useRef<string>(undefined);
	useEffect(() => {
		if (failed !== src) return;
		// After two failures the picture waits for the connection to come back, then tries again.
		const again = () => {
			setFailed(undefined);
			setAttempt((n) => n + 1);
		};
		window.addEventListener('online', again);
		return () => window.removeEventListener('online', again);
	}, [failed, src]);
	function onError() {
		if (retried.current === src) {
			setFailed(src);
			return;
		}
		retried.current = src;
		setTimeout(() => setAttempt((n) => n + 1), RETRY_MS);
	}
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
	return <img key={`${src}#${attempt}`} src={src} alt={alt} width={width} height={height} loading={loading} className={className} onError={onError} />;
}
