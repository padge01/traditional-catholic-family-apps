import Slider from '@react-native-community/slider';
import { useUnstableNativeVariable } from 'nativewind';

export type VolumeProps = { level: number; onChange: (level: number) => void };

export function ChantVolume({ level, onChange }: VolumeProps) {
	const color = useUnstableNativeVariable('--rubric');
	return <Slider accessibilityLabel="Chant volume" style={{ flex: 1, height: 44 }}
		minimumTrackTintColor={color} thumbTintColor={color}
		minimumValue={8} maximumValue={100} step={1} value={level} onValueChange={onChange} />;
}
