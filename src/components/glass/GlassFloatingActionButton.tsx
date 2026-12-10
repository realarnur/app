import type { LucideIcon } from 'lucide-react-native';
import React from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { haptic } from '@/services/haptics';
import { alpha, radius, spacing, tabBar } from '@/theme/tokens';
import { PressableScale } from '../ui/PressableScale';
import { Text } from '../ui/Text';
import { GlassView } from './GlassView';

export interface GlassFABProps {
  icon: LucideIcon;
  label: string;
  /** Show the label next to the icon (extended FAB). */
  extended?: boolean;
  onPress: () => void;
  /** Lift above the floating tab bar. */
  aboveTabBar?: boolean;
  style?: StyleProp<ViewStyle>;
}

export function GlassFloatingActionButton({ icon: Icon, label, extended, onPress, aboveTabBar, style }: GlassFABProps) {
  const insets = useSafeAreaInsets();
  const bottom = insets.bottom + spacing.lg + (aboveTabBar ? tabBar.height + tabBar.bottomGap : 0);
  return (
    <View pointerEvents="box-none" style={[styles.host, { bottom }, style]}>
      <PressableScale
        onPress={() => {
          haptic.medium();
          onPress();
        }}
        accessibilityRole="button"
        accessibilityLabel={label}
        pressedScale={0.92}
      >
        <View style={styles.shadow}>
          <GlassView material="accent" radius={radius.pill} interactive style={[styles.fab, extended && styles.extended]}>
            <Icon size={24} color="#fff" strokeWidth={2.4} />
            {extended ? (
              <Text variant="callout" weight="700" color="#fff" numberOfLines={1}>
                {label}
              </Text>
            ) : null}
          </GlassView>
        </View>
      </PressableScale>
    </View>
  );
}

const styles = StyleSheet.create({
  host: { position: 'absolute', right: spacing.xl },
  shadow: { borderRadius: radius.pill, boxShadow: `0px 10px 28px ${alpha('accent', 0.45)}` },
  fab: { width: 58, height: 58, alignItems: 'center', justifyContent: 'center', flexDirection: 'row', gap: spacing.sm },
  extended: { width: 'auto', minWidth: 58, paddingHorizontal: spacing.xl },
});
