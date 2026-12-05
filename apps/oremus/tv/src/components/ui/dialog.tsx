import * as DialogPrimitive from '@rn-primitives/dialog';
import { createContext, useContext, useEffect, type ReactNode } from 'react';
import { Platform, View } from 'react-native';
import { SpatialNavigationRoot, useLockSpatialNavigation } from 'react-tv-space-navigation';
import { subscribeBack } from '../../lib/remote';
import { cn } from '../../lib/utils';
import { Text } from './text';

/** Provides the 16:9 TV stage DOM element on web preview so Radix Dialog portals cleanly inside the TV screen. */
export const StagePortalContext = createContext<HTMLElement | null>(null);

function DialogFocusScope({ onClose, children }: { onClose: () => void; children: ReactNode }) {
	const { lock, unlock } = useLockSpatialNavigation();

	useEffect(() => {
		lock();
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
}

/**
 * Real accessible modal built on `@rn-primitives/dialog` + `@rn-primitives/portal` + `react-tv-space-navigation`:
 * - Locks the underlying screen's LRUD spatial navigator while open.
 * - Mounts its own active `SpatialNavigationRoot` so D-pad stays strictly inside the dialog.
 * - Applies `dark` tokens inside the dark evening overlay so text and focus rings always have full contrast.
 */
export function TVDialog({ open, onOpenChange, title, headerRight, children, contentClassName }: TVDialogProps) {
	const stageContainer = useContext(StagePortalContext);

	return (
		<DialogPrimitive.Root open={open} onOpenChange={onOpenChange}>
			{open && (
				<DialogPrimitive.Portal
					hostName="tv-stage"
					container={Platform.OS === 'web' ? stageContainer : undefined}
				>
					<DialogPrimitive.Overlay
						closeOnPress={false}
						className="dark absolute inset-0 z-50 bg-overlay"
					>
						<DialogFocusScope onClose={() => onOpenChange(false)}>
							<DialogPrimitive.Content
								onEscapeKeyDown={(e) => {
									e.preventDefault();
									onOpenChange(false);
								}}
								onInteractOutside={(e) => e.preventDefault()}
								className={cn('dark h-full w-full flex-1 justify-between bg-overlay p-10', contentClassName)}
							>
								{(title || headerRight) && (
									<View className="flex-row items-center justify-between gap-4">
										{title ? (
											<DialogPrimitive.Title asChild>
												<Text className="font-heading text-[36px] text-foreground">{title}</Text>
											</DialogPrimitive.Title>
										) : (
											<View />
										)}
										{headerRight}
									</View>
								)}
								{children}
							</DialogPrimitive.Content>
						</DialogFocusScope>
					</DialogPrimitive.Overlay>
				</DialogPrimitive.Portal>
			)}
		</DialogPrimitive.Root>
	);
}
