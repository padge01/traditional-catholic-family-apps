import type { VolumeProps } from './ChantVolume';

// The browser's range input supports keyboard steps, Home/End and screen readers.
export function ChantVolume({ level, onChange }: VolumeProps) {
	return <input type="range" aria-label="Chant volume" min={8} max={100} step={1} value={level}
		style={{ flex: 1, minWidth: 0, height: 44, accentColor: 'var(--rubric)' }}
		onChange={event => onChange(event.currentTarget.valueAsNumber)} />;
}
