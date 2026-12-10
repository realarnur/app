import { router } from 'expo-router';
import { BookOpen, Crosshair, Map as MapIcon, MapPin, RotateCcw, Trophy } from 'lucide-react-native';
import React, { useMemo, useState } from 'react';
import { ScrollView, useWindowDimensions, View } from 'react-native';
import { GlassBottomSheet, GlassButton, GlassCard } from '@/components/glass';
import { markerKindLabel, SchematicMap } from '@/components/map/SchematicMap';
import { Chip, DemoBadge, EmptyState, Notice, Row, SectionHeader } from '@/components/ui/primitives';
import { Screen } from '@/components/ui/Screen';
import { Text } from '@/components/ui/Text';
import { createRng, shuffle } from '@/domain/random';
import { haptic } from '@/services/haptics';
import { useContent } from '@/store';
import { colors, layout, radius, spacing } from '@/theme/tokens';
import type { MapMarker } from '@/types/models';

/** Course module that covers each map's period. */
const MAP_MODULE: Record<string, string> = {
  'map-ancient': 'm03',
  'map-turkic': 'm04',
  'map-medieval': 'm05',
  'map-mongol': 'm06',
  'map-khanate': 'm07',
  'map-modern': 'm16',
};

type Selection = { kind: 'region' | 'marker'; id: string } | null;

