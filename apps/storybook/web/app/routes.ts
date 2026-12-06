import { type RouteConfig, index, route } from '@react-router/dev/routes';

export default [
	index('routes/home.tsx'),
	route('book/:slug', 'routes/book.tsx'),
	route('music', 'routes/listen.tsx'),
	route('listen', 'routes/listen.tsx', { id: 'routes/listen-alias' }),
	route('listen/:id', 'routes/audiobook.tsx')
] satisfies RouteConfig;
