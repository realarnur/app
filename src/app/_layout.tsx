import { DarkTheme, DefaultTheme, ThemeProvider } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import React, { useEffect } from 'react';
import { Platform, View } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { AppStack } from '@/components/navigation/AppStack';
import { GlobalTabBar } from '@/components/navigation/GlobalTabBar';
import type { TransitionMap } from '@/components/navigation/transitions';
import { DialogHost, ToastHost } from '@/components/ui/Hosts';
import { ReminderHost } from '@/components/ui/ReminderHost';
import { NotificationBridge } from '@/services/notifications';
import { useHydrated, useSession } from '@/store';
import { colors, scheme } from '@/theme/tokens';
import { installWebMotionStyles } from '@/theme/webMotion';

SplashScreen.preventAutoHideAsync().catch(() => undefined);

/** Whole areas cross-fade; a running test rises from the bottom; everything else slides in. */
const TRANSITIONS: TransitionMap = {
  index: 'fade',
  onboarding: 'fade',
  '(auth)': 'fade',
  '(student)': 'fade',
  teacher: 'fade',
  admin: 'fade',
  'quiz/index': 'up',
};

const baseTheme = scheme === 'dark' ? DarkTheme : DefaultTheme;
const theme = {
  ...baseTheme,
  colors: { ...baseTheme.colors, background: colors.bg, card: colors.bgSecondary, primary: colors.accent, text: colors.text, border: colors.border },
};

export default function RootLayout() {
  const hydrated = useHydrated();
  const signedIn = useSession((st) => !!st.currentUserId && st.authStage === 'done');

  useEffect(() => {
    if (hydrated) SplashScreen.hideAsync().catch(() => undefined);
  }, [hydrated]);

  useEffect(() => {
    if (Platform.OS === 'web' && typeof document !== 'undefined') {
      document.documentElement.style.backgroundColor = colors.bg;
      document.documentElement.lang = 'kk';
      installWebMotionStyles();
    }
  }, []);

  if (!hydrated) return <View style={{ flex: 1, backgroundColor: colors.bg }} />;

  return (
    // Clipped, so a page sliding in from the side never makes a mobile browser zoom out to fit it.
    <GestureHandlerRootView style={{ flex: 1, backgroundColor: colors.bg, overflow: 'hidden' }}>
      <ThemeProvider value={theme}>
        <StatusBar style={scheme === 'dark' ? 'light' : 'dark'} />
        <AppStack transitions={TRANSITIONS}>
          <AppStack.Screen name="index" />
          <AppStack.Screen name="onboarding" />
          <AppStack.Screen name="(auth)" />
          {/* Everything below needs a signed-in demo account; signed-out deep links fall back to the index route. */}
          <AppStack.Protected guard={signedIn}>
            <AppStack.Screen name="(student)" />
            <AppStack.Screen name="teacher" />
            <AppStack.Screen name="admin" />
            <AppStack.Screen name="atlas/index" />
            <AppStack.Screen name="certificate" />
            <AppStack.Screen name="demo" />
            <AppStack.Screen name="downloads" />
            <AppStack.Screen name="encyclopedia/event/[id]" />
            <AppStack.Screen name="encyclopedia/index" />
            <AppStack.Screen name="encyclopedia/person/[id]" />
            <AppStack.Screen name="encyclopedia/state/[id]" />
            <AppStack.Screen name="encyclopedia/term/[id]" />
            <AppStack.Screen name="favorites" />
            <AppStack.Screen name="history" />
            <AppStack.Screen name="homework/[id]" />
            <AppStack.Screen name="homework/index" />
            <AppStack.Screen name="lesson/[id]" />
            <AppStack.Screen name="live/[id]" />
            <AppStack.Screen name="messages/[id]" />
            <AppStack.Screen name="messages/index" />
            <AppStack.Screen name="mistakes" />
            <AppStack.Screen name="module/[id]" />
            <AppStack.Screen name="notifications" />
            <AppStack.Screen name="profile" />
            <AppStack.Screen name="profile-edit" />
            <AppStack.Screen name="quiz/index" />
            <AppStack.Screen name="quiz/result/[id]" />
            <AppStack.Screen name="quiz/review/[id]" />
            <AppStack.Screen name="ranking" />
            <AppStack.Screen name="schedule" />
            <AppStack.Screen name="search" />
            <AppStack.Screen name="settings" />
            <AppStack.Screen name="streak" />
            <AppStack.Screen name="timeline" />
          </AppStack.Protected>
        </AppStack>
        <GlobalTabBar />
        <NotificationBridge />
        <ReminderHost />
        <DialogHost />
        <ToastHost />
      </ThemeProvider>
    </GestureHandlerRootView>
  );
}
