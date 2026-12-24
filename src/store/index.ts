/**
 * Store façade: hydration gate, demo reset and the most common derived selectors.
 */
import { useEffect, useMemo, useState } from 'react';
import { buildSeed } from '@/data/seed';
import { computeAllAccess, type LessonAccess } from '@/domain/unlocking';
import type { ID, StudentProfile, User } from '@/types/models';
import { useCommunity } from './community';
import { useContent } from './content';
import { useLearning } from './learning';
import { useSession } from './session';
import { useSettings, nowMs } from './settings';

export { useCommunity, useContent, useLearning, useSession, useSettings, nowMs };

const stores = [useSession, useContent, useLearning, useCommunity, useSettings] as const;

let initialPersisted = false;
/**
 * zustand/persist only writes on the first change. The demo seed is built relative to the launch
 * time, so it is saved right after the first hydration; otherwise every reload would rebuild it and
 * time-relative data (release dates, history) would keep shifting forward.
 */
async function persistInitialSeed(): Promise<void> {
  if (initialPersisted) return;
  initialPersisted = true;
  for (const store of stores) {
    const { name, storage } = store.persist.getOptions();
    if (!name || !storage) continue;
    const existing = await storage.getItem(name);
    // A no-op update makes the persist middleware write the current (seeded) state.
    if (existing == null) (store.setState as (partial: object) => void)({});
  }
}

/** True once every persisted store has been read back from storage. */
export function useHydrated(): boolean {
  const [ready, setReady] = useState(() => stores.every((s) => s.persist.hasHydrated()));
  useEffect(() => {
    if (ready) {
      void persistInitialSeed();
      return;
    }
    const check = () => {
      if (stores.every((s) => s.persist.hasHydrated())) setReady(true);
    };
    const unsubs = stores.map((s) => s.persist.onFinishHydration(check));
    check();
    return () => unsubs.forEach((u) => u());
  }, [ready]);
  return ready;
}

/**
 * «Демо деректерін қалпына келтіру» — rebuilds every dataset relative to the real current time.
 * The demo accounts stay signed in. An account created on this device is part of what gets
 * erased, so its session ends. Screens use `resetDemoFlow`, which also clears files and reminders.
 */
export function resetDemoData(): void {
  const now = Date.now();
  const seed = buildSeed(now);
  useSettings.getState().reset(now);
  useContent.getState().reset();
  useLearning.getState().reset(seed.learning);
  useCommunity.getState().reset(seed.community);
  const { currentUserId, signOut } = useSession.getState();
  if (currentUserId && !seed.community.users.some((u) => u.id === currentUserId)) signOut();
}

export function useCurrentUser(): User | null {
  const id = useSession((s) => s.currentUserId);
  const users = useCommunity((s) => s.users);
  return useMemo(() => users.find((u) => u.id === id) ?? null, [users, id]);
}

export function useCurrentUserId(): ID {
  return useSession((s) => s.currentUserId) ?? '';
}

export function useStudentProfile(userId: ID | null | undefined): StudentProfile | null {
  const students = useCommunity((s) => s.students);
  return useMemo(() => students.find((p) => p.userId === userId) ?? null, [students, userId]);
}

export function useUserMap(): Map<ID, User> {
  const users = useCommunity((s) => s.users);
  return useMemo(() => new Map(users.map((u) => [u.id, u])), [users]);
}

const EMPTY = {};

/** Lesson access map for a user. `now` should come from `useNow` so scheduled lessons open live. */
export function useLessonAccess(userId: ID, now: number): Record<ID, LessonAccess> {
  const modules = useContent((s) => s.modules);
  const lessons = useContent((s) => s.lessons);
  const progress = useLearning((s) => s.progress[userId] ?? EMPTY);
  const rules = useSettings((s) => s.unlockRules);
  // Re-evaluate at minute granularity — enough for release-time transitions.
  const minute = Math.floor(now / 60_000);
  return useMemo(
    () => computeAllAccess(modules, lessons, progress, rules, minute * 60_000),
    [modules, lessons, progress, rules, minute],
  );
}

export function useUserProgress(userId: ID) {
  return useLearning((s) => s.progress[userId] ?? EMPTY) as Record<ID, import('@/types/models').LessonProgress>;
}

export function useUserAttempts(userId: ID) {
  const attempts = useLearning((s) => s.attempts);
  return useMemo(() => attempts.filter((a) => a.userId === userId), [attempts, userId]);
}
