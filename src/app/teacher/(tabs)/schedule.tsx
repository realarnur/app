import { router } from 'expo-router';
import { CalendarX, Globe2, Plus } from 'lucide-react-native';
import React, { useMemo, useState } from 'react';
import { View } from 'react-native';
import { GlassFloatingActionButton, GlassSegmentedControl } from '@/components/glass';
import { LiveCard } from '@/components/live/LiveCard';
import { Grid } from '@/components/ui/Grid';
import { EmptyState, Notice } from '@/components/ui/primitives';
import { Screen } from '@/components/ui/Screen';
import { livePhase } from '@/hooks/useLive';
import { useNow } from '@/hooks/useNow';
import { useTeacherGroups } from '@/hooks/useTeacher';
import { useCommunity, useCurrentUserId } from '@/store';
import { spacing } from '@/theme/tokens';

export default function TeacherSchedule() {
  const teacherId = useCurrentUserId();
  const now = useNow(15_000);
  const groups = useTeacherGroups(teacherId);
  const lives = useCommunity((s) => s.liveLessons);
  const [tab, setTab] = useState<'upcoming' | 'past'>('upcoming');
  const mine = useMemo(() => lives.filter((l) => l.teacherId === teacherId), [lives, teacherId]);
  const upcoming = mine.filter((l) => ['upcoming', 'waiting', 'live'].includes(livePhase(l, now))).sort((a, b) => a.startsAt.localeCompare(b.startsAt));
  const past = mine.filter((l) => !upcoming.includes(l)).sort((a, b) => b.startsAt.localeCompare(a.startsAt));
  const list = tab === 'upcoming' ? upcoming : past;

  return (
    <View style={{ flex: 1 }}>
      <Screen title="Сабақ кестесі" subtitle={`${upcoming.length} алдағы тікелей сабақ`} back={false} tabBarSpace width="wide">
        <Notice icon={Globe2} tone="muted" text="Уақыт Алматы бойынша (UTC+5). Сабақ құрылғанда топ оқушыларына хабарландыру жіберіледі." />
        <GlassSegmentedControl
          segments={[
            { key: 'upcoming', label: `Алдағы · ${upcoming.length}` },
            { key: 'past', label: `Өткен / бас тартылған · ${past.length}` },
          ]}
          value={tab}
          onChange={(k) => setTab(k as 'upcoming' | 'past')}
          style={{ marginVertical: spacing.lg }}
        />
        {!list.length ? <EmptyState icon={CalendarX} title="Сабақ жоқ" /> : null}
        <Grid columns={undefined}>
          {list.map((l) => (
            <LiveCard key={l.id} live={l} now={now} userId={teacherId} groupName={groups.find((g) => g.id === l.groupId)?.name} onPress={() => router.push(`/teacher/live-edit?id=${l.id}`)} />
          ))}
        </Grid>
      </Screen>
      <GlassFloatingActionButton icon={Plus} label="Сабақ қосу" extended aboveTabBar onPress={() => router.push('/teacher/live-edit')} />
    </View>
  );
}
