/**
 * The one dark panel of a page: it names the next step and carries its single gold button.
 * Use at most one per screen.
 */
import type { LucideIcon } from 'lucide-react-native';
import React from 'react';
import { StyleSheet, View } from 'react-native';
import { colors, radius, spacing } from '@/theme/tokens';
import { GlassButton } from '../glass/GlassButton';
import { ProgressBar } from '../glass/GlassProgressIndicator';
import { Text } from './Text';

export interface HeroCardProps {
  eyebrow: string;
  title: string;
  meta?: string;
  /** 0..1 */
  progress?: number;
  action?: { label: string; icon?: LucideIcon; onPress: () => void; testID?: string };
  /** Drawn to the right of the text, e.g. a score. */
  aside?: React.ReactNode;
}

export function HeroCard({ eyebrow, title, meta, progress, action, aside }: HeroCardProps) {
  return (
    <View style={styles.card}>
      <View style={styles.row}>
        <View style={{ flex: 1, minWidth: 0 }}>
          <Text variant="caption" color={colors.onHeroMuted}>
            {eyebrow}
          </Text>
          <Text variant="h2" color={colors.onHero} style={{ marginTop: spacing.xs }} numberOfLines={3} accessibilityRole="header">
            {title}
          </Text>
          {meta ? (
            <Text variant="caption" color={colors.onHeroMuted} style={{ marginTop: spacing.xs }}>
              {meta}
            </Text>
          ) : null}
        </View>
        {aside}
      </View>
      {progress != null ? <ProgressBar value={progress} height={6} color={colors.sun} trackColor={colors.heroTrack} style={{ marginTop: spacing.lg }} accessibilityLabel={meta} /> : null}
      {action ? <GlassButton title={action.label} icon={action.icon} variant="sun" full onPress={action.onPress} testID={action.testID} style={{ marginTop: spacing.xl }} /> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  card: { backgroundColor: colors.hero, borderRadius: radius.xl, padding: spacing.xl },
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.lg },
});
