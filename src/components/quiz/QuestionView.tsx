/**
 * Renders any question type and edits a TestResponse. In `review` mode it shows the
 * correct answer, the student's answer and nothing is editable.
 *
 * Types: single, context, image, map (one correct option), multiple (several),
 * matching (pick a right-hand item for each left item), ordering (arrange chronologically).
 */
import { ArrowDown, ArrowUp, Check, X } from 'lucide-react-native';
import React, { useMemo } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import Animated, { ZoomIn } from 'react-native-reanimated';
import { isPairCorrect } from '@/domain/scoring';
import { haptic } from '@/services/haptics';
import { useContent } from '@/store';
import { useReduceMotion } from '@/theme/a11y';
import { useTone } from '@/theme/tone';
import { colors, fade, ink, radius, soft, spacing } from '@/theme/tokens';
import type { ID, Question, TestResponse } from '@/types/models';
import { GlassIconButton } from '../glass/GlassIconButton';
import { Illustration } from '../illustrations/Illustration';
import { SchematicMap } from '../map/SchematicMap';
import { Chip } from '../ui/primitives';
import { Text } from '../ui/Text';

export const questionTypeLabel: Record<Question['type'], string> = {
  single: 'Бір жауапты',
  multiple: 'Бірнеше жауапты',
  context: 'Мәтінмен жұмыс',
  image: 'Суретпен жұмыс',
  map: 'Картамен жұмыс',
  matching: 'Сәйкестендіру',
  ordering: 'Хронологиялық рет',
};

export interface QuestionViewProps {
  question: Question;
  /** Display order of options / items for this session. */
  order?: ID[];
  response?: TestResponse;
  onChange?: (r: TestResponse) => void;
  review?: boolean;
  /** Show the explanation block (review mode). */
  showExplanation?: boolean;
}

const LETTERS = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H'];

export function QuestionView({ question: q, order, response, onChange, review, showExplanation = review }: QuestionViewProps) {
  const tone = useTone();
  const maps = useContent((s) => s.maps);
  const map = q.map ? maps.find((m) => m.id === q.map!.mapId) : undefined;

  return (
    <View>
      {q.type !== 'single' || q.points > 1 ? (
        <View style={{ flexDirection: 'row', gap: spacing.sm, marginBottom: spacing.md, flexWrap: 'wrap' }}>
          {q.type !== 'single' ? <Chip label={questionTypeLabel[q.type]} size="sm" tone="accent" /> : null}
          {q.points > 1 ? <Chip label={`${q.points} балл`} size="sm" tone="muted" /> : null}
        </View>
      ) : null}

      {q.context ? (
        <View style={[styles.context, { backgroundColor: tone.soft, borderLeftColor: tone.accent }]}>
          <Text variant="micro" tone="accentStrong" style={{ marginBottom: 6 }}>
            ДЕРЕККӨЗ ҮЗІНДІСІ
          </Text>
          <Text variant="reading" style={{ fontStyle: 'italic' }}>
            {q.context}
          </Text>
        </View>
      ) : null}
      {q.illustration ? <Illustration name={q.illustration} height={170} style={{ marginBottom: spacing.lg }} /> : null}
      {map && q.map ? (
        <View style={{ marginBottom: spacing.lg }}>
          <SchematicMap map={map} mysteryMarkerId={q.map.markerId} showLabels={false} height={220} />
          <Text variant="micro" tone="muted" style={{ marginTop: 4 }}>
            Схемалық карта · шекаралар шамамен көрсетілген
          </Text>
        </View>
      ) : null}

      <Text variant="h3" style={{ marginBottom: spacing.lg }} accessibilityRole="header">
        {q.prompt}
      </Text>

      {q.type === 'matching' ? (
        <MatchingInput q={q} order={order} response={response} onChange={onChange} review={review} />
      ) : q.type === 'ordering' ? (
        <OrderingInput q={q} order={order} response={response} onChange={onChange} review={review} />
      ) : (
        <OptionsInput q={q} order={order} response={response} onChange={onChange} review={review} />
      )}

      {showExplanation ? (
        <View style={[styles.explanation, { backgroundColor: fade(tone.accent, 0.12), borderColor: fade(tone.accent, 0.3) }]}>
          <Text variant="micro" tone="accentStrong" style={{ marginBottom: 4 }}>
            ТҮСІНДІРМЕ
          </Text>
          <Text variant="callout">{q.explanation}</Text>
        </View>
      ) : null}
    </View>
  );
}

