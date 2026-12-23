/** Small coloured square with an icon. The colour says what kind of item it is, the same on every page. */
import type { LucideIcon } from 'lucide-react-native';
import React from 'react';
import { StyleSheet, View } from 'react-native';
import { colors, radius, soft } from '@/theme/tokens';

const TONES = {
  accent: { bg: soft.accent, fg: colors.accent },
  sun: { bg: soft.sun, fg: colors.warning },
  coral: { bg: soft.coral, fg: colors.error },
  success: { bg: soft.success, fg: colors.success },
} as const;

export type IconTileTone = keyof typeof TONES;

export function IconTile({ icon: Icon, tone = 'accent' }: { icon: LucideIcon; tone?: IconTileTone }) {
  const c = TONES[tone];
  return (
    <View style={[styles.tile, { backgroundColor: c.bg }]}>
      <Icon size={20} color={c.fg} strokeWidth={2} />
    </View>
  );
}

const styles = StyleSheet.create({
  tile: { width: 40, height: 40, borderRadius: radius.sm, alignItems: 'center', justifyContent: 'center' },
});
