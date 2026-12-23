import type { LucideIcon } from 'lucide-react-native';
import React from 'react';
import { Platform, Switch, View } from 'react-native';
import { haptic } from '@/services/haptics';
import { useTone } from '@/theme/tone';
import { colors, fade, ink, spacing } from '@/theme/tokens';
import { Text } from './Text';

/** react-native-web paints the thumb of a switched-on toggle teal unless `activeThumbColor` is given. */
const WEB_THUMB: object = Platform.OS === 'web' ? { activeThumbColor: colors.onSolid } : {};

export function ToggleRow({ title, subtitle, icon: Icon, value, onChange, disabled, testID }: { title: string; subtitle?: string; icon?: LucideIcon; value: boolean; onChange: (v: boolean) => void; disabled?: boolean; testID?: string }) {
  const tone = useTone();
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.md, paddingVertical: spacing.sm, minHeight: 52, opacity: disabled ? 0.5 : 1 }}>
      {Icon ? (
        <View style={{ width: 36, height: 36, borderRadius: 11, alignItems: 'center', justifyContent: 'center', backgroundColor: fade(tone.accent, 0.16) }}>
          <Icon size={18} color={tone.accentStrong} />
        </View>
      ) : null}
      <View style={{ flex: 1 }}>
        <Text variant="callout" weight="600">
          {title}
        </Text>
        {subtitle ? (
          <Text variant="caption" tone="secondary">
            {subtitle}
          </Text>
        ) : null}
      </View>
      <Switch
        value={value}
        disabled={disabled}
        onValueChange={(v) => {
          haptic.selection();
          onChange(v);
        }}
        trackColor={{ false: ink(0.18), true: tone.accent }}
        thumbColor={colors.onSolid}
        {...WEB_THUMB}
        ios_backgroundColor={ink(0.18)}
        accessibilityLabel={title}
        testID={testID}
      />
    </View>
  );
}
