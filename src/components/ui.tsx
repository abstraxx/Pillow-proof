import type { ReactNode } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, TextInput, View, type TextInputProps } from 'react-native';
import { colors, fonts } from '../lib/theme';

export function Card({ title, children }: { title?: string; children: ReactNode }) {
  return (
    <View style={s.card}>
      {title ? <Text style={[fonts.h2, { marginBottom: 10 }]}>{title}</Text> : null}
      {children}
    </View>
  );
}

export function Button({
  label,
  onPress,
  kind = 'plain',
  disabled,
  busy,
}: {
  label: string;
  onPress: () => void;
  kind?: 'plain' | 'go' | 'moon';
  disabled?: boolean;
  busy?: boolean;
}) {
  const bg = kind === 'go' ? colors.accent : kind === 'moon' ? colors.moon : colors.card;
  const fg = kind === 'plain' ? colors.ink : '#1a1530';
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      disabled={disabled || busy}
      style={({ pressed }) => [s.btn, { backgroundColor: bg, opacity: disabled ? 0.45 : pressed ? 0.8 : 1 }]}
    >
      {busy ? <ActivityIndicator color={fg} /> : <Text style={[s.btnText, { color: fg }]}>{label}</Text>}
    </Pressable>
  );
}

export function Chips<T extends string>({
  options,
  value,
  onChange,
}: {
  options: { id: T; label: string; color?: string }[];
  value: T;
  onChange: (v: T) => void;
}) {
  return (
    <View style={s.chips}>
      {options.map((o) => {
        const on = o.id === value;
        return (
          <Pressable
            key={o.id}
            accessibilityRole="button"
            accessibilityState={{ selected: on }}
            onPress={() => onChange(o.id)}
            style={[s.chip, on && { borderColor: colors.accent, backgroundColor: colors.card }]}
          >
            {o.color ? <View style={[s.dot, { backgroundColor: o.color }]} /> : null}
            <Text style={[s.chipText, on && { color: colors.accent }]}>{o.label}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

export function Field({ label, ...props }: TextInputProps & { label: string }) {
  return (
    <View style={{ flex: 1, minWidth: 140 }}>
      <Text style={s.label}>{label}</Text>
      <TextInput placeholderTextColor={colors.mute} style={s.input} {...props} />
    </View>
  );
}

export const Label = ({ children }: { children: ReactNode }) => <Text style={s.label}>{children}</Text>;

const s = StyleSheet.create({
  card: { backgroundColor: colors.bg2, borderColor: colors.line, borderWidth: 1, borderRadius: 18, padding: 16, marginBottom: 14 },
  btn: { minHeight: 48, borderRadius: 14, paddingHorizontal: 18, alignItems: 'center', justifyContent: 'center', flex: 1 },
  btnText: { fontSize: 16, fontWeight: '800' },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: { flexDirection: 'row', alignItems: 'center', gap: 6, minHeight: 44, paddingHorizontal: 14, borderRadius: 12, borderWidth: 1, borderColor: colors.line },
  chipText: { color: colors.ink, fontWeight: '700', fontSize: 15 },
  dot: { width: 12, height: 12, borderRadius: 6 },
  label: { ...fonts.small, fontWeight: '700', marginTop: 10, marginBottom: 6 },
  input: { backgroundColor: colors.card, borderColor: colors.line, borderWidth: 1, borderRadius: 12, color: colors.ink, fontSize: 16, minHeight: 46, paddingHorizontal: 12 },
});
