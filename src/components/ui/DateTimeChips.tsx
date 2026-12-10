/** Chip-based date + time picker in Asia/Almaty time (no native module required, works on web). */
import React from 'react';
import { ScrollView, View } from 'react-native';
import { addDays, dayKey, dayKeyToDate, formatDateTime, fromAlmaty, toAlmaty, WEEKDAYS_SHORT_KK } from '@/domain/time';
import { spacing } from '@/theme/tokens';
import { Chip } from './primitives';
import { Text } from './Text';

const TIMES: [number, number][] = [
  [9, 0],
  [12, 0],
  [15, 0],
  [17, 0],
  [18, 0],
  [19, 0],
  [20, 0],
  [23, 59],
];

export function DateTimeChips({ label, value, onChange, now, days = 21, error }: { label: string; value: string; onChange: (iso: string) => void; now: number; days?: number; error?: string }) {
  const cur = toAlmaty(value);
  const curDay = dayKey(value);
  const today = dayKey(now);
  const set = (day: string, h: number, m: number) => {
    const p = toAlmaty(dayKeyToDate(day));
    onChange(fromAlmaty(p.year, p.month, p.day, h, m).toISOString());
  };
  const list = Array.from({ length: days }, (_, i) => addDays(today, i));
  if (!list.includes(curDay)) list.unshift(curDay);
  return (
    <View>
      <Text variant="caption" tone="secondary" weight="600" style={{ marginBottom: spacing.sm }}>
        {label}: <Text variant="caption" weight="700">{formatDateTime(value)}</Text> (Алматы)
      </Text>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: spacing.xs }}>
        {list.map((d) => {
          const p = toAlmaty(dayKeyToDate(d));
          const sel = d === curDay;
          return <Chip key={d} label={`${d === today ? 'Бүгін' : WEEKDAYS_SHORT_KK[p.weekday]} ${p.day}`} selected={sel} tone={sel ? 'accent' : 'neutral'} size="sm" onPress={() => set(d, cur.hour, cur.minute)} />;
        })}
      </ScrollView>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: spacing.xs, marginTop: spacing.sm }}>
        {TIMES.map(([h, m]) => {
          const sel = cur.hour === h && cur.minute === m;
          return <Chip key={`${h}:${m}`} label={`${h}:${String(m).padStart(2, '0')}`} selected={sel} tone={sel ? 'accent' : 'neutral'} size="sm" onPress={() => set(curDay, h, m)} />;
        })}
      </ScrollView>
      {error ? (
        <Text variant="caption" tone="error" style={{ marginTop: 4 }}>
          {error}
        </Text>
      ) : null}
    </View>
  );
}
