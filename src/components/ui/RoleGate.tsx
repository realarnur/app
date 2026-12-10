/**
 * Prototype role gate: keeps each role inside its own navigation. Demonstration only —
 * real authorization must be enforced by a backend.
 */
import { Redirect } from 'expo-router';
import React from 'react';
import { homeFor } from '@/services/auth';
import { useSession } from '@/store';
import type { Role } from '@/types/models';

export function RoleGate({ role, children }: { role: Role | Role[]; children: React.ReactNode }) {
  const userId = useSession((s) => s.currentUserId);
  const current = useSession((s) => s.role);
  const stage = useSession((s) => s.authStage);
  if (!userId || stage !== 'done') return <Redirect href="/" />;
  const allowed = Array.isArray(role) ? role : [role];
  if (!current || !allowed.includes(current)) return <Redirect href={homeFor(current) as never} />;
  return <>{children}</>;
}
