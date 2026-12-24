import { CalendarClock, ChevronDown, ChevronUp, Eye, EyeOff, Target } from 'lucide-react-native';
import React, { useState } from 'react';
import { View } from 'react-native';
import { GlassBottomSheet, GlassButton, GlassCard } from '@/components/glass';
import { SlideFileEditor } from '@/components/slides/SlideFileEditor';
import { DateTimeChips } from '@/components/ui/DateTimeChips';
import { Chip, Notice, Row } from '@/components/ui/primitives';
import { Screen } from '@/components/ui/Screen';
import { Text } from '@/components/ui/Text';
import { ToggleRow } from '@/components/ui/ToggleRow';
import { addDays, dayKey, dayKeyToDate, formatDateTime, fromAlmaty, toAlmaty } from '@/domain/time';
import { useNow } from '@/hooks/useNow';
import { useTeacherGroups } from '@/hooks/useTeacher';
import { haptic } from '@/services/haptics';
import { nowMs, useCommunity, useContent, useCurrentUserId, useSettings } from '@/store';
import { toast } from '@/store/ui';
import { colors, spacing } from '@/theme/tokens';
import type { Lesson } from '@/types/models';

export default function LessonPublishing() {
  const teacherId = useCurrentUserId();
  const groups = useTeacherGroups(teacherId);
  const modules = useContent((s) => s.modules);
  const lessons = useContent((s) => s.lessons);
  const rules = useSettings((s) => s.unlockRules);
  const now = useNow();
  const [open, setOpen] = useState<string | null>(() => [...modules].sort((a, b) => a.order - b.order)[0]?.id ?? null);
  const [editing, setEditing] = useState<Lesson | null>(null);
  const [release, setRelease] = useState<string>('');

  const notifyStudents = (title: string, body: string, route: string) => {
    const ids = [...new Set(groups.flatMap((g) => g.studentIds))];
    useCommunity.getState().notifyMany(ids, { type: 'lesson', title, body, route });
  };
  const patch = (id: string, p: Partial<Lesson>) => useContent.getState().patchLesson(id, p);

  const openRelease = (l: Lesson) => {
    setEditing(l);
    if (l.releaseAt) setRelease(l.releaseAt);
    else {
      const d = toAlmaty(dayKeyToDate(addDays(dayKey(nowMs()), 1)));
      setRelease(fromAlmaty(d.year, d.month, d.day, 9, 0).toISOString());
    }
  };

  return (
    <Screen title="Сабақтарды басқару" width="wide">
      <Notice
        tone="accent"
        text={`Келесі сабақ ашылуы үшін: алдыңғы сабақ аяқталуы, міндетті тесттен кемінде ${rules.defaultPassingScore}% жиналуы және мұғалім белгілеген ашылу уақыты келуі керек.`}
      />
      {[...modules]
        .sort((a, b) => a.order - b.order)
        .map((m) => {
          const expanded = open === m.id;
          const list = m.lessonIds.map((id) => lessons[id]).filter((l): l is Lesson => !!l);
          const scheduled = list.filter((l) => l.releaseAt && new Date(l.releaseAt).getTime() > now).length;
          return (
            <View key={m.id} style={{ marginTop: spacing.md }}>
              <GlassCard padding={spacing.md} onPress={() => setOpen(expanded ? null : m.id)} accessibilityLabel={`${m.order}-модуль ${m.title}`}>
                <Row>
                  <View style={{ flex: 1 }}>
                    <Text variant="micro" tone="muted">
                      {m.order}-МОДУЛЬ · {list.length} САБАҚ
                    </Text>
                    <Text variant="callout" weight="700">
                      {m.title}
                    </Text>
                  </View>
                  {scheduled ? <Chip label={`${scheduled} жоспарланған`} icon={CalendarClock} size="sm" tone="warning" /> : null}
                  {expanded ? <ChevronUp size={18} color={colors.textMuted} /> : <ChevronDown size={18} color={colors.textMuted} />}
                </Row>
              </GlassCard>
              {expanded ? (
                <View style={{ gap: spacing.sm, marginTop: spacing.sm, paddingLeft: spacing.md }}>
                  {list.map((l) => {
                    const future = l.releaseAt && new Date(l.releaseAt).getTime() > now;
                    return (
                      <GlassCard key={l.id} variant="solid" padding={spacing.md}>
                        <Text variant="callout" weight="700">
                          {l.order}. {l.title}
                        </Text>
                        <Row wrap style={{ marginTop: spacing.xs }}>
                          <Chip label={l.published ? 'Жарияланған' : 'Жасырын'} icon={l.published ? Eye : EyeOff} tone={l.published ? 'success' : 'muted'} size="sm" />
                          <Chip label={l.releaseAt ? `${future ? 'Ашылады' : 'Ашылды'}: ${formatDateTime(l.releaseAt)}` : 'Шектеусіз'} icon={CalendarClock} tone={future ? 'warning' : 'neutral'} size="sm" />
                          <Chip label={`Өту шегі ${l.passingScore ?? rules.defaultPassingScore}%${l.passingScore == null ? ' (әдепкі)' : ''}`} icon={Target} size="sm" />
                        </Row>
                        <ToggleRow
                          title="Оқушыларға жариялау"
                          value={l.published}
                          onChange={(v) => {
                            patch(l.id, { published: v });
                            if (v) notifyStudents('Жаңа сабақ жарияланды', `«${l.title}»`, `/lesson/${l.id}`);
                            toast(v ? 'Сабақ жарияланды' : 'Сабақ жасырылды', 'info');
                          }}
                        />
                        <SlideFileEditor lesson={l} />
                        <Text variant="caption" tone="secondary" weight="600" style={{ marginTop: spacing.md }}>
                          Өту шегі
                        </Text>
                        <Row wrap style={{ marginTop: spacing.xs }}>
                          {[null, 70, 80, 90].map((n) => (
                            <Chip
                              key={String(n)}
                              size="sm"
                              label={n === null ? `Әдепкі (${rules.defaultPassingScore}%)` : `${n}%`}
                              selected={l.passingScore === n}
                              tone={l.passingScore === n ? 'accent' : 'neutral'}
                              onPress={() => patch(l.id, { passingScore: n })}
                            />
                          ))}
                        </Row>
                        <Row style={{ marginTop: spacing.md }} wrap>
                          <GlassButton title="Ашылу уақыты" icon={CalendarClock} size="sm" variant="secondary" onPress={() => openRelease(l)} />
                          {l.releaseAt ? (
                            <GlassButton
                              title="Қазір ашу"
                              size="sm"
                              variant="ghost"
                              onPress={() => {
                                patch(l.id, { releaseAt: null });
                                notifyStudents('Жаңа сабақ ашылды', `«${l.title}» сабағы қолжетімді.`, `/lesson/${l.id}`);
                                toast('Уақыт шектеуі алынды', 'success');
                              }}
                            />
                          ) : null}
                        </Row>
                      </GlassCard>
                    );
                  })}
                </View>
              ) : null}
            </View>
          );
        })}

      <GlassBottomSheet visible={!!editing} onClose={() => setEditing(null)} title="Ашылу уақыты" subtitle={editing?.title}>
        {editing ? (
          <>
            <DateTimeChips label="Ашылады" value={release} onChange={setRelease} now={now} days={30} />
            <GlassButton
              title="Сақтау"
              full
              style={{ marginTop: spacing.xl }}
              onPress={() => {
                patch(editing.id, { releaseAt: release });
                notifyStudents('Сабақ кестеге қойылды', `«${editing.title}» — ${formatDateTime(release)} ашылады.`, `/lesson/${editing.id}`);
                haptic.success();
                toast('Ашылу уақыты сақталды', 'success');
                setEditing(null);
              }}
            />
            <Text variant="caption" tone="muted" style={{ marginTop: spacing.md }}>
              Оқушы бұл уақытқа дейін сабақты «Жақында ашылады» күйінде көреді.
            </Text>
          </>
        ) : null}
      </GlassBottomSheet>
    </Screen>
  );
}
