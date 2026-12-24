import { useFocusEffect, useLocalSearchParams } from 'expo-router';
import { Bookmark, BookmarkCheck, ChevronLeft, ChevronRight, Download, FileText, Lock } from 'lucide-react-native';
import React, { startTransition, useCallback, useDeferredValue, useEffect, useMemo, useState } from 'react';
import { AppState, StyleSheet, View } from 'react-native';
import { openLesson } from '@/components/course/CourseBits';
import { GlassButton, GlassIconButton, GlassSegmentedControl } from '@/components/glass';
import { LessonTestPanel, SlidesView, SummaryView, TheoryView } from '@/components/lesson/LessonSections';
import { LessonVideo } from '@/components/lesson/LessonVideo';
import { SlideFileView } from '@/components/slides/SlideFileView';
import { EmptyState } from '@/components/ui/primitives';
import { Screen } from '@/components/ui/Screen';
import { Text } from '@/components/ui/Text';
import { passingScoreFor } from '@/domain/unlocking';
import { useNow } from '@/hooks/useNow';
import { useStudentSummary } from '@/hooks/useStudent';
import { haptic } from '@/services/haptics';
import { saveOffline } from '@/services/offline';
import { exportPdf, lessonHtml } from '@/services/pdf';
import { startTest } from '@/services/testing';
import { goBackOr } from '@/services/session';
import { useContent, useCurrentUserId, useLearning, useSession, useSettings, useUserAttempts } from '@/store';
import { toast } from '@/store/ui';
import { spacing, type ToneName } from '@/theme/tokens';

/** Wait for the page's own opening animation before building the hidden sections. */
const PREPARE_MS = 600;

type Section = 'video' | 'theory' | 'summary' | 'slides' | 'test';

/** Each section has its own colours; the section bodies in `LessonSections` use the same ones. */
const TONES: Record<Section, ToneName> = { video: 'course', theory: 'home', summary: 'results', slides: 'slides', test: 'tests' };

