import Ionicons from '@expo/vector-icons/Ionicons';
import { Tabs } from 'expo-router';
import type { ColorValue } from 'react-native';
import { colors } from '../../lib/theme';

type Icon = keyof typeof Ionicons.glyphMap;
function icon(name: Icon) {
  return function TabIcon({ color, size }: { color: ColorValue; size: number }) {
    return <Ionicons name={name} color={color as string} size={size} />;
  };
}

export default function TabsLayout() {
  return (
    <Tabs
      screenOptions={{
        headerStyle: { backgroundColor: colors.bg },
        headerTintColor: colors.moon,
        headerTitleStyle: { fontWeight: '800' },
        tabBarStyle: { backgroundColor: colors.bg2, borderTopColor: colors.line },
        tabBarActiveTintColor: colors.moon,
        tabBarInactiveTintColor: colors.mute,
        sceneStyle: { backgroundColor: colors.bg },
      }}
    >
      <Tabs.Screen name="index" options={{ title: 'Fairy cam', tabBarIcon: icon('videocam') }} />
      <Tabs.Screen name="teeth" options={{ title: 'Tooth log', tabBarIcon: icon('sparkles') }} />
      <Tabs.Screen name="store" options={{ title: 'Magic clips', tabBarIcon: icon('star') }} />
    </Tabs>
  );
}
