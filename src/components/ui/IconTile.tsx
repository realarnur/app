/** Small coloured square with an icon. The colour says what kind of item it is, the same on every page. */
import type { LucideIcon } from 'lucide-react-native';
import React from 'react';
import { StyleSheet, View } from 'react-native';
import { useTone } from '@/theme/tone';
import { colors, fade, radius } from '@/theme/tokens';

/** Fixed colours, the same in every section; translucent so they sit well on any card. */
const TONES = {
  sun: { bg: fade(colors.warning, 0.18), fg: colors.warning },
  coral: { bg: fade(colors.error, 0.18), fg: colors.error },
  success: { bg: fade(colors.success, 0.18), fg: colors.success },
} as const;

export type IconTileTone = 'accent' | keyof typeof TONES;

export function IconTile({ icon: Icon, tone = 'accent' }: { icon: LucideIcon; tone?: IconTileTone }) {
  const section = useTone();
  const c = tone === 'accent' ? { bg: section.soft, fg: section.accent } : TONES[tone];
  return (
    <View style={[styles.tile, { backgroundColor: c.bg }]}>
      <Icon size={20} color={c.fg} strokeWidth={2} />
    </View>
  );
}

const styles = StyleSheet.create({
  tile: { width: 40, height: 40, borderRadius: radius.sm, alignItems: 'center', justifyContent: 'center' },
});
