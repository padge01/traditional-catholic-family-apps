import type { ReactNode } from 'react';
import { ImageBackground } from 'react-native';
import { cn } from '../lib/utils';

const grain = require('../../assets/grain.png');

/** The page's paper: vellum or evening plum-black with Oremus's subtle repeating grain. */
export function PaperBackground({ className, children }: { className?: string; children: ReactNode }) {
	return (
		<ImageBackground
			source={grain}
			resizeMode="repeat"
			imageStyle={{ opacity: 0.9 }}
			className={cn('flex-1 bg-background', className)}
		>
			{children}
		</ImageBackground>
	);
}
