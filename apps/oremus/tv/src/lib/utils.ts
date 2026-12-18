import { clsx, type ClassValue } from 'clsx';
import { extendTailwindMerge } from 'tailwind-merge';
import SIZES from '../type-scale.json';

// The phone and web text sizes (tailwind.config.js) are named, so a size and a colour on one line must both be kept.
const twMerge = extendTailwindMerge({ extend: { classGroups: { 'font-size': [{ text: Object.keys(SIZES) }] } } });

export function cn(...inputs: ClassValue[]) {
	return twMerge(clsx(inputs));
}
