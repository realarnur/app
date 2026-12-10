/**
 * The role's bottom menu on pages outside the tab navigator (lesson, homework, settings…).
 * A tap closes every page above the tabs and opens the chosen tab, so «Басты бет» is one tap
 * away from anywhere.
 */
import { router, usePathname } from 'expo-router';
import React from 'react';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { TabBarView } from '@/components/glass';
import { haptic } from '@/services/haptics';
import { useCurrentUser, useSession } from '@/store';
import { parentTab, tabsForRole, type RoleTab } from './roleTabs';

/** Tabs to show on a sub-screen, or null (signed out, admin, or onboarding). */
export function useSubScreenTabs(enabled: boolean): RoleTab[] | null {
  const user = useCurrentUser();
  const done = useSession((s) => s.authStage === 'done');
  if (!enabled || !done) return null;
  return tabsForRole(user?.role);
}

export function RoleTabBar({ tabs }: { tabs: RoleTab[] }) {
  const insets = useSafeAreaInsets();
  const path = usePathname();
  const user = useCurrentUser();
  const active = parentTab(user?.role, path);
  const activeIndex = tabs.findIndex((t) => t.name === active);
  return (
    <TabBarView
      items={tabs.map((t) => ({ key: t.name, label: t.label, icon: t.icon, testID: `tab-${t.name}` }))}
      activeIndex={activeIndex}
      bottomInset={insets.bottom}
      onSelect={(i) => {
        haptic.selection();
        router.dismissTo(tabs[i].href as never);
      }}
    />
  );
}
