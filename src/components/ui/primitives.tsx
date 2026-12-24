/** Small shared building blocks used across screens. */
import { ChevronRight, type LucideIcon } from 'lucide-react-native';
import React from 'react';
import { Pressable, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import { useTone } from '@/theme/tone';
import { avatarTint, colors, ink, radius, soft, spacing } from '@/theme/tokens';
import { CountUp } from './CountUp';
import { PressableScale } from './PressableScale';
import { Text } from './Text';

// ── Section header ─────────────────────────────────────────────
export function SectionHeader({ title, action, onAction, style }: { title: string; action?: string; onAction?: () => void; style?: StyleProp<ViewStyle> }) {
  const section = useTone();
  return (
    <View style={[styles.sectionHeader, style]}>
      <Text variant="callout" weight="600" tone="secondary" accessibilityRole="header" style={{ flex: 1 }}>
        {title}
      </Text>
      {action && onAction ? (
        <PressableScale onPress={onAction} accessibilityRole="button" accessibilityLabel={action} hitSlop={8} style={styles.sectionAction}>
          <Text variant="caption" tone="accent" weight="600">
            {action}
          </Text>
          <ChevronRight size={14} color={section.accent} />
        </PressableScale>
      ) : null}
    </View>
  );
}

// ── Chip / badge ───────────────────────────────────────────────
export type ChipTone = 'neutral' | 'accent' | 'success' | 'error' | 'warning' | 'muted';
const chipColors: Record<Exclude<ChipTone, 'accent'>, { bg: string; fg: string }> = {
  neutral: { bg: ink(0.07), fg: colors.text },
  success: { bg: soft.success, fg: colors.success },
  error: { bg: soft.error, fg: colors.error },
  warning: { bg: soft.warning, fg: colors.warning },
  muted: { bg: ink(0.04), fg: colors.textSecondary },
};

export function Chip({
  label,
  tone = 'neutral',
  icon: Icon,
  onPress,
  selected,
  style,
  size = 'md',
}: {
  label: string;
  tone?: ChipTone;
  icon?: LucideIcon;
  onPress?: () => void;
  selected?: boolean;
  style?: StyleProp<ViewStyle>;
  size?: 'sm' | 'md';
}) {
  const section = useTone();
  const c = selected || tone === 'accent' ? { bg: section.soft, fg: section.accentStrong } : chipColors[tone];
  const body = (
    <View
      style={[
        styles.chip,
        { backgroundColor: selected ? section.accent : c.bg },
        size === 'sm' && { paddingVertical: 4, paddingHorizontal: 8 },
        !onPress && style,
      ]}
    >
      {Icon ? <Icon size={size === 'sm' ? 12 : 14} color={selected ? section.onAccent : c.fg} strokeWidth={2.2} /> : null}
      <Text variant={size === 'sm' ? 'micro' : 'caption'} weight="600" color={selected ? section.onAccent : c.fg} numberOfLines={1}>
        {label}
      </Text>
    </View>
  );
  if (!onPress) return body;
  return (
    <PressableScale onPress={onPress} accessibilityRole="button" accessibilityState={{ selected: !!selected }} accessibilityLabel={label} style={style}>
      {body}
    </PressableScale>
  );
}

/** Marks simulated / demonstration functionality clearly. */
export function DemoBadge({ label = 'Демо', style }: { label?: string; style?: StyleProp<ViewStyle> }) {
  return <Chip label={label} tone="warning" size="sm" style={style} />;
}

// ── Avatar (monogram) ──────────────────────────────────────────
export function initials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  return ((parts[0]?.[0] ?? '') + (parts[1]?.[0] ?? '')).toUpperCase() || '•';
}

