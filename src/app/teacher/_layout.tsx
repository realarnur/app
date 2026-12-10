import { Stack } from 'expo-router';
import React from 'react';
import { RoleGate } from '@/components/ui/RoleGate';
import { colors } from '@/theme/tokens';

export default function TeacherLayout() {
  return (
    <RoleGate role="teacher">
      <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.bg } }} />
    </RoleGate>
  );
}
