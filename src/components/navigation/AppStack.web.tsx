/**
 * Stack navigator for the web. The native stack renders no transitions in a browser, so the web
 * build uses Expo Router's JavaScript stack with the app's own transitions: the new page fades in
 * while it travels a short distance (right → left for `push`, bottom → top for `up`, a slight zoom
 * for `fade`), and the page underneath dims and recedes a little.
 *
 * Cards are transparent: until the new page has rendered (which can take a few hundred ms on a slow
 * device) the previous page stays visible underneath instead of a blank screen. Every page draws
 * its own opaque backdrop (`Screen` → `AmbientBackground`), so once rendered it covers the old one.
 */
import {
  Stack,
  type StackCardInterpolatedStyle,
  type StackCardInterpolationProps,
  type StackNavigationOptions,
} from 'expo-router/js-stack';
import React from 'react';
import { Animated, Easing } from 'react-native';
import { useReduceMotion } from '@/theme/a11y';
import { TRANSITION_MS, type StackTransition, type TransitionMap } from './transitions';

type TransitionSpec = NonNullable<StackNavigationOptions['transitionSpec']>['open'];

/** Opening decelerates into place; closing accelerates away, so the closing page's fade is brief. */
const EASE_OPEN = Easing.bezier(0.2, 0, 0, 1);
const EASE_CLOSE = Easing.bezier(0.4, 0, 1, 1);

const timing = (duration: number, easing = EASE_OPEN): TransitionSpec => ({ animation: 'timing', config: { duration, easing } });

function make(kind: 'push' | 'up' | 'fade' | 'reduced') {
  return function interpolate({ current, next }: StackCardInterpolationProps): StackCardInterpolatedStyle {
    const p = current.progress;
    // Incoming page: reaches full opacity in the first half of the move, so the two pages barely overlap.
    const opacityIn = p.interpolate({ inputRange: [0, 0.4], outputRange: [0, 1], extrapolate: 'clamp' });
    // Page underneath (it uses the incoming page's interpolator): dims and recedes slightly.
    const dim = next ? next.progress.interpolate({ inputRange: [0, 1], outputRange: [1, 0.55], extrapolate: 'clamp' }) : 1;
    const opacity = Animated.multiply(opacityIn, dim);
    if (kind === 'reduced') return { cardStyle: { opacity } };

    const recede = next ? next.progress.interpolate({ inputRange: [0, 1], outputRange: [1, 0.985], extrapolate: 'clamp' }) : 1;
    const zoom = kind === 'fade' ? p.interpolate({ inputRange: [0, 1], outputRange: [1.02, 1], extrapolate: 'clamp' }) : 1;
    const scale = Animated.multiply(zoom, recede);
    const travel = p.interpolate({ inputRange: [0, 1], outputRange: [kind === 'up' ? 36 : 28, 0], extrapolate: 'clamp' });
    const move = kind === 'push' ? { translateX: travel } : kind === 'up' ? { translateY: travel } : { translateX: 0 };
    return { cardStyle: { opacity, transform: [move, { scale }] } };
  };
}

const INTERPOLATORS = { push: make('push'), up: make('up'), fade: make('fade'), reduced: make('reduced') };

function optionsFor(kind: StackTransition, reduce: boolean): StackNavigationOptions {
  if (kind === 'none') return { animation: 'none' };
  const key = reduce ? 'reduced' : kind;
  const open = reduce ? TRANSITION_MS.reduced : kind === 'fade' ? TRANSITION_MS.fade : TRANSITION_MS.open;
  const close = reduce ? TRANSITION_MS.reduced : kind === 'fade' ? TRANSITION_MS.fade : TRANSITION_MS.close;
  return {
    // The JS stack disables animation on the web unless `animation` is set; our interpolator and
    // timing below replace the preset's.
    animation: 'default',
    cardStyleInterpolator: INTERPOLATORS[key],
    transitionSpec: { open: timing(open), close: timing(close, EASE_CLOSE) },
    cardOverlayEnabled: false,
    cardShadowEnabled: false,
    gestureEnabled: false,
  };
}

/**
 * `flex` + `overflow` pin every card to the window. Without them, when the stack fills the browser
 * window (always the case on a phone) React Navigation only gives the card `min-height: 100%` and
 * expects the document to scroll. Ours doesn't (`body { overflow: hidden }`), so a long page would
 * grow past the screen and its ScrollView would have nothing to scroll.
 */
const CARD = { backgroundColor: 'transparent', flex: 1, overflow: 'hidden' } as const;

type Props = {
  /** Transition for routes not listed in `transitions`. */
  initial?: StackTransition;
  transitions?: TransitionMap;
  children?: React.ReactNode;
};

export function AppStack({ initial = 'push', transitions, children }: Props) {
  const reduce = useReduceMotion();
  return (
    <Stack
      screenOptions={({ route }) => ({
        headerShown: false,
        cardStyle: CARD,
        ...optionsFor(transitions?.[route.name] ?? initial, reduce),
      })}
    >
      {children}
    </Stack>
  );
}

AppStack.Screen = Stack.Screen;
AppStack.Protected = Stack.Protected;
