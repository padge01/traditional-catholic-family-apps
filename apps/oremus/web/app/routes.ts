import { type RouteConfig, index, route } from '@react-router/dev/routes';
import { COMING } from './lib/sections';

export default [
	index('routes/today.tsx'),
	route('rosary', 'routes/rosary.tsx'),
	route('mass', 'routes/mass.tsx'),
	route('prayers', 'routes/prayers.tsx'),
	route('calendar', 'routes/calendar.tsx'),
	route('jesse-tree', 'routes/jesse-tree.tsx'),
	...COMING.map((s) => route(s, 'routes/coming.tsx', { id: `coming-${s}` }))
] satisfies RouteConfig;
