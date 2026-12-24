/**
 * Lightweight SVG charts (react-native-svg) — no Skia needed for these simple forms.
 * Mark specs: columns ≤24px with 4px rounded data-end and square baseline, 2px lines,
 * ≥8px end-dots with a 2px surface ring, ~10% area wash, hairline solid grid.
 * Every chart has a tap tooltip and a table view (ChartCard) so values never rely on colour.
 */
import { Table2, ChartColumn } from 'lucide-react-native';
import React, { useMemo, useState } from 'react';
import { Pressable, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import Svg, { Circle, Defs, Line, LinearGradient, Path, Stop, Text as SvgText } from 'react-native-svg';
import { useTone } from '@/theme/tone';
import { colors, fade, fonts, ink, radius, spacing } from '@/theme/tokens';
import { Text } from '../ui/Text';

const GRID = ink(0.08);
const AXIS_TEXT = colors.textMuted;

export interface Datum {
  key: string;
  label: string;
  value: number;
  /** Optional longer label used in tooltip / table. */
  detail?: string;
}

function niceMax(v: number): number {
  if (v <= 0) return 1;
  const pow = Math.pow(10, Math.floor(Math.log10(v)));
  const n = v / pow;
  const step = n <= 1 ? 1 : n <= 2 ? 2 : n <= 5 ? 5 : 10;
  return step * pow;
}

/** Column path: rounded top corners (r), square at the baseline. */
function columnPath(x: number, y: number, w: number, h: number, r: number): string {
  if (h <= 0) return '';
  const rr = Math.min(r, w / 2, h);
  return `M${x},${y + h} L${x},${y + rr} Q${x},${y} ${x + rr},${y} L${x + w - rr},${y} Q${x + w},${y} ${x + w},${y + rr} L${x + w},${y + h} Z`;
}

function useWidth(initial = 320) {
  const [w, setW] = useState(initial);
  return { w, onLayout: (e: { nativeEvent: { layout: { width: number } } }) => setW(Math.max(120, e.nativeEvent.layout.width)) };
}

// ───────────────────────────── Column chart ─────────────────────────────

export interface ColumnChartProps {
  data: Datum[];
  height?: number;
  format?: (v: number) => string;
  /** Index of the bar to emphasise (e.g. today). Others render dimmer. */
  emphasis?: number;
  /** Fixed max for the y-axis (e.g. 100 for percentages). */
  max?: number;
  accessibilityLabel: string;
}

export function ColumnChart({ data, height = 160, format = (v) => String(Math.round(v)), emphasis, max, accessibilityLabel }: ColumnChartProps) {
  const tone = useTone();
  const { w, onLayout } = useWidth();
  const [sel, setSel] = useState<number | null>(null);
  const left = 30;
  const bottom = 20;
  const top = 26;
  const plotW = w - left;
  const plotH = height - bottom - top;
  const yMax = max ?? niceMax(Math.max(...data.map((d) => d.value), 1));
  const slot = plotW / Math.max(1, data.length);
  const barW = Math.min(24, Math.max(4, slot * 0.58));
  const labelEvery = Math.ceil(data.length / Math.max(1, Math.floor(plotW / 34)));
  // Columns show counts, so a half (0,5 of a test) is not a mark.
  const ticks = yMax % 2 ? [0, yMax] : [0, yMax / 2, yMax];

  return (
    <View onLayout={onLayout} accessible accessibilityLabel={accessibilityLabel} accessibilityRole="image">
      <Svg width={w} height={height}>
        {ticks.map((t) => {
          const y = top + plotH - (t / yMax) * plotH;
          return (
            <React.Fragment key={t}>
              <Line x1={left} x2={w} y1={y} y2={y} stroke={GRID} strokeWidth={1} />
              <SvgText x={left - 6} y={y + 3.5} fontSize={10} fill={AXIS_TEXT} textAnchor="end" fontFamily={fonts.family}>
                {format(t)}
              </SvgText>
            </React.Fragment>
          );
        })}
        {data.map((d, i) => {
          const h = (Math.min(d.value, yMax) / yMax) * plotH;
          const x = left + i * slot + (slot - barW) / 2;
          const y = top + plotH - h;
          const strong = sel === i || (sel === null && (emphasis === undefined || emphasis === i));
          return (
            <React.Fragment key={d.key}>
              <Path d={columnPath(x, y, barW, h, 4)} fill={strong ? tone.accent : fade(tone.accent, 0.38)} />
              {i % labelEvery === 0 || i === data.length - 1 ? (
                <SvgText x={x + barW / 2} y={height - 5} fontSize={10} fill={AXIS_TEXT} textAnchor="middle" fontFamily={fonts.family}>
                  {d.label}
                </SvgText>
              ) : null}
            </React.Fragment>
          );
        })}
        {sel !== null && data[sel] ? (
          (() => {
            const d = data[sel];
            const h = (Math.min(d.value, yMax) / yMax) * plotH;
            const cx = left + sel * slot + slot / 2;
            return (
              <SvgText x={Math.min(w - 20, Math.max(left + 16, cx))} y={top + plotH - h - 7} fontSize={11} fontWeight="700" fill={colors.text} textAnchor="middle" fontFamily={fonts.family}>
                {format(d.value)}
              </SvgText>
            );
          })()
        ) : null}
      </Svg>
      {/* Hit targets: the whole slot, wider than the mark. */}
      <View style={[StyleSheet.absoluteFill, { left, flexDirection: 'row' }]}>
        {data.map((d, i) => (
          <Pressable
            key={d.key}
            style={{ flex: 1 }}
            onPress={() => setSel(sel === i ? null : i)}
            accessibilityRole="button"
            accessibilityLabel={`${d.detail ?? d.label}: ${format(d.value)}`}
          />
        ))}
      </View>
      {sel !== null && data[sel] ? (
        <Text variant="caption" tone="secondary" align="center" style={{ marginTop: 4 }}>
          {data[sel].detail ?? data[sel].label}: <Text variant="caption" weight="700">{format(data[sel].value)}</Text>
        </Text>
      ) : null}
    </View>
  );
}

// ───────────────────────────── Line chart ─────────────────────────────

export interface LineChartProps {
  data: Datum[];
  height?: number;
  max?: number;
  format?: (v: number) => string;
  /** Horizontal reference line (e.g. passing score). */
  reference?: { value: number; label: string };
  accessibilityLabel: string;
}

export function LineChart({ data, height = 170, max = 100, format = (v) => `${Math.round(v)}%`, reference, accessibilityLabel }: LineChartProps) {
  const tone = useTone();
  const { w, onLayout } = useWidth();
  const [sel, setSel] = useState<number | null>(null);
  const left = 34;
  const right = 40;
  const top = 14;
  const bottom = 20;
  const plotW = w - left - right;
  const plotH = height - top - bottom;
  const n = data.length;
  const xAt = (i: number) => left + (n <= 1 ? plotW / 2 : (i / (n - 1)) * plotW);
  const yAt = (v: number) => top + plotH - (Math.max(0, Math.min(max, v)) / max) * plotH;
  const pts = data.map((d, i) => [xAt(i), yAt(d.value)] as const);
  const line = pts.map(([x, y], i) => `${i ? 'L' : 'M'}${x.toFixed(1)},${y.toFixed(1)}`).join(' ');
  const area = n ? `${line} L${pts[n - 1][0]},${top + plotH} L${pts[0][0]},${top + plotH} Z` : '';
  const last = pts[n - 1];
  const labelEvery = Math.ceil(n / Math.max(1, Math.floor(plotW / 44)));

  if (!n) return null;
  return (
    <View onLayout={onLayout} accessible accessibilityLabel={accessibilityLabel} accessibilityRole="image">
      <Svg width={w} height={height}>
        <Defs>
          <LinearGradient id="lc-area" x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor={tone.accent} stopOpacity={0.16} />
            <Stop offset="1" stopColor={tone.accent} stopOpacity={0.02} />
          </LinearGradient>
        </Defs>
        {[0, max / 2, max].map((t) => (
          <React.Fragment key={t}>
            <Line x1={left} x2={w - right} y1={yAt(t)} y2={yAt(t)} stroke={GRID} strokeWidth={1} />
            <SvgText x={left - 6} y={yAt(t) + 3.5} fontSize={10} fill={AXIS_TEXT} textAnchor="end" fontFamily={fonts.family}>
              {format(t)}
            </SvgText>
          </React.Fragment>
        ))}
        {reference ? (
          <>
            <Line x1={left} x2={w - right} y1={yAt(reference.value)} y2={yAt(reference.value)} stroke={colors.sun} strokeWidth={1} />
            <SvgText x={w - right + 4} y={yAt(reference.value) + 3.5} fontSize={10} fill={colors.textSecondary} fontFamily={fonts.family}>
              {reference.label}
            </SvgText>
          </>
        ) : null}
        <Path d={area} fill="url(#lc-area)" />
        <Path d={line} stroke={tone.accent} strokeWidth={2} fill="none" strokeLinejoin="round" strokeLinecap="round" />
        {sel !== null ? <Line x1={pts[sel][0]} x2={pts[sel][0]} y1={top} y2={top + plotH} stroke={ink(0.25)} strokeWidth={1} /> : null}
        {(sel !== null ? [sel] : [n - 1]).map((i) => (
          <Circle key={i} cx={pts[i][0]} cy={pts[i][1]} r={5} fill={tone.accent} stroke={tone.card} strokeWidth={2} />
        ))}
        {sel === null && last ? (
          <SvgText x={last[0] + 9} y={last[1] + 4} fontSize={11} fontWeight="700" fill={colors.text} fontFamily={fonts.family}>
            {format(data[n - 1].value)}
          </SvgText>
        ) : null}
        {data.map((d, i) =>
          i % labelEvery === 0 || i === n - 1 ? (
            <SvgText key={d.key} x={xAt(i)} y={height - 5} fontSize={10} fill={AXIS_TEXT} textAnchor="middle" fontFamily={fonts.family}>
              {d.label}
            </SvgText>
          ) : null,
        )}
      </Svg>
      <View style={[StyleSheet.absoluteFill, { left: left - (n > 1 ? plotW / (n - 1) / 2 : 0), right: right - (n > 1 ? plotW / (n - 1) / 2 : 0), flexDirection: 'row' }]}>
        {data.map((d, i) => (
          <Pressable
            key={d.key}
            style={{ flex: 1 }}
            onPress={() => setSel(sel === i ? null : i)}
            accessibilityRole="button"
            accessibilityLabel={`${d.detail ?? d.label}: ${format(d.value)}`}
          />
        ))}
      </View>
      {sel !== null ? (
        <Text variant="caption" tone="secondary" align="center" style={{ marginTop: 4 }}>
          {data[sel].detail ?? data[sel].label}: <Text variant="caption" weight="700">{format(data[sel].value)}</Text>
        </Text>
      ) : null}
    </View>
  );
}

// ───────────────────────────── Bar list (horizontal) ─────────────────────────────

export interface BarListRow extends Datum {
  /** Short annotation shown under the label (e.g. "12 сұрақ"). */
  note?: string;
  flag?: React.ReactNode;
  /** Nothing measured yet: a dash instead of 0. */
  empty?: boolean;
}

export function BarList({ rows, max = 100, format = (v) => `${Math.round(v)}%`, onPressRow }: { rows: BarListRow[]; max?: number; format?: (v: number) => string; onPressRow?: (key: string) => void }) {
  const tone = useTone();
  if (!rows.length) {
    return (
      <Text variant="caption" tone="muted">
        Әзірге дерек жоқ
      </Text>
    );
  }
  return (
    <View style={{ gap: spacing.md }}>
      {rows.map((r) => {
        const ratio = Math.max(0, Math.min(1, r.value / max));
        const shown = r.empty ? '—' : format(r.value);
        const body = (
          <View accessible accessibilityLabel={`${r.detail ?? r.label}: ${shown}${r.note ? `, ${r.note}` : ''}`}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.sm, marginBottom: 6 }}>
              <Text variant="caption" weight="600" numberOfLines={1} style={{ flex: 1 }}>
                {r.label}
              </Text>
              {r.flag}
              <Text variant="caption" weight="700" style={{ minWidth: 38, textAlign: 'right' }}>
                {shown}
              </Text>
            </View>
            <View style={[styles.track, { backgroundColor: fade(tone.accent, 0.14) }]}>
              <View style={[styles.fill, { backgroundColor: tone.accent, width: `${ratio * 100}%` }]} />
            </View>
            {r.note ? (
              <Text variant="micro" tone="muted" style={{ marginTop: 4 }}>
                {r.note}
              </Text>
            ) : null}
          </View>
        );
        return onPressRow ? (
          <Pressable key={r.key} onPress={() => onPressRow(r.key)} accessibilityRole="button">
            {body}
          </Pressable>
        ) : (
          <View key={r.key}>{body}</View>
        );
      })}
    </View>
  );
}

