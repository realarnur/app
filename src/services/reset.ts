/** «Демо деректерін қалпына келтіру» with everything that lives outside the stores. */
import { resetDemoData, useContent, useLearning, useSession, useSettings } from '@/store';
import { toast } from '@/store/ui';
import { cancelReminder } from './notifications';
import { removeOffline } from './offline';
import { resetTo } from './session';
import { deleteSlideFiles } from './slides';

export async function resetDemoFlow(): Promise<void> {
  // Collected first: after the reset nothing points to these files and reminders any more.
  const { downloads } = useLearning.getState();
  const lessons = Object.values(useContent.getState().lessons);
  const reminders = Object.values(useSettings.getState().scheduledReminderIds);
  for (const d of downloads) await removeOffline(d).catch(() => undefined);
  await Promise.all(reminders.map((id) => cancelReminder(id)));

  resetDemoData();
  await deleteSlideFiles(lessons);
  if (!useSession.getState().currentUserId) resetTo('/welcome');
  toast('Демо деректері қалпына келтірілді', 'success');
}
