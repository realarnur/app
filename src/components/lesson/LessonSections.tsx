import { router } from 'expo-router';
import { ArrowRight, BookOpenCheck, CheckCircle2, ChevronLeft, ChevronRight, Lightbulb, ListChecks, Minus, Plus, Star, Trophy } from 'lucide-react-native';
import React, { memo, useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { FadeIn } from 'react-native-reanimated';
import { formatTimeLimit, relativeTime } from '@/domain/time';
import { useContent } from '@/store';
import { colors, ink, radius, sectionTones, soft, spacing } from '@/theme/tokens';
import type { HistoricalPerson, KeyDate, Lesson, LessonProgress, LessonStatus, TestAttempt } from '@/types/models';
import { GlassButton } from '../glass/GlassButton';
import { GlassCard } from '../glass/GlassCard';
import { GlassIconButton } from '../glass/GlassIconButton';
import { ProgressRing } from '../glass/GlassProgressIndicator';
import { Illustration } from '../illustrations/Illustration';
import { Portrait } from '../illustrations/Portrait';
import { Chip, Divider, Notice, SectionHeader } from '../ui/primitives';
import { SectionBody } from '../ui/SectionBody';
import { PressableScale } from '../ui/PressableScale';
import { Text } from '../ui/Text';

function DateList({ dates }: { dates: KeyDate[] }) {
  return (
    <View style={{ gap: 2 }}>
      {dates.map((d, i) => (
        <View key={`${d.year}-${i}`} style={styles.dateRow}>
          <Text variant="callout" weight="700" tone="accentStrong" style={{ width: 110 }}>
            {d.year}
          </Text>
          <Text variant="callout" style={{ flex: 1 }}>
            {d.text}
          </Text>
        </View>
      ))}
    </View>
  );
}

export function PersonChips({ persons }: { persons: HistoricalPerson[] }) {
  if (!persons.length) return null;
  return (
    <View style={{ gap: spacing.sm }}>
      {persons.map((p) => (
        <PressableScale key={p.id} onPress={() => router.push(`/encyclopedia/person/${p.id}`)} style={styles.personRow} accessibilityRole="button" accessibilityLabel={`${p.name}, ${p.years}`}>
          <Portrait name={p.name} kind={p.kind} size={44} />
          <View style={{ flex: 1 }}>
            <Text variant="callout" weight="600">
              {p.name}
            </Text>
            <Text variant="caption" tone="secondary" numberOfLines={1}>
              {p.years} · {p.summary}
            </Text>
          </View>
          <ChevronRight size={16} color={colors.textMuted} />
        </PressableScale>
      ))}
    </View>
  );
}

// ───────────────────────────── Theory ─────────────────────────────

export const TheoryView = memo(function TheoryView({ lesson, read, onRead }: { lesson: Lesson; read: boolean; onRead: () => void }) {
  const persons = useContent((s) => s.persons).filter((p) => lesson.personIds.includes(p.id));
  const [scale, setScale] = useState(1);
  const reading = { fontSize: 17 * scale, lineHeight: 28 * scale };
  return (
    <SectionBody tone="home">
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.sm, marginBottom: spacing.md }}>
        <Text variant="caption" tone="secondary" style={{ flex: 1 }}>
          Мәтін өлшемі
        </Text>
        <GlassIconButton icon={Minus} label="Мәтінді кішірейту" size={34} onPress={() => setScale((s) => Math.max(0.85, +(s - 0.1).toFixed(2)))} />
        <GlassIconButton icon={Plus} label="Мәтінді үлкейту" size={34} onPress={() => setScale((s) => Math.min(1.4, +(s + 0.1).toFixed(2)))} />
      </View>
      {/* Long reading text sits on a solid surface (no glass) for readability. */}
      <GlassCard variant="solid" padding={spacing.xl}>
        <Text variant="reading" style={[reading, { color: colors.textSecondary }]}>
          {lesson.intro}
        </Text>
        {lesson.theory.map((s) => (
          <View key={s.id} style={{ marginTop: spacing.xxl }}>
            <Text variant="h2" accessibilityRole="header">
              {s.heading}
            </Text>
            {s.illustration ? <Illustration name={s.illustration} height={160} style={{ marginTop: spacing.md }} /> : null}
            {s.paragraphs.map((p, i) => (
              <Text key={i} variant="reading" style={[reading, { marginTop: spacing.md }]}>
                {p}
              </Text>
            ))}
            {s.dates?.length ? (
              <View style={{ marginTop: spacing.md }}>
                <DateList dates={s.dates} />
              </View>
            ) : null}
            {s.untFacts?.map((f, i) => (
              <View key={i} style={styles.untFact}>
                <Star size={16} color={colors.warning} style={{ marginTop: 3 }} />
                <View style={{ flex: 1 }}>
                  <Text variant="micro" tone="warning">
                    ҰБТ-ДА ЖИІ КЕЗДЕСЕДІ
                  </Text>
                  <Text variant="callout" style={{ marginTop: 2 }}>
                    {f}
                  </Text>
                </View>
              </View>
            ))}
          </View>
        ))}
      </GlassCard>

      {lesson.terms.length ? (
        <>
          <SectionHeader title="Терминдер" />
          <GlassCard variant="solid">
            {lesson.terms.map((t, i) => (
              <View key={t.id}>
                {i ? <Divider /> : null}
                <View style={{ paddingVertical: spacing.sm }}>
                  <Text variant="callout" weight="700" tone="accentStrong">
                    {t.term}
                  </Text>
                  <Text variant="callout" tone="secondary" style={{ marginTop: 2 }}>
                    {t.definition}
                  </Text>
                </View>
              </View>
            ))}
          </GlassCard>
        </>
      ) : null}

      {persons.length ? (
        <>
          <SectionHeader title="Тарихи тұлғалар" />
          <PersonChips persons={persons} />
        </>
      ) : null}

      <GlassButton
        title={read ? 'Теория оқылды' : 'Теорияны оқып шықтым'}
        icon={read ? CheckCircle2 : BookOpenCheck}
        variant={read ? 'secondary' : 'primary'}
        full
        style={{ marginTop: spacing.xl }}
        onPress={onRead}
        disabled={read}
      />
    </SectionBody>
  );
});

