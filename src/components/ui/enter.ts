/**
 * Entrance animations shared by pages and lists.
 *
 * - `rise(i)`: fade in while rising ~25pt, delayed by the item's position (a stagger), so a page
 *   builds up from top to bottom instead of popping in at once.
 * - `appear`: a short fade for content that shows up later (a new card, a changed question).
 *
 * Callers skip these when Reduce Motion is on.
 */
import { Easing, FadeIn, FadeInDown, FadeOut, ZoomIn } from 'react-native-reanimated';

const EASE = Easing.bezier(0.2, 0, 0, 1);
export const STAGGER_MS = 35;
const MAX_STEPS = 6;

export function rise(index: number) {
  return FadeInDown.duration(380)
    .delay(Math.min(index, MAX_STEPS) * STAGGER_MS)
    .easing(EASE);
}

export const appear = FadeIn.duration(200);
export const vanish = FadeOut.duration(160);
export const pop = ZoomIn.duration(260).easing(EASE);
