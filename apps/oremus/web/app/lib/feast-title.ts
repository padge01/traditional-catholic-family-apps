/**
 * The type size for a feast's name in the computer's header, where it has one line of fixed height: of the 561 names from
 * 2026 to 2040 all but six fit at full size. Those six step down by their length, and the one longest (92 letters, on
 * 28 July) takes two short lines in the same height. e2e/header.spec.ts tries every name the calendar holds.
 */
export function titleSize(name: string) {
	if (name.length > 80) return 'text-[1.25rem]';
	if (name.length > 70) return 'text-[1.375rem]';
	if (name.length > 60) return 'text-[1.5rem]';
	return 'text-[1.875rem]';
}
