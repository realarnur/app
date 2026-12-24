import { router, useLocalSearchParams } from 'expo-router';
import { AlertTriangle, Megaphone, Pencil, Trash2, UserMinus, UserPlus, Users } from 'lucide-react-native';
import React, { useMemo, useState } from 'react';
import { View } from 'react-native';
import { BarList, ChartCard } from '@/components/charts/charts';
import { GlassBottomSheet, GlassButton, GlassCard, GlassIconButton, GlassSearchBar, GlassSegmentedControl } from '@/components/glass';
import { Grid } from '@/components/ui/Grid';
import { Avatar, Chip, EmptyState, ListRow, Row, SectionHeader, StatTile } from '@/components/ui/primitives';
import { Screen } from '@/components/ui/Screen';
import { Text } from '@/components/ui/Text';
import { TextField } from '@/components/ui/TextField';
import { normalize } from '@/domain/search';
import { formatDate } from '@/domain/time';
import { useNow } from '@/hooks/useNow';
import { moduleAverages, useStudentRows, type StudentRow } from '@/hooks/useTeacher';
import { goBackOr } from '@/services/session';
import { useCommunity, useContent } from '@/store';
import { confirm, toast } from '@/store/ui';
import { colors, spacing } from '@/theme/tokens';

type Sort = 'name' | 'score' | 'progress' | 'risk';

