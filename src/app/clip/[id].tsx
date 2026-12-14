import { File, Paths } from 'expo-file-system';
import * as MediaLibrary from 'expo-media-library';
import * as Sharing from 'expo-sharing';
import { useLocalSearchParams } from 'expo-router';
import { useVideoPlayer, VideoView } from 'expo-video';
import { useEffect, useState } from 'react';
import { ActivityIndicator, Alert, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Button } from '../../components/ui';
import { getClip, type Clip } from '../../lib/api';
import { updateVisit } from '../../lib/teeth';
import { colors, fonts } from '../../lib/theme';

const LINES = [
  'Setting up the night camera…',
  'Waiting very quietly…',
  'Something sparkly near the window…',
  'Rewinding the footage…',
  'Almost there. Fairies are fast.',
];

export default function ClipScreen() {
  const { id, visit } = useLocalSearchParams<{ id: string; visit?: string }>();
  const [clip, setClip] = useState<Clip | null>(null);
  const [tick, setTick] = useState(0);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    let stop = false;
    let timer: ReturnType<typeof setTimeout>;
    const poll = async () => {
      try {
        const c = await getClip(id);
        if (stop) return;
        setClip(c);
        if (c.status === 'done' && c.video_url && visit) await updateVisit(visit, { videoUrl: c.video_url });
        if (c.status === 'done' || c.status === 'failed') return;
      } catch {}
      setTick((t) => t + 1);
      timer = setTimeout(poll, 5000);
    };
    poll();
    return () => {
      stop = true;
      clearTimeout(timer);
    };
  }, [id, visit]);

  const player = useVideoPlayer(clip?.video_url ?? null, (p) => {
    p.loop = true;
    p.play();
  });

  async function download() {
    const f = await File.downloadFileAsync(clip!.video_url!, new File(Paths.cache, `fairy-${id}.mp4`), { idempotent: true });
    return f;
  }

  async function save() {
    setSaving(true);
    try {
      const perm = await MediaLibrary.requestPermissionsAsync(true);
      if (!perm.granted) throw new Error('Allow Photos access in Settings to save the video.');
      const f = await download();
      await MediaLibrary.Asset.create(f.uri);
      Alert.alert('Saved', 'The fairy video is in your Photos.');
    } catch (e) {
      Alert.alert('Could not save', e instanceof Error ? e.message : 'Please try again.');
    } finally {
      setSaving(false);
    }
  }

  async function share() {
    try {
      const f = await download();
      await Sharing.shareAsync(f.uri, { mimeType: 'video/mp4' });
    } catch (e) {
      Alert.alert('Could not share', e instanceof Error ? e.message : 'Please try again.');
    }
  }

  if (!clip || clip.status === 'queued' || clip.status === 'rendering') {
    return (
      <View style={s.center}>
        <ActivityIndicator size="large" color={colors.moon} />
        <Text style={[fonts.h2, { marginTop: 18, textAlign: 'center' }]}>{LINES[tick % LINES.length]}</Text>
        <Text style={[fonts.small, { marginTop: 8, textAlign: 'center' }]}>This usually takes one to three minutes. You can leave this screen; the clip will be in the Tooth log.</Text>
      </View>
    );
  }

  if (clip.status === 'failed') {
    return (
      <View style={s.center}>
        <Text style={[fonts.h2, { textAlign: 'center' }]}>The fairy slipped past the camera</Text>
        <Text style={[fonts.body, { marginTop: 10, textAlign: 'center' }]}>{clip.error ?? 'Something went wrong.'}</Text>
        {clip.id !== 'demo' ? <Text style={[fonts.small, { marginTop: 10 }]}>Your magic clip was given back.</Text> : null}
      </View>
    );
  }

  return (
    <ScrollView contentContainerStyle={{ padding: 16 }}>
      <VideoView player={player} style={s.video} contentFit="contain" nativeControls />
      <View style={s.row}>
        <Button label="Save to Photos" kind="moon" onPress={save} busy={saving} />
        <Button label="Share" onPress={share} />
      </View>
    </ScrollView>
  );
}

const s = StyleSheet.create({
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 28, backgroundColor: colors.bg },
  video: { width: '100%', aspectRatio: 9 / 16, borderRadius: 16, backgroundColor: '#000' },
  row: { flexDirection: 'row', gap: 10, marginTop: 14 },
});
