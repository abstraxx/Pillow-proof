// Adds credits when RevenueCat reports a purchase or a Tooth Club renewal.
// Set the same secret as the webhook's Authorization header in the RevenueCat dashboard.
import { admin, json } from '../_shared/util.ts';

// Store product id -> clips. Product ids must match App Store Connect / Google Play.
const CREDITS: Record<string, number> = JSON.parse(
  Deno.env.get('CREDIT_PRODUCTS') ?? '{"clips_3":3,"clips_10":10,"tooth_club_monthly":4}',
);
const COUNTED = new Set(['INITIAL_PURCHASE', 'NON_RENEWING_PURCHASE', 'RENEWAL']);

Deno.serve(async (req) => {
  if (req.headers.get('Authorization') !== `Bearer ${Deno.env.get('REVENUECAT_WEBHOOK_SECRET')}`) {
    return json({ error: 'unauthorized' }, 401);
  }
  const { event } = await req.json().catch(() => ({ event: null }));
  if (!event || !COUNTED.has(event.type)) return json({ ok: true, skipped: true });
  const n = CREDITS[event.product_id];
  if (!n) return json({ ok: true, skipped: 'unknown product' });

  const db = admin();
  const { error } = await db
    .from('purchase_events')
    .insert({ event_id: event.id, user_id: event.app_user_id, product_id: event.product_id, credits: n });
  if (error) return json({ ok: true, duplicate: error.code === '23505' }, error.code === '23505' ? 200 : 500);
  await db.rpc('add_credits', { uid: event.app_user_id, n });
  return json({ ok: true, added: n });
});
