/** Admin web layout: a fixed Liquid Glass sidebar on wide screens; plain stack navigation on phones. */
import { router, usePathname } from 'expo-router';
import { LogOut, Wand2 } from 'lucide-react-native';
import React from 'react';
import { ScrollView, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { GlassView } from '@/components/glass';
import { LogoMark } from '@/components/illustrations/Logo';
import { PressableScale } from '@/components/ui/PressableScale';
import { Avatar, DemoBadge } from '@/components/ui/primitives';
import { Text } from '@/components/ui/Text';
import { signOutFlow } from '@/services/session';
import { useCurrentUser } from '@/store';
import { alpha, colors, layout, radius, spacing } from '@/theme/tokens';
import { ADMIN_NAV } from './AdminNav';

export function useAdminWide(): boolean {
  return useWindowDimensions().width >= layout.desktopBreakpoint;
}

/** Edit pages have their own addresses; the sidebar marks the list they belong to. */
const SECTION_OF = { user: '/admin/users', lesson: '/admin/course', question: '/admin/questions' };

export function AdminShell({ children }: { children: React.ReactNode }) {
  const wide = useAdminWide();
  const insets = useSafeAreaInsets();
  const path = usePathname();
  const user = useCurrentUser();
  if (!wide) return <>{children}</>;
  const section = path.replace(/^\/admin\/(user|lesson|question)(\/.*)?$/, (_, page: keyof typeof SECTION_OF) => SECTION_OF[page]);
  const isActive = (href: string) => (href === '/admin' ? section === '/admin' : section.startsWith(href));
  return (
    <View style={{ flex: 1, flexDirection: 'row', backgroundColor: colors.bg }}>
      <GlassView material="chrome" radius={0} bordered={false} style={{ width: layout.sidebarWidth, borderRightWidth: 1, borderRightColor: colors.glassBorder, paddingTop: insets.top + spacing.lg }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.sm, paddingHorizontal: spacing.lg, marginBottom: spacing.xl }}>
          <LogoMark size={34} />
          <View>
            <Text variant="callout" weight="800">
              TARIH 360
            </Text>
            <Text variant="micro" tone="muted">
              ӘКІМШІ ПАНЕЛІ
            </Text>
          </View>
        </View>
        <ScrollView contentContainerStyle={{ paddingHorizontal: spacing.sm, gap: 2 }}>
          {ADMIN_NAV.map((item) => {
            const active = isActive(item.href);
            return (
              <PressableScale key={item.href} onPress={() => router.navigate(item.href as never)} accessibilityRole="link" accessibilityLabel={item.title} accessibilityState={{ selected: active }}>
                <View
                  style={{
                    flexDirection: 'row',
                    alignItems: 'center',
                    gap: spacing.md,
                    paddingHorizontal: spacing.md,
                    paddingVertical: 10,
                    borderRadius: radius.sm,
                    backgroundColor: active ? alpha('accent', 0.24) : 'transparent',
                    borderWidth: 1,
                    borderColor: active ? alpha('accent', 0.35) : 'transparent',
                  }}
                >
                  <item.icon size={18} color={active ? colors.accentStrong : colors.textSecondary} />
                  <Text variant="callout" weight={active ? '700' : '500'} tone={active ? 'primary' : 'secondary'}>
                    {item.title}
                  </Text>
                </View>
              </PressableScale>
            );
          })}
        </ScrollView>
        <View style={{ padding: spacing.lg, gap: spacing.sm, borderTopWidth: 1, borderTopColor: colors.glassBorder }}>
          {user ? (
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.sm }}>
              <Avatar name={user.fullName} color={user.avatarColor} size={34} />
              <View style={{ flex: 1 }}>
                <Text variant="caption" weight="700" numberOfLines={1}>
                  {user.fullName}
                </Text>
                <Text variant="micro" tone="muted">
                  Әкімші
                </Text>
              </View>
              <DemoBadge />
            </View>
          ) : null}
          <PressableScale onPress={() => router.push('/demo')} accessibilityRole="button" accessibilityLabel="Демо басқару">
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.sm, paddingVertical: 6 }}>
              <Wand2 size={16} color={colors.textSecondary} />
              <Text variant="caption" tone="secondary">
                Демо басқару
              </Text>
            </View>
          </PressableScale>
          <PressableScale onPress={signOutFlow} accessibilityRole="button" accessibilityLabel="Шығу">
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.sm, paddingVertical: 6 }}>
              <LogOut size={16} color={colors.error} />
              <Text variant="caption" tone="error">
                Шығу
              </Text>
            </View>
          </PressableScale>
        </View>
      </GlassView>
      <View style={{ flex: 1 }}>{children}</View>
    </View>
  );
}
