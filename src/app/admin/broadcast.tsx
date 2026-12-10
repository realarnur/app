import { zodResolver } from '@hookform/resolvers/zod';
import { Megaphone } from 'lucide-react-native';
import React from 'react';
import { Controller, useForm, useWatch } from 'react-hook-form';
import { View } from 'react-native';
import { z } from 'zod';
import { useAdminWide } from '@/components/admin/AdminShell';
import { GlassButton, GlassCard } from '@/components/glass';
import { Chip, ListRow, Notice, Row, SectionHeader } from '@/components/ui/primitives';
import { Screen } from '@/components/ui/Screen';
import { Text } from '@/components/ui/Text';
import { TextField } from '@/components/ui/TextField';
import { relativeTime } from '@/domain/time';
import { useNow } from '@/hooks/useNow';
import { useCommunity } from '@/store';
import { confirm, toast } from '@/store/ui';
import { spacing } from '@/theme/tokens';

const AUDIENCES = [
  { key: 'all', label: 'Барлығы' },
  { key: 'students', label: 'Барлық оқушылар' },
  { key: 'teachers', label: 'Мұғалімдер' },
] as const;
const schema = z.object({
  audience: z.string(),
  title: z.string().trim().min(3, 'Тақырып кемінде 3 таңба').max(60),
  body: z.string().trim().min(10, 'Мәтін кемінде 10 таңба').max(500),
});
type Form = z.infer<typeof schema>;

export default function Broadcast() {
  const wide = useAdminWide();
  const users = useCommunity((s) => s.users);
  const groups = useCommunity((s) => s.groups);
  const notifications = useCommunity((s) => s.notifications);
  const now = useNow();
  const { control, handleSubmit, formState, setValue, reset } = useForm<Form>({ resolver: zodResolver(schema), defaultValues: { audience: 'all', title: '', body: '' } });
  const audience = useWatch({ control, name: 'audience' });
  const recipients = (a: string) => {
    if (a === 'all') return users.map((u) => u.id);
    if (a === 'students') return users.filter((u) => u.role === 'student').map((u) => u.id);
    if (a === 'teachers') return users.filter((u) => u.role === 'teacher').map((u) => u.id);
    return groups.find((g) => g.id === a)?.studentIds ?? [];
  };
  // notifyMany stores one row per recipient — collapse them into one entry per broadcast.
  const sent = [...new Map(notifications.filter((n) => n.type === 'announcement').map((n) => [`${n.title}|${n.body}|${n.createdAt.slice(0, 16)}`, n])).values()].slice(0, 8);

  const send = handleSubmit(async (v) => {
    const ids = recipients(v.audience);
    if (!(await confirm({ title: 'Жіберу', message: `Хабарландыру ${ids.length} пайдаланушыға жіберіледі.`, confirmLabel: 'Жіберу' }))) return;
    useCommunity.getState().notifyMany(ids, { type: 'announcement', title: v.title.trim(), body: v.body.trim(), route: '/notifications' });
    toast(`${ids.length} пайдаланушыға жіберілді`, 'success');
    reset({ audience: v.audience, title: '', body: '' });
  });

  return (
    <Screen title="Хабарландырулар" subtitle="Платформа бойынша хабарлама жіберу" back={!wide} width="wide">
      <GlassCard>
        <Text variant="caption" tone="secondary" weight="600" style={{ marginBottom: spacing.sm }}>
          Алушылар · {recipients(audience).length}
        </Text>
        <Row wrap>
          {AUDIENCES.map((a) => (
            <Chip key={a.key} label={a.label} selected={audience === a.key} tone={audience === a.key ? 'violet' : 'neutral'} onPress={() => setValue('audience', a.key)} />
          ))}
          {groups.map((g) => (
            <Chip key={g.id} label={g.name} selected={audience === g.id} tone={audience === g.id ? 'violet' : 'neutral'} onPress={() => setValue('audience', g.id)} />
          ))}
        </Row>
        <View style={{ gap: spacing.md, marginTop: spacing.lg }}>
          <Controller control={control} name="title" render={({ field }) => <TextField label="Тақырып" value={field.value} onChangeText={field.onChange} error={formState.errors.title?.message} />} />
          <Controller control={control} name="body" render={({ field }) => <TextField label="Мәтін" multiline value={field.value} onChangeText={field.onChange} error={formState.errors.body?.message} helper={`${field.value.length}/500`} />} />
        </View>
        <GlassButton title="Жіберу" icon={Megaphone} full style={{ marginTop: spacing.lg }} onPress={send} testID="bc-send" />
      </GlassCard>
      <Notice style={{ marginTop: spacing.md }} tone="muted" text="Хабарландыру қолданба ішіндегі хабарландыру орталығына жеткізіледі. Push-сервер прототипте қосылмаған." />
      <SectionHeader title="Соңғы хабарландырулар" />
      <GlassCard padding={spacing.sm}>
        {sent.map((n) => (
          <ListRow key={n.id} title={n.title} subtitle={`${n.body} · ${relativeTime(n.createdAt, now)}`} icon={Megaphone} />
        ))}
      </GlassCard>
    </Screen>
  );
}
