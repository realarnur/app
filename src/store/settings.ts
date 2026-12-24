import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { buildSettings, KEEP_FROM_VERSION, SEED_VERSION } from '@/data/seed';
import type { CertificateRules } from '@/domain/certificate';
import type { RatingWeights } from '@/domain/ranking';
import type { UnlockRules } from '@/domain/unlocking';
import { storage, STORE_KEYS } from './persist';
import type { A11yOverride, NotificationPrefs, SettingsData } from './types';

interface SettingsActions {
  setTimeOffset: (ms: number) => void;
  shiftTime: (ms: number) => void;
  setUnlockRules: (r: Partial<UnlockRules>) => void;
  setRatingWeights: (w: RatingWeights) => void;
  setUntConfig: (c: Partial<SettingsData['untConfig']>) => void;
  setCertRules: (r: Partial<CertificateRules>) => void;
  setNotificationPrefs: (p: Partial<NotificationPrefs>) => void;
  setReduceMotion: (v: A11yOverride) => void;
  setReduceTransparency: (v: A11yOverride) => void;
  setDailyGoal: (min: number) => void;
  setStudyHour: (hour: number) => void;
  setDailyReminderShownOn: (day: string | null) => void;
  setReminderId: (key: string, id: string | null) => void;
  reset: (now: number) => void;
}

export const useSettings = create<SettingsData & SettingsActions>()(
  persist(
    (set) => ({
      ...buildSettings(Date.now()),
      setTimeOffset: (ms) => set({ timeOffsetMs: ms }),
      shiftTime: (ms) => set((s) => ({ timeOffsetMs: s.timeOffsetMs + ms })),
      setUnlockRules: (r) => set((s) => ({ unlockRules: { ...s.unlockRules, ...r } })),
      setRatingWeights: (w) => set({ ratingWeights: w }),
      setUntConfig: (c) => set((s) => ({ untConfig: { ...s.untConfig, ...c } })),
      setCertRules: (r) => set((s) => ({ certRules: { ...s.certRules, ...r } })),
      setNotificationPrefs: (p) => set((s) => ({ notificationPrefs: { ...s.notificationPrefs, ...p } })),
      setReduceMotion: (v) => set({ reduceMotion: v }),
      setReduceTransparency: (v) => set({ reduceTransparency: v }),
      setDailyGoal: (min) => set({ dailyGoalMin: min }),
      setStudyHour: (hour) => set({ studyHour: hour }),
      setDailyReminderShownOn: (day) => set({ dailyReminderShownOn: day }),
      setReminderId: (key, id) =>
        set((s) => {
          const next = { ...s.scheduledReminderIds };
          if (id) next[key] = id;
          else delete next[key];
          return { scheduledReminderIds: next };
        }),
      reset: (now) => set(buildSettings(now)),
    }),
    { name: STORE_KEYS.settings, storage, version: SEED_VERSION, migrate: (saved, version) => (version === KEEP_FROM_VERSION ? saved : buildSettings(Date.now())) as never },
  ),
);

/** Current (possibly simulated) time in ms. Non-reactive helper for actions. */
export function nowMs(): number {
  return Date.now() + useSettings.getState().timeOffsetMs;
}
