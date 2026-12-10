import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { GoalId, ID, Role } from '@/types/models';
import { storage, STORE_KEYS } from './persist';
import type { AuthStage, SessionData } from './types';

interface SessionActions {
  finishOnboarding: () => void;
  startPhone: (phone: string, code: string) => void;
  resendCode: (code: string) => void;
  setStage: (stage: AuthStage) => void;
  signIn: (userId: ID, role: Role, method: SessionData['loginMethod'], stage?: AuthStage) => void;
  setDraft: (d: Partial<Pick<SessionData, 'draftName' | 'draftGoal' | 'draftTarget'>>) => void;
  setDraftGoal: (goal: GoalId, target: number) => void;
  switchRole: (userId: ID, role: Role) => void;
  signOut: () => void;
  reset: () => void;
}

const initial: SessionData = {
  onboardingDone: false,
  authStage: 'signed_out',
  pendingPhone: null,
  pendingCode: null,
  loginMethod: null,
  currentUserId: null,
  role: null,
  draftName: '',
  draftGoal: null,
  draftTarget: 15,
};

export const useSession = create<SessionData & SessionActions>()(
  persist(
    (set) => ({
      ...initial,
      finishOnboarding: () => set({ onboardingDone: true }),
      startPhone: (phone, code) => set({ pendingPhone: phone, pendingCode: code, authStage: 'verify', loginMethod: 'phone' }),
      resendCode: (code) => set({ pendingCode: code }),
      setStage: (stage) => set({ authStage: stage }),
      signIn: (userId, role, method, stage = 'done') =>
        set({ currentUserId: userId, role, loginMethod: method, authStage: stage, pendingCode: null, onboardingDone: true }),
      setDraft: (d) => set(d),
      setDraftGoal: (goal, target) => set({ draftGoal: goal, draftTarget: target }),
      switchRole: (userId, role) => set({ currentUserId: userId, role, authStage: 'done', loginMethod: 'demo', onboardingDone: true }),
      signOut: () => set({ ...initial, onboardingDone: true }),
      reset: () => set({ ...initial }),
    }),
    { name: STORE_KEYS.session, storage, version: 1 },
  ),
);
