import { Tabs } from 'expo-router/js-tabs';
import React from 'react';
import { GlassTabBar, type TabMeta } from '@/components/glass';
import { STUDENT_TABS } from '@/components/navigation/roleTabs';
import { RoleGate } from '@/components/ui/RoleGate';
import { colors } from '@/theme/tokens';

const META: Record<string, TabMeta> = Object.fromEntries(STUDENT_TABS.map((t) => [t.name, { label: t.label, icon: t.icon }]));

export default function StudentTabs() {
  return (
    <RoleGate role="student">
      <Tabs
        tabBar={(props) => <GlassTabBar {...props} meta={META} />}
        screenOptions={{ headerShown: false, sceneStyle: { backgroundColor: colors.bg }, animation: 'fade' }}
      >
        {STUDENT_TABS.map((t) => (
          <Tabs.Screen key={t.name} name={t.name} options={{ title: t.label }} />
        ))}
      </Tabs>
    </RoleGate>
  );
}
