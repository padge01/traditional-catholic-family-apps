import type { ReactNode } from 'react';
import { Image, StyleSheet, View } from 'react-native';
import { cn } from '../lib/utils';

const grain = require('../../assets/grain.png');

/** The page's paper: vellum or evening plum-black with Oremus's subtle repeating grain. */
export function PaperBackground({ className, children }: { className?: string; children: ReactNode }) {
	return (
		<View className={cn('relative flex-1 bg-background', className)}>
			<Image
				source={grain}
				resizeMode="repeat"
				pointerEvents="none"
				accessible={false}
				style={[StyleSheet.absoluteFill, { width: '100%', height: '100%', opacity: 0.9 }]}
			/>
			{children}
		</View>
	);
}
