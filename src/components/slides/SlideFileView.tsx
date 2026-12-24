/** Shows an uploaded presentation: a page with arrows inside the lesson, and a full-screen mode. */
import { ChevronLeft, ChevronRight, Expand } from 'lucide-react-native';
import React, { lazy, Suspense, useCallback, useRef, useState } from 'react';
import { ActivityIndicator, Modal, Platform, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useBackClose } from '@/hooks/useBackClose';
import { readSlideFile } from '@/services/slideFiles';
import { colors, radius, spacing } from '@/theme/tokens';
import type { SlideFile } from '@/types/models';
import { GlassIconButton } from '../glass/GlassIconButton';
import { Notice } from '../ui/primitives';
import { SectionBody } from '../ui/SectionBody';
import { Text } from '../ui/Text';
import type { SlideDeckProps } from './SlideDeck';

// The PDF and PPTX engines are large, so they load only when a presentation is opened.
const SlideDeck = lazy(() => import('./SlideDeck'));

type Problem = Parameters<SlideDeckProps['onError']>[0];

const PROBLEM: Record<Problem, string> = {
  missing: 'Слайд файлы бұл құрылғыда жоқ. Мұғалім оны осы құрылғыда қайта жүктеуі керек.',
  broken: 'Файл ашылмады. Слайдты PDF етіп сақтап, қайта жүктеп көріңіз.',
  password: 'Файл құпиясөзбен қорғалған. Құпиясөзін алып тастап, қайта жүктеңіз.',
};

/** The native web view receives long files in parts; a multiple of 4 keeps each base64 part valid. */
const PART_CHARS = 1_000_000;

function Deck({ file, ...rest }: Omit<SlideDeckProps, 'load' | 'kind' | 'dom'> & { file: SlideFile }) {
  const body = useRef<Promise<string | ArrayBuffer | null> | null>(null);
  const load = useCallback(
    async (part: number) => {
      if (part === 0) body.current = readSlideFile(file.id);
      const data = await body.current;
      const piece = typeof data === 'string' ? data.slice(part * PART_CHARS, (part + 1) * PART_CHARS) || null : part === 0 ? (data ?? null) : null;
      if (piece === null) body.current = null;
      return piece;
    },
    [file.id],
  );
  return (
    <Suspense fallback={null}>
      <SlideDeck kind={file.kind} load={load} dom={{ style: styles.fill, scrollEnabled: false }} {...rest} />
    </Suspense>
  );
}

export function SlideFullScreen({ file, page = 0, onPage, onClose }: { file: SlideFile; page?: number; onPage?: (page: number) => void; onClose: () => void }) {
  const insets = useSafeAreaInsets();
  const [at, setAt] = useState(page);
  const [ready, setReady] = useState(false);
  const [problem, setProblem] = useState<Problem | null>(null);
  useBackClose(true, onClose);
  return (
    <Modal visible animationType="fade" onRequestClose={onClose} statusBarTranslucent navigationBarTranslucent supportedOrientations={['portrait', 'landscape']}>
      <View style={[styles.full, { paddingTop: insets.top, paddingBottom: insets.bottom, paddingLeft: insets.left, paddingRight: insets.right }]}>
        {problem ? (
          <View style={styles.center}>
            <Notice tone="error" text={PROBLEM[problem]} />
            <GlassIconButton icon={ChevronLeft} label="Артқа" onPress={onClose} style={{ marginTop: spacing.lg }} />
          </View>
        ) : (
          <View style={{ flex: 1 }}>
            <Deck
              file={file}
              page={at}
              full
              onReady={async () => setReady(true)}
              onError={async (p) => setProblem(p)}
              onPage={async (p) => {
                setAt(p);
                onPage?.(p);
              }}
              onClose={async () => onClose()}
            />
            {ready ? null : <Loading />}
          </View>
        )}
      </View>
    </Modal>
  );
}

function Loading() {
  return (
    <View style={[StyleSheet.absoluteFill, styles.loading]}>
      <ActivityIndicator color={colors.accent} />
      <Text variant="caption" tone="secondary">
        Слайд ашылып жатыр…
      </Text>
    </View>
  );
}

/** `visible` is false while another section of the lesson is open: the file loads on the first visit. */
export function SlideFileView({ file, visible, onFinished }: { file: SlideFile; visible: boolean; onFinished: () => void }) {
  const [started, setStarted] = useState(visible);
  const [page, setPage] = useState(0);
  const [info, setInfo] = useState<{ count: number; ratio: number } | null>(null);
  const [full, setFull] = useState(false);
  const [problem, setProblem] = useState<Problem | null>(null);
  if (visible && !started) setStarted(true);
  if (!started) return null;
  if (problem) return <Notice tone="error" text={PROBLEM[problem]} />;

  const count = info?.count ?? 0;
  const show = (n: number) => {
    setPage(n);
    if (n === count - 1) onFinished();
  };
  return (
    <SectionBody tone="slides">
      <View style={[styles.frame, { aspectRatio: info?.ratio ?? 16 / 9 }]}>
        <Deck
          file={file}
          page={page}
          onReady={async (n, ratio) => {
            setInfo({ count: n, ratio });
            if (n === 1) onFinished();
          }}
          onError={async (p) => setProblem(p)}
          onPage={async (n) => show(n)}
          onOpen={async () => setFull(true)}
        />
        {info ? null : <Loading />}
      </View>
      <View style={styles.nav}>
        <GlassIconButton icon={ChevronLeft} label="Алдыңғы слайд" onPress={() => show(page - 1)} disabled={page === 0} />
        <Text variant="callout" weight="600" testID="slide-file-counter">
          {info ? `${page + 1} / ${count}` : '…'}
        </Text>
        <GlassIconButton icon={ChevronRight} label="Келесі слайд" onPress={() => show(page + 1)} disabled={page >= count - 1} testID="slide-file-next" />
        <GlassIconButton icon={Expand} label="Толық экран" onPress={() => setFull(true)} disabled={!info} testID="slide-file-full" />
      </View>
      {full ? <SlideFullScreen file={file} page={page} onPage={show} onClose={() => setFull(false)} /> : null}
    </SectionBody>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1, backgroundColor: 'transparent' },
  frame: { width: '100%', borderRadius: radius.md, overflow: 'hidden', backgroundColor: colors.card, ...(Platform.OS === 'web' ? { display: 'flex' } : null) },
  loading: { alignItems: 'center', justifyContent: 'center', gap: spacing.sm, pointerEvents: 'none' },
  nav: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: spacing.lg, marginTop: spacing.md },
  full: { flex: 1, backgroundColor: colors.videoBackdrop },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: spacing.xl },
});
