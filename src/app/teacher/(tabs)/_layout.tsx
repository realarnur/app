import { Tabs } from 'expo-router/js-tabs';
import React from 'react';
import { GlassTabBar, type TabMeta } from '@/components/glass';
import { TEACHER_TABS } from '@/components/navigation/roleTabs';
import { colors } from '@/theme/tokens';

const META: Record<string, TabMeta> = Object.fromEntries(TEACHER_TABS.map((t) => [t.name, { label: t.label, icon: t.icon }]));

export default function TeacherTabs() {
  return (
    <Tabs tabBar={(props) => <GlassTabBar {...props} meta={META} />} screenOptions={{ headerShown: false, sceneStyle: { backgroundColor: colors.bg }, animation: 'fade' }}>
      {TEACHER_TABS.map((t) => (
        <Tabs.Screen key={t.name} name={t.name} options={{ title: t.label }} />
      ))}
    </Tabs>
  );
}
