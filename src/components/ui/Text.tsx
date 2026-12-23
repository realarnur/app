import React from 'react';
import { Text as RNText, type TextProps, type TextStyle } from 'react-native';
import { useTone } from '@/theme/tone';
import { colors, fonts, type as typeScale } from '@/theme/tokens';

export type TextVariant = keyof typeof typeScale;
export type TextTone = 'primary' | 'secondary' | 'muted' | 'accent' | 'accentStrong' | 'success' | 'error' | 'warning' | 'inverse';

const toneColor: Record<Exclude<TextTone, 'accent' | 'accentStrong'>, string> = {
  primary: colors.text,
  secondary: colors.textSecondary,
  muted: colors.textMuted,
  success: colors.success,
  error: colors.error,
  warning: colors.warning,
  inverse: colors.bg,
};

export interface AppTextProps extends TextProps {
  variant?: TextVariant;
  tone?: TextTone;
  weight?: TextStyle['fontWeight'];
  align?: TextStyle['textAlign'];
  color?: string;
}

/** Typography primitive — every text in the app goes through the type scale. */
export function Text({ variant = 'body', tone = 'primary', weight, align, color, style, ...rest }: AppTextProps) {
  const section = useTone();
  const toned = tone === 'accent' || tone === 'accentStrong' ? section[tone] : toneColor[tone];
  return (
    <RNText
      {...rest}
      maxFontSizeMultiplier={1.6}
      style={[
        { fontFamily: fonts.family, color: color ?? toned },
        typeScale[variant],
        weight ? { fontWeight: weight } : null,
        align ? { textAlign: align } : null,
        style,
      ]}
    />
  );
}
