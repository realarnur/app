/** Attaching ready-made PPTX and PDF presentations to lessons. */
import * as DocumentPicker from 'expo-document-picker';
import { uid } from '@/domain/random';
import { detectSlideKind, SLIDE_MIME, slideFileError } from '@/domain/slideFile';
import { useContent } from '@/store';
import type { ID, Lesson } from '@/types/models';
import { putSlideFile, readPicked, removeSlideFile } from './slideFiles';

export type UploadResult = 'saved' | 'canceled' | { error: string };

export async function uploadSlideFile(lessonId: ID): Promise<UploadResult> {
  // Old PPT is selectable on purpose, so that its owner gets an explanation rather than a greyed-out file.
  const picked = await DocumentPicker.getDocumentAsync({ type: [...Object.values(SLIDE_MIME), 'application/vnd.ms-powerpoint'], base64: false });
  if (picked.canceled) return 'canceled';
  const asset = picked.assets[0];
  const { sizeBytes, head } = await readPicked(asset);
  const kind = detectSlideKind(asset.name, head);
  const error = slideFileError(asset.name, sizeBytes, kind);
  if (error || !kind) return { error: error ?? '' };

  const id = uid('sf');
  await putSlideFile(id, asset);
  // The old file goes only after the lesson points to the new one, so a failed upload loses nothing.
  const { lessons, patchLesson } = useContent.getState();
  const previous = lessons[lessonId];
  patchLesson(lessonId, { slideFile: { id, name: asset.name, kind, sizeBytes, addedAt: new Date().toISOString() } });
  await deleteSlideFiles([previous]);
  return 'saved';
}

export async function detachSlideFile(lesson: Lesson): Promise<void> {
  useContent.getState().patchLesson(lesson.id, { slideFile: undefined });
  await deleteSlideFiles([lesson]);
}

/** Frees the space of files whose lessons no longer use them. Failing to do so must not break the caller. */
export async function deleteSlideFiles(lessons: (Lesson | undefined)[]): Promise<void> {
  await Promise.all(lessons.map((l) => (l?.slideFile ? removeSlideFile(l.slideFile.id).catch(() => undefined) : undefined)));
}
