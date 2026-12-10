import { Tabs } from 'expo-router/js-tabs';
import React from 'react';
import { STUDENT_TABS } from '@/components/navigation/roleTabs';
import { tabTransition } from '@/components/navigation/tabTransitions';
import { RoleGate } from '@/components/ui/RoleGate';
import { useReduceMotion } from '@/theme/a11y';
import { colors } from '@/theme/tokens';

/** The bar is drawn once for the whole app by `GlobalTabBar` (root layout). */
const NO_BAR = () => null;

export default function StudentTabs() {
  const reduce = useReduceMotion();
  return (
    <RoleGate role="student">
      <Tabs
        tabBar={NO_BAR}
        screenOptions={{ headerShown: false, sceneStyle: { backgroundColor: colors.bg }, ...tabTransition(reduce) }}
      >
        {STUDENT_TABS.map((t) => (
          <Tabs.Screen key={t.name} name={t.name} options={{ title: t.label }} />
        ))}
      </Tabs>
    </RoleGate>
  );
}
