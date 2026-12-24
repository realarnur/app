import { Ban, CalendarX, Trash2 } from 'lucide-react-native';
import React, { useMemo, useState } from 'react';
import { View } from 'react-native';
import { useAdminWide } from '@/components/admin/AdminShell';
import { GlassCard, GlassIconButton, GlassSegmentedControl } from '@/components/glass';
import { Chip, EmptyState, Notice, Row } from '@/components/ui/primitives';
import { Screen } from '@/components/ui/Screen';
import { Text } from '@/components/ui/Text';
import { formatDateTime } from '@/domain/time';
import { dropLiveReminders, livePhase, phaseMeta } from '@/hooks/useLive';
import { useNow } from '@/hooks/useNow';
import { useCommunity, useUserMap } from '@/store';
import { confirm, toast } from '@/store/ui';
import { spacing } from '@/theme/tokens';

export default function AdminSchedule() {
  const wide = useAdminWide();
  const lives = useCommunity((s) => s.liveLessons);
  const groups = useCommunity((s) => s.groups);
  const users = useUserMap();
  const now = useNow();
  const [tab, setTab] = useState<'upcoming' | 'all'>('upcoming');
  const list = useMemo(
    () => [...lives].filter((l) => tab === 'all' || ['upcoming', 'waiting', 'live'].includes(livePhase(l, now))).sort((a, b) => a.startsAt.localeCompare(b.startsAt)),
    [lives, tab, now],
  );
  const cancel = async (id: string, title: string) => {
    if (!(await confirm({ title: 'Бас тарту', message: `«${title}» сабағынан бас тартылсын ба?`, confirmLabel: 'Бас тарту', destructive: true }))) return;
    const c = useCommunity.getState();
    const l = c.liveLessons.find((x) => x.id === id);
    c.cancelLive(id);
    void dropLiveReminders(id);
    const g = c.groups.find((x) => x.id === l?.groupId);
    if (l && g) c.notifyMany([...g.studentIds, l.teacherId], { type: 'live', title: 'Тікелей сабақ болмайды', body: `«${l.title}» бас тартылды (әкімші).`, route: '/schedule' });
    toast('Бас тартылды', 'info');
  };
  const remove = async (id: string, title: string) => {
    if (!(await confirm({ title: 'Жою', message: `«${title}» кестеден жойылсын ба?`, confirmLabel: 'Жою', destructive: true }))) return;
    useCommunity.getState().deleteLive(id);
    void dropLiveReminders(id);
    toast('Жойылды', 'info');
  };

  return (
    <Screen title="Сабақ кестесі" subtitle="Барлық топтардың тікелей сабақтары (Алматы уақыты)" back={!wide} width="wide">
      <GlassSegmentedControl
        segments={[
          { key: 'upcoming', label: 'Алдағы' },
          { key: 'all', label: `Барлығы · ${lives.length}` },
        ]}
        value={tab}
        onChange={(k) => setTab(k as 'upcoming' | 'all')}
        style={{ marginBottom: spacing.md }}
      />
      {!list.length ? <EmptyState icon={CalendarX} title="Сабақ жоқ" /> : null}
      <View style={{ gap: spacing.xs }}>
        {list.map((l) => {
          const phase = livePhase(l, now);
          return (
            <GlassCard key={l.id} padding={spacing.md}>
              <Row style={{ alignItems: 'flex-start' }}>
                <View style={{ flex: 1 }}>
                  <Text variant="callout" weight="700">
                    {l.title}
                  </Text>
                  <Text variant="caption" tone="secondary">
                    {formatDateTime(l.startsAt)} · {l.durationMin} мин · {groups.find((g) => g.id === l.groupId)?.name ?? '—'} · {users.get(l.teacherId)?.fullName ?? ''}
                  </Text>
                  <Chip label={phaseMeta[phase].label} tone={phaseMeta[phase].tone} size="sm" style={{ marginTop: spacing.xs }} />
                </View>
                {phase !== 'cancelled' && phase !== 'ended' ? <GlassIconButton icon={Ban} label="Бас тарту" size={32} onPress={() => cancel(l.id, l.title)} /> : null}
                <GlassIconButton icon={Trash2} label="Жою" size={32} onPress={() => remove(l.id, l.title)} />
              </Row>
            </GlassCard>
          );
        })}
      </View>
      <Notice style={{ marginTop: spacing.lg }} tone="muted" text="Сабақтарды мұғалімдер өз кабинетінде жоспарлайды. Әкімші бас тарта немесе жоя алады." />
    </Screen>
  );
}
