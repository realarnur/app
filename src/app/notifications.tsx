import { router } from 'expo-router';
import { Award, Bell, BellOff, BookOpen, CheckCheck, ClipboardList, Flame, Megaphone, MessageCircle, Trash2, Video } from 'lucide-react-native';
import React, { useMemo, useState } from 'react';
import { View } from 'react-native';
import { GlassCard, GlassIconButton, GlassSegmentedControl } from '@/components/glass';
import { EmptyState, Row } from '@/components/ui/primitives';
import { PressableScale } from '@/components/ui/PressableScale';
import { MotionItem } from '@/components/ui/MotionItem';
import { Screen } from '@/components/ui/Screen';
import { Text } from '@/components/ui/Text';
import { relativeTime } from '@/domain/time';
import { useNow } from '@/hooks/useNow';
import { useCommunity, useCurrentUserId } from '@/store';
import { alpha, colors, spacing } from '@/theme/tokens';
import type { NotificationType } from '@/types/models';

const ICON: Record<NotificationType, typeof Bell> = {
  live: Video,
  lesson: BookOpen,
  homework: ClipboardList,
  result: Award,
  message: MessageCircle,
  streak: Flame,
  announcement: Megaphone,
};

export default function Notifications() {
  const userId = useCurrentUserId();
  const all = useCommunity((s) => s.notifications);
  const { markNotificationRead, markAllRead, deleteNotification } = useCommunity.getState();
  const now = useNow();
  const [filter, setFilter] = useState<'all' | 'unread'>('all');
  const mine = useMemo(() => all.filter((n) => n.userId === userId).sort((a, b) => b.createdAt.localeCompare(a.createdAt)), [all, userId]);
  const unread = mine.filter((n) => !n.read).length;
  const list = filter === 'unread' ? mine.filter((n) => !n.read) : mine;

  return (
    <Screen
      title="Хабарландырулар"
      subtitle={unread ? `${unread} оқылмаған` : 'Барлығы оқылды'}
      headerRight={unread ? <GlassIconButton icon={CheckCheck} label="Барлығын оқылды деп белгілеу" onPress={() => markAllRead(userId)} /> : undefined}
    >
      <GlassSegmentedControl
        segments={[
          { key: 'all', label: `Барлығы · ${mine.length}` },
          { key: 'unread', label: `Оқылмаған · ${unread}` },
        ]}
        value={filter}
        onChange={(k) => setFilter(k as 'all' | 'unread')}
      />
      <View style={{ gap: spacing.sm, marginTop: spacing.lg }}>
        {!list.length ? <EmptyState icon={BellOff} title="Хабарландыру жоқ" message="Жаңа сабақтар, үй жұмыстары мен нәтижелер осында пайда болады." /> : null}
        {list.map((n) => {
          const Icon = ICON[n.type];
          return (
            <MotionItem key={n.id}>
              <GlassCard variant={n.read ? 'translucent' : 'glass'} padding={spacing.md}>
                {/* Open and delete are sibling buttons: nesting buttons is invalid on web. */}
                <Row style={{ alignItems: 'flex-start' }} gap={spacing.md}>
                  <PressableScale
                    style={{ flex: 1, flexDirection: 'row', alignItems: 'flex-start', gap: spacing.md }}
                    onPress={() => {
                      markNotificationRead(n.id);
                      if (n.route) router.push(n.route as never);
                    }}
                    accessibilityRole="button"
                    accessibilityLabel={`${n.read ? '' : 'Оқылмаған. '}${n.title}. ${n.body}`}
                  >
                    <View style={{ width: 38, height: 38, borderRadius: 12, alignItems: 'center', justifyContent: 'center', backgroundColor: alpha('accent', 0.18) }}>
                      <Icon size={19} color={colors.accentPale} />
                    </View>
                    <View style={{ flex: 1 }}>
                      <Row style={{ justifyContent: 'space-between' }}>
                        <Text variant="callout" weight={n.read ? '500' : '700'} style={{ flex: 1 }}>
                          {n.title}
                        </Text>
                        {!n.read ? <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: colors.accentLight }} /> : null}
                      </Row>
                      <Text variant="caption" tone="secondary" style={{ marginTop: 2 }}>
                        {n.body}
                      </Text>
                      <Text variant="micro" tone="muted" style={{ marginTop: 6 }}>
                        {relativeTime(n.createdAt, now)}
                      </Text>
                    </View>
                  </PressableScale>
                  <GlassIconButton icon={Trash2} label="Жою" size={32} onPress={() => deleteNotification(n.id)} />
                </Row>
              </GlassCard>
            </MotionItem>
          );
        })}
      </View>
    </Screen>
  );
}
