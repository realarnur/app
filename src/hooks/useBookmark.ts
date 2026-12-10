import { useCallback } from 'react';
import { haptic } from '@/services/haptics';
import { useCurrentUserId, useLearning } from '@/store';
import { toast } from '@/store/ui';
import type { BookmarkKind } from '@/types/models';

export function useBookmark(kind: BookmarkKind, refId: string | undefined) {
  const userId = useCurrentUserId();
  const saved = useLearning((s) => s.bookmarks.some((b) => b.userId === userId && b.kind === kind && b.refId === refId));
  const toggle = useCallback(() => {
    if (!refId) return;
    const on = useLearning.getState().toggleBookmark(userId, kind, refId);
    haptic.light();
    toast(on ? 'Таңдаулыларға қосылды' : 'Таңдаулылардан алынды', on ? 'success' : 'info');
  }, [userId, kind, refId]);
  return { saved, toggle };
}
