import { useWindowDimensions } from 'react-native';

/**
 * How the phone and web pages lay out. A tablet or computer has the full header; from 950 px it sets two columns. A phone
 * on its side gives its little height to the page: no header bar, the painting beside the words.
 */
export function useLayout() {
	const { width, height } = useWindowDimensions();
	const sideways = width > height && height < 500;
	return { width, height, sideways, full: !sideways && width >= 768, columns: !sideways && width >= 950 };
}
