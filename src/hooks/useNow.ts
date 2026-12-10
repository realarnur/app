import { useEffect, useState } from 'react';
import { useSettings } from '@/store/settings';

/**
 * Current time including the demo time-simulation offset (Әкімші → Уақытты модельдеу).
 * Re-renders every `intervalMs`.
 */
export function useNow(intervalMs = 30_000): number {
  const offset = useSettings((s) => s.timeOffsetMs);
  const [real, setReal] = useState(() => Date.now());
  useEffect(() => {
    setReal(Date.now());
    const t = setInterval(() => setReal(Date.now()), intervalMs);
    return () => clearInterval(t);
  }, [intervalMs]);
  return real + offset;
}
