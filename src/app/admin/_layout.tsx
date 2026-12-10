import { Stack } from 'expo-router';
import React from 'react';
import { AdminShell, useAdminWide } from '@/components/admin/AdminShell';
import { RoleGate } from '@/components/ui/RoleGate';
import { colors } from '@/theme/tokens';

export default function AdminLayout() {
  const wide = useAdminWide();
  return (
    <RoleGate role="admin">
      <AdminShell>
        <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.bg }, animation: wide ? 'none' : 'default' }} />
      </AdminShell>
    </RoleGate>
  );
}
