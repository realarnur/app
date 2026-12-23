import { router } from 'expo-router';
import { MessageCirclePlus, MessagesSquare, Users } from 'lucide-react-native';
import React, { useMemo } from 'react';
import { View } from 'react-native';
import { GlassButton, GlassCard } from '@/components/glass';
import { Avatar, EmptyState, Notice, Row } from '@/components/ui/primitives';
import { Screen } from '@/components/ui/Screen';
import { Text } from '@/components/ui/Text';
import { relativeTime } from '@/domain/time';
import { useNow } from '@/hooks/useNow';
import { useCommunity, useCurrentUser, useStudentProfile, useUserMap } from '@/store';
import { alpha, colors, spacing } from '@/theme/tokens';

export default function Messages() {
  const user = useCurrentUser();
  const userId = user?.id ?? '';
  const profile = useStudentProfile(userId);
  const conversations = useCommunity((s) => s.conversations);
  const messages = useCommunity((s) => s.messages);
  const groups = useCommunity((s) => s.groups);
  const users = useUserMap();
  const now = useNow();

  const rows = useMemo(() => {
    return conversations
      .filter((c) => c.participantIds.includes(userId))
      .map((c) => {
        const msgs = messages.filter((m) => m.conversationId === c.id);
        const last = msgs[msgs.length - 1];
        const unread = msgs.filter((m) => !m.readBy.includes(userId)).length;
        const other = c.kind === 'direct' ? users.get(c.participantIds.find((p) => p !== userId) ?? '') : undefined;
        return { c, last, unread, title: other?.fullName ?? c.title, color: other?.avatarColor };
      })
      .sort((a, b) => (b.last?.sentAt ?? '').localeCompare(a.last?.sentAt ?? ''));
  }, [conversations, messages, userId, users]);

  const teacherId = groups.find((g) => g.id === profile?.groupId)?.teacherId;
  const writeTeacher = () => {
    if (!teacherId) return;
    const t = users.get(teacherId);
    const id = useCommunity.getState().ensureDirectConversation(userId, teacherId, t?.fullName ?? 'Мұғалім');
    router.push(`/messages/${id}`);
  };

  return (
    <Screen title="Хабарламалар">
      <Notice tone="muted" text="Прототип: хабарламалар тек осы құрылғыда сақталады, нақты уақыт режиміндегі сервер қосылмаған." />
      {user?.role === 'student' && teacherId ? (
        <GlassButton title="Мұғалімге жазу" icon={MessageCirclePlus} variant="secondary" full style={{ marginTop: spacing.md }} onPress={writeTeacher} />
      ) : null}
      <View style={{ gap: spacing.sm, marginTop: spacing.lg }}>
        {!rows.length ? <EmptyState icon={MessagesSquare} title="Хабарлама жоқ" /> : null}
        {rows.map(({ c, last, unread, title, color }) => (
          <GlassCard key={c.id} variant={unread ? 'glass' : 'translucent'} padding={spacing.md} onPress={() => router.push(`/messages/${c.id}`)} accessibilityLabel={`${title}${unread ? `, ${unread} оқылмаған` : ''}`}>
            <Row gap={spacing.md}>
              {c.kind === 'group' ? (
                <View style={{ width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center', backgroundColor: alpha('accent', 0.22) }}>
                  <Users size={20} color={colors.accentStrong} />
                </View>
              ) : (
                <Avatar name={title} color={color} size={44} />
              )}
              <View style={{ flex: 1 }}>
                <Row style={{ justifyContent: 'space-between' }}>
                  <Text variant="callout" weight={unread ? '700' : '600'} numberOfLines={1} style={{ flex: 1 }}>
                    {title}
                  </Text>
                  {last ? (
                    <Text variant="micro" tone="muted">
                      {relativeTime(last.sentAt, now)}
                    </Text>
                  ) : null}
                </Row>
                <Row style={{ justifyContent: 'space-between', marginTop: 2 }}>
                  <Text variant="caption" tone="secondary" numberOfLines={1} style={{ flex: 1 }}>
                    {last ? `${last.senderId === userId ? 'Сіз: ' : ''}${last.text}` : 'Хабарлама жоқ'}
                  </Text>
                  {unread ? (
                    <View style={{ minWidth: 20, height: 20, borderRadius: 10, paddingHorizontal: 6, backgroundColor: colors.accent, alignItems: 'center', justifyContent: 'center' }}>
                      <Text variant="micro" color={colors.onAccent}>
                        {unread}
                      </Text>
                    </View>
                  ) : null}
                </Row>
              </View>
            </Row>
          </GlassCard>
        ))}
      </View>
    </Screen>
  );
}
