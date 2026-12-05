import { type RouteConfig, index, route } from '@react-router/dev/routes';

export default [
	index('routes/home.tsx'),
	route('shelf/:id', 'routes/shelf.tsx'),
	route('book/:slug', 'routes/book.tsx'),
	route('listen', 'routes/listen.tsx'),
	route('listen/:id', 'routes/audiobook.tsx')
] satisfies RouteConfig;
