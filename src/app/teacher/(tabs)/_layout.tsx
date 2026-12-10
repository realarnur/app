import { Tabs } from 'expo-router/js-tabs';
import React from 'react';
import { TEACHER_TABS } from '@/components/navigation/roleTabs';
import { tabTransition } from '@/components/navigation/tabTransitions';
import { usePreloadTabs } from '@/components/navigation/usePreloadTabs';
import { useReduceMotion } from '@/theme/a11y';
import { colors } from '@/theme/tokens';

/** The bar is drawn once for the whole app by `GlobalTabBar` (root layout). */
const NO_BAR = () => null;

export default function TeacherTabs() {
  const reduce = useReduceMotion();
  usePreloadTabs(TEACHER_TABS);
  return (
    <Tabs tabBar={NO_BAR} screenOptions={{ headerShown: false, sceneStyle: { backgroundColor: colors.bg }, ...tabTransition(reduce) }}>
      {TEACHER_TABS.map((t) => (
        <Tabs.Screen key={t.name} name={t.name} options={{ title: t.label }} />
      ))}
    </Tabs>
  );
}
