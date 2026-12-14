import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { Alert, ScrollView, StyleSheet, Text, View } from 'react-native';
import type { PurchasesPackage } from 'react-native-purchases';
import { Button, Card } from '../../components/ui';
import { getCredits } from '../../lib/api';
import { buy, getPacks, storeReady } from '../../lib/purchases';
import { colors, fonts } from '../../lib/theme';

export default function Store() {
  const [credits, setCredits] = useState<number | null>(null);
  const [packs, setPacks] = useState<PurchasesPackage[]>([]);
  const [busy, setBusy] = useState<string | null>(null);

  const load = useCallback(() => {
    getCredits().then(setCredits).catch(() => setCredits(null));
    getPacks().then(setPacks).catch(() => setPacks([]));
  }, []);
  useFocusEffect(load);

  async function purchase(p: PurchasesPackage) {
    setBusy(p.identifier);
    try {
      await buy(p);
      // Credits are added by the RevenueCat webhook on the server; give it a moment.
      setTimeout(load, 2500);
    } catch (e) {
      const cancelled = (e as { userCancelled?: boolean }).userCancelled;
      if (!cancelled) Alert.alert('Purchase failed', e instanceof Error ? e.message : 'Please try again.');
    } finally {
      setBusy(null);
    }
  }

  return (
    <ScrollView contentContainerStyle={{ padding: 16 }}>
      <Card>
        <Text style={fonts.small}>You have</Text>
        <Text style={[fonts.title, { fontSize: 40 }]}>{credits ?? '…'} magic clips</Text>
        <Text style={fonts.small}>One clip films one tooth fairy visit.</Text>
      </Card>
      {packs.map((p) => (
        <View key={p.identifier} style={s.pack}>
          <View style={{ flex: 1 }}>
            <Text style={[fonts.body, { fontWeight: '800' }]}>{p.product.title}</Text>
            <Text style={fonts.small}>{p.product.priceString}</Text>
          </View>
          <View style={{ width: 110 }}>
            <Button label="Buy" kind="go" onPress={() => purchase(p)} busy={busy === p.identifier} />
          </View>
        </View>
      ))}
      {!storeReady ? (
        <Card title="Store not connected yet">
          <Text style={fonts.body}>
            Purchases need RevenueCat keys in .env and a development build (they do not work in Expo Go). Planned packs: 3 clips for $4.99, 10 clips for $12.99, and Tooth Club at $3.99 a month for 4 clips.
          </Text>
        </Card>
      ) : null}
    </ScrollView>
  );
}

const s = StyleSheet.create({
  pack: { flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: colors.bg2, borderColor: colors.line, borderWidth: 1, borderRadius: 14, padding: 14, marginBottom: 10 },
});
