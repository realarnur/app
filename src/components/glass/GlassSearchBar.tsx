import { Search, X } from 'lucide-react-native';
import React, { forwardRef } from 'react';
import { Pressable, StyleSheet, TextInput, type StyleProp, type TextInputInstance, type TextInputProps, type ViewStyle } from 'react-native';
import { useTone } from '@/theme/tone';
import { colors, fonts, radius, spacing } from '@/theme/tokens';
import { GlassView } from './GlassView';

export interface GlassSearchBarProps extends Omit<TextInputProps, 'style'> {
  value: string;
  onChangeText: (v: string) => void;
  style?: StyleProp<ViewStyle>;
  /** Render as a tappable fake field (opens the search screen). */
  onPressFake?: () => void;
}

export const GlassSearchBar = forwardRef<TextInputInstance, GlassSearchBarProps>(function GlassSearchBar(
  { value, onChangeText, style, placeholder = 'Сабақ, тұлға, оқиға, термин…', onPressFake, ...rest },
  ref,
) {
  const tone = useTone();
  const content = (
    <GlassView material="control" radius={radius.pill} style={[styles.bar, style]}>
      <Search size={18} color={colors.textSecondary} />
      <TextInput
        ref={ref}
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor={colors.textMuted}
        style={[styles.input, { fontFamily: fonts.family }]}
        returnKeyType="search"
        autoCorrect={false}
        autoCapitalize="none"
        editable={!onPressFake}
        pointerEvents={onPressFake ? 'none' : 'auto'}
        accessibilityLabel="Іздеу"
        selectionColor={tone.accent}
        {...rest}
      />
      {value && !onPressFake ? (
        <Pressable onPress={() => onChangeText('')} hitSlop={10} accessibilityLabel="Тазалау" accessibilityRole="button" style={styles.clear}>
          <X size={14} color={colors.bg} strokeWidth={3} />
        </Pressable>
      ) : null}
    </GlassView>
  );
  if (!onPressFake) return content;
  return (
    <Pressable onPress={onPressFake} accessibilityRole="search" accessibilityLabel="Іздеу">
      {content}
    </Pressable>
  );
});

const styles = StyleSheet.create({
  bar: { height: 46, flexDirection: 'row', alignItems: 'center', paddingHorizontal: spacing.lg, gap: spacing.sm },
  input: { flex: 1, color: colors.text, fontSize: 16, height: '100%', outlineStyle: 'none' } as never,
  clear: { width: 20, height: 20, borderRadius: 10, backgroundColor: colors.textSecondary, alignItems: 'center', justifyContent: 'center' },
});
