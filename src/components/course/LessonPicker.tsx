import { BookOpen, X } from 'lucide-react-native';
import React, { useState } from 'react';
import { View } from 'react-native';
import { GlassBottomSheet, GlassCard } from '@/components/glass';
import { ListRow, Row } from '@/components/ui/primitives';
import { Text } from '@/components/ui/Text';
import { useContent } from '@/store';
import { colors, spacing } from '@/theme/tokens';

/** Optional lesson selector: a row that opens a sheet with lessons grouped by module. */
export function LessonPicker({ label, value, onChange }: { label: string; value: string | null; onChange: (id: string | null) => void }) {
  const modules = useContent((s) => s.modules);
  const lessons = useContent((s) => s.lessons);
  const [open, setOpen] = useState(false);
  const current = value ? lessons[value] : undefined;
  return (
    <View>
      <Text variant="caption" tone="secondary" weight="600" style={{ marginBottom: spacing.sm }}>
        {label}
      </Text>
      <GlassCard padding={spacing.sm} onPress={() => setOpen(true)} accessibilityLabel={`${label}: ${current?.title ?? 'таңдалмаған'}`}>
        <Row>
          <View style={{ flex: 1 }}>
            <ListRow title={current?.title ?? 'Таңдалмаған (міндетті емес)'} icon={BookOpen} chevron={!current} />
          </View>
          {current ? <X size={18} color={colors.textMuted} onPress={() => onChange(null)} style={{ marginRight: spacing.md }} /> : null}
        </Row>
      </GlassCard>
      <GlassBottomSheet visible={open} onClose={() => setOpen(false)} title="Сабақты таңдау" maxHeightRatio={0.85}>
        {[...modules]
          .sort((a, b) => a.order - b.order)
          .map((m) => (
            <View key={m.id} style={{ marginBottom: spacing.md }}>
              <Text variant="micro" tone="muted" style={{ marginBottom: 4 }}>
                {m.order}. {m.title.toUpperCase()}
              </Text>
              {m.lessonIds.map((lid) => {
                const l = lessons[lid];
                if (!l) return null;
                return (
                  <ListRow
                    key={lid}
                    title={l.title}
                    icon={BookOpen}
                    iconColor={lid === value ? colors.success : colors.lavender}
                    onPress={() => {
                      onChange(lid);
                      setOpen(false);
                    }}
                  />
                );
              })}
            </View>
          ))}
      </GlassBottomSheet>
    </View>
  );
}