export default function GroupDetail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const group = useCommunity((s) => s.groups.find((g) => g.id === id));
  const groups = useCommunity((s) => s.groups);
  const modules = useContent((s) => s.modules);
  const now = useNow();
  const rows = useStudentRows(id ? [id] : [], now);
  const everyone = useStudentRows('all', now);
  const [sort, setSort] = useState<Sort>('name');
  const [adding, setAdding] = useState(false);
  const [renaming, setRenaming] = useState(false);
  const [name, setName] = useState(group?.name ?? '');
  const [q, setQ] = useState('');

  const sorted = useMemo(() => {
    const list = [...rows];
    if (sort === 'score') list.sort((a, b) => (b.avgPercent ?? -1) - (a.avgPercent ?? -1));
    if (sort === 'progress') list.sort((a, b) => b.completionPct - a.completionPct);
    if (sort === 'risk') list.sort((a, b) => Number(b.atRisk) - Number(a.atRisk) || (a.avgPercent ?? 0) - (b.avgPercent ?? 0));
    return list;
  }, [rows, sort]);
  if (!group) return <Screen title="Топ"><EmptyState icon={Users} title="Топ табылмады" /></Screen>;

  const withAvg = rows.filter((r) => r.avgPercent !== null);
  const avg = withAvg.length ? Math.round(withAvg.reduce((s, r) => s + (r.avgPercent ?? 0), 0) / withAvg.length) : null;
  const completion = rows.length ? Math.round(rows.reduce((s, r) => s + r.completionPct, 0) / rows.length) : 0;
  const active = rows.filter((r) => r.active7 > 0).length;
  const modAvg = moduleAverages(rows, modules.map((m) => m.id)).filter((m) => m.percent !== null);
  const candidates = everyone.filter((r) => r.groupId !== group.id && (!q || normalize(r.user.fullName).includes(normalize(q))));

  const remove = async (r: StudentRow) => {
    if (!(await confirm({ title: 'Топтан шығару', message: `${r.user.fullName} топтан шығарылсын ба?`, confirmLabel: 'Шығару', destructive: true }))) return;
    useCommunity.getState().moveStudent(r.user.id, null);
    toast('Оқушы топтан шығарылды', 'info');
  };
  const add = (r: StudentRow) => {
    useCommunity.getState().moveStudent(r.user.id, group.id);
    useCommunity.getState().notify({ userId: r.user.id, type: 'announcement', title: 'Жаңа топ', body: `Сіз «${group.name}» тобына қосылдыңыз.`, route: '/schedule' });
    toast(`${r.user.fullName} топқа қосылды`, 'success');
  };
  const deleteGroup = async () => {
    if (!(await confirm({ title: 'Топты жою', message: `«${group.name}» жойылады. Оқушылар топсыз қалады.`, confirmLabel: 'Жою', destructive: true }))) return;
    useCommunity.getState().deleteGroup(group.id);
    toast('Топ жойылды', 'info');
    goBackOr('/teacher/groups');
  };

  return (
    <Screen
      title={group.name}
      width="wide"
      headerRight={
        <Row>
          <GlassIconButton icon={Pencil} label="Атауын өзгерту" onPress={() => { setName(group.name); setRenaming(true); }} />
          <GlassIconButton icon={Trash2} label="Топты жою" onPress={deleteGroup} />
        </Row>
      }
    >
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: spacing.md }}>
        <StatTile label="Оқушылар" value={`${rows.length}`} hint={`${active} осы аптада белсенді`} icon={Users} />
        <StatTile label="Орташа нәтиже" value={avg === null ? '—' : `${avg}%`} />
        <StatTile label="Курсты аяқтау" value={`${completion}%`} />
        <StatTile label="Назар аудару" value={`${rows.filter((r) => r.atRisk).length}`} icon={AlertTriangle} color={colors.warning} />
      </View>
      <Row style={{ marginTop: spacing.lg }} wrap>
        <GlassButton title="Оқушы қосу" icon={UserPlus} size="sm" onPress={() => setAdding(true)} />
        <GlassButton title="Хабарландыру" icon={Megaphone} size="sm" variant="secondary" onPress={() => router.push(`/teacher/announce?group=${group.id}`)} />
      </Row>

      <Grid style={{ marginTop: spacing.sm }}>
        <View>
          <SectionHeader title="Оқушылар" />
          <GlassSegmentedControl<Sort>
            size="sm"
            segments={[
              { key: 'name', label: 'Аты' },
              { key: 'score', label: 'Нәтиже' },
              { key: 'progress', label: 'Прогресс' },
              { key: 'risk', label: 'Тәуекел' },
            ]}
            value={sort}
            onChange={setSort}
            style={{ marginBottom: spacing.md }}
          />
          <GlassCard padding={spacing.sm}>
            {!sorted.length ? <ListRow title="Топта оқушы жоқ" icon={Users} /> : null}
            {sorted.map((r) => (
              <ListRow
                key={r.user.id}
                title={r.user.fullName}
                subtitle={`Нәтиже ${r.avgPercent ?? '—'}${r.avgPercent !== null ? '%' : ''} · аяқтау ${r.completionPct}% · ${r.lastActive ? `соңғы белсенділік ${formatDate(r.lastActive)}` : 'белсенділік жоқ'}`}
                left={<Avatar name={r.user.fullName} color={r.user.avatarColor} size={38} />}
                right={
                  <Row gap={4}>
                    {r.atRisk ? <AlertTriangle size={16} color={colors.warning} /> : null}
                    <GlassIconButton icon={UserMinus} label="Топтан шығару" size={32} onPress={() => remove(r)} />
                  </Row>
                }
                onPress={() => router.push(`/teacher/student/${r.user.id}`)}
              />
            ))}
          </GlassCard>
        </View>
        <View>
          <SectionHeader title="Тақырыптар бойынша нәтиже" />
          {modAvg.length ? (
            <ChartCard title="Модульдер бойынша орташа нәтиже" caption="Топ оқушыларының барлық тесті" table={modAvg.map((m) => [modules.find((x) => x.id === m.moduleId)?.title ?? '', `${m.percent}%`])}>
              <BarList rows={modAvg.map((m) => ({ key: m.moduleId, label: modules.find((x) => x.id === m.moduleId)?.title ?? '', value: m.percent ?? 0, note: `${m.n} тест` }))} />
            </ChartCard>
          ) : (
            <GlassCard>
              <Text variant="callout" tone="secondary">
                Әзірге тест нәтижелері жоқ.
              </Text>
            </GlassCard>
          )}
        </View>
      </Grid>

      <GlassBottomSheet visible={adding} onClose={() => setAdding(false)} title="Оқушы қосу" subtitle="Басқа топтағы немесе топсыз оқушылар" maxHeightRatio={0.85}>
        <GlassSearchBar value={q} onChangeText={setQ} placeholder="Аты бойынша іздеу" />
        <View style={{ marginTop: spacing.md }}>
          {candidates.slice(0, 30).map((r) => (
            <ListRow
              key={r.user.id}
              title={r.user.fullName}
              subtitle={r.groupId ? `Қазір: ${groups.find((g) => g.id === r.groupId)?.name ?? ''}` : 'Топсыз'}
              left={<Avatar name={r.user.fullName} color={r.user.avatarColor} size={34} />}
              right={<Chip label="Қосу" icon={UserPlus} tone="accent" size="sm" onPress={() => add(r)} />}
            />
          ))}
          {!candidates.length ? (
            <Text variant="callout" tone="secondary">
              Оқушы табылмады.
            </Text>
          ) : null}
        </View>
      </GlassBottomSheet>
      <GlassBottomSheet visible={renaming} onClose={() => setRenaming(false)} title="Топ атауы">
        <TextField label="Атауы" value={name} onChangeText={setName} error={name.trim().length < 3 ? 'Кемінде 3 таңба' : undefined} />
        <GlassButton
          title="Сақтау"
          full
          disabled={name.trim().length < 3}
          style={{ marginTop: spacing.lg }}
          onPress={() => {
            useCommunity.getState().upsertGroup({ ...group, name: name.trim() });
            setRenaming(false);
            toast('Сақталды', 'success');
          }}
        />
      </GlassBottomSheet>
    </Screen>
  );
}
