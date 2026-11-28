import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

/** Joins class values and lets the later Tailwind utility win (`cn('px-4', big && 'px-6')`). */
export function cn(...inputs: ClassValue[]): string {
	return twMerge(clsx(inputs));
}

export type { ClassValue };
