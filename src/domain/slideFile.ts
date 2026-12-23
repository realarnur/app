/** Rules for presentations uploaded to a lesson. */
import type { SlideFile } from '@/types/models';

export const MAX_SLIDE_BYTES = 50 * 1024 * 1024;

export const SLIDE_MIME: Record<SlideFile['kind'], string> = {
  pdf: 'application/pdf',
  pptx: 'application/vnd.openxmlformats-officedocument.presentationml.presentation',
};

/** Recognises the format from the first bytes, because phones often report a wrong name or MIME type. */
export function detectSlideKind(name: string, head: Uint8Array): SlideFile['kind'] | null {
  // The PDF header may be preceded by a few junk bytes; readers accept it within the first 1 KB.
  if (String.fromCharCode(...head.subarray(0, 1024)).includes('%PDF-')) return 'pdf';
  const zip = head[0] === 0x50 && head[1] === 0x4b && head[2] === 0x03 && head[3] === 0x04;
  return zip && !/\.(docx|xlsx|zip|key|odp|epub|apk)$/i.test(name) ? 'pptx' : null;
}

/** Why a file cannot be used, in the user's words, or `null` when it can. */
export function slideFileError(name: string, sizeBytes: number, kind: SlideFile['kind'] | null): string | null {
  if (!sizeBytes) return 'Файл бос. Басқа файл таңдаңыз.';
  if (sizeBytes > MAX_SLIDE_BYTES) return 'Файл 50 МБ-тан үлкен. Суреттерін сығып, қайта жүктеңіз.';
  if (kind) return null;
  if (/\.ppt$/i.test(name)) return 'Ескі PPT форматы ашылмайды. PowerPoint-та PPTX немесе PDF етіп сақтаңыз.';
  return 'Тек PPTX немесе PDF файлын жүктеуге болады.';
}