export default function Atlas() {
  const maps = useContent((s) => s.maps);
  const modules = useContent((s) => s.modules);
  const sorted = useMemo(() => [...maps].sort((a, b) => a.order - b.order), [maps]);
  const [mapId, setMapId] = useState(sorted[0]?.id);
  const [sel, setSel] = useState<Selection>(null);
  const [quiz, setQuiz] = useState<{ round: number; score: number; targets: MapMarker[]; options: MapMarker[]; answered: string | null } | null>(null);
  const { width } = useWindowDimensions();
  const wide = width >= layout.desktopBreakpoint;
  const map = sorted.find((m) => m.id === mapId) ?? sorted[0];
  if (!map)
    return (
      <Screen title="Атлас" subtitle="Интерактивті схемалық карталар">
        <EmptyState icon={MapIcon} title="Карталар әлі жүктелмеген" message="Тарихи карталар курс материалы қосылғанда осы жерде көрінеді." />
      </Screen>
    );

  const region = sel?.kind === 'region' ? map.regions.find((r) => r.id === sel.id) : undefined;
  const marker = sel?.kind === 'marker' ? map.markers.find((m) => m.id === sel.id) : undefined;
  const relatedModule = modules.find((m) => m.id === MAP_MODULE[map.id]);

  const startQuiz = () => {
    const pool = map.markers.length >= 4 ? map.markers : sorted.flatMap((m) => m.markers);
    const rng = createRng(Date.now() % 100000);
    const targets = shuffle(pool, rng).slice(0, Math.min(5, pool.length));
    setSel(null);
    setQuiz({ round: 0, score: 0, targets, options: optionsFor(targets[0], pool, rng), answered: null });
  };
  const answerQuiz = (id: string) => {
    if (!quiz || quiz.answered) return;
    const ok = id === quiz.targets[quiz.round].id;
    if (ok) haptic.success();
    else haptic.error();
    setQuiz({ ...quiz, answered: id, score: quiz.score + (ok ? 1 : 0) });
  };
  const nextRound = () => {
    if (!quiz) return;
    const pool = map.markers.length >= 4 ? map.markers : sorted.flatMap((m) => m.markers);
    const round = quiz.round + 1;
    if (round >= quiz.targets.length) {
      setQuiz({ ...quiz, round, answered: null });
      return;
    }
    setQuiz({ ...quiz, round, answered: null, options: optionsFor(quiz.targets[round], pool, createRng(round * 7919)) });
  };
  const quizTarget = quiz && quiz.round < quiz.targets.length ? quiz.targets[quiz.round] : null;

  const mapView = (
    <SchematicMap
      map={quizTarget && !map.markers.some((m) => m.id === quizTarget.id) ? { ...map, markers: [...map.markers, quizTarget] } : map}
      height={wide ? 520 : Math.min(420, Math.max(280, width * 0.78))}
      selectedRegionId={region?.id}
      selectedMarkerId={marker?.id}
      mysteryMarkerId={quizTarget?.id}
      showLabels={!quizTarget}
      onSelectRegion={quiz ? undefined : (id) => setSel({ kind: 'region', id })}
      onSelectMarker={quiz ? undefined : (id) => setSel({ kind: 'marker', id })}
    />
  );

  const side = (
    <View>
      <GlassCard variant="solid">
        <Row style={{ justifyContent: 'space-between' }}>
          <Text variant="h3">{map.title}</Text>
          <DemoBadge label="Сызба" />
        </Row>
        <Text variant="caption" tone="lavender" style={{ marginTop: 2 }}>
          {map.period}
        </Text>
        <Text variant="callout" tone="secondary" style={{ marginTop: spacing.sm }}>
          {map.description}
        </Text>
      </GlassCard>

      {quiz ? (
        <QuizPanel
          quiz={quiz}
          target={quizTarget}
          onAnswer={answerQuiz}
          onNext={nextRound}
          onRestart={startQuiz}
          onExit={() => setQuiz(null)}
        />
      ) : (
        <>
          <SectionHeader title="Шартты белгілер" />
          <View style={{ gap: spacing.xs }}>
            {map.regions.map((r) => (
              <GlassCard key={r.id} padding={spacing.md} onPress={() => setSel({ kind: 'region', id: r.id })} accessibilityLabel={`${r.name}, ${r.years}`}>
                <Row>
                  <View style={{ width: 16, height: 16, borderRadius: 4, backgroundColor: r.color + '88', borderWidth: 1.5, borderColor: r.color }} />
                  <Text variant="callout" weight="600" style={{ flex: 1 }}>
                    {r.name}
                  </Text>
                  <Text variant="caption" tone="secondary">
                    {r.years}
                  </Text>
                </Row>
              </GlassCard>
            ))}
          </View>
          <SectionHeader title="Қалалар мен оқиға орындары" />
          <Row wrap>
            {map.markers.map((m) => (
              <Chip key={m.id} label={m.name} icon={MapPin} onPress={() => setSel({ kind: 'marker', id: m.id })} selected={marker?.id === m.id} />
            ))}
          </Row>
          <GlassButton title="«Картадан тап» жаттығуы" icon={Crosshair} variant="secondary" full style={{ marginTop: spacing.xl }} onPress={startQuiz} testID="atlas-quiz" />
          <Notice
            style={{ marginTop: spacing.lg }}
            tone="muted"
            text="Карталар схемалық: шекаралар мен орналасу оқу мақсатында жеңілдетілген және нақты картографиялық дәлдікке ие емес."
          />
        </>
      )}
    </View>
  );

  return (
    <Screen title="Тарихи атлас" subtitle="6 интерактивті схемалық карта" width={wide ? 'wide' : 'reading'}>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: spacing.sm, paddingBottom: spacing.md }}>
        {sorted.map((m) => (
          <Chip
            key={m.id}
            label={m.title}
            selected={m.id === map.id}
            tone={m.id === map.id ? 'violet' : 'neutral'}
            onPress={() => {
              haptic.selection();
              setMapId(m.id);
              setSel(null);
              setQuiz(null);
            }}
          />
        ))}
      </ScrollView>
      {wide ? (
        <View style={{ flexDirection: 'row', gap: spacing.xl, alignItems: 'flex-start' }}>
          <View style={{ flex: 3, borderRadius: radius.xl, overflow: 'hidden' }}>{mapView}</View>
          <View style={{ flex: 2 }}>{side}</View>
        </View>
      ) : (
        <>
          {mapView}
          <Text variant="caption" tone="muted" align="center" style={{ marginTop: spacing.sm, marginBottom: spacing.lg }}>
            Екі саусақпен үлкейтіңіз · сүйреп жылжытыңыз · екі рет түртіп қалпына келтіріңіз
          </Text>
          {side}
        </>
      )}

      <GlassBottomSheet
        visible={!!(region || marker)}
        onClose={() => setSel(null)}
        title={region?.name ?? marker?.name}
        subtitle={region ? region.years : marker ? `${markerKindLabel[marker.kind]}${marker.year ? ' · ' + marker.year : ''}` : undefined}
      >
        {region ? (
          <View style={{ gap: spacing.md }}>
            <View style={{ height: 6, borderRadius: 3, backgroundColor: region.color }} />
            <Text variant="reading">{region.info}</Text>
          </View>
        ) : null}
        {marker ? <Text variant="reading">{marker.info}</Text> : null}
        {relatedModule ? (
          <GlassButton
            title="Тақырыпты оқу"
            icon={BookOpen}
            variant="secondary"
            full
            style={{ marginTop: spacing.xl }}
            onPress={() => {
              setSel(null);
              router.push(`/module/${relatedModule.id}`);
            }}
          />
        ) : null}
      </GlassBottomSheet>
    </Screen>
  );
}

