import { router } from 'expo-router';
import { Bell, BookOpenCheck, FileQuestion, ListChecks, LogOut, Megaphone, MessageCircle, Settings, UserPen, Wand2 } from 'lucide-react-native';
import React from 'react';
import { GlassCard } from '@/components/glass';
import { Avatar, DemoBadge, ListRow, Row, SectionHeader } from '@/components/ui/primitives';
import { Screen } from '@/components/ui/Screen';
import { Text } from '@/components/ui/Text';
import { useNotifications } from '@/hooks/useNotifications';
import { signOutFlow } from '@/services/session';
import { useCommunity, useCurrentUser } from '@/store';
import { spacing } from '@/theme/tokens';
import { View } from 'react-native';

export default function TeacherMore() {
  const user = useCurrentUser();
  const teacher = useCommunity((s) => s.teachers.find((t) => t.userId === user?.id));
  const { unread } = useNotifications(user?.id ?? '');
  const unreadMsgs = useCommunity((s) => {
    const convIds = new Set(s.conversations.filter((c) => c.participantIds.includes(user?.id ?? '')).map((c) => c.id));
    return s.messages.filter((m) => convIds.has(m.conversationId) && !m.readBy.includes(user?.id ?? '')).length;
  });
  if (!user) return null;
  return (
    <Screen title="Тағы" back={false} tabBarSpace>
      <GlassCard variant="glass" onPress={() => router.push('/profile-edit')}>
        <Row gap={spacing.md}>
          <Avatar name={user.fullName} color={user.avatarColor} size={56} ring />
          <View style={{ flex: 1 }}>
            <Text variant="h3">{user.fullName}</Text>
            <Text variant="caption" tone="secondary">
              {teacher?.subject ?? 'Мұғалім'} · {teacher?.experienceYears ?? 0} жыл тәжірибе
            </Text>
          </View>
          <DemoBadge />
        </Row>
      </GlassCard>
      <SectionHeader title="Оқу мазмұны" />
      <GlassCard padding={spacing.sm}>
        <ListRow title="Сабақтар мен слайдтар" subtitle="Слайд жүктеу, ашылу күні, өту шегі" icon={BookOpenCheck} chevron onPress={() => router.push('/teacher/lessons')} />
        <ListRow title="Тест құрастырушы" icon={ListChecks} chevron onPress={() => router.push('/teacher/test-builder')} />
        <ListRow title="Сұрақ қосу" icon={FileQuestion} chevron onPress={() => router.push('/teacher/question-edit')} />
      </GlassCard>
      <SectionHeader title="Байланыс" />
      <GlassCard padding={spacing.sm}>
        <ListRow title="Топқа хабарландыру" icon={Megaphone} chevron onPress={() => router.push('/teacher/announce')} />
        <ListRow title="Хабарламалар" subtitle={unreadMsgs ? `${unreadMsgs} оқылмаған` : undefined} icon={MessageCircle} chevron onPress={() => router.push('/messages')} />
        <ListRow title="Хабарландырулар" subtitle={unread ? `${unread} жаңа` : undefined} icon={Bell} chevron onPress={() => router.push('/notifications')} />
      </GlassCard>
      <SectionHeader title="Аккаунт" />
      <GlassCard padding={spacing.sm}>
        <ListRow title="Профильді өңдеу" icon={UserPen} chevron onPress={() => router.push('/profile-edit')} />
        <ListRow title="Баптаулар" icon={Settings} chevron onPress={() => router.push('/settings')} />
        <ListRow title="Демо басқару" subtitle="Рөл ауыстыру, уақыт симуляциясы" icon={Wand2} chevron onPress={() => router.push('/demo')} />
        <ListRow title="Шығу" icon={LogOut} destructive onPress={signOutFlow} />
      </GlassCard>
    </Screen>
  );
}
