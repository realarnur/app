import { Crown, Info, Medal, Users } from 'lucide-react-native';
import React, { useMemo, useState } from 'react';
import { ScrollView, View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { GlassBottomSheet, GlassCard, GlassIconButton, GlassSegmentedControl, ProgressBar } from '@/components/glass';
import { Avatar, Chip, Notice, Row, SectionHeader } from '@/components/ui/primitives';
import { Screen } from '@/components/ui/Screen';
import { Text } from '@/components/ui/Text';
import { normaliseWeights, type RankingPeriod } from '@/domain/ranking';
import { useNow } from '@/hooks/useNow';
import { useLeaderboard } from '@/hooks/useStudent';
import { useCommunity, useCurrentUserId, useSettings, useStudentProfile } from '@/store';
import { useReduceMotion } from '@/theme/a11y';
import { colors, radius, spacing } from '@/theme/tokens';
import type { LeaderboardEntry } from '@/types/models';

const MEDAL = ['#FCD34D', '#D4D4D8', '#D6A26B'];

export default function Ranking() {
  const userId = useCurrentUserId();
  const profile = useStudentProfile(userId);
  const groups = useCommunity((s) => s.groups);
  const weights = useSettings((s) => s.ratingWeights);
  const now = useNow();
  const reduceMotion = useReduceMotion();
  const [period, setPeriod] = useState<RankingPeriod>('week');
  const [group, setGroup] = useState<string | 'all'>('all');
  const [info, setInfo] = useState(false);
  const [detail, setDetail] = useState<LeaderboardEntry | null>(null);
  const all = useLeaderboard(period, now);
  const list = useMemo(() => {
    const filtered = group === 'all' ? all : all.filter((e) => e.groupId === group);
    // Re-rank inside the filtered view (competition ranking: 1, 2, 2, 4).
    const out: LeaderboardEntry[] = [];
    filtered.forEach((e, i) => out.push({ ...e, rank: i > 0 && filtered[i - 1].total === e.total ? out[i - 1].rank : i + 1 }));
    return out;
  }, [all, group]);
  const me = list.find((e) => e.userId === userId);
  const w = normaliseWeights(weights);
  const pct = (n: number) => `${Math.round(n * 100)}%`;
  const podium = list.slice(0, 3);

  return (
    <Screen title="Рейтинг" subtitle="Оқушылар көшбасшылары" headerRight={<GlassIconButton icon={Info} label="Рейтинг формуласы" onPress={() => setInfo(true)} />}>
      <GlassSegmentedControl<RankingPeriod>
        segments={[
          { key: 'week', label: 'Апта' },
          { key: 'month', label: 'Ай' },
          { key: 'all', label: 'Барлық уақыт' },
        ]}
        value={period}
        onChange={setPeriod}
      />
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: spacing.sm, paddingVertical: spacing.md }}>
        <Chip label="Барлық топтар" icon={Users} selected={group === 'all'} tone={group === 'all' ? 'violet' : 'neutral'} onPress={() => setGroup('all')} />
        {groups.map((g) => (
          <Chip key={g.id} label={g.id === profile?.groupId ? `${g.name} (менің)` : g.name} selected={group === g.id} tone={group === g.id ? 'violet' : 'neutral'} onPress={() => setGroup(g.id)} />
        ))}
      </ScrollView>

      {me ? (
        <GlassCard variant="accent" onPress={() => setDetail(me)} accessibilityLabel={`Сіздің орныңыз ${me.rank}, ұпай ${me.total}`}>
          <Row gap={spacing.md}>
            <Text variant="hero">#{me.rank}</Text>
            <View style={{ flex: 1 }}>
              <Text variant="callout" weight="700">
                Сіздің орныңыз
              </Text>
              <Text variant="caption" tone="secondary">
                {list.length} оқушының ішінде · {me.total} ұпай
              </Text>
            </View>
            <Medal size={28} color={colors.lavender} />
          </Row>
        </GlassCard>
      ) : null}

      {podium.length === 3 ? (
        <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: spacing.sm, marginTop: spacing.xl }}>
          {[podium[1], podium[0], podium[2]].map((e, i) => {
            const place = e.rank;
            const h = [96, 128, 80][i];
            return (
              <View key={e.userId} style={{ flex: 1, alignItems: 'center' }}>
                {place === 1 ? <Crown size={22} color={MEDAL[0]} style={{ marginBottom: 4 }} /> : null}
                <Avatar name={e.displayName} color={e.avatarColor} size={place === 1 ? 60 : 50} ring={e.userId === userId} />
                <Text variant="caption" weight="700" numberOfLines={1} style={{ marginTop: 6 }}>
                  {e.displayName}
                </Text>
                <Text variant="micro" tone="secondary">
                  {e.total}
                </Text>
                <View
                  style={{
                    height: h,
                    alignSelf: 'stretch',
                    marginTop: spacing.sm,
                    borderTopLeftRadius: radius.md,
                    borderTopRightRadius: radius.md,
                    backgroundColor: MEDAL[Math.min(place, 3) - 1] + '22',
                    borderWidth: 1,
                    borderColor: MEDAL[Math.min(place, 3) - 1] + '55',
                    alignItems: 'center',
                    paddingTop: spacing.sm,
                  }}
                >
                  <Text variant="h2" color={MEDAL[Math.min(place, 3) - 1]}>
                    {place}
                  </Text>
                </View>
              </View>
            );
          })}
        </View>
      ) : null}

      <SectionHeader title="Толық тізім" />
      <GlassCard padding={spacing.sm}>
        {list.map((e, i) => {
          const mine = e.userId === userId;
          return (
            <Animated.View key={e.userId} entering={reduceMotion ? undefined : FadeInDown.delay(Math.min(i, 10) * 25).duration(220)}>
              <GlassCard
                variant={mine ? 'accent' : 'translucent'}
                padding={spacing.sm}
                radius={radius.md}
                style={{ marginBottom: 4, borderWidth: 0 }}
                onPress={() => setDetail(e)}
                accessibilityLabel={`${e.rank}-орын, ${e.displayName}, ${e.total} ұпай`}
              >
                <Row gap={spacing.md}>
                  <Text variant="callout" weight="700" tone={e.rank <= 3 ? 'warning' : 'secondary'} style={{ width: 28, textAlign: 'center' }}>
                    {e.rank}
                  </Text>
                  <Avatar name={e.displayName} color={e.avatarColor} size={34} />
                  <View style={{ flex: 1 }}>
                    <Text variant="callout" weight={mine ? '700' : '500'}>
                      {e.displayName}
                      {mine ? ' (сіз)' : ''}
                    </Text>
                    <ProgressBar value={e.total / 1000} height={4} style={{ marginTop: 5 }} />
                  </View>
                  <Text variant="callout" weight="700">
                    {e.total}
                  </Text>
                </Row>
              </GlassCard>
            </Animated.View>
          );
        })}
      </GlassCard>
      <Notice style={{ marginTop: spacing.lg }} tone="muted" text="Сыныптастардың белсенділігі — демо деректер. Сіздің нәтижеңіз нақты әрекеттеріңізден есептеледі." />

      <GlassBottomSheet visible={info} onClose={() => setInfo(false)} title="Рейтинг қалай есептеледі?">
        <Text variant="body" tone="secondary">
          Әр көрсеткіш 0–1 аралығына келтіріліп, салмағына көбейтіледі. Жалпы ұпай 0–1000 аралығында.
        </Text>
        <View style={{ gap: spacing.md, marginTop: spacing.lg }}>
          <FormulaRow title="Тест нәтижелері" weight={w.test} text="Кезеңдегі тесттердің орташа пайызы" />
          <FormulaRow title="Сабақтарды аяқтау" weight={w.completion} text="Аяқталған сабақтар / барлық сабақтар" />
          <FormulaRow title="Тұрақтылық" weight={w.consistency} text="Белсенді күндер / кезеңдегі күндер саны" />
        </View>
        <GlassCard variant="solid" style={{ marginTop: spacing.lg }}>
          <Text variant="callout" weight="600">
            Ұпай = 1000 × ({pct(w.test)} × тест + {pct(w.completion)} × аяқтау + {pct(w.consistency)} × тұрақтылық)
          </Text>
        </GlassCard>
        <Text variant="caption" tone="muted" style={{ marginTop: spacing.md }}>
          Салмақтарды әкімші баптауларда өзгерте алады. Тең ұпай жинағандар бір орынды бөліседі.
        </Text>
      </GlassBottomSheet>

      <GlassBottomSheet visible={!!detail} onClose={() => setDetail(null)} title={detail?.displayName} subtitle={detail ? `${detail.rank}-орын · ${detail.total} ұпай` : undefined}>
        {detail ? (
          <View style={{ gap: spacing.lg }}>
            <ComponentBar label="Тест нәтижелері" value={detail.testComponent} weight={w.test} />
            <ComponentBar label="Сабақтарды аяқтау" value={detail.completionComponent} weight={w.completion} />
            <ComponentBar label="Тұрақтылық" value={detail.consistencyComponent} weight={w.consistency} />
          </View>
        ) : null}
      </GlassBottomSheet>
    </Screen>
  );
}

function FormulaRow({ title, weight, text }: { title: string; weight: number; text: string }) {
  return (
    <Row gap={spacing.md}>
      <View style={{ width: 54, height: 40, borderRadius: radius.sm, backgroundColor: 'rgba(121,85,233,0.22)', alignItems: 'center', justifyContent: 'center' }}>
        <Text variant="callout" weight="700" tone="lavender">
          {Math.round(weight * 100)}%
        </Text>
      </View>
      <View style={{ flex: 1 }}>
        <Text variant="callout" weight="600">
          {title}
        </Text>
        <Text variant="caption" tone="secondary">
          {text}
        </Text>
      </View>
    </Row>
  );
}

function ComponentBar({ label, value, weight }: { label: string; value: number; weight: number }) {
  return (
    <View>
      <Row style={{ justifyContent: 'space-between' }}>
        <Text variant="callout">{label}</Text>
        <Text variant="callout" weight="700">
          {Math.round(value * 100)}% → {Math.round(value * weight * 1000)} ұпай
        </Text>
      </Row>
      <ProgressBar value={value} style={{ marginTop: 6 }} />
    </View>
  );
}
