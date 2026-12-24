import { router } from 'expo-router';
import { Bookmark, CalendarDays, ClipboardList, MessageCircle, Pencil, Settings, Trophy } from 'lucide-react-native';
import React from 'react';
import { View } from 'react-native';
import { GlassIconButton } from '@/components/glass';
import { IconTile, type IconTileTone } from '@/components/ui/IconTile';
import { Avatar, Chip } from '@/components/ui/primitives';
import { RowGroup } from '@/components/ui/RowGroup';
import { Screen } from '@/components/ui/Screen';
import { Text } from '@/components/ui/Text';
import { roleLabel } from '@/services/auth';
import { useCommunity, useCurrentUser, useStudentProfile } from '@/store';
import { spacing } from '@/theme/tokens';

type Item = { title: string; icon: typeof Trophy; route: string; tone?: IconTileTone; badge?: number };

/** Opened from the avatar on Home. Rarely used pages (downloads, certificate, demo, sign out) live in Settings. */
export default function Profile() {
  const user = useCurrentUser();
  const profile = useStudentProfile(user?.id);
  const groups = useCommunity((s) => s.groups);
  const messages = useCommunity((s) => s.messages);
  const conversations = useCommunity((s) => s.conversations);
  const group = groups.find((g) => g.id === profile?.groupId);
  const mine = conversations.filter((c) => c.participantIds.includes(user?.id ?? '')).map((c) => c.id);
  const unread = messages.filter((m) => mine.includes(m.conversationId) && !m.readBy.includes(user?.id ?? '')).length;

  const student = user?.role === 'student';
  const items: Item[] = [
    ...(student ? [{ title: 'Үй жұмысы', icon: ClipboardList, route: '/homework' }] : []),
    { title: 'Сабақ кестесі', icon: CalendarDays, route: '/schedule', tone: 'sun' },
    { title: 'Хабарламалар', icon: MessageCircle, route: '/messages', tone: 'success', badge: unread },
    { title: 'Таңдаулылар', icon: Bookmark, route: '/favorites', tone: 'coral' },
    ...(student ? [{ title: 'Рейтинг', icon: Trophy, route: '/ranking', tone: 'sun' as const }] : []),
    { title: 'Баптаулар', icon: Settings, route: '/settings' },
  ];

  return (
    <Screen title="Профиль" largeTitle={false} headerRight={<GlassIconButton icon={Pencil} label="Профильді өңдеу" onPress={() => router.push('/profile-edit')} testID="profile-profile-edit" />}>
      <View style={{ alignItems: 'center', paddingVertical: spacing.lg }}>
        <Avatar name={user?.fullName ?? ''} color={user?.avatarColor} size={80} />
        <Text variant="h2" align="center" style={{ marginTop: spacing.md }}>
          {user?.fullName}
        </Text>
        <Text variant="callout" tone="secondary" align="center" style={{ marginTop: 2 }}>
          {student ? [group?.name ?? 'Топсыз', profile?.city].filter(Boolean).join(' · ') : user ? roleLabel[user.role] : ''}
        </Text>
      </View>
      <RowGroup
        rows={items.map((it) => ({
          key: it.route,
          left: <IconTile icon={it.icon} tone={it.tone} />,
          title: it.title,
          right: it.badge ? <Chip label={String(it.badge)} tone="error" size="sm" style={{ alignSelf: 'center' }} /> : undefined,
          onPress: () => router.push(it.route as never),
          testID: `profile-${it.route.slice(1)}`,
        }))}
      />
    </Screen>
  );
}
