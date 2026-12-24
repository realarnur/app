import { router } from 'expo-router';
import { BookOpen, Download as DownloadIcon, FileText, HardDrive, Presentation, Trash2, WifiOff } from 'lucide-react-native';
import React, { useMemo, useState } from 'react';
import { Platform, View } from 'react-native';
import { GlassBottomSheet, GlassButton, GlassCard, GlassIconButton } from '@/components/glass';
import { EmptyState, ListRow, Notice, Row, SectionHeader } from '@/components/ui/primitives';
import { MotionItem } from '@/components/ui/MotionItem';
import { Screen } from '@/components/ui/Screen';
import { Text } from '@/components/ui/Text';
import { formatDateTime } from '@/domain/time';
import { formatBytes, readOffline, removeOffline } from '@/services/offline';
import { useCurrentUserId, useLearning } from '@/store';
import { confirm, toast } from '@/store/ui';
import { colors, spacing } from '@/theme/tokens';
import type { Download, DownloadKind, Lesson } from '@/types/models';

const META: Record<DownloadKind, { label: string; icon: typeof BookOpen }> = {
  lesson: { label: 'Толық сабақ', icon: BookOpen },
  summary: { label: 'Конспект', icon: FileText },
  slides: { label: 'Презентация', icon: Presentation },
  pdf: { label: 'PDF', icon: FileText },
};

export default function Downloads() {
  const userId = useCurrentUserId();
  const all = useLearning((s) => s.downloads);
  const mine = useMemo(() => all.filter((d) => d.userId === userId).sort((a, b) => b.savedAt.localeCompare(a.savedAt)), [all, userId]);
  const total = mine.reduce((s, d) => s + d.sizeBytes, 0);
  const [preview, setPreview] = useState<{ d: Download; data: unknown } | null>(null);

  const open = async (d: Download) => {
    const data = await readOffline(d);
    if (data == null) {
      toast('Файл табылмады — қайта жүктеңіз', 'error');
      return;
    }
    setPreview({ d, data });
  };
  const remove = async (d: Download) => {
    const ok = await confirm({ title: 'Жою', message: `«${d.title}» құрылғыдан жойылсын ба?`, confirmLabel: 'Жою', destructive: true });
    if (!ok) return;
    await removeOffline(d);
    toast('Жойылды', 'info');
  };
  const removeAll = async () => {
    const ok = await confirm({ title: 'Барлығын жою', message: 'Барлық офлайн материалдар жойылады.', confirmLabel: 'Жою', destructive: true });
    if (!ok) return;
    for (const d of mine) await removeOffline(d);
    toast('Офлайн материалдар тазаланды', 'info');
  };

  return (
    <Screen title="Жүктеулер">
      <GlassCard variant="glass">
        <Row gap={spacing.md}>
          <HardDrive size={28} color={colors.accentStrong} />
          <View style={{ flex: 1 }}>
            <Text variant="h3">{formatBytes(total)}</Text>
            <Text variant="caption" tone="secondary">
              {mine.length} материал · {Platform.OS === 'web' ? 'браузер қоймасында' : 'құрылғы жадында'}
            </Text>
          </View>
          {mine.length ? <GlassButton title="Тазалау" variant="ghost" size="sm" onPress={removeAll} /> : null}
        </Row>
      </GlassCard>
      <Notice
        icon={WifiOff}
        tone="muted"
        style={{ marginTop: spacing.md }}
        text="Мәтіндер, конспектілер мен слайдтар офлайн ашылады. Демо бейнеклип қолданбаның ішінде."
      />
      {!mine.length ? (
        <EmptyState
          icon={DownloadIcon}
          title="Жүктеулер жоқ"
          message="Сабақ бетіндегі «Жүктеу» батырмасын басып, материалды офлайн сақтаңыз."
          action={<GlassButton title="Оқуға өту" variant="secondary" onPress={() => router.dismissTo('/study')} />}
        />
      ) : (
        <>
          <SectionHeader title="Сақталғандар" />
          <GlassCard padding={spacing.sm}>
            {mine.map((d) => (
              <MotionItem key={d.id}>
                <ListRow
                  title={d.title}
                  subtitle={`${META[d.kind].label} · ${formatBytes(d.sizeBytes)} · ${formatDateTime(d.savedAt)}`}
                  icon={META[d.kind].icon}
                  iconColor={colors.accentStrong}
                  onPress={() => open(d)}
                  right={<GlassIconButton icon={Trash2} label="Жою" size={34} onPress={() => remove(d)} />}
                />
              </MotionItem>
            ))}
          </GlassCard>
        </>
      )}

      <GlassBottomSheet visible={!!preview} onClose={() => setPreview(null)} title={preview?.d.title} subtitle="Офлайн көшірме" maxHeightRatio={0.85}>
        {preview ? <OfflinePreview kind={preview.d.kind} data={preview.data} refId={preview.d.refId} onClose={() => setPreview(null)} /> : null}
      </GlassBottomSheet>
    </Screen>
  );
}

function OfflinePreview({ kind, data, refId, onClose }: { kind: DownloadKind; data: unknown; refId: string; onClose: () => void }) {
  // A whole lesson is saved together with its module.
  const lesson = ((data as { lesson?: Lesson }).lesson ?? data) as Lesson;
  const summary = lesson.summary;
  return (
    <View style={{ gap: spacing.md }}>
      {kind === 'summary' ? (
        lesson.summary?.essentials?.map((e, i) => (
          <Text key={i} variant="reading">
            • {e}
          </Text>
        ))
      ) : kind === 'slides' ? (
        lesson.slides?.map((s, i) => (
          <GlassCard key={s.id} variant="solid" padding={spacing.md}>
            <Text variant="micro" tone="muted">
              {i + 1}-СЛАЙД
            </Text>
            <Text variant="callout" weight="700">
              {s.title}
            </Text>
            {s.bullets.map((b, j) => (
              <Text key={j} variant="caption" tone="secondary">
                • {b}
              </Text>
            ))}
          </GlassCard>
        ))
      ) : (
        <>
          <Text variant="body" tone="secondary">
            {lesson.intro}
          </Text>
          {lesson.theory?.map((t) => (
            <View key={t.id}>
              <Text variant="h3">{t.heading}</Text>
              {t.paragraphs.map((p, i) => (
                <Text key={i} variant="reading" style={{ marginTop: spacing.sm }}>
                  {p}
                </Text>
              ))}
            </View>
          ))}
          {summary?.essentials?.length ? (
            <View>
              <Text variant="h3">Конспект</Text>
              {summary.essentials.map((e, i) => (
                <Text key={i} variant="reading" style={{ marginTop: spacing.xs }}>
                  • {e}
                </Text>
              ))}
              {summary.dates?.map((d, i) => (
                <Text key={`d${i}`} variant="reading" style={{ marginTop: spacing.xs }}>
                  {d.year}: {d.text}
                </Text>
              ))}
            </View>
          ) : null}
        </>
      )}
      {kind !== 'pdf' ? (
        <GlassButton
          title="Сабақ бетін ашу"
          variant="secondary"
          onPress={() => {
            onClose();
            router.push(`/lesson/${refId}`);
          }}
        />
      ) : null}
    </View>
  );
}
