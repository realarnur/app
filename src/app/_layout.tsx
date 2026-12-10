import { DarkTheme, Stack, ThemeProvider } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import React, { useEffect } from 'react';
import { Platform, View } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { DialogHost, ToastHost } from '@/components/ui/Hosts';
import { NotificationBridge } from '@/services/notifications';
import { useHydrated, useSession } from '@/store';
import { colors } from '@/theme/tokens';

SplashScreen.preventAutoHideAsync().catch(() => undefined);

const theme = {
  ...DarkTheme,
  colors: { ...DarkTheme.colors, background: colors.bg, card: colors.bgSecondary, primary: colors.violetLiquid, text: colors.text, border: colors.border },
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
    }
  }, []);

  if (!hydrated) return <View style={{ flex: 1, backgroundColor: colors.bg }} />;

  return (
    <GestureHandlerRootView style={{ flex: 1, backgroundColor: colors.bg }}>
      <ThemeProvider value={theme}>
        <StatusBar style="light" />
        <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.bg }, animation: 'default' }}>
          <Stack.Screen name="index" options={{ animation: 'fade' }} />
          <Stack.Screen name="onboarding" options={{ animation: 'fade' }} />
          <Stack.Screen name="(auth)" options={{ animation: 'fade' }} />
          {/* Everything below needs a signed-in demo account; signed-out deep links fall back to the index route. */}
          <Stack.Protected guard={signedIn}>
            <Stack.Screen name="(student)" options={{ animation: 'fade' }} />
            <Stack.Screen name="teacher" options={{ animation: 'fade' }} />
            <Stack.Screen name="admin" options={{ animation: 'fade' }} />
            <Stack.Screen name="ai" />
            <Stack.Screen name="atlas/index" />
            <Stack.Screen name="certificate" />
            <Stack.Screen name="demo" />
            <Stack.Screen name="downloads" />
            <Stack.Screen name="encyclopedia/event/[id]" />
            <Stack.Screen name="encyclopedia/index" />
            <Stack.Screen name="encyclopedia/person/[id]" />
            <Stack.Screen name="encyclopedia/state/[id]" />
            <Stack.Screen name="encyclopedia/term/[id]" />
            <Stack.Screen name="favorites" />
            <Stack.Screen name="flashcards/index" />
            <Stack.Screen name="flashcards/study" />
            <Stack.Screen name="history" />
            <Stack.Screen name="homework/[id]" />
            <Stack.Screen name="homework/index" />
            <Stack.Screen name="lesson/[id]" />
            <Stack.Screen name="live/[id]" />
            <Stack.Screen name="messages/[id]" />
            <Stack.Screen name="messages/index" />
            <Stack.Screen name="mistakes" />
            <Stack.Screen name="module/[id]" />
            <Stack.Screen name="notifications" />
            <Stack.Screen name="profile-edit" />
            <Stack.Screen name="quiz/index" />
            <Stack.Screen name="quiz/result/[id]" />
            <Stack.Screen name="quiz/review/[id]" />
            <Stack.Screen name="ranking" />
            <Stack.Screen name="schedule" />
            <Stack.Screen name="search" />
            <Stack.Screen name="settings" />
            <Stack.Screen name="streak" />
            <Stack.Screen name="timeline" />
          </Stack.Protected>
        </Stack>
        <NotificationBridge />
        <DialogHost />
        <ToastHost />
      </ThemeProvider>
    </GestureHandlerRootView>
  );
}
