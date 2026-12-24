import { zodResolver } from '@hookform/resolvers/zod';
import { useLocalSearchParams } from 'expo-router';
import { Save, Trash2, UserX } from 'lucide-react-native';
import React from 'react';
import { Controller, useForm, useWatch } from 'react-hook-form';
import { View } from 'react-native';
import { z } from 'zod';
import { GlassButton, GlassIconButton } from '@/components/glass';
import { PressableScale } from '@/components/ui/PressableScale';
import { Avatar, Chip, EmptyState, Notice, Row } from '@/components/ui/primitives';
import { Screen } from '@/components/ui/Screen';
import { Text } from '@/components/ui/Text';
import { TextField } from '@/components/ui/TextField';
import { formatKzPhone, isValidKzMobile, toE164 } from '@/domain/phone';
import { uid } from '@/domain/random';
import { displayNameFor } from '@/services/accounts';
import { roleLabel } from '@/services/auth';
import { goBackOr } from '@/services/session';
import { nowMs, useCommunity, useCurrentUserId } from '@/store';
import { confirm, toast } from '@/store/ui';
import { avatarColors, colors, spacing } from '@/theme/tokens';
import type { Role, User } from '@/types/models';

const COLORS = avatarColors;
const schema = z.object({
  fullName: z.string().trim().min(3, 'Аты-жөнін енгізіңіз').max(60),
  phone: z.string().refine((v) => v.replace(/\D/g, '').length <= 1 || isValidKzMobile(v), 'Қазақстандық ұялы нөмір: +7 7XX XXX XX XX'),
  role: z.enum(['student', 'teacher', 'admin']),
  groupId: z.string().nullable(),
  avatarColor: z.string(),
});
type Form = z.infer<typeof schema>;

