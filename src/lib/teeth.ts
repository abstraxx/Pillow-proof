import AsyncStorage from '@react-native-async-storage/async-storage';

export type ToothVisit = {
  id: string;
  date: string; // ISO date the clip was made
  child: string;
  tooth: string;
  amount: string;
  clipId?: string;
  videoUrl?: string;
};

const KEY = 'pp.teeth.v1';

export async function listVisits(): Promise<ToothVisit[]> {
  try {
    const raw = await AsyncStorage.getItem(KEY);
    return raw ? (JSON.parse(raw) as ToothVisit[]) : [];
  } catch {
    return [];
  }
}

export async function addVisit(v: Omit<ToothVisit, 'id' | 'date'>): Promise<ToothVisit> {
  const visit: ToothVisit = { ...v, id: String(Date.now()), date: new Date().toISOString() };
  const all = await listVisits();
  await AsyncStorage.setItem(KEY, JSON.stringify([visit, ...all].slice(0, 200)));
  return visit;
}

export async function updateVisit(id: string, patch: Partial<ToothVisit>) {
  const all = await listVisits();
  await AsyncStorage.setItem(KEY, JSON.stringify(all.map((v) => (v.id === id ? { ...v, ...patch } : v))));
}

export const TEETH = ['Top front', 'Bottom front', 'Side tooth', 'Canine', 'Molar'];
