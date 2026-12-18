import { ScrollViewStyleReset, useServerDocumentContext } from 'expo-router/html';
import type { PropsWithChildren } from 'react';

export default function Document({ children }: PropsWithChildren) {
	const { htmlAttributes, bodyAttributes, headNodes, bodyNodes } = useServerDocumentContext();
	const base = process.env.EXPO_BASE_URL ?? '';
	return (
		<html lang="en" {...htmlAttributes}>
			<head>
				<meta charSet="utf-8" />
				<meta name="viewport" content="width=device-width, initial-scale=1, shrink-to-fit=no" />
				<title>Oremus</title>
				<meta name="description" content="Traditional Catholic family prayer, the Rosary, the Mass and all eight hours of the Divine Office." />
				<link rel="icon" href={`${base}/favicon.ico`} />
				<link rel="apple-touch-icon" href={`${base}/apple-touch-icon.png`} />
				<ScrollViewStyleReset />
				{headNodes}
			</head>
			<body {...bodyAttributes}>{children}{bodyNodes}</body>
		</html>
	);
}
