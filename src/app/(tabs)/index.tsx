import * as ImagePicker from 'expo-image-picker';
import { router, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { Alert, ScrollView, StyleSheet, Text, View } from 'react-native';
import { PillowPicker } from '../../components/PillowPicker';
import { Button, Card, Chips, Field, Label } from '../../components/ui';
import { createClip, getCredits } from '../../lib/api';
import { buildPrompt, GLOWS, LOOKS, SCENES, type Glow, type Look, type Scene } from '../../lib/prompt';
import { backendReady } from '../../lib/supabase';
import { addVisit, TEETH } from '../../lib/teeth';
import { colors, fonts } from '../../lib/theme';

type Photo = { uri: string; width: number; height: number };

export default function FairyCam() {
  const [child, setChild] = useState('');
  const [tooth, setTooth] = useState(TEETH[1]);
  const [amount, setAmount] = useState('$2');
  const [photo, setPhoto] = useState<Photo | null>(null);
  const [pillow, setPillow] = useState<{ x: number; y: number } | null>(null);
  const [scene, setScene] = useState<Scene>('swap');
  const [glow, setGlow] = useState<Glow>('rose');
  const [look, setLook] = useState<Look>('night');
  const [credits, setCredits] = useState<number | null>(null);
  const [busy, setBusy] = useState(false);
  const [showPrompt, setShowPrompt] = useState(false);

  useFocusEffect(
    useCallback(() => {
      getCredits().then(setCredits).catch(() => setCredits(null));
    }, []),
  );

  async function pick(fromCamera: boolean) {
    const opts: ImagePicker.ImagePickerOptions = { mediaTypes: ['images'], quality: 0.8, exif: false };
    if (fromCamera) {
      const perm = await ImagePicker.requestCameraPermissionsAsync();
      if (!perm.granted) return Alert.alert('Camera is off', 'Allow camera access in Settings, or choose a photo instead.');
    }
    const res = fromCamera ? await ImagePicker.launchCameraAsync(opts) : await ImagePicker.launchImageLibraryAsync(opts);
    if (res.canceled || !res.assets[0]) return;
    const a = res.assets[0];
    setPhoto({ uri: a.uri, width: a.width, height: a.height });
    setPillow(null);
  }

  const options = { scene, glow, look, pillow: pillow ?? { x: 0.5, y: 0.6 } };
  const ready = Boolean(photo && pillow);

  async function make() {
    if (!photo || !pillow) return;
    if (credits !== null && credits <= 0) return router.push('/store');
    setBusy(true);
    try {
      const clip = await createClip(photo.uri, options);
      const visit = await addVisit({ child: child.trim() || 'My kid', tooth, amount, clipId: clip.id });
      router.push({ pathname: '/clip/[id]', params: { id: clip.id, visit: visit.id } });
    } catch (e) {
      Alert.alert('The fairy got stuck', e instanceof Error ? e.message : 'Please try again.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <ScrollView contentContainerStyle={s.page} keyboardShouldPersistTaps="handled">
      <View style={s.head}>
        <Text style={fonts.title}>Pillow Proof</Text>
        <Text style={s.pill}>{credits === null ? '…' : `${credits} magic clip${credits === 1 ? '' : 's'}`}</Text>
      </View>
      {!backendReady ? <Text style={s.demo}>Demo mode: not connected to the server yet.</Text> : null}

      <Card title="1. Who lost a tooth?">
        <View style={s.row}>
          <Field label="Child's first name" value={child} onChangeText={setChild} placeholder="Maya" maxLength={20} />
          <Field label="Fairy leaves" value={amount} onChangeText={setAmount} maxLength={12} />
        </View>
        <Label>Which tooth</Label>
        <Chips options={TEETH.map((t) => ({ id: t, label: t }))} value={tooth} onChange={setTooth} />
      </Card>

      <Card title="2. The room">
        <Text style={fonts.small}>Take a photo of the bed from a high corner, like a wall camera would. Low light is fine.</Text>
        <View style={[s.row, { marginTop: 10 }]}>
          <Button label="Take photo" onPress={() => pick(true)} />
          <Button label="Choose photo" onPress={() => pick(false)} />
        </View>
        {photo ? <PillowPicker {...photo} value={pillow} onChange={setPillow} /> : null}
      </Card>

      <Card title="3. The scene">
        <Label>What the camera catches</Label>
        <Chips options={SCENES} value={scene} onChange={setScene} />
        <Label>Fairy glow</Label>
        <Chips options={GLOWS} value={glow} onChange={setGlow} />
        <Label>Camera look</Label>
        <Chips options={LOOKS} value={look} onChange={setLook} />
        <Text style={[fonts.small, { marginTop: 12 }]} onPress={() => setShowPrompt(!showPrompt)}>
          {showPrompt ? 'Hide' : 'Show'} what we ask the video AI
        </Text>
        {showPrompt ? <Text style={s.prompt}>{buildPrompt(options)}</Text> : null}
      </Card>

      <View style={s.row}>
        <Button label={ready ? 'Make the video' : photo ? 'Tap the pillow first' : 'Add a room photo first'} kind="go" onPress={make} disabled={!ready} busy={busy} />
      </View>
      <Text style={[fonts.small, { textAlign: 'center', marginTop: 8 }]}>
        Uses one magic clip. Your room photo is deleted once the video is made.
      </Text>
    </ScrollView>
  );
}

const s = StyleSheet.create({
  page: { padding: 16, paddingBottom: 48 },
  head: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 },
  pill: { color: colors.ink, fontWeight: '800', backgroundColor: colors.card, borderColor: colors.line, borderWidth: 1, borderRadius: 99, paddingHorizontal: 12, paddingVertical: 6, overflow: 'hidden' },
  demo: { ...fonts.small, color: colors.moon, marginBottom: 10 },
  row: { flexDirection: 'row', gap: 10, flexWrap: 'wrap' },
  prompt: { ...fonts.small, color: colors.ink, backgroundColor: colors.card, padding: 12, borderRadius: 12, marginTop: 8 },
});
