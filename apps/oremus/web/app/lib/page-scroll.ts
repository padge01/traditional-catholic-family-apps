/**
 * The page scrolls in its own frame (root.tsx), never the window: on an iPhone a scrolling window blurs whatever
 * passes under the status bar. React Router's ScrollRestoration only moves the window, so the frame's scroll is kept
 * here, the same way: a new page opens at its top, or at the part its address names after #; Back and Forward return
 * to where that page was left; a step within a page (a navigation that replaces the address: a Rosary part, a Mass's
 * part) stays where the reader is, unless it carries TO_TOP.
 */
import { useEffect, useLayoutEffect, useRef } from 'react';
import { useLocation, useNavigationType } from 'react-router';

export const PAGE_ID = 'page';

/** The element the page scrolls in, for whatever must bring part of the page into view. */
export const pageScroller = () => document.getElementById(PAGE_ID);

/** A Link's `state` for a step within a page that should still open at the top (the Prayers' Previous and Next). */
export const TO_TOP = { toTop: true } as const;

export function usePageScroll() {
	const location = useLocation();
	const type = useNavigationType();
	const seen = useRef(new Map<string, number>());
	const current = useRef(location.key);

	// Where each page was left, by its place in the history.
	useEffect(() => {
		const el = pageScroller();
		if (!el) return;
		const keep = () => seen.current.set(current.current, el.scrollTop);
		el.addEventListener('scroll', keep, { passive: true });
		return () => el.removeEventListener('scroll', keep);
	}, []);

	useLayoutEffect(() => {
		current.current = location.key;
		const el = pageScroller();
		if (!el) return;
		if (!document.activeElement || document.activeElement === document.body) el.focus({ preventScroll: true });
		const toTop = (location.state as { toTop?: boolean } | null)?.toTop;
		const target = location.hash && document.getElementById(decodeURIComponent(location.hash.slice(1)));
		if (type === 'POP') el.scrollTop = seen.current.get(location.key) ?? 0;
		else if (target) target.scrollIntoView();
		else if (type === 'PUSH' || toTop) el.scrollTop = 0;
	}, [location.key]);
}
