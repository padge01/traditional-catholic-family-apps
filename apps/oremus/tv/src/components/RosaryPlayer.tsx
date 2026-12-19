import { createContext, useContext, useState, type ReactNode, type Ref } from 'react';
import { View } from 'react-native';
import { formatAudioTime } from '../audio';
import { useRosaryAudio, type RosaryAudio, type RosaryAudioHandle, type RosaryAudioOptions } from '../lib/use-rosary-audio';
import { Action } from './ui/action';
import { Range } from './ui/range';
import { Text } from './ui/text';

type Player = RosaryAudio & { name: string | null; extraLabel: string | null; followTo: (seconds: number) => void };
const PlayerContext = createContext<Player | null>(null);

/** Holds the page's one Rosary recording, so that its button and its position can stand in different places. */
export function RosaryPlayer({ ref, extraLabel, followTo, children, ...options }: RosaryAudioOptions & {
	ref: Ref<RosaryAudioHandle>;
	extraLabel: string | null;
	/** Opens the bead a moved recording has reached. */
	followTo: (seconds: number) => void;
	children: ReactNode;
}) {
	const audio = useRosaryAudio(ref, options);
	return <PlayerContext.Provider value={{ ...audio, name: options.voice?.label ?? null, extraLabel, followTo }}>{children}</PlayerContext.Provider>;
}

/** Plays and pauses. The word stands beside the sign wherever there is room. */
export function PlayButton({ word, disabled }: { word: boolean; disabled: boolean }) {
	const { playing, action, name, togglePlay } = useContext(PlayerContext)!;
	return (
		<Action icon={name ? playing ? 'pause' : 'play' : 'mute'} iconClass="bg-rubric" disabled={disabled || !name} onPress={togglePlay}
			accessibilityLabel={name ? `${action} ${name}` : 'No recording chosen'} className={word ? 'min-w-[104px]' : undefined}>
			{word && (name ? action : 'Silent')}
		</Action>
	);
}

/** The recording's name, or why it cannot be heard, where there is no room for its position. */
export function RecordingName() {
	const { name, failed, extraLabel } = useContext(PlayerContext)!;
	return <Text numberOfLines={1} className="shrink text-label text-muted-foreground">{failed ? 'Audio unavailable' : extraLabel ?? name}</Text>;
}

/** Where the recording has reached: drag it to any bead, or step fifteen seconds. */
export function Position() {
	const { name, failed, extraLabel, current, duration, seek, seekBy, followTo } = useContext(PlayerContext)!;
	const [dragged, setDragged] = useState<number | null>(null);
	if (!name) return null;
	const at = dragged ?? Math.min(current, duration);
	const step = (delta: number) => {
		seekBy(delta);
		followTo(Math.max(0, current + delta));
	};
	return (
		<View className="min-w-0 flex-1 flex-row items-center gap-2">
			<View className="min-w-0 flex-1">
				<View className="h-6 justify-center">
					<Range label="Place in the recording" max={Math.max(1, Math.round(duration))} value={Math.round(at)} disabled={!duration}
						text={`${formatAudioTime(at)} of ${formatAudioTime(duration)}`} onChange={setDragged}
						onDone={seconds => { setDragged(null); seek(seconds); followTo(seconds); }}
						onCancel={() => setDragged(null)} />
				</View>
				<Text numberOfLines={1} className="text-fine text-muted-foreground">
					{failed ? 'Audio unavailable' : [duration ? `${formatAudioTime(at)} of ${formatAudioTime(duration)}` : formatAudioTime(at), extraLabel].filter(Boolean).join(' · ')}
				</Text>
			</View>
			<Action className="px-2" accessibilityLabel="Back 15 seconds" onPress={() => step(-15)}>−15s</Action>
			<Action className="px-2" accessibilityLabel="Forward 15 seconds" onPress={() => step(15)}>+15s</Action>
		</View>
	);
}
