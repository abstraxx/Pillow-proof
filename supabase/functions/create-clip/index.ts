// Starts a fairy video: checks the request, takes a credit, and queues the room photo + prompt on fal.ai.
import { buildPrompt, GLOWS, LOOKS, SCENES, type ClipOptions } from '../_shared/prompt.ts';
import { admin, caller, cors, FAL_MODEL, failClip, falHeaders, json } from '../_shared/util.ts';

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors });
  const user = await caller(req);
  if (!user) return json({ error: 'Please sign in again.' }, 401);

  const b = await req.json().catch(() => ({}));
  const okPoint = (n: unknown) => typeof n === 'number' && n >= 0 && n <= 1;
  if (
    typeof b.photoPath !== 'string' || !b.photoPath.startsWith(`${user.id}/`) ||
    !SCENES.some((s) => s.id === b.scene) || !GLOWS.some((g) => g.id === b.glow) || !LOOKS.some((l) => l.id === b.look) ||
    !okPoint(b.pillow?.x) || !okPoint(b.pillow?.y)
  ) return json({ error: 'That request did not look right.' }, 400);

  const options: ClipOptions = { scene: b.scene, glow: b.glow, look: b.look, pillow: { x: b.pillow.x, y: b.pillow.y } };
  const prompt = buildPrompt(options);
  const db = admin();

  const { data: left, error: spendErr } = await db.rpc('spend_credit', { uid: user.id });
  if (spendErr) return json({ error: spendErr.message }, 500);
  if (left === null) {
    await db.storage.from('room-photos').remove([b.photoPath]);
    return json({ error: 'You are out of magic clips.' }, 402);
  }

  const { data: clip, error } = await db
    .from('clips')
    .insert({ user_id: user.id, photo_path: b.photoPath, options, prompt, model: FAL_MODEL })
    .select('id, user_id, photo_path, refunded')
    .single();
  if (error) {
    await db.rpc('add_credits', { uid: user.id, n: 1 });
    return json({ error: error.message }, 500);
  }

  const signed = await db.storage.from('room-photos').createSignedUrl(b.photoPath, 60 * 60);
  if (signed.error) {
    await failClip(db, clip, 'Could not read the room photo.');
    return json({ id: clip.id, status: 'failed', video_url: null, error: 'Could not read the room photo.' });
  }

  // Input names follow fal's Veo 3.1 image-to-video schema; check them if FAL_MODEL is changed.
  const res = await fetch(`https://queue.fal.run/${FAL_MODEL}`, {
    method: 'POST',
    headers: falHeaders(),
    body: JSON.stringify({
      prompt,
      image_url: signed.data.signedUrl,
      aspect_ratio: Deno.env.get('FAL_ASPECT_RATIO') ?? 'auto',
      duration: Deno.env.get('FAL_DURATION') ?? '8s',
      resolution: Deno.env.get('FAL_RESOLUTION') ?? '720p',
      generate_audio: (Deno.env.get('FAL_AUDIO') ?? 'true') === 'true',
    }),
  });
  const q = await res.json().catch(() => ({}));
  if (!res.ok || !q.request_id) {
    console.error('fal submit failed', res.status, q);
    await failClip(db, clip, 'The video service is busy. Your clip was given back.');
    return json({ id: clip.id, status: 'failed', video_url: null, error: 'The video service is busy. Your clip was given back.' });
  }

  await db
    .from('clips')
    .update({ status: 'rendering', fal_request_id: q.request_id, fal_status_url: q.status_url, fal_response_url: q.response_url, updated_at: new Date().toISOString() })
    .eq('id', clip.id);
  return json({ id: clip.id, status: 'rendering', video_url: null, error: null });
});
