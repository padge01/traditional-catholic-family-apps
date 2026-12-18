/** On a phone or TV app everything is already on the device; only the website keeps days for use offline. */
export type OfflineState = 'preparing' | 'ready' | 'unavailable';

export function useOffline(_date: string): OfflineState {
	return 'unavailable';
}