// ───────────────────────────── Segmented bar ─────────────────────────────

export interface Part {
  key: string;
  label: string;
  value: number;
  color: string;
  icon?: React.ReactNode;
}

/** Tall segmented bar (one whole split into parts) with an icon + label legend. */
export function SegmentedBar({ parts, accessibilityLabel }: { parts: Part[]; accessibilityLabel: string }) {
  const total = parts.reduce((s, p) => s + p.value, 0) || 1;
  const visible = parts.filter((p) => p.value > 0);
  return (
    <View accessible accessibilityLabel={accessibilityLabel}>
      <View style={styles.segRow}>
        {visible.map((p) => {
          const share = p.value / total;
          return (
            // `flex: share`, not `p.value`: Reanimated's dev-time Babel check flags any `x.value` inside a style.
            <View key={p.key} style={[styles.seg, { flex: share, backgroundColor: p.color }]}>
              {share >= 0.14 ? (
                <Text variant="micro" color={colors.bg} style={{ fontSize: 11 }}>
                  {Math.round(share * 100)}%
                </Text>
              ) : null}
            </View>
          );
        })}
      </View>
      <View style={styles.legend}>
        {parts.map((p) => (
          <View key={p.key} style={styles.legendItem}>
            {p.icon ?? <View style={[styles.swatch, { backgroundColor: p.color }]} />}
            <Text variant="caption" tone="secondary">
              {p.label}
            </Text>
            <Text variant="caption" weight="700">
              {p.value}
            </Text>
          </View>
        ))}
      </View>
    </View>
  );
}

