import { router, useLocalSearchParams } from 'expo-router';
import { Bell, BellRing, BookOpen, CalendarX, CheckCircle2, Circle, Clock, FlaskConical, Headphones, Video } from 'lucide-react-native';
import React, { useState } from 'react';
import { Linking, View } from 'react-native';
import { GlassButton, GlassCard, ProgressRing } from '@/components/glass';
import { Avatar, Chip, DemoBadge, EmptyState, ListRow, Notice, Row, SectionHeader } from '@/components/ui/primitives';
import { Screen } from '@/components/ui/Screen';
import { Text } from '@/components/ui/Text';
import { formatClock, formatCountdown, formatDate, formatTime, formatWeekday } from '@/domain/time';
import { livePhase, phaseMeta, useLiveReminder, WAITING_ROOM_MIN } from '@/hooks/useLive';
import { useNow } from '@/hooks/useNow';
import { startDaily } from '@/services/testing';
import { useCommunity, useContent, useCurrentUser, useUserMap } from '@/store';
import { alertInfo } from '@/store/ui';
import { colors, spacing } from '@/theme/tokens';

export default function LiveRoom() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const live = useCommunity((s) => s.liveLessons.find((l) => l.id === id));
  const user = useCurrentUser();
  const users = useUserMap();
  const lessons = useContent((s) => s.lessons);
  const now = useNow(1000);
  const reminder = useLiveReminder(live, user?.id ?? '');
  const [checks, setChecks] = useState<Record<string, boolean>>({});
  if (!live) return <Screen title="Тікелей сабақ"><EmptyState icon={CalendarX} title="Сабақ табылмады" /></Screen>;

  const phase = livePhase(live, now);
  const meta = phaseMeta[phase];
  const start = new Date(live.startsAt).getTime();
  const end = start + live.durationMin * 60_000;
  const teacher = users.get(live.teacherId);
  const lesson = live.lessonId ? lessons[live.lessonId] : undefined;
  const untilStart = start - now;
  const windowMs = 60 * 60_000;
  const ringValue = phase === 'live' ? (now - start) / (end - start) : phase === 'ended' ? 1 : Math.max(0, 1 - untilStart / windowMs);

  const join = async () => {
    if (live.meetingUrl) {
      await Linking.openURL(live.meetingUrl).catch(() => alertInfo('Сілтеме ашылмады', live.meetingUrl ?? ''));
      return;
    }
    alertInfo(
      'Демо режим',
      'Прототипте нақты бейнеконференция қызметі қосылмаған. Өндірістік нұсқада мұнда мұғалім көрсеткен Zoom/Meet/Jitsi сілтемесі ашылады немесе кірістірілген бейне-бөлме іске қосылады.',
    );
  };

  const CHECK = [
    { key: 'net', label: 'Интернет байланысы тұрақты' },
    { key: 'audio', label: 'Құлаққап / дыбыс тексерілді' },
    { key: 'notes', label: 'Дәптер мен конспект дайын' },
  ];

  return (
    <Screen title="Күту бөлмесі" largeTitle={false} headerRight={<DemoBadge />}>
      <View style={{ alignItems: 'center', marginVertical: spacing.lg }}>
        <ProgressRing
          value={ringValue}
          size={200}
          stroke={12}
          color={phase === 'live' ? colors.success : colors.accent}
          label={phase === 'upcoming' || phase === 'waiting' ? (untilStart < 3_600_000 ? formatClock(untilStart / 1000) : formatCountdown(untilStart)) : phase === 'live' ? 'ЭФИРДЕ' : '—'}
          sublabel={phase === 'upcoming' || phase === 'waiting' ? 'басталуына' : phase === 'live' ? `${formatClock((end - now) / 1000)} қалды` : meta.label}
        />
        <Chip label={meta.label} tone={meta.tone} style={{ marginTop: spacing.lg }} icon={phase === 'live' ? Video : Clock} />
      </View>
      <GlassCard variant="glass">
        <Text variant="h2">{live.title}</Text>
        <Text variant="callout" tone="secondary" style={{ marginTop: spacing.xs }}>
          {formatWeekday(live.startsAt)}, {formatDate(live.startsAt)} · {formatTime(live.startsAt)}–{formatTime(end)} (Алматы)
        </Text>
        <Text variant="body" style={{ marginTop: spacing.md }}>
          {live.description}
        </Text>
        {teacher ? (
          <Row style={{ marginTop: spacing.lg }} gap={spacing.md}>
            <Avatar name={teacher.fullName} color={teacher.avatarColor} />
            <View>
              <Text variant="callout" weight="600">
                {teacher.fullName}
              </Text>
              <Text variant="caption" tone="secondary">
                Мұғалім
              </Text>
            </View>
          </Row>
        ) : null}
      </GlassCard>

      <GlassButton
        title={phase === 'live' ? 'Сабаққа қосылу' : phase === 'waiting' ? 'Бөлмеде күту' : phase === 'ended' ? 'Сабақ аяқталды' : phase === 'cancelled' ? 'Сабақ болмайды' : `Қосылу ${WAITING_ROOM_MIN} мин бұрын ашылады`}
        icon={Video}
        variant={phase === 'live' ? 'success' : 'primary'}
        size="lg"
        full
        disabled={phase !== 'live' && phase !== 'waiting'}
        style={{ marginTop: spacing.xl }}
        onPress={join}
        testID="live-join"
      />
      {phase === 'upcoming' || phase === 'waiting' ? (
        <GlassButton title={reminder.on ? 'Еске салғыш қосулы' : 'Еске салу'} icon={reminder.on ? BellRing : Bell} variant="secondary" full style={{ marginTop: spacing.md }} onPress={reminder.toggle} />
      ) : null}

      <SectionHeader title="Дайындық" />
      <GlassCard padding={spacing.sm}>
        {CHECK.map((c) => (
          <ListRow
            key={c.key}
            title={c.label}
            icon={checks[c.key] ? CheckCircle2 : Circle}
            iconColor={checks[c.key] ? colors.success : colors.textMuted}
            onPress={() => setChecks((s) => ({ ...s, [c.key]: !s[c.key] }))}
          />
        ))}
        {lesson ? <ListRow title={`Сабақты қайталау: ${lesson.title}`} icon={BookOpen} chevron onPress={() => router.push(`/lesson/${lesson.id}`)} /> : null}
        {user?.role === 'student' ? <ListRow title="Күнделікті тестпен жылыну" icon={FlaskConical} chevron onPress={startDaily} /> : null}
      </GlassCard>
      <Notice
        icon={Headphones}
        style={{ marginTop: spacing.lg }}
        tone="muted"
        text="Демо: бейнебайланыс симуляцияланған. Уақытты «Демо басқару» бетінде жылжытып, күту бөлмесі мен эфир күйлерін тексеруге болады."
      />
      <GlassButton title="Демо басқару" variant="ghost" size="sm" style={{ alignSelf: 'center', marginTop: spacing.sm }} onPress={() => router.push('/demo')} />
    </Screen>
  );
}
