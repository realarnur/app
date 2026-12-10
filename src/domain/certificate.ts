/** Course completion certificate eligibility & numbering. */
import type { LessonProgress, TestAttempt } from '@/types/models';
import { hashString } from './random';

export interface CertificateRules {
  /** Required share of published lessons completed (percent). */
  minCompletion: number;
  /** Required best score on the ҰБТ simulator (percent). */
  minFinalScore: number;
}

export const DEFAULT_CERT_RULES: CertificateRules = { minCompletion: 100, minFinalScore: 70 };

export interface Eligibility {
  eligible: boolean;
  completionPercent: number;
  bestFinal: number | null;
  missing: string[];
}

export function certificateEligibility(
  publishedLessonIds: string[],
  progress: Record<string, LessonProgress>,
  attempts: TestAttempt[],
  rules: CertificateRules,
): Eligibility {
  const done = publishedLessonIds.filter((id) => progress[id]?.completedAt).length;
  const completionPercent = publishedLessonIds.length ? Math.round((done / publishedLessonIds.length) * 100) : 0;
  const finals = attempts.filter((a) => a.kind === 'unt').map((a) => a.percent);
  const bestFinal = finals.length ? Math.max(...finals) : null;
  const missing: string[] = [];
  if (completionPercent < rules.minCompletion)
    missing.push(`Сабақтардың кемінде ${rules.minCompletion}% аяқтаңыз (қазір ${completionPercent}%).`);
  if ((bestFinal ?? -1) < rules.minFinalScore)
    missing.push(`ҰБТ сынақ тестінен кемінде ${rules.minFinalScore}% жинаңыз${bestFinal !== null ? ` (үздік нәтиже ${bestFinal}%)` : ''}.`);
  return { eligible: missing.length === 0, completionPercent, bestFinal, missing };
}

export function certificateNumber(userId: string, issuedAt: string): string {
  const h = hashString(userId + issuedAt).toString(36).toUpperCase().padStart(7, '0').slice(0, 7);
  return `T360-DEMO-${issuedAt.slice(0, 4)}-${h}`;
}
