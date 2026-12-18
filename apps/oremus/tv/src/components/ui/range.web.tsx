import type { RangeProps } from './range';

// The browser's range input supports keyboard steps, Home/End and screen readers.
export function Range({ label, min = 0, max, value, text, disabled, onChange, onDone }: RangeProps) {
	const done = (event: { currentTarget: HTMLInputElement }) => onDone?.(event.currentTarget.valueAsNumber);
	return <input type="range" aria-label={label} aria-valuetext={text} min={min} max={max} step={1} value={value} disabled={disabled}
		style={{ flex: 1, width: '100%', minWidth: 0, height: 44, margin: 0, accentColor: 'var(--rubric)', opacity: disabled ? 0.4 : 1 }}
		onChange={event => onChange(event.currentTarget.valueAsNumber)} onPointerUp={done} onKeyUp={done} />;
}
