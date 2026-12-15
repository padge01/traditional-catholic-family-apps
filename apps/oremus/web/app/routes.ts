import { type RouteConfig, index, route } from '@react-router/dev/routes';

export default [
	index('routes/today.tsx'),
	route('rosary', 'routes/rosary.tsx'),
	route('mass', 'routes/mass.tsx'),
	route('office', 'routes/office.tsx'),
	route('prayers', 'routes/prayers.tsx'),
	route('calendar', 'routes/calendar.tsx'),
	route('about', 'routes/about.tsx'),
	route('jesse-tree', 'routes/jesse-tree.tsx')
] satisfies RouteConfig;
