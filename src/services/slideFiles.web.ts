/** Bytes of uploaded presentations on the web: IndexedDB, because localStorage holds only about 5 MB. */
import type { DocumentPickerAsset } from 'expo-document-picker';

const DB = 't360.slides';
const STORE = 'files';

async function run<T>(mode: IDBTransactionMode, action: (s: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  const db = await new Promise<IDBDatabase>((resolve, reject) => {
    const open = indexedDB.open(DB, 1);
    open.onupgradeneeded = () => open.result.createObjectStore(STORE);
    open.onsuccess = () => resolve(open.result);
    open.onerror = () => reject(open.error);
  });
  try {
    return await new Promise<T>((resolve, reject) => {
      const tx = db.transaction(STORE, mode);
      const request = action(tx.objectStore(STORE));
      tx.oncomplete = () => resolve(request.result);
      tx.onerror = tx.onabort = () => reject(tx.error);
    });
  } finally {
    db.close();
  }
}

export async function readPicked(asset: DocumentPickerAsset): Promise<{ sizeBytes: number; head: Uint8Array }> {
  const file = asset.file!;
  return { sizeBytes: file.size, head: new Uint8Array(await file.slice(0, 1024).arrayBuffer()) };
}

export async function putSlideFile(id: string, asset: DocumentPickerAsset): Promise<void> {
  const bytes = await asset.file!.arrayBuffer();
  await run('readwrite', (s) => s.put(bytes, id));
  // Asks the browser not to clear the files when the device runs low on space.
  void navigator.storage?.persist?.().catch(() => false);
}

export async function readSlideFile(id: string): Promise<string | ArrayBuffer | null> {
  return (await run<ArrayBuffer | undefined>('readonly', (s) => s.get(id))) ?? null;
}

export async function removeSlideFile(id: string): Promise<void> {
  await run('readwrite', (s) => s.delete(id));
}
