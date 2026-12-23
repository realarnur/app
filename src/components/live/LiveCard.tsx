import { router } from 'expo-router';
import { Bell, BellRing, Clock, Video } from 'lucide-react-native';
import React from 'react';
import { View } from 'react-native';
import { GlassCard, GlassIconButton } from '@/components/glass';
import { Chip, Row } from '@/components/ui/primitives';
import { PressableScale } from '@/components/ui/PressableScale';
import { Text } from '@/components/ui/Text';
import { formatCountdown, formatDate, formatTime, formatWeekday } from '@/domain/time';
import { livePhase, phaseMeta, useLiveReminder } from '@/hooks/useLive';
import { colors, spacing } from '@/theme/tokens';
import type { ID, LiveLesson } from '@/types/models';

export function LiveCard({ live, now, userId, teacherName, groupName, onPress }: { live: LiveLesson; now: number; userId: ID; teacherName?: string; groupName?: string; onPress?: () => void }) {
  const phase = livePhase(live, now);
  const meta = phaseMeta[phase];
  const reminder = useLiveReminder(live, userId);
  const start = new Date(live.startsAt).getTime();
  return (
    <GlassCard variant={phase === 'live' || phase === 'waiting' ? 'accent' : 'translucent'}>
      {/* The card body and the reminder bell are sibling buttons: nesting buttons is invalid on web. */}
      <Row style={{ alignItems: 'flex-start' }} gap={spacing.md}>
        <PressableScale
          style={{ flex: 1, flexDirection: 'row', alignItems: 'flex-start', gap: spacing.md }}
          onPress={onPress ?? (() => router.push(`/live/${live.id}`))}
          accessibilityRole="button"
          accessibilityLabel={`${live.title}, ${formatDate(live.startsAt)} ${formatTime(live.startsAt)}, ${meta.label}`}
        >
          <View style={{ alignItems: 'center', width: 54 }}>
            <Text variant="h2">{formatTime(live.startsAt)}</Text>
            <Text variant="micro" tone="muted">
              {live.durationMin} МИН
            </Text>
          </View>
          <View style={{ flex: 1 }}>
            <Text variant="callout" weight="700" style={{ textDecorationLine: phase === 'cancelled' ? 'line-through' : 'none' }}>
              {live.title}
            </Text>
            <Text variant="caption" tone="secondary" style={{ marginTop: 2 }}>
              {formatWeekday(live.startsAt)}, {formatDate(live.startsAt)}
              {teacherName ? ` · ${teacherName}` : ''}
              {groupName ? ` · ${groupName}` : ''}
            </Text>
            <Row style={{ marginTop: spacing.sm }} wrap>
              <Chip label={meta.label} tone={meta.tone} size="sm" icon={phase === 'live' ? Video : undefined} />
              {phase === 'upcoming' || phase === 'waiting' ? <Chip label={`${formatCountdown(start - now)} қалды`} icon={Clock} size="sm" tone="muted" /> : null}
            </Row>
          </View>
        </PressableScale>
        {phase === 'upcoming' || phase === 'waiting' ? (
          <GlassIconButton icon={reminder.on ? BellRing : Bell} label={reminder.on ? 'Еске салғышты өшіру' : 'Еске салу'} active={reminder.on} color={reminder.on ? colors.accentStrong : undefined} size={38} onPress={reminder.toggle} />
        ) : null}
      </Row>
    </GlassCard>
  );
}
