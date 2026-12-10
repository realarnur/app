/**
 * Web only: colour changes on interactive elements (a picked answer, a selected chip, a focused
 * field) ease over ~180 ms instead of snapping. Opacity and transform are left alone because
 * Reanimated drives those frame by frame. Turned off when the system asks for reduced motion.
 */
import { Platform } from 'react-native';

const ID = 't360-motion';
const TARGETS = '[role="button"],[role="radio"],[role="checkbox"],[role="tab"],[role="switch"],[role="link"],input,textarea';

export function installWebMotionStyles(): void {
  if (Platform.OS !== 'web' || typeof document === 'undefined' || document.getElementById(ID)) return;
  const el = document.createElement('style');
  el.id = ID;
  el.textContent =
    `${TARGETS}{transition:background-color .18s ease,border-color .18s ease,color .18s ease,box-shadow .18s ease}` +
    `@media (prefers-reduced-motion: reduce){${TARGETS}{transition:none}}`;
  document.head.appendChild(el);
}
