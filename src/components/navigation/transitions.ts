/**
 * Screen transitions shared by every stack in the app.
 *
 * - `push`: a new screen slides in a little from the right while fading in (default).
 * - `fade`: cross-fade, for switching between whole areas (auth, role homes, onboarding).
 * - `up`: rises from the bottom, for focused flows such as a running test.
 * - `none`: no animation (e.g. the wide admin layout, where the sidebar stays put).
 *
 * `AppStack.tsx` maps these to native-stack animations on iOS/Android; `AppStack.web.tsx` maps them
 * to the JavaScript stack, because the native stack has no transitions on the web.
 * With "Reduce motion" on, every kind becomes a short cross-fade (or none).
 */
export type StackTransition = 'push' | 'fade' | 'up' | 'none';

/** Route name → transition. Routes not listed use the stack's default. */
export type TransitionMap = Record<string, StackTransition>;

export const TRANSITION_MS = { open: 300, close: 240, fade: 220, tab: 200, reduced: 120 } as const;