function OptionsInput({ q, order, response, onChange, review }: Omit<QuestionViewProps, 'question'> & { q: Question }) {
  const tone = useTone();
  const options = useMemo(() => {
    const byId = new Map((q.options ?? []).map((o) => [o.id, o]));
    const ids = order?.length ? order : (q.options ?? []).map((o) => o.id);
    return ids.map((id) => byId.get(id)).filter((o): o is NonNullable<typeof o> => !!o);
  }, [q.options, order]);
  const multi = q.type === 'multiple';
  const selected = response?.selectedOptionIds ?? [];
  const correct = new Set(q.correctOptionIds ?? []);
  const reduceMotion = useReduceMotion();

  return (
    <View style={{ gap: spacing.sm }} accessibilityRole={multi ? undefined : 'radiogroup'}>
      {multi && !review ? (
        <Text variant="caption" tone="secondary" style={{ marginBottom: 2 }}>
          Барлық дұрыс жауаптарды белгілеңіз
        </Text>
      ) : null}
      {options.map((o, i) => {
        const isSel = selected.includes(o.id);
        const isCorrect = correct.has(o.id);
        let border: string = ink(0.12);
        let bg: string = tone.card;
        if (review) {
          if (isCorrect) {
            border = colors.success;
            bg = soft.success;
          } else if (isSel) {
            border = colors.error;
            bg = soft.error;
          }
        } else if (isSel) {
          border = tone.accent;
          bg = tone.soft;
        }
        return (
          <Pressable
            key={o.id}
            disabled={review}
            onPress={() => {
              haptic.selection();
              const next = multi ? (isSel ? selected.filter((x) => x !== o.id) : [...selected, o.id]) : [o.id];
              onChange?.({ questionId: q.id, selectedOptionIds: next });
            }}
            accessibilityRole={multi ? 'checkbox' : 'radio'}
            accessibilityState={{ checked: isSel, disabled: review }}
            accessibilityLabel={`${LETTERS[i]}. ${o.text}${review ? (isCorrect ? ', дұрыс жауап' : isSel ? ', сіздің қате жауабыңыз' : '') : ''}`}
            style={({ pressed }) => [styles.option, { borderColor: border, backgroundColor: bg }, pressed && !review && { opacity: 0.85 }]}
            testID={`option-${i}`}
          >
            {/* Re-mounts when the choice flips, so a newly picked letter pops in. */}
            <Animated.View
              key={isSel ? 'on' : 'off'}
              entering={isSel && !review && !reduceMotion ? ZoomIn.duration(200) : undefined}
              style={[styles.letter, isSel && !review && { backgroundColor: tone.accent, borderColor: tone.accent }, multi && { borderRadius: 7 }]}
            >
              {review && isCorrect ? (
                <Check size={14} color={colors.success} strokeWidth={3} />
              ) : review && isSel ? (
                <X size={14} color={colors.error} strokeWidth={3} />
              ) : (
                <Text variant="micro" color={isSel && !review ? tone.onAccent : colors.textSecondary}>
                  {LETTERS[i]}
                </Text>
              )}
            </Animated.View>
            <Text variant="callout" style={{ flex: 1 }}>
              {o.text}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

function MatchingInput({ q, order, response, onChange, review }: Omit<QuestionViewProps, 'question'> & { q: Question }) {
  const tone = useTone();
  const pairs = q.pairs ?? [];
  const rightOrder = order?.length ? order : pairs.map((p) => p.id);
  const rights = rightOrder.map((id) => pairs.find((p) => p.id === id)).filter((p): p is NonNullable<typeof p> => !!p);
  const matching = response?.matching ?? {};
  const used = new Set(Object.values(matching));
  const [active, setActive] = React.useState<ID | null>(pairs[0]?.id ?? null);

  return (
    <View style={{ gap: spacing.md }}>
      {!review ? (
        <Text variant="caption" tone="secondary">
          Сол жақтағы элементті таңдап, оған сәйкес жауапты басыңыз
        </Text>
      ) : null}
      {pairs.map((p, i) => {
        const chosen = matching[p.id];
        const chosenText = chosen ? pairs.find((x) => x.id === chosen)?.right : null;
        const ok = isPairCorrect(pairs, p.id, chosen);
        const isActive = active === p.id && !review;
        return (
          <Pressable
            key={p.id}
            disabled={review}
            onPress={() => setActive(p.id)}
            style={[
              styles.matchRow,
              isActive && { borderColor: tone.accent, backgroundColor: fade(tone.accent, 0.16) },
              review && { borderColor: ok ? colors.success : colors.error },
            ]}
            accessibilityRole="button"
            accessibilityLabel={`${i + 1}. ${p.left}. ${chosenText ? `Таңдалғаны: ${chosenText}` : 'Таңдалмаған'}`}
          >
            <Text variant="callout" weight="600" style={{ flex: 1 }}>
              {i + 1}. {p.left}
            </Text>
            <View style={[styles.matchSlot, chosenText && { borderStyle: 'solid', borderColor: fade(tone.accent, 0.5) }]}>
              <Text variant="caption" tone={chosenText ? 'primary' : 'muted'} numberOfLines={2}>
                {chosenText ?? '— таңдаңыз —'}
              </Text>
            </View>
            {review ? ok ? <Check size={16} color={colors.success} /> : <X size={16} color={colors.error} /> : null}
          </Pressable>
        );
      })}
      {review ? (
        <View style={{ gap: 4 }}>
          <Text variant="micro" tone="success">
            ДҰРЫС СӘЙКЕСТІК
          </Text>
          {pairs.map((p, i) => (
            <Text key={p.id} variant="caption" tone="secondary">
              {i + 1}. {p.left} → {p.right}
            </Text>
          ))}
        </View>
      ) : (
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm, marginTop: spacing.xs }}>
          {rights.map((r) => (
            <Chip
              key={r.id}
              label={r.right}
              tone={used.has(r.id) ? 'muted' : 'neutral'}
              onPress={() => {
                if (!active) return;
                haptic.selection();
                const next: Record<ID, ID> = {};
                for (const [l, rr] of Object.entries(matching)) if (rr !== r.id && l !== active) next[l] = rr;
                next[active] = r.id;
                onChange?.({ questionId: q.id, matching: next });
                const nextEmpty = pairs.find((p) => !next[p.id]);
                setActive(nextEmpty?.id ?? active);
              }}
            />
          ))}
        </View>
      )}
    </View>
  );
}

function OrderingInput({ q, order, response, onChange, review }: Omit<QuestionViewProps, 'question'> & { q: Question }) {
  const tone = useTone();
  const items = q.orderItems ?? [];
  const current = response?.order ?? order ?? items.map((i) => i.id);
  const byId = new Map(items.map((i) => [i.id, i]));
  const move = (idx: number, dir: -1 | 1) => {
    const j = idx + dir;
    if (j < 0 || j >= current.length) return;
    const next = current.slice();
    [next[idx], next[j]] = [next[j], next[idx]];
    haptic.selection();
    onChange?.({ questionId: q.id, order: next });
  };
  return (
    <View style={{ gap: spacing.sm }}>
      {!review ? (
        <Text variant="caption" tone="secondary">
          Оқиғаларды ертеден кешке қарай реттеңіз (жебелерді басыңыз)
        </Text>
      ) : null}
      {current.map((id, idx) => {
        const it = byId.get(id);
        if (!it) return null;
        const ok = review ? items[idx]?.id === id : undefined;
        return (
          <View key={id} style={[styles.orderRow, review && { borderColor: ok ? colors.success : colors.error }]} accessibilityLabel={`${idx + 1}-орын: ${it.text}`}>
            <View style={[styles.orderIdx, { backgroundColor: fade(tone.accent, 0.25) }]}>
              <Text variant="caption" weight="700">
                {idx + 1}
              </Text>
            </View>
            <Text variant="callout" style={{ flex: 1 }}>
              {it.text}
            </Text>
            {!review ? (
              <View style={{ flexDirection: 'row', gap: 6 }}>
                <GlassIconButton icon={ArrowUp} label="Жоғары жылжыту" size={34} onPress={() => move(idx, -1)} disabled={idx === 0} />
                <GlassIconButton icon={ArrowDown} label="Төмен жылжыту" size={34} onPress={() => move(idx, 1)} disabled={idx === current.length - 1} />
              </View>
            ) : ok ? (
              <Check size={16} color={colors.success} />
            ) : (
              <X size={16} color={colors.error} />
            )}
          </View>
        );
      })}
      {review ? (
        <View style={{ gap: 2, marginTop: spacing.xs }}>
          <Text variant="micro" tone="success">
            ДҰРЫС РЕТ
          </Text>
          {items.map((it, i) => (
            <Text key={it.id} variant="caption" tone="secondary">
              {i + 1}. {it.text}
            </Text>
          ))}
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  context: {
    padding: spacing.lg,
    borderRadius: radius.md,
    borderLeftWidth: 3,
    marginBottom: spacing.lg,
  },
  option: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    padding: spacing.md,
    minHeight: 54,
    borderRadius: radius.md,
    borderWidth: 1.5,
  },
  letter: {
    width: 28,
    height: 28,
    borderRadius: 14,
    borderWidth: 1.5,
    borderColor: ink(0.22),
    alignItems: 'center',
    justifyContent: 'center',
  },
  explanation: {
    marginTop: spacing.lg,
    padding: spacing.lg,
    borderRadius: radius.md,
    borderWidth: 1,
  },
  matchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    padding: spacing.md,
    borderRadius: radius.md,
    borderWidth: 1.5,
    borderColor: ink(0.12),
    backgroundColor: ink(0.04),
  },
  matchSlot: {
    flex: 1,
    minHeight: 38,
    justifyContent: 'center',
    paddingHorizontal: spacing.sm,
    borderRadius: radius.sm,
    borderWidth: 1,
    borderStyle: 'dashed',
    borderColor: ink(0.2),
  },
  orderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    padding: spacing.md,
    borderRadius: radius.md,
    borderWidth: 1.5,
    borderColor: ink(0.12),
    backgroundColor: ink(0.04),
  },
  orderIdx: { width: 28, height: 28, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
});
