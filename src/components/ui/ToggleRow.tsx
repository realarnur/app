import type { LucideIcon } from 'lucide-react-native';
import React from 'react';
import { Platform, Switch, View } from 'react-native';
import { haptic } from '@/services/haptics';
import { alpha, colors, spacing } from '@/theme/tokens';
import { Text } from './Text';

/** react-native-web paints the thumb of a switched-on toggle teal unless `activeThumbColor` is given. */
const WEB_THUMB: object = Platform.OS === 'web' ? { activeThumbColor: '#FFFFFF' } : {};

export function ToggleRow({ title, subtitle, icon: Icon, value, onChange, disabled, testID }: { title: string; subtitle?: string; icon?: LucideIcon; value: boolean; onChange: (v: boolean) => void; disabled?: boolean; testID?: string }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.md, paddingVertical: spacing.sm, minHeight: 52, opacity: disabled ? 0.5 : 1 }}>
      {Icon ? (
        <View style={{ width: 36, height: 36, borderRadius: 11, alignItems: 'center', justifyContent: 'center', backgroundColor: alpha('accent', 0.16) }}>
          <Icon size={18} color={colors.accentPale} />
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
        trackColor={{ false: 'rgba(255,255,255,0.14)', true: colors.accent }}
        thumbColor="#FFFFFF"
        {...WEB_THUMB}
        ios_backgroundColor="rgba(255,255,255,0.14)"
        accessibilityLabel={title}
        testID={testID}
      />
    </View>
  );
}
