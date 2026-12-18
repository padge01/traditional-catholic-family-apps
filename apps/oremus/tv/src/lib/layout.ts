import { useWindowDimensions } from 'react-native';

/** From this width the phone and web pages lay out side by side, as on a computer. */
export const WIDE = 950;

export const useWide = () => useWindowDimensions().width >= WIDE;
