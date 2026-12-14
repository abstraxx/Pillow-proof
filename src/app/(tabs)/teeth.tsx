import { router, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import { listVisits, type ToothVisit } from '../../lib/teeth';
import { colors, fonts } from '../../lib/theme';

export default function ToothLog() {
  const [visits, setVisits] = useState<ToothVisit[]>([]);
  useFocusEffect(
    useCallback(() => {
      listVisits().then(setVisits);
    }, []),
  );
  return (
    <FlatList
      data={visits}
      keyExtractor={(v) => v.id}
      contentContainerStyle={{ padding: 16 }}
      ListHeaderComponent={
        visits.length ? (
          <Text style={[fonts.small, { marginBottom: 12 }]}>
            {visits.length} tooth visit{visits.length === 1 ? '' : 's'} so far. Kids lose 20 baby teeth in all.
          </Text>
        ) : undefined
      }
      ListEmptyComponent={<Text style={fonts.body}>No teeth yet. Make a clip on the Fairy cam tab and it shows up here.</Text>}
      renderItem={({ item }) => (
        <Pressable
          disabled={!item.clipId || item.clipId === 'demo'}
          onPress={() => router.push({ pathname: '/clip/[id]', params: { id: item.clipId!, visit: item.id } })}
          style={s.row}
        >
          <View style={{ flex: 1 }}>
            <Text style={[fonts.body, { fontWeight: '800' }]}>{item.child} · {item.tooth}</Text>
            <Text style={fonts.small}>{new Date(item.date).toLocaleDateString()} · fairy left {item.amount}</Text>
          </View>
          {item.videoUrl ? <Text style={{ color: colors.accent, fontWeight: '800' }}>Watch</Text> : null}
        </Pressable>
      )}
    />
  );
}

const s = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', backgroundColor: colors.bg2, borderColor: colors.line, borderWidth: 1, borderRadius: 14, padding: 14, marginBottom: 10 },
});
