/**
 * Offline materials. Native: JSON/HTML files in the app's document directory (expo-file-system).
 * Web: AsyncStorage (localStorage). The download record itself lives in the learning store.
 */
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Directory, File, Paths } from 'expo-file-system';
import { Platform } from 'react-native';
import { useLearning } from '@/store';
import type { Download, DownloadKind } from '@/types/models';

const WEB_PREFIX = 't360.offline.';
const isWeb = Platform.OS === 'web';

function offlineDir(): Directory {
  const dir = new Directory(Paths.document, 'offline');
  if (!dir.exists) dir.create({ intermediates: true, idempotent: true });
  return dir;
}

export async function saveOffline(opts: { userId: string; kind: DownloadKind; refId: string; title: string; payload: unknown }): Promise<Download> {
  const body = JSON.stringify(opts.payload);
  // Two people on one device keep separate copies.
  const name = `${opts.userId}-${opts.kind}-${opts.refId}.json`;
  const previous = useLearning.getState().downloads.find((d) => d.userId === opts.userId && d.kind === opts.kind && d.refId === opts.refId);
  let location: string;
  if (isWeb) {
    location = WEB_PREFIX + name;
    await AsyncStorage.setItem(location, body);
  } else {
    const file = new File(offlineDir(), name);
    if (file.exists) file.delete();
    file.create();
    file.write(body);
    location = file.uri;
  }
  // A copy saved by an earlier version under another name is replaced, not left behind.
  if (previous && previous.location !== location) await removeOffline(previous);
  return useLearning.getState().addDownload({ userId: opts.userId, kind: opts.kind, refId: opts.refId, title: opts.title, sizeBytes: body.length * 2, location });
}

export async function readOffline<T = unknown>(d: Download): Promise<T | null> {
  try {
    if (isWeb || d.location.startsWith(WEB_PREFIX)) {
      const raw = await AsyncStorage.getItem(d.location);
      return raw ? (JSON.parse(raw) as T) : null;
    }
    const f = new File(d.location);
    return f.exists ? (JSON.parse(await f.text()) as T) : null;
  } catch {
    return null;
  }
}

export async function removeOffline(d: Download): Promise<void> {
  // Copies saved by earlier versions could share one file between accounts.
  const shared = useLearning.getState().downloads.some((x) => x.id !== d.id && x.location === d.location);
  try {
    if (shared) return;
    if (isWeb || d.location.startsWith(WEB_PREFIX)) await AsyncStorage.removeItem(d.location);
    else {
      const f = new File(d.location);
      if (f.exists) f.delete();
    }
  } finally {
    useLearning.getState().removeDownload(d.id);
  }
}

export function formatBytes(n: number): string {
  if (n < 1024) return `${n} Б`;
  if (n < 1024 * 1024) return `${(n / 1024).toFixed(1)} КБ`;
  return `${(n / 1024 / 1024).toFixed(1)} МБ`;
}
