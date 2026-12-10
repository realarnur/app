import { router } from 'expo-router';
import {
  Award,
  Bell,
  Bookmark,
  CalendarDays,
  ClipboardList,
  Download,
  FlaskConical,
  Flame,
  History,
  Layers,
  LogOut,
  MessageCircle,
  Settings,
  Trophy,
  UserPen,
} from 'lucide-react-native';
import React from 'react';
import { View } from 'react-native';
import { GlassCard } from '@/components/glass';
import { Avatar, Chip, DemoBadge, Divider, ListRow, SectionHeader, StatTile } from '@/components/ui/primitives';
import { Screen } from '@/components/ui/Screen';
import { Text } from '@/components/ui/Text';
import { goalTitle } from '@/data/goals';
import { maskPhone } from '@/domain/phone';
import { useNow } from '@/hooks/useNow';
import { useLeaderboard, useStudentSummary } from '@/hooks/useStudent';
import { signOutFlow } from '@/services/session';
import { useCommunity, useCurrentUser, useStudentProfile } from '@/store';
import { colors, spacing } from '@/theme/tokens';

type Item = { title: string; icon: typeof Bell; route: string; subtitle?: string; badge?: number };

export default function Profile() {
  const user = useCurrentUser();
  const profile = useStudentProfile(user?.id);
  const groups = useCommunity((s) => s.groups);
  const messages = useCommunity((s) => s.messages);
  const conversations = useCommunity((s) => s.conversations);
  const notifications = useCommunity((s) => s.notifications);
  const now = useNow();
  const summary = useStudentSummary(user?.id ?? '', now);
  const board = useLeaderboard('all', now);
  const rank = board.find((b) => b.userId === user?.id);
  const group = groups.find((g) => g.id === profile?.groupId);
  const myConvs = conversations.filter((c) => c.participantIds.includes(user?.id ?? '')).map((c) => c.id);
  const unreadMsgs = messages.filter((m) => myConvs.includes(m.conversationId) && !m.readBy.includes(user?.id ?? '')).length;
  const unreadNotes = notifications.filter((n) => n.userId === user?.id && !n.read).length;

  const sections: { title: string; items: Item[] }[] = [
    {
      title: 'Оқу',
      items: [
        { title: 'Таңдаулылар', icon: Bookmark, route: '/favorites' },
        { title: 'Жүктелген материалдар', icon: Download, route: '/downloads', subtitle: 'Офлайн қолжетімді' },
        { title: 'Флеш-карталар', icon: Layers, route: '/flashcards' },
        { title: 'Тест тарихы', icon: History, route: '/history' },
        { title: 'Рейтинг', icon: Trophy, route: '/ranking', subtitle: rank ? `Жалпы орын: #${rank.rank}` : undefined },
        { title: 'Оқу сериясы', icon: Flame, route: '/streak', subtitle: `${summary.streak} күн қатарынан` },
        { title: 'Сертификат', icon: Award, route: '/certificate' },
      ],
    },
    {
      title: 'Байланыс',
      items: [
        { title: 'Хабарламалар', icon: MessageCircle, route: '/messages', badge: unreadMsgs },
        { title: 'Хабарландырулар', icon: Bell, route: '/notifications', badge: unreadNotes },
        { title: 'Сабақ кестесі', icon: CalendarDays, route: '/schedule' },
        { title: 'Үй жұмысы', icon: ClipboardList, route: '/homework' },
      ],
    },
    {
      title: 'Аккаунт',
      items: [
        { title: 'Профильді өңдеу', icon: UserPen, route: '/profile-edit' },
        { title: 'Баптаулар', icon: Settings, route: '/settings', subtitle: 'Хабарландыру, қолжетімділік, мақсат' },
        { title: 'Демо мәзірі', icon: FlaskConical, route: '/demo', subtitle: 'Рөл ауыстыру, уақытты модельдеу, деректерді қалпына келтіру' },
      ],
    },
  ];

  return (
    <Screen noHeader tabBarSpace>
      <GlassCard variant="glass" style={{ alignItems: 'center', paddingVertical: spacing.xxl }}>
        <Avatar name={user?.fullName ?? ''} color={user?.avatarColor} size={88} ring />
        <Text variant="h2" style={{ marginTop: spacing.md }}>
          {user?.fullName}
        </Text>
        <Text variant="caption" tone="secondary" style={{ marginTop: 2 }}>
          {user?.phone ? maskPhone(user.phone) : 'Телефон көрсетілмеген'}
          {profile?.city ? ` · ${profile.city}` : ''}
        </Text>
        <View style={{ flexDirection: 'row', gap: spacing.sm, marginTop: spacing.md, flexWrap: 'wrap', justifyContent: 'center' }}>
          {group ? <Chip label={group.name} tone="violet" size="sm" /> : <Chip label="Топсыз" tone="muted" size="sm" />}
          {profile ? <Chip label={goalTitle(profile.goal)} tone="neutral" size="sm" /> : null}
          <DemoBadge label="Демо профиль" />
        </View>
      </GlassCard>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: spacing.md, marginTop: spacing.md }}>
        <StatTile label="Серия" value={`${summary.streak} күн`} icon={Flame} color={colors.warning} />
        <StatTile label="Аяқталған сабақ" value={`${summary.completed}/${summary.totalLessons}`} icon={Award} />
        <StatTile label="Мақсатты балл" value={`${profile?.targetScore ?? '—'}/20`} icon={Trophy} color={colors.gold} />
      </View>
      {sections.map((s) => (
        <View key={s.title}>
          <SectionHeader title={s.title} />
          <GlassCard padding={spacing.sm}>
            {s.items.map((it, i) => (
              <View key={it.route}>
                {i ? <Divider inset={56} /> : null}
                <ListRow
                  icon={it.icon}
                  title={it.title}
                  subtitle={it.subtitle}
                  onPress={() => router.push(it.route as never)}
                  right={it.badge ? <Chip label={String(it.badge)} tone="error" size="sm" /> : undefined}
                  style={{ paddingHorizontal: spacing.sm }}
                  testID={`profile-${it.route.slice(1)}`}
                />
              </View>
            ))}
          </GlassCard>
        </View>
      ))}
      <GlassCard padding={spacing.sm} style={{ marginTop: spacing.xl }}>
        <ListRow icon={LogOut} title="Шығу" destructive onPress={signOutFlow} style={{ paddingHorizontal: spacing.sm }} />
      </GlassCard>
      <Text variant="micro" tone="muted" align="center" style={{ marginTop: spacing.xl }}>
        TARIH 360 · прототип нұсқасы · деректер құрылғыда жергілікті сақталады
      </Text>
    </Screen>
  );
}
