/** Small shared building blocks used across screens. */
import { ChevronRight, type LucideIcon } from 'lucide-react-native';
import React from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import { alpha, colors, radius, spacing } from '@/theme/tokens';
import { PressableScale } from './PressableScale';
import { Text } from './Text';

// ── Section header ─────────────────────────────────────────────
export function SectionHeader({ title, action, onAction, style }: { title: string; action?: string; onAction?: () => void; style?: StyleProp<ViewStyle> }) {
  return (
    <View style={[styles.sectionHeader, style]}>
      <Text variant="h3" accessibilityRole="header" style={{ flex: 1 }}>
        {title}
      </Text>
      {action && onAction ? (
        <PressableScale onPress={onAction} accessibilityRole="button" accessibilityLabel={action} hitSlop={8} style={styles.sectionAction}>
          <Text variant="caption" tone="accent" weight="600">
            {action}
          </Text>
          <ChevronRight size={14} color={colors.accentLight} />
        </PressableScale>
      ) : null}
    </View>
  );
}

// ── Chip / badge ───────────────────────────────────────────────
export type ChipTone = 'neutral' | 'accent' | 'success' | 'error' | 'warning' | 'muted';
const chipColors: Record<ChipTone, { bg: string; fg: string; border: string }> = {
  neutral: { bg: 'rgba(255,255,255,0.07)', fg: colors.text, border: 'rgba(255,255,255,0.12)' },
  accent: { bg: alpha('accent', 0.20), fg: colors.accentPale, border: alpha('accentLight', 0.35) },
  success: { bg: 'rgba(52,211,153,0.14)', fg: colors.success, border: 'rgba(52,211,153,0.30)' },
  error: { bg: 'rgba(248,113,113,0.14)', fg: colors.error, border: 'rgba(248,113,113,0.30)' },
  warning: { bg: 'rgba(251,191,36,0.14)', fg: colors.warning, border: 'rgba(251,191,36,0.30)' },
  muted: { bg: 'rgba(255,255,255,0.04)', fg: colors.textSecondary, border: 'rgba(255,255,255,0.08)' },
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
  const c = chipColors[selected ? 'accent' : tone];
  const body = (
    <View
      style={[
        styles.chip,
        { backgroundColor: selected ? alpha('accent', 0.38) : c.bg, borderColor: selected ? colors.accentLight : c.border },
        size === 'sm' && { paddingVertical: 3, paddingHorizontal: 8 },
        !onPress && style,
      ]}
    >
      {Icon ? <Icon size={size === 'sm' ? 12 : 14} color={selected ? '#fff' : c.fg} strokeWidth={2.2} /> : null}
      <Text variant={size === 'sm' ? 'micro' : 'caption'} weight="600" color={selected ? '#fff' : c.fg} numberOfLines={1}>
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

export function Avatar({ name, color = colors.accent, size = 40, ring }: { name: string; color?: string; size?: number; ring?: boolean }) {
  return (
    <View
      accessibilityLabel={name}
      style={{
        width: size,
        height: size,
        borderRadius: size / 2,
        backgroundColor: color + '33',
        borderWidth: ring ? 2 : 1,
        borderColor: ring ? colors.accentLight : color + '66',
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
  iconColor = colors.accentLight,
  left,
  right,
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
  right?: React.ReactNode;
  onPress?: () => void;
  chevron?: boolean;
  destructive?: boolean;
  style?: StyleProp<ViewStyle>;
  testID?: string;
}) {
  const lead =
    left ??
    (Icon ? (
      <View style={[styles.rowIcon, { backgroundColor: iconColor + '22' }]}>
        <Icon size={18} color={destructive ? colors.error : iconColor} strokeWidth={2.2} />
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
  const chevronIcon = chevron ? <ChevronRight size={18} color={colors.textMuted} /> : null;
  if (!onPress) {
    return (
      <View style={[styles.row, style]}>
        {lead}
        {label}
        {right}
        {chevronIcon}
      </View>
    );
  }
  const a11yLabel = subtitle ? `${title}. ${subtitle}` : title;
  if (right) {
    // `right` often holds its own button (delete, add…). A button inside a button is invalid on web
    // and confuses screen readers, so the row's press area and the trailing content are siblings.
    return (
      <View style={[styles.row, { paddingVertical: 0 }, style]}>
        <PressableScale testID={testID} onPress={onPress} accessibilityRole="button" accessibilityLabel={a11yLabel} pressedScale={0.985} style={[styles.row, { flex: 1, minWidth: 0 }]}>
          {lead}
          {label}
        </PressableScale>
        {right}
        {chevronIcon}
      </View>
    );
  }
  return (
    <PressableScale testID={testID} onPress={onPress} accessibilityRole="button" accessibilityLabel={a11yLabel} style={style} pressedScale={0.985}>
      <View style={styles.row}>
        {lead}
        {label}
        {chevronIcon}
      </View>
    </PressableScale>
  );
}

export function Divider({ inset = 0 }: { inset?: number }) {
  return <View style={{ height: StyleSheet.hairlineWidth, backgroundColor: 'rgba(255,255,255,0.10)', marginLeft: inset }} />;
}

// ── Stat tile ──────────────────────────────────────────────────
export function StatTile({
  label,
  value,
  hint,
  icon: Icon,
  color = colors.accentLight,
  style,
}: {
  label: string;
  value: string;
  hint?: string;
  icon?: LucideIcon;
  color?: string;
  style?: StyleProp<ViewStyle>;
}) {
  return (
    <View style={[styles.stat, style]} accessible accessibilityLabel={`${label}: ${value}${hint ? `, ${hint}` : ''}`}>
      {Icon ? (
        <View style={[styles.statIcon, { backgroundColor: color + '22' }]}>
          <Icon size={16} color={color} strokeWidth={2.3} />
        </View>
      ) : null}
      <Text variant="h2" style={{ marginTop: Icon ? spacing.sm : 0 }} numberOfLines={1} adjustsFontSizeToFit>
        {value}
      </Text>
      <Text variant="caption" tone="secondary" numberOfLines={2}>
        {label}
      </Text>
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
      <View style={styles.emptyIcon}>
        <Icon size={28} color={colors.accentPale} />
      </View>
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
  const c = chipColors[tone];
  return (
    <View style={[styles.notice, { backgroundColor: c.bg, borderColor: c.border }, style]} accessibilityRole="text">
      {Icon ? <Icon size={16} color={c.fg} style={{ marginTop: 2 }} /> : null}
      <Text variant="caption" color={tone === 'neutral' ? colors.textSecondary : c.fg} style={{ flex: 1 }}>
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
  sectionHeader: { flexDirection: 'row', alignItems: 'center', marginBottom: spacing.md, marginTop: spacing.xxl },
  sectionAction: { flexDirection: 'row', alignItems: 'center', gap: 2, minHeight: 32 },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderRadius: radius.pill,
    borderWidth: 1,
    alignSelf: 'flex-start',
  },
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, paddingVertical: spacing.md, minHeight: 52 },
  rowIcon: { width: 36, height: 36, borderRadius: 11, alignItems: 'center', justifyContent: 'center' },
  stat: {
    flex: 1,
    minWidth: 140,
    padding: spacing.lg,
    borderRadius: radius.lg,
    backgroundColor: 'rgba(255,255,255,0.045)',
    borderWidth: StyleSheet.hairlineWidth * 2,
    borderColor: colors.glassBorder,
  },
  statIcon: { width: 30, height: 30, borderRadius: 9, alignItems: 'center', justifyContent: 'center' },
  empty: { alignItems: 'center', paddingVertical: spacing.huge, paddingHorizontal: spacing.xl },
  emptyIcon: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: alpha('accent', 0.18),
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.lg,
    borderWidth: 1,
    borderColor: alpha('accentLight', 0.3),
  },
  notice: { flexDirection: 'row', gap: spacing.sm, padding: spacing.md, borderRadius: radius.md, borderWidth: 1 },
});
