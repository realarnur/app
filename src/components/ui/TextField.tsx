import React, { forwardRef, useState } from 'react';
import { StyleSheet, TextInput, View, type StyleProp, type TextInputInstance, type TextInputProps, type ViewStyle } from 'react-native';
import { useTone } from '@/theme/tone';
import { colors, fonts, ink, radius, spacing } from '@/theme/tokens';
import { Text } from './Text';

export interface TextFieldProps extends Omit<TextInputProps, 'style'> {
  label?: string;
  error?: string;
  helper?: string;
  left?: React.ReactNode;
  right?: React.ReactNode;
  style?: StyleProp<ViewStyle>;
  inputStyle?: TextInputProps['style'];
}

export const TextField = forwardRef<TextInputInstance, TextFieldProps>(function TextField(
  { label, error, helper, left, right, style, inputStyle, multiline, onFocus, onBlur, ...rest },
  ref,
) {
  const tone = useTone();
  const [focused, setFocused] = useState(false);
  return (
    <View style={style}>
      {label ? (
        <Text variant="caption" tone="secondary" weight="600" style={{ marginBottom: 6 }}>
          {label}
        </Text>
      ) : null}
      <View
        style={[
          styles.box,
          { backgroundColor: tone.card },
          multiline && { alignItems: 'flex-start', minHeight: 110, paddingVertical: spacing.md },
          { borderColor: error ? colors.error : focused ? tone.accent : ink(0.12) },
        ]}
      >
        {left}
        <TextInput
          ref={ref}
          placeholderTextColor={colors.textMuted}
          selectionColor={tone.accent}
          multiline={multiline}
          accessibilityLabel={label ?? rest.placeholder}
          {...rest}
          onFocus={(e) => {
            setFocused(true);
            onFocus?.(e);
          }}
          onBlur={(e) => {
            setFocused(false);
            onBlur?.(e);
          }}
          style={[styles.input, { fontFamily: fonts.family }, multiline && { textAlignVertical: 'top', minHeight: 86 }, inputStyle]}
        />
        {right}
      </View>
      {error ? (
        <Text variant="caption" tone="error" style={{ marginTop: 6 }} accessibilityLiveRegion="polite">
          {error}
        </Text>
      ) : helper ? (
        <Text variant="caption" tone="muted" style={{ marginTop: 6 }}>
          {helper}
        </Text>
      ) : null}
    </View>
  );
});

const styles = StyleSheet.create({
  box: {
    minHeight: 50,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingHorizontal: spacing.lg,
    borderRadius: radius.md,
    borderWidth: 1,
  },
  input: { flex: 1, color: colors.text, fontSize: 16, paddingVertical: 12, outlineStyle: 'none' } as never,
});
