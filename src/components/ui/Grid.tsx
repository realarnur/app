import React from 'react';
import { useWindowDimensions, View, type StyleProp, type ViewStyle } from 'react-native';
import { layout, spacing } from '@/theme/tokens';

/** Responsive column count: 1 on phones, 2 on tablets, `desktop` columns on wide screens. */
export function useColumns(desktop = 3): number {
  const { width } = useWindowDimensions();
  if (width >= layout.desktopBreakpoint) return desktop;
  if (width >= layout.tabletBreakpoint) return 2;
  return 1;
}

export function Grid({ children, columns, gap = spacing.md, style }: { children: React.ReactNode; columns?: number; gap?: number; style?: StyleProp<ViewStyle> }) {
  const auto = useColumns();
  const items = React.Children.toArray(children).filter(Boolean);
  // Automatic layouts never leave empty columns: 1 item → full width, 2 items → halves.
  const cols = columns ?? Math.max(1, Math.min(auto, items.length));
  if (cols <= 1) return <View style={[{ gap }, style]}>{items}</View>;
  const rows: React.ReactNode[][] = [];
  items.forEach((c, i) => {
    if (i % cols === 0) rows.push([]);
    rows[rows.length - 1].push(c);
  });
  return (
    <View style={[{ gap }, style]}>
      {rows.map((r, i) => (
        <View key={i} style={{ flexDirection: 'row', gap, alignItems: 'stretch' }}>
          {r.map((c, j) => (
            <View key={j} style={{ flex: 1, minWidth: 0 }}>
              {c}
            </View>
          ))}
          {Array.from({ length: cols - r.length }, (_, k) => (
            <View key={`pad-${k}`} style={{ flex: 1 }} />
          ))}
        </View>
      ))}
    </View>
  );
}