// ───────────────────────────── Summary ─────────────────────────────

export const SummaryView = memo(function SummaryView({ lesson, read, onRead }: { lesson: Lesson; read: boolean; onRead: () => void }) {
  const s = lesson.summary;
  return (
    <SectionBody tone="results">
      <GlassCard variant="solid">
        <Text variant="micro" tone="accentStrong">
          НЕГІЗГІ ТҮЙІНДЕР
        </Text>
        {s.essentials.map((e, i) => (
          <View key={i} style={styles.bullet}>
            <View style={styles.dot} />
            <Text variant="callout" style={{ flex: 1 }}>
              {e}
            </Text>
          </View>
        ))}
      </GlassCard>
      {s.dates.length ? (
        <>
          <SectionHeader title="Маңызды даталар" />
          <GlassCard variant="solid">
            <DateList dates={s.dates} />
          </GlassCard>
        </>
      ) : null}
      {s.events.length ? (
        <>
          <SectionHeader title="Негізгі оқиғалар" />
          <GlassCard variant="solid">
            {s.events.map((e, i) => (
              <View key={i} style={styles.bullet}>
                <Text variant="caption" tone="accentStrong" weight="700" style={{ width: 18 }}>
                  {i + 1}
                </Text>
                <Text variant="callout" style={{ flex: 1 }}>
                  {e}
                </Text>
              </View>
            ))}
          </GlassCard>
        </>
      ) : null}
      {s.causeEffect.length ? (
        <>
          <SectionHeader title="Себеп пен салдар" />
          <View style={{ gap: spacing.sm }}>
            {s.causeEffect.map((c, i) => (
              <GlassCard key={i} variant="solid" padding={spacing.md}>
                <Text variant="micro" tone="muted">
                  СЕБЕП
                </Text>
                <Text variant="callout">{c.cause}</Text>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginVertical: 6 }}>
                  <ArrowRight size={14} color={sectionTones.results.accent} />
                  <Text variant="micro" tone="accentStrong">
                    САЛДАР
                  </Text>
                </View>
                <Text variant="callout" weight="600">
                  {c.effect}
                </Text>
              </GlassCard>
            ))}
          </View>
        </>
      ) : null}
      {s.examTips.length ? (
        <>
          <SectionHeader title="ҰБТ-ға кеңестер" />
          {s.examTips.map((t, i) => (
            <Notice key={i} icon={Lightbulb} tone="warning" text={t} style={{ marginBottom: spacing.sm }} />
          ))}
        </>
      ) : null}
      <GlassButton
        title={read ? 'Конспект қаралды' : 'Конспектті қарап шықтым'}
        icon={CheckCircle2}
        variant={read ? 'secondary' : 'primary'}
        full
        style={{ marginTop: spacing.xl }}
        onPress={onRead}
        disabled={read}
      />
    </SectionBody>
  );
});