export default function AdminUserEdit() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const me = useCurrentUserId();
  const isNew = id === 'new';
  const user = useCommunity((s) => s.users.find((u) => u.id === id));
  const profile = useCommunity((s) => s.students.find((p) => p.userId === id));
  const groups = useCommunity((s) => s.groups);
  const { control, handleSubmit, formState, setValue } = useForm<Form>({
    resolver: zodResolver(schema),
    defaultValues: {
      fullName: user?.fullName ?? '',
      phone: user?.phone ? formatKzPhone(user.phone) : '+7 ',
      role: user?.role ?? 'student',
      groupId: profile?.groupId ?? null,
      avatarColor: user?.avatarColor ?? COLORS[0],
    },
  });
  const role = useWatch({ control, name: 'role' });
  const groupId = useWatch({ control, name: 'groupId' });
  const color = useWatch({ control, name: 'avatarColor' });
  const name = useWatch({ control, name: 'fullName' });
  if (!isNew && !user) 
    return (
      <Screen title="Пайдаланушы">
        <EmptyState icon={UserX} title="Пайдаланушы табылмады" message="Ол жойылған болуы мүмкін." />
      </Screen>
    );

  /** A group must not be left with a teacher who no longer exists. */
  const leadsGroups = (userId: string) => {
    const led = groups.filter((g) => g.teacherId === userId);
    if (led.length) toast(`Алдымен «${led[0].name}» тобын басқа мұғалімге беріңіз`, 'error');
    return led.length > 0;
  };

  const save = handleSubmit((v) => {
    const c = useCommunity.getState();
    const digits = v.phone.replace(/\D/g, '');
    const phone = digits.length > 1 ? toE164(v.phone) : undefined;
    if (phone && c.users.some((u) => u.phone === phone && u.id !== user?.id)) {
      toast('Бұл нөмір басқа пайдаланушыда тіркелген', 'error');
      return;
    }
    if (user && user.role === 'teacher' && v.role !== 'teacher' && leadsGroups(user.id)) return;
    const next: User = {
      id: user?.id ?? uid('u'),
      role: v.role as Role,
      fullName: v.fullName.trim(),
      displayName: user ? displayNameFor(user, v.fullName) : v.fullName.trim().split(' ')[0],
      phone,
      avatarColor: v.avatarColor,
      createdAt: user?.createdAt ?? new Date(nowMs()).toISOString(),
      demo: true,
    };
    c.upsertUser(next);
    if (next.role === 'student') {
      if (!c.students.some((p) => p.userId === next.id)) c.upsertStudentProfile({ userId: next.id, groupId: null, city: '', school: '' });
      c.moveStudent(next.id, v.groupId);
    } else if (user?.role === 'student') c.moveStudent(next.id, null);
    if (next.role === 'teacher' && !c.teachers.some((t) => t.userId === next.id)) {
      c.upsertTeacherProfile({ userId: next.id, subject: 'Қазақстан тарихы', bio: '', experienceYears: 1 });
    }
    toast(isNew ? 'Пайдаланушы құрылды' : 'Сақталды', 'success');
    goBackOr('/admin/users');
  });
  const remove = async () => {
    if (!user) return;
    if (user.id === me) return toast('Өз аккаунтыңызды жоя алмайсыз', 'error');
    if (leadsGroups(user.id)) return;
    if (!(await confirm({ title: 'Пайдаланушыны жою', message: `${user.fullName} жойылады. Бұл әрекетті қайтару мүмкін емес (демо деректерін қалпына келтіруден басқа).`, confirmLabel: 'Жою', destructive: true }))) return;
    useCommunity.getState().deleteUser(user.id);
    toast('Пайдаланушы жойылды', 'info');
    goBackOr('/admin/users');
  };

  return (
    <Screen title={isNew ? 'Жаңа пайдаланушы' : 'Пайдаланушыны өңдеу'} largeTitle={false} headerRight={!isNew ? <GlassIconButton icon={Trash2} label="Жою" onPress={remove} /> : undefined}>
      <View style={{ alignItems: 'center', marginBottom: spacing.xl }}>
        <Avatar name={name || '?'} color={color} size={80} ring />
        <Row style={{ marginTop: spacing.md }}>
          {COLORS.map((c) => (
            <PressableScale key={c} onPress={() => setValue('avatarColor', c)} accessibilityRole="radio" accessibilityState={{ selected: color === c }} accessibilityLabel={`Түс ${c}`}>
              <View style={{ width: 30, height: 30, borderRadius: 15, backgroundColor: c + '66', borderWidth: 2, borderColor: color === c ? colors.text : c }} />
            </PressableScale>
          ))}
        </Row>
      </View>
      <View style={{ gap: spacing.lg }}>
        <Controller control={control} name="fullName" render={({ field }) => <TextField label="Аты-жөні" value={field.value} onChangeText={field.onChange} error={formState.errors.fullName?.message} testID="au-name" />} />
        <Controller control={control} name="phone" render={({ field }) => <TextField label="Телефон (міндетті емес)" value={field.value} onChangeText={(t) => field.onChange(formatKzPhone(t))} keyboardType="phone-pad" error={formState.errors.phone?.message} />} />
        <View>
          <Text variant="caption" tone="secondary" weight="600" style={{ marginBottom: spacing.sm }}>
            Рөлі
          </Text>
          <Row wrap>
            {(['student', 'teacher', 'admin'] as const).map((r) => (
              <Chip key={r} label={roleLabel[r]} selected={role === r} tone={role === r ? 'accent' : 'neutral'} onPress={() => (user?.id === me && r !== user.role ? toast('Өз рөліңізді өзгерте алмайсыз', 'error') : setValue('role', r))} />
            ))}
          </Row>
        </View>
        {role === 'student' ? (
          <View>
            <Text variant="caption" tone="secondary" weight="600" style={{ marginBottom: spacing.sm }}>
              Топ
            </Text>
            <Row wrap>
              <Chip label="Топсыз" selected={groupId === null} tone={groupId === null ? 'accent' : 'neutral'} onPress={() => setValue('groupId', null)} />
              {groups.map((g) => (
                <Chip key={g.id} label={g.name} selected={groupId === g.id} tone={groupId === g.id ? 'accent' : 'neutral'} onPress={() => setValue('groupId', g.id)} />
              ))}
            </Row>
          </View>
        ) : null}
        <Notice tone="warning" text="Прототип: рөлдер құрылғыда сақталады және нақты қауіпсіздік механизмі емес. Өндірісте рөлдер мен рұқсаттар серверде тексерілуі керек." />
      </View>
      <GlassButton title="Сақтау" icon={Save} size="lg" full style={{ marginTop: spacing.xxl }} onPress={save} testID="au-save" />
    </Screen>
  );
}
