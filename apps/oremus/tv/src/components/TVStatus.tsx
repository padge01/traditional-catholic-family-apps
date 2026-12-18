import { SpatialNavigationRoot } from 'react-tv-space-navigation';
import { useScreenFocus } from './ChantContext';
import { PaperBackground } from './Paper';
import { Button } from './ui/button';
import { Text } from './ui/text';

/** A TV screen still loading, or one that failed: a plain message and, on failure, Try again in focus. */
export function TVStatus({ failed, message = 'This day could not be loaded.', onRetry }: { failed: boolean; message?: string; onRetry: () => void }) {
	const isScreenFocused = useScreenFocus();
	return (
		<SpatialNavigationRoot isActive={isScreenFocused}>
			<PaperBackground className="items-center justify-center gap-6">
				<Text className="font-heading text-[34px] text-muted-foreground">{failed ? message : 'Oremus…'}</Text>
				{failed ? <Button variant="default" defaultFocus label="Try again" onPress={onRetry} /> : null}
			</PaperBackground>
		</SpatialNavigationRoot>
	);
}