// ───────────────────────────── Slides ─────────────────────────────

export const SlidesView = memo(function SlidesView({ lesson, visible, onFinished }: { lesson: Lesson; visible: boolean; onFinished: () => void }) {
  const [at, setI] = useState(0);
  // A teacher may shorten the presentation while it is open.
  const i = Math.max(0, Math.min(at, lesson.slides.length - 1));
  const slide = lesson.slides[i];
  // With one slide (or none) there is no «next» to press, so opening the section is enough.
  const short = lesson.slides.length <= 1;
  useEffect(() => {
    if (visible && short) onFinished();
  }, [visible, short, onFinished]);
  if (!slide) return <Notice text="Бұл сабақта презентация жоқ." />;
  const go = (n: number) => {
    const next = Math.max(0, Math.min(lesson.slides.length - 1, n));
    setI(next);
    if (next === lesson.slides.length - 1) onFinished();
  };
  return (
    <SectionBody tone="slides">
      <Animated.View key={slide.id} entering={i ? FadeIn.duration(160) : undefined}>
        <GlassCard variant="accent" padding={spacing.xxl} style={{ minHeight: 300 }}>
          <Text variant="micro" tone="secondary">
            СЛАЙД {i + 1} / {lesson.slides.length}
          </Text>
          <Text variant="title" style={{ marginTop: spacing.md }} accessibilityRole="header">
            {slide.title}
          </Text>
          <View style={{ marginTop: spacing.lg, gap: spacing.md }}>
            {slide.bullets.map((b, k) => (
              <View key={k} style={styles.bullet}>
                <View style={[styles.dot, { backgroundColor: sectionTones.slides.accent }]} />
                <Text variant="body" style={{ flex: 1 }}>
                  {b}
                </Text>
              </View>
            ))}
          </View>
          {slide.accent ? (
            <View style={styles.slideAccent}>
              <Text variant="callout" weight="700">
                {slide.accent}
              </Text>
            </View>
          ) : null}
        </GlassCard>
      </Animated.View>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.md, marginTop: spacing.lg }}>
        <GlassIconButton icon={ChevronLeft} label="Алдыңғы слайд" onPress={() => go(i - 1)} disabled={i === 0} />
        <View style={{ flex: 1, flexDirection: 'row', justifyContent: 'center', gap: 6 }}>
          {lesson.slides.map((s, k) => (
            <PressableScale key={s.id} onPress={() => go(k)} accessibilityLabel={`${k + 1}-слайд`} hitSlop={6}>
              <View style={[styles.slideDot, k === i && { width: 22, backgroundColor: sectionTones.slides.accent }]} />
            </PressableScale>
          ))}
        </View>
        <GlassIconButton icon={ChevronRight} label="Келесі слайд" onPress={() => go(i + 1)} disabled={i === lesson.slides.length - 1} testID="slide-next" />
      </View>
    </SectionBody>
  );
});

// ───────────────────────────── Mandatory test ─────────────────────────────

