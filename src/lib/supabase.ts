import 'react-native-url-polyfill/auto';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { createClient } from '@supabase/supabase-js';

const url = process.env.EXPO_PUBLIC_SUPABASE_URL ?? '';
const key = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY ?? '';

/** True once the Supabase keys are in .env. Until then the app runs in demo mode. */
export const backendReady = Boolean(url && key);

export const supabase = createClient(url || 'https://demo.invalid', key || 'demo', {
  auth: { storage: AsyncStorage, autoRefreshToken: true, persistSession: true, detectSessionInUrl: false },
});

/** Parents never see a sign-up form: each install gets an anonymous account. */
export async function ensureSession() {
  if (!backendReady) return null;
  const { data } = await supabase.auth.getSession();
  if (data.session) return data.session;
  const res = await supabase.auth.signInAnonymously();
  if (res.error) throw res.error;
  return res.data.session;
}
