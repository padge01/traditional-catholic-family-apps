import { Image, Platform, Text, View } from 'react-native';
import { FONTS, type Palette } from '../theme';

/**
 * Opens a reading or children's story with Oremus's gilded pixel initial (matching web's MissalText).
 * On web, floats the 56×56 pixel initial cleanly inside the paragraph; on native, sets it cleanly beside the text.
 */
export function DropCapText({ text, palette, fontSize = 22, lineHeight = 33 }: { text: string; palette: Palette; fontSize?: number; lineHeight?: number }) {
	const first = text[0];
	const letter = first && /^[A-Za-z]$/.test(first) ? first.toUpperCase() : null;
	if (!letter) {
		return <Text style={{ fontFamily: FONTS.sans, fontSize, lineHeight, color: palette.ink }}>{text}</Text>;
	}

	const uri = `/initials/${letter}.png`;

	if (Platform.OS === 'web') {
		return (
			<div style={{ fontFamily: FONTS.sans, fontSize, lineHeight: `${lineHeight}px`, color: palette.ink, overflow: 'hidden' }}>
				<img
					src={uri}
					alt={first}
					width={56}
					height={56}
					style={{
						float: 'left',
						width: 56,
						height: 56,
						marginTop: 5,
						marginRight: 12,
						marginBottom: 2,
						imageRendering: 'pixelated'
					}}
				/>
				{text.slice(1)}
			</div>
		);
	}

	return (
		<View style={{ flexDirection: 'row', alignItems: 'flex-start', gap: 12 }}>
			<Image source={{ uri }} style={{ width: 56, height: 56, marginTop: 4 }} resizeMode="contain" accessibilityLabel={first} />
			<Text style={{ flex: 1, fontFamily: FONTS.sans, fontSize, lineHeight, color: palette.ink }}>{text.slice(1)}</Text>
		</View>
	);
}