export function LessonTestPanel({
  lesson,
  progress,
  attempts,
  passing,
  onStart,
  onComplete,
  next,
  now,
}: {
  lesson: Lesson;
  progress?: LessonProgress;
  attempts: TestAttempt[];
  passing: number;
  onStart: () => void;
  /** Finishes a lesson that has no test questions; missing in the teacher's preview. */
  onComplete?: () => void;
  /** The lesson after this one, or nothing for the last lesson of the course. */
  next?: { id: string; status: LessonStatus };
  now: number;
}) {
  const test = useContent((s) => s.tests[lesson.testId]);
  const passed = !!progress?.testPassed;
  const count = test?.questionIds.length ?? 0;
  const nextOpen = !!next && next.status !== 'locked' && next.status !== 'scheduled';
  const again = count ? ' Нәтижені жақсарту үшін тестті қайта тапсыруға болады.' : '';
  return (
    <SectionBody tone="tests">
      <GlassCard variant={passed ? 'glass' : 'accent'} padding={spacing.xl}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.lg }}>
          <ProgressRing value={(progress?.bestScore ?? 0) / 100} size={84} stroke={8} label={progress?.bestScore != null ? `${progress.bestScore}%` : '—'} sublabel="үздік" color={passed ? colors.success : undefined} />
          <View style={{ flex: 1 }}>
            <Text variant="h3">Міндетті тест</Text>
            <Text variant="caption" tone="secondary" style={{ marginTop: 4 }}>
              {count ? `${count} сұрақ · ${formatTimeLimit(test?.timeLimitSec ?? 0)} · өту шегі ${passing}%` : 'Сұрақтар әлі қосылмаған'}
            </Text>
            {passed ? <Chip label={progress?.bestScore != null ? 'Тест тапсырылды · сабақ аяқталды' : 'Сабақ аяқталды'} tone="success" icon={Trophy} size="sm" style={{ marginTop: spacing.sm }} /> : null}
          </View>
        </View>
        <Text variant="callout" style={{ marginTop: spacing.lg }}>
          {passed
            ? (nextOpen ? 'Келесі сабақ ашылды.' : next ? 'Келесі сабақ белгіленген уақытта ашылады.' : 'Бұл — курстың соңғы сабағы.') + again
            : !count
              ? 'Мұғалім бұл сабаққа тест сұрақтарын әлі қоспаған. Материалмен танысқан соң сабақты аяқтай аласыз.'
              : `Келесі сабақтың ашылуы үшін алдыңғы сабақты аяқтап, тесттен кемінде ${passing}% жинаңыз.`}
        </Text>
        {!count && !passed && onComplete ? <GlassButton title="Сабақты аяқтау" full size="lg" style={{ marginTop: spacing.lg }} icon={CheckCircle2} onPress={onComplete} testID="lesson-complete" /> : null}
        {count ? <GlassButton title={attempts.length ? 'Тестті қайта тапсыру' : 'Тестті бастау'} full size="lg" style={{ marginTop: spacing.lg }} icon={ListChecks} onPress={onStart} variant={passed ? 'secondary' : 'exam'} testID="lesson-test-start" /> : null}
        {passed && nextOpen ? <GlassButton title="Келесі сабаққа өту" iconRight={ChevronRight} variant="ghost" style={{ alignSelf: 'center', marginTop: spacing.sm }} onPress={() => router.replace(`/lesson/${next.id}`)} /> : null}
      </GlassCard>
      {attempts.length ? (
        <>
          <SectionHeader title="Талпыныстар" />
          <GlassCard padding={spacing.sm}>
            {attempts
              .slice()
              .reverse()
              .map((a, i) => (
                <View key={a.id}>
                  {i ? <Divider /> : null}
                  <PressableScale onPress={() => router.push(`/quiz/result/${a.id}`)} style={styles.attemptRow} accessibilityRole="button" accessibilityLabel={`Нәтиже ${a.percent}%`}>
                    <Text variant="callout" weight="700" style={{ width: 52 }} tone={a.passed ? 'success' : 'error'}>
                      {a.percent}%
                    </Text>
                    <Text variant="caption" tone="secondary" style={{ flex: 1 }}>
                      {a.correctCount}/{a.questionIds.length} дұрыс · {relativeTime(a.finishedAt, now)}
                    </Text>
                    <ChevronRight size={16} color={colors.textMuted} />
                  </PressableScale>
                </View>
              ))}
          </GlassCard>
        </>
      ) : null}
    </SectionBody>
  );
}

const styles = StyleSheet.create({
  dateRow: { flexDirection: 'row', gap: spacing.md, paddingVertical: 6 },
  untFact: {
    flexDirection: 'row',
    gap: spacing.sm,
    marginTop: spacing.md,
    padding: spacing.md,
    borderRadius: radius.md,
    backgroundColor: soft.sun,
    borderWidth: 1,
    borderColor: colors.sun,
  },
  bullet: { flexDirection: 'row', gap: spacing.md, alignItems: 'flex-start', marginTop: spacing.sm },
  dot: { width: 7, height: 7, borderRadius: 4, backgroundColor: sectionTones.results.accent, marginTop: 8 },
  personRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    padding: spacing.sm,
    borderRadius: radius.md,
    backgroundColor: ink(0.04),
    borderWidth: 1,
    borderColor: ink(0.08),
  },
  slideAccent: { marginTop: spacing.xl, padding: spacing.md, borderRadius: radius.md, backgroundColor: sectionTones.slides.card },
  slideDot: { width: 8, height: 8, borderRadius: 4, backgroundColor: ink(0.22) },
  attemptRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, paddingVertical: spacing.md, paddingHorizontal: spacing.sm },
});
