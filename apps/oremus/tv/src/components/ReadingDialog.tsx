import * as Dialog from '@rn-primitives/dialog';
import type { ReactNode } from 'react';
import { View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Action } from './ui/action';

/** Reading lists and full-screen paintings share a close button and safe area. */
export function ReadingDialog({ title, description, full, children }: {
	title: string;
	description: string;
	full?: boolean;
	children: ReactNode;
}) {
	return (
		<Dialog.Portal>
			<Dialog.Overlay focusable={false} className="absolute inset-0 bg-overlay" />
			<Dialog.Content className={full ? 'absolute inset-0 bg-background' : 'absolute inset-0 mx-auto w-full max-w-[580px] bg-background'}>
				<SafeAreaView className="flex-1">
					<View className="flex-row items-center justify-between gap-3 border-b border-border px-4 py-2">
						<View className="flex-1">
							<Dialog.Title className="font-heading text-heading text-foreground">{title}</Dialog.Title>
							<Dialog.Description className="font-sans text-label text-rubric">{description}</Dialog.Description>
						</View>
						<Dialog.Close asChild accessibilityLabel="Close"><Action variant="ghost" icon="close" className="px-0" /></Dialog.Close>
					</View>
					{children}
				</SafeAreaView>
			</Dialog.Content>
		</Dialog.Portal>
	);
}
