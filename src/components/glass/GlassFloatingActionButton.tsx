import type { LucideIcon } from 'lucide-react-native';
import React from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import Animated from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { haptic } from '@/services/haptics';
import { useReduceMotion } from '@/theme/a11y';
import { colors, radius, spacing, tabBar } from '@/theme/tokens';
import { pop } from '../ui/enter';
import { PressableScale } from '../ui/PressableScale';
import { Text } from '../ui/Text';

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
  const reduceMotion = useReduceMotion();
  const bottom = insets.bottom + spacing.lg + (aboveTabBar ? tabBar.height + tabBar.bottomGap : 0);
  return (
    <Animated.View pointerEvents="box-none" entering={reduceMotion ? undefined : pop.delay(220)} style={[styles.host, { bottom }, style]}>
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
          <View style={[styles.fab, extended && styles.extended]}>
            <Icon size={24} color={colors.onAccent} strokeWidth={2.4} />
            {extended ? (
              <Text variant="callout" weight="700" color={colors.onAccent} numberOfLines={1}>
                {label}
              </Text>
            ) : null}
          </View>
        </View>
      </PressableScale>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  host: { position: 'absolute', right: spacing.xl },
  shadow: { borderRadius: radius.pill, boxShadow: '0px 8px 24px rgba(0,0,0,0.5)' },
  fab: { width: 58, height: 58, borderRadius: radius.pill, backgroundColor: colors.accentFill, alignItems: 'center', justifyContent: 'center', flexDirection: 'row', gap: spacing.sm },
  extended: { width: 'auto', minWidth: 58, paddingHorizontal: spacing.xl },
});