export default function LessonScreen() {
  const { id, section } = useLocalSearchParams<{ id: string; section?: Section }>();
  const userId = useCurrentUserId();
  const role = useSession((s) => s.role);
  const now = useNow();
  const lesson = useContent((s) => s.lessons[id]);
  const module = useContent((s) => s.modules.find((m) => m.id === lesson?.moduleId));
  const rules = useSettings((s) => s.unlockRules);
  const progress = useLearning((s) => s.progress[userId]?.[id]);
  const bookmarked = useLearning((s) => s.bookmarks.some((b) => b.userId === userId && b.kind === 'lesson' && b.refId === id));
  const downloaded = useLearning((s) => s.downloads.some((d) => d.userId === userId && d.kind === 'lesson' && d.refId === id));
  const { ensureProgress, setVideoPosition, addStudyTime, toggleBookmark } = useLearning.getState();
  const attempts = useUserAttempts(userId).filter((a) => a.testId === lesson?.testId);
  const summary = useStudentSummary(userId, now);
  const [tab, setTab] = useState<Section>(section && section in TONES ? section : 'video');
  // The capsule moves at once; the section's content follows as soon as it is ready. On opening, the
  // page slides in first (null) and its content is built right after, so the slide does not wait.
  const shown = useDeferredValue<Section | null>(tab, null);
  // Reading sections are built once in the background, so switching to them only has to show them.
  const [prepared, setPrepared] = useState(false);
  useEffect(() => {
    const t = setTimeout(() => startTransition(() => setPrepared(true)), PREPARE_MS);
    return () => clearTimeout(t);
  }, []);

  const access = summary.access[id];
  const isStudent = role === 'student';
  const blocked = isStudent && (!access || access.status === 'locked' || access.status === 'scheduled');

  const lessonId = lesson?.id;
  // Study time runs only while this page is on top and the app is open: a test counts its own time.
  useFocusEffect(
    useCallback(() => {
      if (!lessonId || blocked || !isStudent) return;
      ensureProgress(userId, lessonId);
      let since: number | null = Date.now();
      const stop = () => {
        if (since !== null) addStudyTime(userId, lessonId, Math.round((Date.now() - since) / 1000));
        since = null;
      };
      const sub = AppState.addEventListener('change', (state) => {
        if (state !== 'active') stop();
        else since ??= Date.now();
      });
      return () => {
        sub.remove();
        stop();
      };
    }, [lessonId, blocked, isStudent, userId, ensureProgress, addStudyTime]),
  );

  const idx = summary.ordered.findIndex((l) => l.id === id);
  const prev = idx > 0 ? summary.ordered[idx - 1] : undefined;
  const next = idx >= 0 && idx < summary.ordered.length - 1 ? summary.ordered[idx + 1] : undefined;

  const segments = useMemo(
    () => [
      { key: 'video' as const, label: 'Видео', tone: TONES.video, done: progress?.videoWatched },
      { key: 'theory' as const, label: 'Теория', tone: TONES.theory, done: progress?.theoryRead },
      { key: 'summary' as const, label: 'Конспект', tone: TONES.summary, done: progress?.summaryRead },
      { key: 'slides' as const, label: 'Слайд', tone: TONES.slides, done: progress?.slidesViewed },
      { key: 'test' as const, label: 'Тест', tone: TONES.test, done: progress?.testPassed },
    ],
    [progress],
  );

  const mark = useCallback(
    (s: 'videoWatched' | 'theoryRead' | 'summaryRead' | 'slidesViewed') => {
      if (!isStudent) return;
      const { progress: all, markSection } = useLearning.getState();
      if (!all[userId]?.[id]?.[s]) haptic.success();
      markSection(userId, id, s);
    },
    [isStudent, userId, id],
  );
  const onTheoryRead = useCallback(() => mark('theoryRead'), [mark]);
  const onSummaryRead = useCallback(() => mark('summaryRead'), [mark]);
  const onSlidesViewed = useCallback(() => mark('slidesViewed'), [mark]);

  if (!lesson) {
    return (
      <Screen title="Сабақ">
        <EmptyState icon={Lock} title="Сабақ табылмады" />
      </Screen>
    );
  }
  if (blocked) {
    return (
      <Screen title={lesson.title} largeTitle={false}>
        <EmptyState
          icon={Lock}
          title={access?.status === 'scheduled' ? 'Жақында ашылады' : 'Сабақ құлыпталған'}
          message={access?.reason ?? 'Келесі сабақтың ашылуы үшін алдыңғы сабақты аяқтап, тесттен кемінде 80% жинаңыз.'}
          action={
            <View style={{ gap: spacing.sm, alignItems: 'center' }}>
              {access?.status === 'locked' && prev ? (
                <>
                  <Text variant="caption" tone="secondary" align="center">
                    Алдыңғы сабақ: «{prev.title}»
                  </Text>
                  <GlassButton title="Алдыңғы сабаққа өту" icon={ChevronLeft} onPress={() => openLesson(prev, summary.access[prev.id])} />
                </>
              ) : null}
              <GlassButton title="Курсқа оралу" variant="ghost" onPress={() => goBackOr('/course')} />
            </View>
          }
        />
      </Screen>
    );
  }

  const download = async () => {
    try {
      await saveOffline({ userId, kind: 'lesson', refId: lesson.id, title: lesson.title, payload: { lesson, module } });
      toast('Сабақ офлайн режимге сақталды', 'success');
    } catch {
      toast('Сақталмады: құрылғыда орын жеткіліксіз болуы мүмкін', 'error');
    }
  };
  const pdf = async () => {
    try {
      const r = await exportPdf(lessonHtml(lesson, module, tab === 'summary' ? 'summary' : 'full'), lesson.title);
      if (r === 'printed') toast('Басып шығару терезесі ашылды — «PDF ретінде сақтау» таңдаңыз');
    } catch {
      toast('PDF жасау мүмкін болмады', 'error');
    }
  };

  return (
    <Screen
      title={lesson.title}
      largeTitle={false}
      tone={TONES[shown ?? tab]}
      scrollKey={shown ?? tab}
      headerRight={
        <>
          <GlassIconButton icon={Download} label={downloaded ? 'Офлайн сақталған' : 'Офлайн сақтау'} active={downloaded} onPress={download} />
          <GlassIconButton
            icon={bookmarked ? BookmarkCheck : Bookmark}
            label={bookmarked ? 'Таңдаулыдан алу' : 'Таңдаулыға қосу'}
            active={bookmarked}
            onPress={() => toast(toggleBookmark(userId, 'lesson', lesson.id) ? 'Таңдаулыға қосылды' : 'Таңдаулыдан алынды', 'success')}
            testID="lesson-bookmark"
          />
        </>
      }
    >
      <Text variant="title" accessibilityRole="header">
        {lesson.title}
      </Text>
      <Text variant="caption" tone="secondary" style={{ marginTop: 4, marginBottom: spacing.lg }}>
        {[module && `${module.order}-модуль: ${module.title}`, `${lesson.durationMin} мин`, !isStudent && 'Алдын ала қарау'].filter(Boolean).join(' · ')}
      </Text>

      <GlassSegmentedControl segments={segments} value={tab} onChange={setTab} scrollable accessibilityLabel="Сабақ бөлімдері" style={{ marginBottom: spacing.xl }} />

      {shown === 'video' ? (
        <LessonVideo
          startAt={progress?.videoPositionSec ?? 0}
          durationLabel={`${lesson.durationMin} мин`}
          watched={!!progress?.videoWatched}
          onProgress={(sec) => isStudent && setVideoPosition(userId, lesson.id, sec)}
          onWatched={() => mark('videoWatched')}
        />
      ) : null}
      {shown === 'theory' || prepared ? (
        <View style={shown === 'theory' ? null : styles.hidden}>
          <TheoryView lesson={lesson} read={!!progress?.theoryRead} onRead={onTheoryRead} />
        </View>
      ) : null}
      {shown === 'summary' || prepared ? (
        <View style={shown === 'summary' ? null : styles.hidden}>
          <SummaryView lesson={lesson} read={!!progress?.summaryRead} onRead={onSummaryRead} />
        </View>
      ) : null}
      {shown === 'slides' || prepared ? (
        <View style={shown === 'slides' ? null : styles.hidden}>
          {lesson.slideFile ? (
            <SlideFileView key={lesson.slideFile.id} file={lesson.slideFile} visible={shown === 'slides'} onFinished={onSlidesViewed} />
          ) : (
            <SlidesView lesson={lesson} visible={shown === 'slides'} onFinished={onSlidesViewed} />
          )}
        </View>
      ) : null}
      {shown === 'test' ? (
        <LessonTestPanel
          lesson={lesson}
          progress={progress}
          attempts={attempts}
          passing={passingScoreFor(lesson, rules)}
          onStart={() => startTest(lesson.testId)}
          onComplete={
            isStudent
              ? () => {
                  useLearning.getState().completeWithoutTest(userId, lesson.id);
                  haptic.success();
                }
              : undefined
          }
          next={next ? { id: next.id, status: summary.access[next.id]?.status ?? 'locked' } : undefined}
          now={now}
        />
      ) : null}

      {shown && shown !== 'test' ? (
        <GlassButton
          title="Келесі бөлім"
          iconRight={ChevronRight}
          full
          style={{ marginTop: spacing.xl }}
          onPress={() => setTab(segments[Math.min(segments.length - 1, segments.findIndex((s) => s.key === tab) + 1)].key)}
        />
      ) : null}
      {shown === 'theory' || shown === 'summary' ? <GlassButton title="PDF жүктеу" icon={FileText} variant="ghost" onPress={pdf} style={{ alignSelf: 'center', marginTop: spacing.sm }} /> : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  hidden: { display: 'none' },
});
