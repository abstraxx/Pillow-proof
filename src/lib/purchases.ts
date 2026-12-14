import { Platform } from 'react-native';
import Purchases, { type PurchasesPackage } from 'react-native-purchases';
import { ensureSession } from './supabase';

const KEY = Platform.select({
  ios: process.env.EXPO_PUBLIC_REVENUECAT_IOS_KEY,
  android: process.env.EXPO_PUBLIC_REVENUECAT_ANDROID_KEY,
});

/** True once RevenueCat keys are set and the app runs in a development or store build (not Expo Go). */
export const storeReady = Boolean(KEY) && Platform.OS !== 'web';
let configured = false;

async function setup() {
  if (!storeReady || configured) return;
  const s = await ensureSession();
  // The Supabase user id is the RevenueCat app user id, so the webhook knows whose credits to add.
  Purchases.configure({ apiKey: KEY!, appUserID: s?.user.id });
  configured = true;
}

/** Credit packs from the "default" offering in RevenueCat (e.g. 3 clips, 10 clips). */
export async function getPacks(): Promise<PurchasesPackage[]> {
  if (!storeReady) return [];
  await setup();
  const o = await Purchases.getOfferings();
  return o.current?.availablePackages ?? [];
}

export async function buy(pkg: PurchasesPackage) {
  await setup();
  return Purchases.purchasePackage(pkg);
}