function optionsFor(target: MapMarker, pool: MapMarker[], rng: () => number): MapMarker[] {
  const others = shuffle(
    pool.filter((m) => m.id !== target.id && m.name !== target.name),
    rng,
  ).slice(0, 3);
  return shuffle([target, ...others], rng);
}

function QuizPanel({
  quiz,
  target,
  onAnswer,
  onNext,
  onRestart,
  onExit,
}: {
  quiz: { round: number; score: number; targets: MapMarker[]; options: MapMarker[]; answered: string | null };
  target: MapMarker | null;
  onAnswer: (id: string) => void;
  onNext: () => void;
  onRestart: () => void;
  onExit: () => void;
}) {
  if (!target) {
    return (
      <GlassCard variant="accent" style={{ marginTop: spacing.lg }}>
        <Row>
          <Trophy size={22} color={colors.warning} />
          <Text variant="h3">Жаттығу аяқталды</Text>
        </Row>
        <Text variant="body" tone="secondary" style={{ marginTop: spacing.sm }}>
          Нәтиже: {quiz.score} / {quiz.targets.length}
        </Text>
        <Row style={{ marginTop: spacing.lg }}>
          <GlassButton title="Қайта бастау" icon={RotateCcw} size="sm" onPress={onRestart} />
          <GlassButton title="Картаға оралу" variant="ghost" size="sm" onPress={onExit} />
        </Row>
      </GlassCard>
    );
  }
  return (
    <GlassCard style={{ marginTop: spacing.lg }}>
      <Row style={{ justifyContent: 'space-between' }}>
        <Text variant="micro" tone="lavender">
          {quiz.round + 1} / {quiz.targets.length} · ұпай {quiz.score}
        </Text>
        <GlassButton title="Шығу" variant="ghost" size="sm" onPress={onExit} />
      </Row>
      <Text variant="h3" style={{ marginTop: spacing.sm }}>
        Картада белгіленген «?» нүктесі — қай нысан?
      </Text>
      <View style={{ gap: spacing.sm, marginTop: spacing.md }}>
        {quiz.options.map((o) => {
          const answered = !!quiz.answered;
          const isCorrect = o.id === target.id;
          const picked = quiz.answered === o.id;
          const tone = answered ? (isCorrect ? 'success' : picked ? 'error' : 'muted') : 'neutral';
          return (
            <Chip
              key={o.id}
              label={answered && isCorrect ? `✓ ${o.name}` : answered && picked ? `✗ ${o.name}` : o.name}
              tone={tone}
              onPress={() => onAnswer(o.id)}
              style={{ alignSelf: 'stretch', paddingVertical: 12 }}
            />
          );
        })}
      </View>
      {quiz.answered ? (
        <>
          <Text variant="callout" tone="secondary" style={{ marginTop: spacing.md }}>
            {target.info}
          </Text>
          <GlassButton title="Келесі" full style={{ marginTop: spacing.md }} onPress={onNext} />
        </>
      ) : null}
    </GlassCard>
  );
}
