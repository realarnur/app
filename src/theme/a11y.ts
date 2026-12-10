/**
 * Accessibility preferences: system "Reduce Motion" / "Reduce Transparency", each of which can be
 * overridden in Профиль → Баптаулар → Қолжетімділік.
 */
import { useEffect, useState } from 'react';
import { AccessibilityInfo, Platform } from 'react-native';
import { useSettings } from '@/store/settings';

function useSystemFlag(kind: 'motion' | 'transparency'): boolean {
  const [on, setOn] = useState(false);
  useEffect(() => {
    let alive = true;
    if (Platform.OS === 'web') {
      if (typeof window === 'undefined' || !window.matchMedia) return;
      const q = window.matchMedia(kind === 'motion' ? '(prefers-reduced-motion: reduce)' : '(prefers-reduced-transparency: reduce)');
      setOn(q.matches);
      const fn = (e: MediaQueryListEvent) => setOn(e.matches);
      q.addEventListener?.('change', fn);
      return () => q.removeEventListener?.('change', fn);
    }
    const getter = kind === 'motion' ? AccessibilityInfo.isReduceMotionEnabled : AccessibilityInfo.isReduceTransparencyEnabled;
    getter()
      .then((v) => alive && setOn(v))
      .catch(() => undefined);
    const sub = AccessibilityInfo.addEventListener(kind === 'motion' ? 'reduceMotionChanged' : 'reduceTransparencyChanged', (v: boolean) => setOn(v));
    return () => {
      alive = false;
      sub.remove();
    };
  }, [kind]);
  return on;
}

export function useReduceMotion(): boolean {
  const system = useSystemFlag('motion');
  const override = useSettings((s) => s.reduceMotion);
  return override === 'system' ? system : override === 'on';
}

export function useReduceTransparency(): boolean {
  const system = useSystemFlag('transparency');
  const override = useSettings((s) => s.reduceTransparency);
  return override === 'system' ? system : override === 'on';
}
