import AsyncStorage from '@react-native-async-storage/async-storage';
import { createJSONStorage } from 'zustand/middleware';
import { buildSeed, type SeedBundle } from '@/data/seed';

/** AsyncStorage on native, localStorage on web (via the AsyncStorage web shim). */
export const storage = createJSONStorage(() => AsyncStorage);

export const STORE_KEYS = {
  session: 't360.session',
  content: 't360.content',
  learning: 't360.learning',
  community: 't360.community',
  settings: 't360.settings',
} as const;

let cachedSeed: SeedBundle | null = null;
/** The seed is built once per launch and shared by all stores' initial state. */
export function initialSeed(): SeedBundle {
  if (!cachedSeed) cachedSeed = buildSeed(Date.now());
  return cachedSeed;
}
