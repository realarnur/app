/**
 * Stack navigator for iOS and Android: the native stack, with the app's transition kinds mapped to
 * native animations. The web build uses `AppStack.web.tsx` instead.
 */
import { Stack, type NativeStackNavigationOptions } from 'expo-router';
import React from 'react';
import { useReduceMotion } from '@/theme/a11y';
import { colors } from '@/theme/tokens';
import { TRANSITION_MS, type StackTransition, type TransitionMap } from './transitions';

function optionsFor(kind: StackTransition, reduce: boolean): NativeStackNavigationOptions {
  if (kind === 'none') return { animation: 'none' };
  if (reduce) return { animation: 'fade', animationDuration: TRANSITION_MS.reduced };
  if (kind === 'fade') return { animation: 'fade', animationDuration: TRANSITION_MS.fade };
  if (kind === 'up') return { animation: 'slide_from_bottom', animationDuration: TRANSITION_MS.open };
  return { animation: 'slide_from_right', animationDuration: TRANSITION_MS.open };
}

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
        contentStyle: { backgroundColor: colors.bg },
        ...optionsFor(transitions?.[route.name] ?? initial, reduce),
      })}
    >
      {children}
    </Stack>
  );
}

AppStack.Screen = Stack.Screen;
AppStack.Protected = Stack.Protected;
