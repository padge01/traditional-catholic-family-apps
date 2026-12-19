import Slider from '@react-native-community/slider';
import { useUnstableNativeVariable } from 'nativewind';

export type RangeProps = {
	label: string;
	min?: number;
	max: number;
	value: number;
	/** The value in words, for a screen reader. */
	text?: string;
	disabled?: boolean;
	onChange: (value: number) => void;
	/** The handle has been let go. */
	onDone?: (value: number) => void;
	/** A drag was cancelled without choosing a new value. */
	onCancel?: () => void;
};

/** A handle to drag along a line. */
export function Range({ label, min = 0, max, value, text, disabled, onChange, onDone }: RangeProps) {
	const color = useUnstableNativeVariable('--rubric');
	return <Slider accessibilityLabel={label} accessibilityValue={text ? { text } : undefined} style={{ flex: 1, height: 44 }}
		minimumTrackTintColor={color} thumbTintColor={color} disabled={disabled}
		minimumValue={min} maximumValue={max} step={1} value={value} onValueChange={onChange} onSlidingComplete={onDone} />;
}
