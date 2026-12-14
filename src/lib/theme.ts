export const colors = {
  bg: '#0d1430',
  bg2: '#151f47',
  card: '#1b275a',
  line: '#2c3a78',
  ink: '#f3efe2',
  mute: '#b6bad6',
  moon: '#f6e3a1',
  accent: '#ff8fb1',
  danger: '#ff6b6b',
};

export const fonts = {
  title: { fontSize: 30, fontWeight: '800' as const, color: colors.moon },
  h2: { fontSize: 20, fontWeight: '800' as const, color: colors.moon },
  body: { fontSize: 16, color: colors.ink },
  small: { fontSize: 13, color: colors.mute },
};
