import { zodResolver } from '@hookform/resolvers/zod';
import { router } from 'expo-router';
import { AlertTriangle, Plus, Users } from 'lucide-react-native';
import React, { useMemo, useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { View } from 'react-native';
import { z } from 'zod';
import { GlassBottomSheet, GlassButton, GlassCard, GlassFloatingActionButton, ProgressBar } from '@/components/glass';
import { Grid } from '@/components/ui/Grid';
import { Avatar, Chip, EmptyState, Row } from '@/components/ui/primitives';
import { Screen } from '@/components/ui/Screen';
import { Text } from '@/components/ui/Text';
import { TextField } from '@/components/ui/TextField';
import { uid } from '@/domain/random';
import { useNow } from '@/hooks/useNow';
import { useStudentRows, useTeacherGroups } from '@/hooks/useTeacher';
import { nowMs, useCommunity, useCurrentUserId } from '@/store';
import { toast } from '@/store/ui';
import { colors, spacing } from '@/theme/tokens';

const schema = z.object({ name: z.string().trim().min(3, 'Кемінде 3 таңба').max(50, 'Тым ұзын') });

export default function TeacherGroups() {
  const teacherId = useCurrentUserId();
  const now = useNow();
  const groups = useTeacherGroups(teacherId);
  const ids = useMemo(() => groups.map((g) => g.id), [groups]);
  const rows = useStudentRows(ids, now);
  const [creating, setCreating] = useState(false);
  const { control, handleSubmit, formState, reset } = useForm<{ name: string }>({ resolver: zodResolver(schema), defaultValues: { name: '' } });

  const create = handleSubmit((v) => {
    useCommunity.getState().upsertGroup({ id: uid('g'), name: v.name.trim(), teacherId, studentIds: [], createdAt: new Date(nowMs()).toISOString() });
    toast('Топ құрылды', 'success');
    reset();
    setCreating(false);
  });

  return (
    <View style={{ flex: 1 }}>
      <Screen title="Топтар" subtitle={`${groups.length} топ · ${rows.length} оқушы`} back={false} tabBarSpace width="wide">
        {!groups.length ? <EmptyState icon={Users} title="Топ жоқ" message="Жаңа топ құрып, оқушыларды қосыңыз." /> : null}
        <Grid>
          {groups.map((g) => {
            const list = rows.filter((r) => r.groupId === g.id);
            const withAvg = list.filter((r) => r.avgPercent !== null);
            const avg = withAvg.length ? Math.round(withAvg.reduce((s, r) => s + (r.avgPercent ?? 0), 0) / withAvg.length) : null;
            const completion = list.length ? Math.round(list.reduce((s, r) => s + r.completionPct, 0) / list.length) : 0;
            const risk = list.filter((r) => r.atRisk).length;
            return (
              <GlassCard key={g.id} onPress={() => router.push(`/teacher/group/${g.id}`)} accessibilityLabel={`${g.name}, ${list.length} оқушы`}>
                <Text variant="h3">{g.name}</Text>
                <Text variant="caption" tone="secondary">
                  {list.length} оқушы
                </Text>
                <Row style={{ marginTop: spacing.md }}>
                  {list.slice(0, 6).map((r) => (
                    <View key={r.user.id} style={{ marginRight: -10 }}>
                      <Avatar name={r.user.fullName} color={r.user.avatarColor} size={30} />
                    </View>
                  ))}
                  {list.length > 6 ? (
                    <Text variant="caption" tone="muted" style={{ marginLeft: 16 }}>
                      +{list.length - 6}
                    </Text>
                  ) : null}
                </Row>
                <Row style={{ marginTop: spacing.lg, justifyContent: 'space-between' }}>
                  <Text variant="caption" tone="secondary">
                    Курсты аяқтау
                  </Text>
                  <Text variant="caption" weight="700">
                    {completion}%
                  </Text>
                </Row>
                <ProgressBar value={completion / 100} height={6} style={{ marginTop: 4 }} />
                <Row style={{ marginTop: spacing.md }} wrap>
                  <Chip label={`Орташа: ${avg ?? '—'}${avg !== null ? '%' : ''}`} size="sm" />
                  {risk ? <Chip label={`${risk} назар аудару`} icon={AlertTriangle} tone="warning" size="sm" /> : null}
                </Row>
              </GlassCard>
            );
          })}
        </Grid>
      </Screen>
      <GlassFloatingActionButton icon={Plus} label="Жаңа топ" extended aboveTabBar onPress={() => setCreating(true)} />
      <GlassBottomSheet visible={creating} onClose={() => setCreating(false)} title="Жаңа топ">
        <Controller control={control} name="name" render={({ field }) => <TextField label="Топ атауы" value={field.value} onChangeText={field.onChange} error={formState.errors.name?.message} placeholder="Мысалы, ҰБТ-2027 · Г тобы" autoFocus />} />
        <GlassButton title="Құру" full style={{ marginTop: spacing.lg }} onPress={create} />
        <Text variant="caption" tone="muted" style={{ marginTop: spacing.md }} color={colors.textMuted}>
          Оқушыларды топ бетінде қосасыз.
        </Text>
      </GlassBottomSheet>
    </View>
  );
}
