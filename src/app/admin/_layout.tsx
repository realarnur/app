import React from 'react';
import { AppStack } from '@/components/navigation/AppStack';
import { AdminShell, useAdminWide } from '@/components/admin/AdminShell';
import { RoleGate } from '@/components/ui/RoleGate';

export default function AdminLayout() {
  const wide = useAdminWide();
  return (
    <RoleGate role="admin">
      <AdminShell>
        {/* On wide screens the sidebar stays put and only the page cross-fades. */}
        <AppStack initial={wide ? 'fade' : 'push'} />
      </AdminShell>
    </RoleGate>
  );
}
