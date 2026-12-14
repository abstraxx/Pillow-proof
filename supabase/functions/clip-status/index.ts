// Checks a clip. When fal.ai is done, copies the video into our private bucket and deletes the room photo.
import { admin, caller, cors, failClip, falHeaders, json } from '../_shared/util.ts';

const WEEK = 60 * 60 * 24 * 7;

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors });
  const user = await caller(req);
  if (!user) return json({ error: 'Please sign in again.' }, 401);
  const { id } = await req.json().catch(() => ({}));
  const db = admin();
  const { data: clip } = await db.from('clips').select('*').eq('id', id).eq('user_id', user.id).single();
  if (!clip) return json({ error: 'Clip not found.' }, 404);

  const out = async (c: typeof clip) => {
    let video_url: string | null = null;
    if (c.status === 'done' && c.video_path) {
      const s = await db.storage.from('clips').createSignedUrl(c.video_path, WEEK);
      video_url = s.data?.signedUrl ?? null;
    }
    return json({ id: c.id, status: c.status, video_url, error: c.error });
  };

  if (clip.status !== 'rendering' || !clip.fal_status_url) return out(clip);

  const st = await fetch(clip.fal_status_url, { headers: falHeaders() }).then((r) => r.json()).catch(() => null);
  if (!st || st.status !== 'COMPLETED') {
    // Give up on clips stuck for more than 20 minutes.
    if (Date.now() - Date.parse(clip.created_at) > 20 * 60 * 1000) {
      await failClip(db, clip, 'The fairy took too long. Your clip was given back.');
      return out({ ...clip, status: 'failed', error: 'The fairy took too long. Your clip was given back.' });
    }
    return out(clip);
  }

  const r = await fetch(clip.fal_response_url, { headers: falHeaders() });
  const result = await r.json().catch(() => ({}));
  const src = result?.video?.url;
  if (!r.ok || !src) {
    console.error('fal result error', r.status, result);
    const msg = 'The video could not be made from that photo. Your clip was given back.';
    await failClip(db, clip, msg);
    return out({ ...clip, status: 'failed', error: msg });
  }

  const bytes = new Uint8Array(await (await fetch(src)).arrayBuffer());
  const video_path = `${clip.user_id}/${clip.id}.mp4`;
  const up = await db.storage.from('clips').upload(video_path, bytes, { contentType: 'video/mp4', upsert: true });
  if (up.error) return json({ error: up.error.message }, 500);

  if (clip.photo_path) await db.storage.from('room-photos').remove([clip.photo_path]);
  const done = { status: 'done', video_path, photo_path: null, updated_at: new Date().toISOString() };
  await db.from('clips').update(done).eq('id', clip.id);
  return out({ ...clip, ...done });
});
