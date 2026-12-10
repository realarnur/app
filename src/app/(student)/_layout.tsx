import { Tabs } from 'expo-router/js-tabs';
import { BookOpen, ChartColumn, CircleUserRound, House, ListChecks } from 'lucide-react-native';
import React from 'react';
import { GlassTabBar, type TabMeta } from '@/components/glass';
import { RoleGate } from '@/components/ui/RoleGate';
import { colors } from '@/theme/tokens';

const META: Record<string, TabMeta> = {
  home: { label: 'Басты бет', icon: House },
  course: { label: 'Курс', icon: BookOpen },
  tests: { label: 'Тест', icon: ListChecks },
  analytics: { label: 'Талдау', icon: ChartColumn },
  profile: { label: 'Профиль', icon: CircleUserRound },
};

export default function StudentTabs() {
  return (
    <RoleGate role="student">
      <Tabs
        tabBar={(props) => <GlassTabBar {...props} meta={META} />}
        screenOptions={{ headerShown: false, sceneStyle: { backgroundColor: colors.bg }, animation: 'fade' }}
      >
        <Tabs.Screen name="home" options={{ title: 'Басты бет' }} />
        <Tabs.Screen name="course" options={{ title: 'Курс' }} />
        <Tabs.Screen name="tests" options={{ title: 'Тест' }} />
        <Tabs.Screen name="analytics" options={{ title: 'Талдау' }} />
        <Tabs.Screen name="profile" options={{ title: 'Профиль' }} />
      </Tabs>
    </RoleGate>
  );
}
