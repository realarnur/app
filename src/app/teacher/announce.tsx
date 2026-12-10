import { zodResolver } from '@hookform/resolvers/zod';
import { useLocalSearchParams } from 'expo-router';
import { Megaphone } from 'lucide-react-native';
import React from 'react';
import { Controller, useForm, useWatch } from 'react-hook-form';
import { View } from 'react-native';
import { z } from 'zod';
import { GlassButton } from '@/components/glass';
import { Chip, Notice, Row } from '@/components/ui/primitives';
import { Screen } from '@/components/ui/Screen';
import { Text } from '@/components/ui/Text';
import { TextField } from '@/components/ui/TextField';
import { ToggleRow } from '@/components/ui/ToggleRow';
import { useTeacherGroups } from '@/hooks/useTeacher';
import { haptic } from '@/services/haptics';
import { goBackOr } from '@/services/session';
import { useCommunity, useCurrentUserId } from '@/store';
import { toast } from '@/store/ui';
import { spacing } from '@/theme/tokens';

const schema = z.object({
  groupIds: z.array(z.string()).min(1, 'Кемінде бір топты таңдаңыз'),
  title: z.string().trim().min(3, 'Тақырып кемінде 3 таңба').max(60),
  body: z.string().trim().min(10, 'Мәтін кемінде 10 таңба').max(500),
  postToChat: z.boolean(),
});
type Form = z.infer<typeof schema>;

export default function Announce() {
  const { group } = useLocalSearchParams<{ group?: string }>();
  const teacherId = useCurrentUserId();
  const groups = useTeacherGroups(teacherId);
  const { control, handleSubmit, formState, setValue } = useForm<Form>({
    resolver: zodResolver(schema),
    defaultValues: { groupIds: group ? [group] : groups.map((g) => g.id), title: '', body: '', postToChat: true },
  });
  const selected = useWatch({ control, name: 'groupIds' });

  const send = handleSubmit((v) => {
    const c = useCommunity.getState();
    let count = 0;
    for (const gid of v.groupIds) {
      const g = c.groups.find((x) => x.id === gid);
      if (!g) continue;
      count += g.studentIds.length;
      const conv = c.conversations.find((x) => x.kind === 'group' && x.groupId === gid);
      if (v.postToChat && conv) c.sendMessage(conv.id, teacherId, `📢 ${v.title.trim()}\n${v.body.trim()}`);
      c.notifyMany(g.studentIds, { type: 'announcement', title: v.title.trim(), body: v.body.trim(), route: conv ? `/messages/${conv.id}` : '/notifications' });
    }
    haptic.success();
    toast(`Хабарландыру ${count} оқушыға жіберілді`, 'success');
    goBackOr('/teacher');
  });

  return (
    <Screen title="Хабарландыру" subtitle="Топ оқушыларына жіберу">
      <View style={{ gap: spacing.lg }}>
        <View>
          <Text variant="caption" tone="secondary" weight="600" style={{ marginBottom: spacing.sm }}>
            Алушылар
          </Text>
          <Row wrap>
            {groups.map((g) => {
              const on = selected.includes(g.id);
              return (
                <Chip
                  key={g.id}
                  label={`${g.name} (${g.studentIds.length})`}
                  selected={on}
                  tone={on ? 'violet' : 'neutral'}
                  onPress={() => setValue('groupIds', on ? selected.filter((x) => x !== g.id) : [...selected, g.id], { shouldValidate: formState.isSubmitted })}
                />
              );
            })}
          </Row>
          {formState.errors.groupIds ? (
            <Text variant="caption" tone="error" style={{ marginTop: 4 }}>
              {formState.errors.groupIds.message}
            </Text>
          ) : null}
        </View>
        <Controller control={control} name="title" render={({ field }) => <TextField label="Тақырып" value={field.value} onChangeText={field.onChange} error={formState.errors.title?.message} testID="an-title" />} />
        <Controller control={control} name="body" render={({ field }) => <TextField label="Мәтін" multiline value={field.value} onChangeText={field.onChange} error={formState.errors.body?.message} helper={`${field.value.length}/500`} testID="an-body" />} />
        <Controller control={control} name="postToChat" render={({ field }) => <ToggleRow title="Топ чатына да жариялау" value={field.value} onChange={field.onChange} />} />
        <Notice tone="muted" text="Хабарландыру қолданба ішіндегі хабарландыру орталығына түседі. Push-хабарландыру прототипте қосылмаған." />
      </View>
      <GlassButton title="Жіберу" icon={Megaphone} size="lg" full style={{ marginTop: spacing.xxl }} onPress={send} testID="an-send" />
    </Screen>
  );
}