// ───────────────────────────── Chart card with table view ─────────────────────────────

export function ChartCard({
  title,
  caption,
  table,
  children,
  style,
  right,
}: {
  title: string;
  caption?: string;
  /** Rows for the accessible table view: [label, value]. */
  table?: [string, string][];
  children: React.ReactNode;
  style?: StyleProp<ViewStyle>;
  right?: React.ReactNode;
}) {
  const tone = useTone();
  const [asTable, setAsTable] = useState(false);
  const rows = useMemo(() => table ?? [], [table]);
  return (
    <View style={[styles.card, { backgroundColor: tone.card }, style]}>
      <View style={{ flexDirection: 'row', alignItems: 'flex-start', gap: spacing.sm, marginBottom: spacing.md }}>
        <View style={{ flex: 1 }}>
          <Text variant="callout" weight="700">
            {title}
          </Text>
          {caption ? (
            <Text variant="caption" tone="muted" style={{ marginTop: 2 }}>
              {caption}
            </Text>
          ) : null}
        </View>
        {right}
        {rows.length ? (
          <Pressable
            onPress={() => setAsTable(!asTable)}
            hitSlop={8}
            style={styles.toggle}
            accessibilityRole="button"
            accessibilityLabel={asTable ? 'Диаграмма ретінде көрсету' : 'Кесте ретінде көрсету'}
          >
            {asTable ? <ChartColumn size={16} color={colors.textSecondary} /> : <Table2 size={16} color={colors.textSecondary} />}
          </Pressable>
        ) : null}
      </View>
      {asTable ? (
        <View>
          {rows.map(([k, v], i) => (
            <View key={`${k}-${i}`} style={[styles.tableRow, i % 2 === 0 && { backgroundColor: ink(0.03) }]}>
              <Text variant="caption" tone="secondary" style={{ flex: 1 }}>
                {k}
              </Text>
              <Text variant="caption" weight="700" style={{ fontVariant: ['tabular-nums'] }}>
                {v}
              </Text>
            </View>
          ))}
        </View>
      ) : (
        children
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  track: { height: 8, borderRadius: radius.pill, overflow: 'hidden' },
  fill: { height: '100%', borderRadius: radius.pill },
  segRow: { flexDirection: 'row', height: 28, gap: 2 },
  seg: { borderRadius: 4, justifyContent: 'center', paddingLeft: 8, minWidth: 4 },
  legend: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.lg, marginTop: spacing.md },
  legendItem: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  swatch: { width: 10, height: 10, borderRadius: 3 },
  card: {
    padding: spacing.lg,
    borderRadius: radius.lg,
    borderWidth: StyleSheet.hairlineWidth * 2,
    borderColor: colors.glassBorder,
  },
  toggle: { width: 32, height: 32, borderRadius: 16, alignItems: 'center', justifyContent: 'center', backgroundColor: ink(0.06) },
  tableRow: { flexDirection: 'row', paddingVertical: 8, paddingHorizontal: 8, borderRadius: 6 },
});

