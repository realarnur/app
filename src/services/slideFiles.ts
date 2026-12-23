/** Bytes of uploaded presentations on iOS and Android: files in the app's document directory. */
import type { DocumentPickerAsset } from 'expo-document-picker';
import { Directory, File, Paths } from 'expo-file-system';

function slidesDir(): Directory {
  const dir = new Directory(Paths.document, 'slides');
  if (!dir.exists) dir.create({ intermediates: true, idempotent: true });
  return dir;
}

export async function readPicked(asset: DocumentPickerAsset): Promise<{ sizeBytes: number; head: Uint8Array }> {
  const file = new File(asset.uri);
  const handle = file.open();
  try {
    return { sizeBytes: file.size ?? 0, head: await handle.readBytes(Math.min(1024, file.size ?? 0)) };
  } finally {
    handle.close();
  }
}

export async function putSlideFile(id: string, asset: DocumentPickerAsset): Promise<void> {
  await new File(asset.uri).copy(new File(slidesDir(), id));
}

/** The file as base64, because the viewer runs in a web view that only accepts text. `null` if missing. */
export async function readSlideFile(id: string): Promise<string | ArrayBuffer | null> {
  const file = new File(slidesDir(), id);
  return file.exists ? file.base64() : null;
}

export async function removeSlideFile(id: string): Promise<void> {
  const file = new File(slidesDir(), id);
  if (file.exists) file.delete();
}
