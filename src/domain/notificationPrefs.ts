/** Which notifications the person chose to see (Settings → Хабарландырулар). */
import type { AppNotification, ID, NotificationType } from '@/types/models';

export type NotificationTopics = Record<'live' | 'lessons' | 'homework' | 'results' | 'messages' | 'streak' | 'announcements', boolean>;

const TOPIC: Record<NotificationType, keyof NotificationTopics> = {
  live: 'live',
  lesson: 'lessons',
  homework: 'homework',
  result: 'results',
  message: 'messages',
  streak: 'streak',
  announcement: 'announcements',
};

/**
 * Hidden on display instead of never being created: turning a topic back on brings its history
 * back, and one person's choice does not cancel what is sent to others on the same device.
 */
export function visibleNotifications(all: AppNotification[], userId: ID, topics: NotificationTopics): AppNotification[] {
  return all.filter((n) => n.userId === userId && topics[TOPIC[n.type]] !== false);
}
