import { Tabs } from 'expo-router/js-tabs';
import { CalendarDays, ClipboardList, Ellipsis, LayoutDashboard, Users } from 'lucide-react-native';
import React from 'react';
import { GlassTabBar, type TabMeta } from '@/components/glass';
import { colors } from '@/theme/tokens';

const META: Record<string, TabMeta> = {
  index: { label: 'Басты', icon: LayoutDashboard },
  groups: { label: 'Топтар', icon: Users },
  work: { label: 'Тапсырма', icon: ClipboardList },
  schedule: { label: 'Кесте', icon: CalendarDays },
  more: { label: 'Тағы', icon: Ellipsis },
};

export default function TeacherTabs() {
  return (
    <Tabs tabBar={(props) => <GlassTabBar {...props} meta={META} />} screenOptions={{ headerShown: false, sceneStyle: { backgroundColor: colors.bg }, animation: 'fade' }}>
      <Tabs.Screen name="index" options={{ title: 'Басты' }} />
      <Tabs.Screen name="groups" options={{ title: 'Топтар' }} />
      <Tabs.Screen name="work" options={{ title: 'Тапсырмалар' }} />
      <Tabs.Screen name="schedule" options={{ title: 'Кесте' }} />
      <Tabs.Screen name="more" options={{ title: 'Тағы' }} />
    </Tabs>
  );
}
