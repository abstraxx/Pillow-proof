import { backendReady, ensureSession, supabase } from './supabase';
import type { ClipOptions } from './prompt';

export type ClipStatus = 'queued' | 'rendering' | 'done' | 'failed';
export type Clip = { id: string; status: ClipStatus; video_url: string | null; error: string | null };

export async function getCredits(): Promise<number> {
  if (!backendReady) return 3;
  const s = await ensureSession();
  const { data, error } = await supabase.from('profiles').select('credits').eq('id', s!.user.id).single();
  if (error) throw error;
  return data.credits as number;
}

/** Uploads the room photo, then asks the server to start the video. Uses one credit. */
export async function createClip(photoUri: string, opts: ClipOptions): Promise<Clip> {
  if (!backendReady) return { id: 'demo', status: 'rendering', video_url: null, error: null };
  const s = await ensureSession();
  const path = `${s!.user.id}/${Date.now()}.jpg`;
  const body = await (await fetch(photoUri)).arrayBuffer();
  const up = await supabase.storage.from('room-photos').upload(path, body, { contentType: 'image/jpeg' });
  if (up.error) throw up.error;
  const { data, error } = await supabase.functions.invoke('create-clip', { body: { photoPath: path, ...opts } });
  if (error) throw new Error(await readError(error));
  return data as Clip;
}

export const DEMO_MESSAGE =
  'Demo mode: the app is not connected to the server yet, so no video was made. Add the Supabase keys to .env to make real clips.';

export async function getClip(id: string): Promise<Clip> {
  if (id === 'demo') return { id, status: 'failed', video_url: null, error: DEMO_MESSAGE };
  const { data, error } = await supabase.functions.invoke('clip-status', { body: { id } });
  if (error) throw new Error(await readError(error));
  return data as Clip;
}

async function readError(e: unknown): Promise<string> {
  const ctx = (e as { context?: Response }).context;
  if (ctx && typeof ctx.json === 'function') {
    try {
      const j = await ctx.json();
      if (j?.error) return String(j.error);
    } catch {}
  }
  return e instanceof Error ? e.message : 'Something went wrong';
}
