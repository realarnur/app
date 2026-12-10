import { zodResolver } from '@hookform/resolvers/zod';
import { router } from 'expo-router';
import React from 'react';
import { Controller, useForm } from 'react-hook-form';
import { View } from 'react-native';
import { z } from 'zod';
import { GlassButton } from '@/components/glass';
import { Chip } from '@/components/ui/primitives';
import { Screen } from '@/components/ui/Screen';
import { Text } from '@/components/ui/Text';
import { TextField } from '@/components/ui/TextField';
import { updateStudentBasics } from '@/services/accounts';
import { useCommunity, useCurrentUser, useSession } from '@/store';
import { spacing } from '@/theme/tokens';

const schema = z.object({
  fullName: z
    .string()
    .trim()
    .min(3, 'Аты-жөніңізді толық жазыңыз')
    .max(60, 'Тым ұзын')
    .refine((v) => v.split(/\s+/).length >= 2, 'Аты мен тегін енгізіңіз'),
  city: z.string().trim().min(2, 'Қаланы көрсетіңіз'),
  school: z.string().trim().max(80).optional(),
  groupId: z.string().nullable(),
});
type Form = z.infer<typeof schema>;

export default function ProfileSetup() {
  const user = useCurrentUser();
  const groups = useCommunity((s) => s.groups);
  const setStage = useSession((s) => s.setStage);
  const { control, handleSubmit, formState } = useForm<Form>({
    resolver: zodResolver(schema),
    defaultValues: { fullName: user?.fullName === 'Жаңа оқушы' ? '' : (user?.fullName ?? ''), city: '', school: '', groupId: null },
  });

  const submit = handleSubmit((v) => {
    if (!user) return;
    updateStudentBasics(user.id, { fullName: v.fullName, city: v.city, school: v.school ?? '', groupId: v.groupId });
    setStage('goal');
    router.replace('/goal');
  });

  return (
    <Screen title="Профиль жасау" subtitle="1/3 · Өзіңіз туралы қысқаша" back={false}>
      <View style={{ gap: spacing.lg }}>
        <Controller
          control={control}
          name="fullName"
          render={({ field }) => (
            <TextField label="Аты-жөні" placeholder="Мысалы: Әлия Нұрланова" value={field.value} onChangeText={field.onChange} onBlur={field.onBlur} error={formState.errors.fullName?.message} autoCapitalize="words" testID="name-input" />
          )}
        />
        <Controller
          control={control}
          name="city"
          render={({ field }) => (
            <TextField label="Қала / елді мекен" placeholder="Мысалы: Шымкент" value={field.value} onChangeText={field.onChange} onBlur={field.onBlur} error={formState.errors.city?.message} testID="city-input" />
          )}
        />
        <Controller
          control={control}
          name="school"
          render={({ field }) => (
            <TextField label="Мектеп (міндетті емес)" placeholder="Мысалы: №12 мектеп-лицей" value={field.value ?? ''} onChangeText={field.onChange} onBlur={field.onBlur} />
          )}
        />
        <Controller
          control={control}
          name="groupId"
          render={({ field }) => (
            <View>
              <Text variant="caption" tone="secondary" weight="600" style={{ marginBottom: 8 }}>
                Оқу тобы (міндетті емес)
              </Text>
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm }}>
                {groups.map((g) => (
                  <Chip key={g.id} label={g.name} selected={field.value === g.id} onPress={() => field.onChange(field.value === g.id ? null : g.id)} />
                ))}
              </View>
            </View>
          )}
        />
      </View>
      <GlassButton title="Жалғастыру" size="lg" full onPress={() => submit()} style={{ marginTop: spacing.xxl }} testID="profile-submit" />
    </Screen>
  );
}
