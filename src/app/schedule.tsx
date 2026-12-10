import { CalendarX, Globe2 } from 'lucide-react-native';
import React, { useMemo, useState } from 'react';
import { ScrollView, View } from 'react-native';
import { LiveCard } from '@/components/live/LiveCard';
import { PressableScale } from '@/components/ui/PressableScale';
import { EmptyState, Notice, SectionHeader } from '@/components/ui/primitives';
import { Screen } from '@/components/ui/Screen';
import { Text } from '@/components/ui/Text';
import { addDays, dayKey, dayKeyToDate, toAlmaty, WEEKDAYS_SHORT_KK } from '@/domain/time';
import { useNow } from '@/hooks/useNow';
import { useCommunity, useCurrentUser, useStudentProfile, useUserMap } from '@/store';
import { colors, radius, spacing } from '@/theme/tokens';

export default function Schedule() {
  const user = useCurrentUser();
  const profile = useStudentProfile(user?.id);
  const lives = useCommunity((s) => s.liveLessons);
  const groups = useCommunity((s) => s.groups);
  const users = useUserMap();
  const now = useNow(15_000);
  const today = dayKey(now);
  const [day, setDay] = useState<string | null>(null);

  const mine = useMemo(() => {
    const groupIds = user?.role === 'teacher' ? groups.filter((g) => g.teacherId === user.id).map((g) => g.id) : profile?.groupId ? [profile.groupId] : [];
    return lives.filter((l) => groupIds.includes(l.groupId) || user?.role === 'admin').sort((a, b) => a.startsAt.localeCompare(b.startsAt));
  }, [lives, groups, profile, user]);

  const days = Array.from({ length: 14 }, (_, i) => addDays(today, i - 2));
  const visible = day ? mine.filter((l) => dayKey(l.startsAt) === day) : mine.filter((l) => new Date(l.startsAt).getTime() + l.durationMin * 60_000 >= now - 86_400_000 * 2);
  const past = day ? [] : mine.filter((l) => !visible.includes(l)).reverse();

  return (
    <Screen title="Сабақ кестесі">
      <Notice icon={Globe2} tone="muted" text="Барлық уақыт Алматы уақытымен (UTC+5) көрсетілген." />
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: spacing.sm, paddingVertical: spacing.lg }}>
        <PressableScale onPress={() => setDay(null)} accessibilityLabel="Барлық күндер" accessibilityRole="button">
          <View style={[dayStyle, !day && activeDay]}>
            <Text variant="micro" tone="muted" color={!day ? colors.onAccent : undefined}>
              БӘРІ
            </Text>
            <Text variant="h3" color={!day ? colors.onAccent : undefined}>
              ∞
            </Text>
          </View>
        </PressableScale>
        {days.map((d) => {
          const has = mine.some((l) => dayKey(l.startsAt) === d && l.status !== 'cancelled');
          const p = toAlmaty(dayKeyToDate(d));
          const sel = d === day;
          return (
            <PressableScale key={d} onPress={() => setDay(d)} accessibilityRole="button" accessibilityLabel={`${p.day}-күн${has ? ', сабақ бар' : ''}`}>
              <View style={[dayStyle, sel && activeDay, d === today && !sel && { borderColor: colors.accentLight }]}>
                <Text variant="micro" tone="muted" color={sel ? colors.onAccent : undefined}>
                  {WEEKDAYS_SHORT_KK[p.weekday].toUpperCase()}
                </Text>
                <Text variant="h3" color={sel ? colors.onAccent : undefined}>
                  {p.day}
                </Text>
                <View style={{ width: 5, height: 5, borderRadius: 3, marginTop: 2, backgroundColor: has ? (sel ? colors.onAccent : colors.accentLight) : 'transparent' }} />
              </View>
            </PressableScale>
          );
        })}
      </ScrollView>
      {!visible.length ? <EmptyState icon={CalendarX} title="Сабақ жоқ" message={day ? 'Бұл күнге тікелей сабақ жоспарланбаған.' : 'Алдағы тікелей сабақтар әзірге жоқ.'} /> : null}
      <View style={{ gap: spacing.md }}>
        {visible.map((l) => (
          <LiveCard key={l.id} live={l} now={now} userId={user?.id ?? ''} teacherName={users.get(l.teacherId)?.fullName} groupName={user?.role !== 'student' ? groups.find((g) => g.id === l.groupId)?.name : undefined} />
        ))}
      </View>
      {past.length ? (
        <>
          <SectionHeader title="Өткен сабақтар" />
          <View style={{ gap: spacing.md, opacity: 0.8 }}>
            {past.slice(0, 6).map((l) => (
              <LiveCard key={l.id} live={l} now={now} userId={user?.id ?? ''} teacherName={users.get(l.teacherId)?.fullName} />
            ))}
          </View>
        </>
      ) : null}
    </Screen>
  );
}

const dayStyle = {
  width: 52,
  paddingVertical: 8,
  borderRadius: radius.md,
  alignItems: 'center' as const,
  backgroundColor: 'rgba(255,255,255,0.05)',
  borderWidth: 1,
  borderColor: colors.glassBorder,
};
const activeDay = { backgroundColor: colors.accent, borderColor: 'rgba(255,255,255,0.25)' };
