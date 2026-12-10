import { Pencil, Plus, Trash2, UsersRound } from 'lucide-react-native';
import React, { useState } from 'react';
import { View } from 'react-native';
import { useAdminWide } from '@/components/admin/AdminShell';
import { GlassBottomSheet, GlassButton, GlassCard, GlassIconButton } from '@/components/glass';
import { Grid } from '@/components/ui/Grid';
import { Chip, EmptyState, Row } from '@/components/ui/primitives';
import { Screen } from '@/components/ui/Screen';
import { Text } from '@/components/ui/Text';
import { TextField } from '@/components/ui/TextField';
import { uid } from '@/domain/random';
import { nowMs, useCommunity, useUserMap } from '@/store';
import { confirm, toast } from '@/store/ui';
import { spacing } from '@/theme/tokens';
import type { Group } from '@/types/models';

export default function AdminGroups() {
  const wide = useAdminWide();
  const groups = useCommunity((s) => s.groups);
  const users = useCommunity((s) => s.users);
  const map = useUserMap();
  const teachers = users.filter((u) => u.role === 'teacher');
  const [edit, setEdit] = useState<Group | null>(null);
  const [name, setName] = useState('');
  const [teacherId, setTeacherId] = useState('');

  const open = (g: Group | null) => {
    const base = g ?? { id: '', name: '', teacherId: teachers[0]?.id ?? '', studentIds: [], createdAt: '' };
    setEdit(base);
    setName(base.name);
    setTeacherId(base.teacherId);
  };
  const save = () => {
    if (!edit || name.trim().length < 3 || !teacherId) return;
    const c = useCommunity.getState();
    const g: Group = { ...edit, id: edit.id || uid('g'), name: name.trim(), teacherId, createdAt: edit.createdAt || new Date(nowMs()).toISOString() };
    c.upsertGroup(g);
    if (edit.id && edit.teacherId !== teacherId) c.notify({ userId: teacherId, type: 'announcement', title: 'Жаңа топ тағайындалды', body: `Сізге «${g.name}» тобы тағайындалды.`, route: `/teacher/group/${g.id}` });
    toast(edit.id ? 'Топ сақталды' : 'Топ құрылды', 'success');
    setEdit(null);
  };
  const remove = async (g: Group) => {
    if (!(await confirm({ title: 'Топты жою', message: `«${g.name}» жойылады, ${g.studentIds.length} оқушы топсыз қалады.`, confirmLabel: 'Жою', destructive: true }))) return;
    useCommunity.getState().deleteGroup(g.id);
    toast('Топ жойылды', 'info');
  };

  return (
    <Screen title="Топтар" subtitle={`${groups.length} топ`} back={!wide} width="wide" headerRight={<GlassButton title="Жаңа топ" icon={Plus} size="sm" onPress={() => open(null)} />}>
      {!groups.length ? <EmptyState icon={UsersRound} title="Топ жоқ" /> : null}
      <Grid>
        {groups.map((g) => (
          <GlassCard key={g.id}>
            <Row style={{ justifyContent: 'space-between', alignItems: 'flex-start' }}>
              <View style={{ flex: 1 }}>
                <Text variant="h3">{g.name}</Text>
                <Text variant="caption" tone="secondary">
                  Мұғалім: {map.get(g.teacherId)?.fullName ?? 'тағайындалмаған'}
                </Text>
              </View>
              <Row>
                <GlassIconButton icon={Pencil} label="Өңдеу" size={34} onPress={() => open(g)} />
                <GlassIconButton icon={Trash2} label="Жою" size={34} onPress={() => remove(g)} />
              </Row>
            </Row>
            <Chip label={`${g.studentIds.length} оқушы`} size="sm" style={{ marginTop: spacing.md }} />
          </GlassCard>
        ))}
      </Grid>
      <GlassBottomSheet visible={!!edit} onClose={() => setEdit(null)} title={edit?.id ? 'Топты өңдеу' : 'Жаңа топ'}>
        <TextField label="Атауы" value={name} onChangeText={setName} error={name.length > 0 && name.trim().length < 3 ? 'Кемінде 3 таңба' : undefined} />
        <Text variant="caption" tone="secondary" weight="600" style={{ marginTop: spacing.lg, marginBottom: spacing.sm }}>
          Мұғалім
        </Text>
        <Row wrap>
          {teachers.map((t) => (
            <Chip key={t.id} label={t.fullName} selected={teacherId === t.id} tone={teacherId === t.id ? 'accent' : 'neutral'} onPress={() => setTeacherId(t.id)} />
          ))}
        </Row>
        <GlassButton title="Сақтау" full style={{ marginTop: spacing.xl }} disabled={name.trim().length < 3 || !teacherId} onPress={save} />
      </GlassBottomSheet>
    </Screen>
  );
}
