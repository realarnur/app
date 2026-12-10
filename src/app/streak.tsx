import { router } from 'expo-router';
import { BookOpen, Flame, FlaskConical, Layers, Target, Trophy } from 'lucide-react-native';
import React, { useMemo } from 'react';
import { View } from 'react-native';
import { GlassCard, ProgressRing } from '@/components/glass';
import { ListRow, Row, SectionHeader, StatTile } from '@/components/ui/primitives';
import { Screen } from '@/components/ui/Screen';
import { Text } from '@/components/ui/Text';
import { addDays, dayKey, dayKeyToDate, MONTHS_SHORT_KK, startOfWeek, toAlmaty, WEEKDAYS_SHORT_KK } from '@/domain/time';
import { useNow } from '@/hooks/useNow';
import { useActivity, useStudentSummary } from '@/hooks/useStudent';
import { useCurrentUserId, useSettings } from '@/store';
import { colors, radius, spacing } from '@/theme/tokens';

const MILESTONES = [3, 7, 14, 30, 60, 100];

export default function StreakScreen() {
  const userId = useCurrentUserId();
  const now = useNow();
  const summary = useStudentSummary(userId, now);
  const log = useActivity(userId);
  const goal = useSettings((s) => s.dailyGoalMin);
  const today = dayKey(now);
  const active = useMemo(() => new Set(summary.activeDays), [summary.activeDays]);
  const minutesBy = useMemo(() => new Map(log.map((e) => [e.day, e.minutes])), [log]);

  // 6-week calendar ending with the current week.
  const firstMonday = addDays(startOfWeek(today), -35);
  const weeks = Array.from({ length: 6 }, (_, w) => Array.from({ length: 7 }, (_, d) => addDays(firstMonday, w * 7 + d)));
  const doneToday = active.has(today);
  const nextMilestone = MILESTONES.find((m) => m > summary.streak) ?? summary.streak + 10;
  const todayMin = summary.todayMinutes;

  return (
    <Screen title="Оқу сериясы" subtitle="Күн сайын оқып, серияны үзбеңіз">
      <GlassCard variant="accent">
        <Row gap={spacing.lg}>
          <View style={{ width: 84, height: 84, borderRadius: 42, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(251,191,36,0.15)' }}>
            <Flame size={44} color={doneToday ? colors.warning : colors.textMuted} fill={doneToday ? colors.warning + '55' : 'transparent'} />
          </View>
          <View style={{ flex: 1 }}>
            <Text variant="hero">{summary.streak} күн</Text>
            <Text variant="callout" tone="secondary">
              {doneToday ? 'Бүгін белсенді болдыңыз — серия жалғасуда!' : 'Бүгін әлі белсенділік жоқ. Серияны сақтау үшін бір сабақ немесе тест орындаңыз.'}
            </Text>
          </View>
        </Row>
      </GlassCard>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: spacing.md, marginTop: spacing.md }}>
        <StatTile label="Ең ұзақ серия" value={`${summary.longest} күн`} icon={Trophy} color={colors.warning} />
        <StatTile label="Келесі белес" value={`${nextMilestone} күн`} hint={`${nextMilestone - summary.streak} күн қалды`} icon={Target} />
      </View>

      <SectionHeader title="Бүгінгі мақсат" />
      <GlassCard>
        <Row gap={spacing.lg}>
          <ProgressRing value={Math.min(1, todayMin / Math.max(1, goal))} size={86} stroke={9} label={`${todayMin}`} sublabel="мин" />
          <View style={{ flex: 1 }}>
            <Text variant="callout" weight="700">
              Күнделікті мақсат: {goal} минут
            </Text>
            <Text variant="caption" tone="secondary" style={{ marginTop: 4 }}>
              {todayMin >= goal ? 'Мақсат орындалды! 🎉' : `Тағы ${goal - todayMin} минут оқыңыз.`} Мақсатты баптауларда өзгертуге болады.
            </Text>
          </View>
        </Row>
      </GlassCard>

      <SectionHeader title="Белсенділік · соңғы 6 апта" />
      <GlassCard variant="solid" accessibilityLabel={`Соңғы 6 аптада ${weeks.flat().filter((d) => active.has(d)).length} белсенді күн`}>
        <View style={{ flexDirection: 'row', marginBottom: spacing.sm }}>
          {WEEKDAYS_SHORT_KK.map((d) => (
            <Text key={d} variant="micro" tone="muted" align="center" style={{ flex: 1 }}>
              {d}
            </Text>
          ))}
        </View>
        {weeks.map((week, wi) => (
          <View key={wi} style={{ flexDirection: 'row', gap: 4, marginBottom: 4 }}>
            {week.map((d) => {
              const on = active.has(d);
              const future = d > today;
              const min = minutesBy.get(d) ?? 0;
              const strong = min >= goal;
              return (
                <View
                  key={d}
                  style={{
                    flex: 1,
                    aspectRatio: 1,
                    borderRadius: radius.xs,
                    alignItems: 'center',
                    justifyContent: 'center',
                    backgroundColor: future ? 'transparent' : on ? (strong ? colors.violet : 'rgba(121,85,233,0.38)') : 'rgba(255,255,255,0.04)',
                    borderWidth: d === today ? 1.5 : 0,
                    borderColor: colors.lavender,
                  }}
                >
                  <Text variant="micro" tone={future ? 'muted' : on ? 'primary' : 'secondary'} align="center">
                    {dayLabel(d)}
                  </Text>
                </View>
              );
            })}
          </View>
        ))}
        <Row style={{ marginTop: spacing.sm }} gap={spacing.md}>
          <Legend color="rgba(121,85,233,0.38)" label="Белсенді" />
          <Legend color={colors.violet} label={`Мақсат орындалды (${goal}+ мин)`} />
        </Row>
      </GlassCard>

      <SectionHeader title="Белестер" />
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm }}>
        {MILESTONES.map((m) => {
          const got = summary.longest >= m;
          return (
            <View key={m} style={{ width: '31%', flexGrow: 1, padding: spacing.md, borderRadius: radius.md, alignItems: 'center', backgroundColor: got ? 'rgba(251,191,36,0.12)' : 'rgba(255,255,255,0.04)', borderWidth: 1, borderColor: got ? 'rgba(251,191,36,0.35)' : colors.glassBorder }}>
              <Flame size={22} color={got ? colors.warning : colors.textMuted} />
              <Text variant="callout" weight="700" style={{ marginTop: 4 }}>
                {m} күн
              </Text>
              <Text variant="micro" tone={got ? 'warning' : 'muted'}>
                {got ? 'АЛЫНДЫ' : 'ҚҰЛЫПТАУЛЫ'}
              </Text>
            </View>
          );
        })}
      </View>

      <SectionHeader title="Серияны жалғастыру" />
      <GlassCard padding={spacing.sm}>
        {summary.next ? <ListRow title={`Сабақты жалғастыру: ${summary.next.title}`} icon={BookOpen} chevron onPress={() => router.push(`/lesson/${summary.next!.id}`)} /> : null}
        <ListRow title="Күнделікті тест (10 сұрақ)" icon={FlaskConical} chevron onPress={() => router.push('/tests?start=daily')} />
        <ListRow title="Флеш-карталарды қайталау" icon={Layers} chevron onPress={() => router.push('/flashcards')} />
      </GlassCard>
    </Screen>
  );
}

function Legend({ color, label }: { color: string; label: string }) {
  return (
    <Row gap={6}>
      <View style={{ width: 12, height: 12, borderRadius: 3, backgroundColor: color }} />
      <Text variant="caption" tone="secondary">
        {label}
      </Text>
    </Row>
  );
}

/** Day number, with the month name on the 1st so month boundaries are visible in the 6-week grid. */
function dayLabel(d: string): string {
  const p = toAlmaty(dayKeyToDate(d));
  return p.day === 1 ? `1\n${MONTHS_SHORT_KK[p.month]}` : String(p.day);
}