export function Avatar({ name, color: savedColor = colors.accent, size = 40, ring }: { name: string; color?: string; size?: number; ring?: boolean }) {
  const color = avatarTint(savedColor);
  return (
    <View
      accessibilityLabel={name}
      style={{
        width: size,
        height: size,
        borderRadius: size / 2,
        backgroundColor: color + '33',
        borderWidth: ring ? 2 : 1,
        borderColor: ring ? colors.accent : color + '66',
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      <Text variant={size >= 56 ? 'h3' : 'caption'} weight="700" color={colors.text} style={size >= 72 ? { fontSize: size * 0.34, lineHeight: size * 0.42 } : undefined}>
        {initials(name)}
      </Text>
    </View>
  );
}

// ── List row ───────────────────────────────────────────────────
export function ListRow({
  title,
  subtitle,
  icon: Icon,
  iconColor = colors.textSecondary,
  left,
  right,
  badge,
  onPress,
  chevron = !!onPress,
  destructive,
  style,
  testID,
}: {
  title: string;
  subtitle?: string;
  icon?: LucideIcon;
  iconColor?: string;
  left?: React.ReactNode;
  /** Trailing controls of their own (delete, add…). For a plain label use `badge`. */
  right?: React.ReactNode;
  /** Trailing label. It belongs to the row, so pressing it opens the row. */
  badge?: { label: string; tone?: ChipTone };
  onPress?: () => void;
  chevron?: boolean;
  destructive?: boolean;
  style?: StyleProp<ViewStyle>;
  testID?: string;
}) {
  const lead =
    left ??
    (Icon ? (
      <View style={styles.rowIcon}>
        <Icon size={20} color={destructive ? colors.error : iconColor} strokeWidth={1.9} />
      </View>
    ) : null);
  const label = (
    <View style={{ flex: 1, minWidth: 0 }}>
      <Text variant="callout" weight="600" color={destructive ? colors.error : colors.text} numberOfLines={2}>
        {title}
      </Text>
      {subtitle ? (
        <Text variant="caption" tone="secondary" numberOfLines={2} style={{ marginTop: 2 }}>
          {subtitle}
        </Text>
      ) : null}
    </View>
  );
  const badgeChip = badge ? (
    <View>
      <Chip label={badge.label} tone={badge.tone} size="sm" />
    </View>
  ) : null;
  const trailing = right ? <View>{right}</View> : null;
  const chevronIcon = chevron ? <ChevronRight size={18} color={colors.textMuted} /> : null;
  if (!onPress) {
    return (
      <View style={[styles.row, style]}>
        {lead}
        {label}
        {badgeChip}
        {trailing}
        {chevronIcon}
      </View>
    );
  }
  const a11yLabel = [title, subtitle, badge?.label].filter(Boolean).join('. ');
  if (right) {
    // `right` often holds its own button (delete, add…). A button inside a button is invalid on web
    // and confuses screen readers, so the row's press area and the trailing content are siblings.
    return (
      <View style={[styles.row, { paddingVertical: 0 }, style]}>
        <PressableScale testID={testID} onPress={onPress} accessibilityRole="button" accessibilityLabel={a11yLabel} pressedScale={0.985} style={[styles.row, { flex: 1, minWidth: 0 }]}>
          {lead}
          {label}
          {badgeChip}
        </PressableScale>
        {trailing}
        {chevronIcon ? (
          <Pressable onPress={onPress} accessible={false} tabIndex={-1} aria-hidden hitSlop={12}>
            {chevronIcon}
          </Pressable>
        ) : null}
      </View>
    );
  }
  return (
    <PressableScale testID={testID} onPress={onPress} accessibilityRole="button" accessibilityLabel={a11yLabel} style={style} pressedScale={0.985}>
      <View style={styles.row}>
        {lead}
        {label}
        {badgeChip}
        {chevronIcon}
      </View>
    </PressableScale>
  );
}

export function Divider({ inset = 0 }: { inset?: number }) {
  return <View style={{ height: StyleSheet.hairlineWidth, backgroundColor: ink(0.10), marginLeft: inset }} />;
}

// ── Stat tile ──────────────────────────────────────────────────
export function StatTile({
  label,
  value,
  hint,
  icon: Icon,
  color = colors.textMuted,
  style,
}: {
  label: string;
  value: string;
  hint?: string;
  icon?: LucideIcon;
  color?: string;
  style?: StyleProp<ViewStyle>;
}) {
  const section = useTone();
  return (
    <View style={[styles.stat, { backgroundColor: section.card }, style]} accessible accessibilityLabel={`${label}: ${value}${hint ? `, ${hint}` : ''}`}>
      <CountUp value={value} variant="h2" numberOfLines={1} adjustsFontSizeToFit />
      <View style={styles.statLabel}>
        {Icon ? <Icon size={13} color={color} strokeWidth={2} /> : null}
        <Text variant="caption" tone="secondary" numberOfLines={2} style={{ flexShrink: 1 }}>
          {label}
        </Text>
      </View>
      {hint ? (
        <Text variant="micro" tone="muted" style={{ marginTop: 2 }} numberOfLines={1}>
          {hint}
        </Text>
      ) : null}
    </View>
  );
}

// ── Empty state ────────────────────────────────────────────────
export function EmptyState({ icon: Icon, title, message, action }: { icon: LucideIcon; title: string; message?: string; action?: React.ReactNode }) {
  return (
    <View style={styles.empty}>
      <Icon size={28} color={colors.textMuted} strokeWidth={1.7} style={{ marginBottom: spacing.md }} />
      <Text variant="h3" align="center">
        {title}
      </Text>
      {message ? (
        <Text variant="callout" tone="secondary" align="center" style={{ marginTop: spacing.xs, maxWidth: 360 }}>
          {message}
        </Text>
      ) : null}
      {action ? <View style={{ marginTop: spacing.lg }}>{action}</View> : null}
    </View>
  );
}

// ── Notice (inline info / warning panel) ───────────────────────
export function Notice({ icon: Icon, text, tone = 'accent', style }: { icon?: LucideIcon; text: string; tone?: ChipTone; style?: StyleProp<ViewStyle> }) {
  const loud = tone === 'warning' || tone === 'error' || tone === 'success' ? chipColors[tone].fg : null;
  return (
    <View style={[styles.notice, style]} accessibilityRole="text">
      {Icon ? <Icon size={16} color={loud ?? colors.textMuted} style={{ marginTop: 1 }} /> : null}
      <Text variant="caption" color={loud ?? colors.textSecondary} style={{ flex: 1 }}>
        {text}
      </Text>
    </View>
  );
}

export function Row({ children, gap = spacing.sm, style, wrap }: { children?: React.ReactNode; gap?: number; style?: StyleProp<ViewStyle>; wrap?: boolean }) {
  return <View style={[{ flexDirection: 'row', alignItems: 'center', gap }, wrap && { flexWrap: 'wrap' }, style]}>{children}</View>;
}

export function Gap({ size = spacing.lg }: { size?: number }) {
  return <View style={{ height: size }} />;
}

const styles = StyleSheet.create({
  sectionHeader: { flexDirection: 'row', alignItems: 'center', marginBottom: spacing.sm, marginTop: spacing.xxl },
  sectionAction: { flexDirection: 'row', alignItems: 'center', gap: 2, minHeight: 32 },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingVertical: 7,
    paddingHorizontal: 12,
    borderRadius: radius.pill,
    alignSelf: 'flex-start',
  },
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, paddingVertical: spacing.md, minHeight: 52 },
  rowIcon: { width: 24, alignItems: 'center', justifyContent: 'center' },
  stat: {
    flex: 1,
    minWidth: 140,
    padding: spacing.lg,
    borderRadius: radius.lg,
    borderWidth: StyleSheet.hairlineWidth * 2,
    borderColor: colors.glassBorder,
  },
  statLabel: { flexDirection: 'row', alignItems: 'center', gap: 5, marginTop: 2 },
  empty: { alignItems: 'center', paddingVertical: spacing.huge, paddingHorizontal: spacing.xl },
  notice: { flexDirection: 'row', gap: spacing.sm, padding: spacing.md, borderRadius: radius.md, backgroundColor: ink(0.035) },
});
