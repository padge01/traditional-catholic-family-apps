import * as DialogPrimitive from '@rn-primitives/dialog';
import { createContext, useContext, useEffect, type ReactNode } from 'react';
import { Platform, View } from 'react-native';
import { SpatialNavigationRoot, useLockSpatialNavigation } from 'react-tv-space-navigation';
import { subscribeBack } from '../../lib/remote';
import { cn } from '../../lib/utils';
import { PaperBackground } from '../Paper';
import { Text } from './text';

/** Provides the 16:9 TV stage DOM element on web preview so Radix Dialog portals cleanly inside the TV screen. */
export const StagePortalContext = createContext<HTMLElement | null>(null);

function DialogFocusScope({ onClose, children }: { onClose: () => void; children: ReactNode }) {
	const { lock, unlock } = useLockSpatialNavigation();

	useEffect(() => {
		lock();
		// Clear any real browser focus so Enter/OK inside the dialog only activates LRUD's focused node (never a stale DOM button).
		if (Platform.OS === 'web' && typeof document !== 'undefined' && document.activeElement instanceof HTMLElement) {
			document.activeElement.blur();
		}
		const unsubBack = subscribeBack(() => {
			onClose();
			return true;
		});
		return () => {
			unsubBack();
			unlock();
		};
	}, [lock, unlock, onClose]);

	return <SpatialNavigationRoot isActive>{children}</SpatialNavigationRoot>;
}

export interface TVDialogProps {
	open: boolean;
	onOpenChange: (open: boolean) => void;
	title?: string;
	headerRight?: ReactNode;
	children: ReactNode;
	contentClassName?: string;
	/** Gallery overlays (e.g. full-screen art) force dark backdrop; menus inherit Evening / Day pages. */
	backdrop?: 'paper' | 'dark';
}

/**
 * Real accessible modal built on `@rn-primitives/dialog` + `@rn-primitives/portal` + `react-tv-space-navigation`:
 * - Locks the underlying screen's LRUD spatial navigator while open and mounts its own active `SpatialNavigationRoot`.
 * - Suppresses Radix's web auto-focus and Escape double-handling so LRUD + `subscribeBack` stay the single source of truth.
 * - Strictly clamped (`absolute inset-0 overflow-hidden`) so nothing ever spills outside the 1280×720 TV stage.
 */
export function TVDialog({
	open,
	onOpenChange,
	title,
	headerRight,
	children,
	contentClassName,
	backdrop = 'paper'
}: TVDialogProps) {
	const stageContainer = useContext(StagePortalContext);
	const isDarkBackdrop = backdrop === 'dark';

	const inner = (
		<View className={cn('h-full w-full flex-1 justify-between overflow-hidden px-10 py-8', contentClassName)}>
			{(title || headerRight) && (
				<View className="flex-row items-center justify-between gap-4">
					{title ? (
						<DialogPrimitive.Title asChild>
							<Text className="font-heading text-[34px] text-foreground">{title}</Text>
						</DialogPrimitive.Title>
					) : (
						<View />
					)}
					{headerRight}
				</View>
			)}
			{children}
		</View>
	);

	return (
		<DialogPrimitive.Root open={open} onOpenChange={onOpenChange}>
			{open && (
				<DialogPrimitive.Portal
					hostName="tv-stage"
					container={Platform.OS === 'web' ? stageContainer : undefined}
				>
					<DialogPrimitive.Overlay
						closeOnPress={false}
						className={cn('absolute inset-0 z-50 h-full w-full overflow-hidden', isDarkBackdrop ? 'dark bg-overlay' : 'bg-background')}
					>
						<DialogFocusScope onClose={() => onOpenChange(false)}>
							<DialogPrimitive.Content
								onOpenAutoFocus={(e) => e.preventDefault()}
								onCloseAutoFocus={(e) => e.preventDefault()}
								onEscapeKeyDown={(e) => {
									// Prevent Radix from closing first and letting window Escape bubble into Rosary's Back handler.
									e.preventDefault();
								}}
								onInteractOutside={(e) => e.preventDefault()}
								className={cn(
									'absolute inset-0 h-full w-full overflow-hidden',
									isDarkBackdrop ? 'dark bg-overlay' : 'bg-background'
								)}
							>
								{isDarkBackdrop ? inner : <PaperBackground>{inner}</PaperBackground>}
							</DialogPrimitive.Content>
						</DialogFocusScope>
					</DialogPrimitive.Overlay>
				</DialogPrimitive.Portal>
			)}
		</DialogPrimitive.Root>
	);
}
