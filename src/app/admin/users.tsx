import { router } from 'expo-router';
import { UserPlus, Users } from 'lucide-react-native';
import React, { useMemo, useState } from 'react';
import { ScrollView, View } from 'react-native';
import { useAdminWide } from '@/components/admin/AdminShell';
import { GlassButton, GlassCard, GlassSearchBar } from '@/components/glass';
import { Avatar, Chip, EmptyState, ListRow } from '@/components/ui/primitives';
import { Screen } from '@/components/ui/Screen';
import { maskPhone } from '@/domain/phone';
import { normalize } from '@/domain/search';
import { roleLabel } from '@/services/auth';
import { useCommunity } from '@/store';
import { spacing } from '@/theme/tokens';
import type { Role } from '@/types/models';

export default function AdminUsers() {
  const wide = useAdminWide();
  const users = useCommunity((s) => s.users);
  const students = useCommunity((s) => s.students);
  const groups = useCommunity((s) => s.groups);
  const [q, setQ] = useState('');
  const [role, setRole] = useState<Role | 'all'>('all');
  const list = useMemo(() => {
    const nq = normalize(q);
    return users
      .filter((u) => (role === 'all' || u.role === role) && (!nq || normalize(`${u.fullName} ${u.phone ?? ''}`).includes(nq)))
      .sort((a, b) => a.role.localeCompare(b.role) || a.fullName.localeCompare(b.fullName, 'kk'));
  }, [users, q, role]);
  const counts = { all: users.length, student: 0, teacher: 0, admin: 0 } as Record<Role | 'all', number>;
  users.forEach((u) => counts[u.role]++);

  return (
    <Screen title="Пайдаланушылар" subtitle={`${users.length} аккаунт · барлығы ойдан шығарылған демо деректер`} back={!wide} width="wide" headerRight={<GlassButton title="Қосу" icon={UserPlus} size="sm" onPress={() => router.push('/admin/user/new')} testID="admin-user-add" />}>
      <GlassSearchBar value={q} onChangeText={setQ} placeholder="Аты немесе телефон бойынша іздеу" />
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: spacing.sm, paddingVertical: spacing.md }}>
        {(['all', 'student', 'teacher', 'admin'] as const).map((r) => (
          <Chip key={r} label={`${r === 'all' ? 'Барлығы' : roleLabel[r]} · ${counts[r]}`} selected={role === r} tone={role === r ? 'violet' : 'neutral'} onPress={() => setRole(r)} />
        ))}
      </ScrollView>
      {!list.length ? <EmptyState icon={Users} title="Ешкім табылмады" /> : null}
      <GlassCard padding={spacing.sm}>
        {list.map((u) => {
          const g = groups.find((x) => x.id === students.find((p) => p.userId === u.id)?.groupId);
          return (
            <ListRow
              key={u.id}
              title={u.fullName}
              subtitle={[roleLabel[u.role], g?.name, u.phone ? maskPhone(u.phone) : null].filter(Boolean).join(' · ')}
              left={<Avatar name={u.fullName} color={u.avatarColor} size={36} />}
              right={<View><Chip label={roleLabel[u.role]} size="sm" tone={u.role === 'admin' ? 'warning' : u.role === 'teacher' ? 'violet' : 'neutral'} /></View>}
              onPress={() => router.push(`/admin/user/${u.id}`)}
            />
          );
        })}
      </GlassCard>
    </Screen>
  );
}
