import { useMemo } from 'react';
import { visibleNotifications } from '@/domain/notificationPrefs';
import { useCommunity, useSettings } from '@/store';
import type { AppNotification, ID } from '@/types/models';

/** The person's notifications without the topics they switched off, newest first. */
export function useNotifications(userId: ID): { list: AppNotification[]; unread: number } {
  const all = useCommunity((s) => s.notifications);
  const topics = useSettings((s) => s.notificationPrefs);
  return useMemo(() => {
    const list = visibleNotifications(all, userId, topics).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    return { list, unread: list.filter((n) => !n.read).length };
  }, [all, userId, topics]);
}
