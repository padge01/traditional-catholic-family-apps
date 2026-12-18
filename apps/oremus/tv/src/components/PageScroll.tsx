import { useEffect, useLayoutEffect, useRef, type ComponentProps, type ComponentRef, type RefObject } from 'react';
import { Platform, ScrollView, View } from 'react-native';
import { cn } from '../lib/utils';

/** The scrolling element can be measured at once, in a browser and on a phone alike. */
type Measured = { getBoundingClientRect?: () => DOMRect };

/** Where each page was last left, and on which day, month or category. */
const left = new Map<string, { place: string; y: number }>();

/**
 * The part of a page that scrolls. A page that names its `place` opens where it was left when someone comes back to
 * the same place (Today after the Mass, the prayers after one prayer). Otherwise it opens at its top, or with its
 * `start` (the calendar's chosen day) in view. In a browser it is what "Skip to the page" leads to, and it takes focus
 * when nothing else has it, so Space and Page Down scroll it.
 */
export function PageScroll({ keep, place = '', start, className, ...props }: ComponentProps<typeof ScrollView> & {
	keep?: string;
	place?: string;
	start?: RefObject<ComponentRef<typeof View> | null>;
}) {
	const scroll = useRef<ComponentRef<typeof ScrollView>>(null);
	const saved = keep ? left.get(keep) : undefined;
	const target = useRef(saved?.place === place ? saved.y : 0);
	const opened = useRef(Date.now());
	// A picture may still be taking its room, so the place is found again as the page grows, only while it opens.
	const restore = () => {
		if (target.current && Date.now() - opened.current < 1500) scroll.current?.scrollTo({ y: target.current, animated: false });
	};
	useLayoutEffect(() => {
		const from = start?.current?.getBoundingClientRect();
		const page = (scroll.current as Measured | null)?.getBoundingClientRect?.();
		if (!target.current && from && page && from.bottom > page.bottom) target.current = from.top - page.top - page.height / 3;
		restore();
	}, []);
	useEffect(() => {
		if (keep) left.set(keep, { place, y: target.current });
		if (Platform.OS === 'web' && (!document.activeElement || document.activeElement === document.body)) {
			document.getElementById('main')?.focus({ preventScroll: true });
		}
	}, []);
	return (
		<ScrollView ref={scroll} id="main" role="main" tabIndex={-1} className={cn('web:outline-none web:[overflow-anchor:none]', className)} scrollEventThrottle={100}
			onContentSizeChange={restore}
			onScroll={keep ? event => { left.set(keep, { place, y: event.nativeEvent.contentOffset.y }); } : undefined} {...props} />
	);
}
