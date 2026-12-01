import { useLocation } from 'react-router';
import { Notice } from '~/components/notice';

/** A section not built yet. It sits inside the layout, so the header keeps the day and its ribbon like every page. */
export function meta() {
	return [{ title: 'Still being made · Oremus' }];
}

/** The way on is the same day's readings; the header's own Today button already goes back to today. */
export default function Coming() {
	const { search } = useLocation();
	return <Notice title="Still being made" text="This part of Oremus is not ready yet." to={`/${search}`} action="Read the day's Gospel" />;
}
