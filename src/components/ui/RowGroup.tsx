/** One white card holding a list of rows separated by hairlines. */
import React from 'react';
import { View, type StyleProp, type ViewStyle } from 'react-native';
import { spacing } from '@/theme/tokens';
import { GlassCard } from '../glass/GlassCard';
import { Divider, ListRow } from './primitives';

type RowProps = React.ComponentProps<typeof ListRow> & { key: string };

export function RowGroup({ rows, inset = 52, style }: { rows: RowProps[]; inset?: number; style?: StyleProp<ViewStyle> }) {
  return (
    <GlassCard padding={spacing.sm} style={style}>
      {rows.map(({ key, ...row }, i) => (
        <View key={key}>
          {i ? <Divider inset={inset + spacing.sm} /> : null}
          <ListRow {...row} style={{ paddingHorizontal: spacing.sm }} />
        </View>
      ))}
    </GlassCard>
  );
}
