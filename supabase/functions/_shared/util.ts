import { createClient, type SupabaseClient, type User } from 'npm:@supabase/supabase-js@2';

export const cors = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

export function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), { status, headers: { ...cors, 'Content-Type': 'application/json' } });
}

export function admin(): SupabaseClient {
  return createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!, {
    auth: { persistSession: false },
  });
}

/** The signed-in parent who called the function, or null. */
export async function caller(req: Request): Promise<User | null> {
  const token = req.headers.get('Authorization')?.replace('Bearer ', '');
  if (!token) return null;
  const { data } = await admin().auth.getUser(token);
  return data.user ?? null;
}

export const FAL_MODEL = Deno.env.get('FAL_MODEL') ?? 'fal-ai/veo3.1/lite/image-to-video';

export function falHeaders() {
  return { Authorization: `Key ${Deno.env.get('FAL_KEY')}`, 'Content-Type': 'application/json' };
}

/** Puts a failed clip right: marks it failed, gives the credit back once, deletes the room photo. */
export async function failClip(db: SupabaseClient, clip: { id: string; user_id: string; photo_path: string | null; refunded: boolean }, error: string) {
  if (!clip.refunded) await db.rpc('add_credits', { uid: clip.user_id, n: 1 });
  if (clip.photo_path) await db.storage.from('room-photos').remove([clip.photo_path]);
  await db.from('clips').update({ status: 'failed', error, refunded: true, photo_path: null, updated_at: new Date().toISOString() }).eq('id', clip.id);
}
