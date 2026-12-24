import { zodResolver } from '@hookform/resolvers/zod';
import { Save } from 'lucide-react-native';
import React from 'react';
import { Controller, useForm, useWatch } from 'react-hook-form';
import { View } from 'react-native';
import { z } from 'zod';
import { GlassButton } from '@/components/glass';
import { Avatar, Notice } from '@/components/ui/primitives';
import { Screen } from '@/components/ui/Screen';
import { Text } from '@/components/ui/Text';
import { TextField } from '@/components/ui/TextField';
import { maskPhone } from '@/domain/phone';
import { displayNameFor, updateStudentBasics } from '@/services/accounts';
import { haptic } from '@/services/haptics';
import { goBackOr } from '@/services/session';
import { useCommunity, useCurrentUser, useStudentProfile } from '@/store';
import { toast } from '@/store/ui';
import { spacing } from '@/theme/tokens';

const schema = z.object({
  fullName: z
    .string()
    .trim()
    .min(3, 'Аты-жөніңізді толық енгізіңіз')
    .max(60, 'Тым ұзын')
    .regex(/^[\p{L}\s'-]+$/u, 'Тек әріптер мен бос орын'),
  city: z.string().trim().max(40, 'Тым ұзын'),
  school: z.string().trim().max(80, 'Тым ұзын'),
  bio: z.string().trim().max(300, 'Ең көбі 300 таңба'),
  subject: z.string().trim().max(60),
});
type Form = z.infer<typeof schema>;

export default function ProfileEdit() {
  const user = useCurrentUser();
  const profile = useStudentProfile(user?.id);
  const teacher = useCommunity((s) => s.teachers.find((t) => t.userId === user?.id));
  const group = useCommunity((s) => s.groups.find((g) => g.id === profile?.groupId));
  const isStudent = user?.role === 'student';
  const { control, handleSubmit, formState } = useForm<Form>({
    resolver: zodResolver(schema),
    defaultValues: {
      fullName: user?.fullName ?? '',
      city: profile?.city ?? '',
      school: profile?.school ?? '',
      bio: teacher?.bio ?? '',
      subject: teacher?.subject ?? 'Қазақстан тарихы',
    },
  });
  const name = useWatch({ control, name: 'fullName' });
  if (!user) return null;

  const save = handleSubmit((v) => {
    if (isStudent) updateStudentBasics(user.id, { fullName: v.fullName, city: v.city, school: v.school });
    else {
      useCommunity.getState().upsertUser({ ...user, fullName: v.fullName.trim(), displayName: displayNameFor(user, v.fullName) });
      if (teacher) useCommunity.getState().upsertTeacherProfile({ ...teacher, bio: v.bio, subject: v.subject });
    }
    haptic.success();
    toast('Профиль сақталды', 'success');
    goBackOr('/profile');
  });

  return (
    <Screen title="Профильді өңдеу" largeTitle={false} nav={false}>
      <View style={{ alignItems: 'center', marginBottom: spacing.xl }}>
        <Avatar name={name || user.fullName} color={user.avatarColor} size={88} ring />
        {user.phone ? (
          <Text variant="caption" tone="secondary" style={{ marginTop: spacing.sm }}>
            {maskPhone(user.phone)}
          </Text>
        ) : null}
      </View>
      <View style={{ gap: spacing.lg }}>
        <Controller control={control} name="fullName" render={({ field }) => <TextField label="Аты-жөні" value={field.value} onChangeText={field.onChange} onBlur={field.onBlur} error={formState.errors.fullName?.message} autoCapitalize="words" testID="pe-name" />} />
        {isStudent ? (
          <>
            <Controller control={control} name="city" render={({ field }) => <TextField label="Қала" value={field.value} onChangeText={field.onChange} error={formState.errors.city?.message} placeholder="Мысалы, Алматы" />} />
            <Controller control={control} name="school" render={({ field }) => <TextField label="Мектеп" value={field.value} onChangeText={field.onChange} error={formState.errors.school?.message} placeholder="Мысалы, №25 мектеп-лицей" />} />
          </>
        ) : teacher ? (
          <>
            <Controller control={control} name="subject" render={({ field }) => <TextField label="Пән" value={field.value} onChangeText={field.onChange} error={formState.errors.subject?.message} />} />
            <Controller control={control} name="bio" render={({ field }) => <TextField label="Өзім туралы" multiline value={field.value} onChangeText={field.onChange} error={formState.errors.bio?.message} />} />
          </>
        ) : null}
      </View>
      {isStudent ? (
        <>
          <Notice style={{ marginTop: spacing.lg }} tone="muted" text={group ? `Топ: ${group.name}. Топты мұғалім немесе әкімші өзгертеді.` : 'Сіз әлі топқа қосылмағансыз. Мұғалім сізді топқа қосады.'} />
        </>
      ) : null}
      <GlassButton title="Сақтау" icon={Save} size="lg" full style={{ marginTop: spacing.xxl }} onPress={save} testID="pe-save" />
    </Screen>
  );
}
