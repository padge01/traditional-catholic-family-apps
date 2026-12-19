import { useEffect, useRef } from 'react';
import type { RangeProps } from './range';

// The browser's range input supports clicks, drags released outside the bar, keyboard steps, Home/End and screen readers.
// React's `onChange` listens to `input` (continuous while dragging); the native `change` event fires once on commit.
export function Range({ label, min = 0, max, value, text, disabled, onChange, onDone, onCancel }: RangeProps) {
	const inputRef = useRef<HTMLInputElement>(null);
	const onDoneRef = useRef(onDone);
	onDoneRef.current = onDone;

	useEffect(() => {
		const el = inputRef.current;
		if (!el) return;
		const commit = () => onDoneRef.current?.(el.valueAsNumber);
		el.addEventListener('change', commit);
		return () => el.removeEventListener('change', commit);
	}, []);

	return <input ref={inputRef} type="range" aria-label={label} aria-valuetext={text} min={min} max={max} step={1} value={value} disabled={disabled}
		style={{ flex: 1, width: '100%', minWidth: 0, height: 44, margin: 0, accentColor: 'var(--rubric)', opacity: disabled ? 0.4 : 1 }}
		onChange={event => onChange(event.currentTarget.valueAsNumber)} onPointerCancel={() => onCancel?.()} />;
}
