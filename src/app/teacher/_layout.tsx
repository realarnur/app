import React from 'react';
import { AppStack } from '@/components/navigation/AppStack';
import { RoleGate } from '@/components/ui/RoleGate';

export default function TeacherLayout() {
  return (
    <RoleGate role="teacher">
      <AppStack />
    </RoleGate>
  );
}
