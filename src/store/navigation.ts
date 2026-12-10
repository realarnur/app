import { homeFor } from '@/services/auth';
import { useSession } from './session';

const stageRoute: Record<string, string> = {
  verify: '/verify',
  profile: '/profile-setup',
  goal: '/goal',
  assessment: '/assessment',
};

/** Where the app should land given onboarding / auth progress and role. */
export function nextRouteForSession(): string {
  const s = useSession.getState();
  if (!s.onboardingDone) return '/onboarding';
  if (s.authStage === 'done' && s.currentUserId) return homeFor(s.role);
  if (stageRoute[s.authStage] && (s.pendingPhone || s.currentUserId)) return stageRoute[s.authStage];
  return '/welcome';
}
