import { useState } from 'react';
import { Image, Pressable, StyleSheet, Text, View } from 'react-native';
import { colors } from '../lib/theme';

type Props = {
  uri: string;
  width: number;
  height: number;
  value: { x: number; y: number } | null;
  onChange: (p: { x: number; y: number }) => void;
};

/** Shows the room photo; the parent taps where the pillow is. Coordinates are fractions of the photo. */
export function PillowPicker({ uri, width, height, value, onChange }: Props) {
  const [box, setBox] = useState({ w: 0, h: 0 });
  return (
    <Pressable
      accessibilityLabel="Room photo. Tap where the pillow is."
      onLayout={(e) => setBox({ w: e.nativeEvent.layout.width, h: e.nativeEvent.layout.height })}
      onPress={(e) => {
        if (!box.w) return;
        const x = Math.min(1, Math.max(0, e.nativeEvent.locationX / box.w));
        const y = Math.min(1, Math.max(0, e.nativeEvent.locationY / box.h));
        onChange({ x, y });
      }}
      style={[s.wrap, { aspectRatio: width && height ? width / height : 3 / 4 }]}
    >
      <Image source={{ uri }} style={StyleSheet.absoluteFill} resizeMode="cover" />
      {value && box.w ? (
        <View pointerEvents="none" style={[s.mark, { left: value.x * box.w - 22, top: value.y * box.h - 22 }]}>
          <Text style={s.markText}>pillow</Text>
        </View>
      ) : (
        <View pointerEvents="none" style={s.hint}>
          <Text style={s.hintText}>Tap the pillow</Text>
        </View>
      )}
    </Pressable>
  );
}

const s = StyleSheet.create({
  wrap: { width: '100%', borderRadius: 16, overflow: 'hidden', backgroundColor: '#000', marginTop: 10 },
  mark: { position: 'absolute', width: 44, height: 44, borderRadius: 22, borderWidth: 3, borderColor: colors.accent, alignItems: 'center' },
  markText: { position: 'absolute', top: -24, color: '#fff', fontWeight: '800', textShadowColor: '#000', textShadowRadius: 4 },
  hint: { position: 'absolute', bottom: 12, alignSelf: 'center', backgroundColor: 'rgba(10,14,40,.8)', paddingHorizontal: 12, paddingVertical: 6, borderRadius: 10 },
  hintText: { color: colors.ink, fontWeight: '700' },
});
