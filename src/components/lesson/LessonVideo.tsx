/**
 * Lesson video player (expo-video) with glass controls, resume position, playback speed,
 * ±10 s seeking, full screen (`FullscreenStage` in a browser, the system player on phones) and "watched" detection. Plays the bundled placeholder clip.
 */
import { useEvent, useEventListener } from 'expo';
import { useVideoPlayer, VideoView, type VideoPlayer } from 'expo-video';
import { Expand, Minimize2, Pause, Play, RotateCcw, RotateCw } from 'lucide-react-native';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { useFocusEffect } from 'expo-router';
import { formatClock } from '@/domain/time';
import { toast } from '@/store/ui';
import { colors, radius, spacing } from '@/theme/tokens';
import { GlassIconButton } from '../glass/GlassIconButton';
import { ProgressBar } from '../glass/GlassProgressIndicator';
import { GlassView } from '../glass/GlassView';
import { Chip, DemoBadge } from '../ui/primitives';
import { Text } from '../ui/Text';
import { FullscreenStage, type FullscreenStageHandle } from './FullscreenStage';

const DEMO_VIDEO = require('../../../assets/video/demo-lesson.mp4');
/** In full screen the controls slip away this long after the last tap while the clip plays. */
const HIDE_CONTROLS_MS = 3000;
const SPEEDS = [0.75, 1, 1.25, 1.5, 2];

/* expo-video players are imperative native objects configured by property assignment. */
function setupPlayer(p: VideoPlayer) {
  p.timeUpdateEventInterval = 1;
  p.loop = false;
}

export interface LessonVideoProps {
  startAt: number;
  durationLabel: string;
  watched: boolean;
  onProgress: (sec: number) => void;
  onWatched: () => void;
}

export function LessonVideo({ startAt, durationLabel, watched, onProgress, onWatched }: LessonVideoProps) {
  const ref = useRef<VideoView>(null);
  const stage = useRef<FullscreenStageHandle>(null);
  const player = useVideoPlayer(DEMO_VIDEO, setupPlayer);
  const { isPlaying } = useEvent(player, 'playingChange', { isPlaying: player.playing });
  const time = useEvent(player, 'timeUpdate', { currentTime: 0, currentLiveTimestamp: null, currentOffsetFromLive: null, bufferedPosition: 0 });
  const [rate, setRate] = useState(1);
  // `full`: our own full screen (browser). `system`: the phone's player, which brings its own controls.
  const [full, setFull] = useState(false);
  const [system, setSystem] = useState(false);
  const [controls, setControls] = useState(true);
  const [touched, setTouched] = useState(0);
  useEffect(() => {
    if (!full || !isPlaying || !controls) return;
    const t = setTimeout(() => setControls(false), HIDE_CONTROLS_MS);
    return () => clearTimeout(t);
  }, [full, isPlaying, controls, touched]);
  const onFullChange = useCallback((on: boolean) => {
    setFull(on);
    setControls(true);
  }, []);
  // The clip must not keep talking under a page that covers this one.
  useFocusEffect(
    useCallback(
      () => () => {
        try {
          player.pause();
        } catch {
          // Leaving the lesson for good has already released the player.
        }
      },
      [player],
    ),
  );
  const lastSaved = useRef(startAt);
  const latest = useRef(0);
  const restored = useRef(false);

  const current = time?.currentTime ?? 0;
  const duration = player.duration || 30;

  // Resume once, as soon as the clip is loaded. `startAt` also changes while the clip plays (every
  // saved position comes back through it), and that must not seek.
  useEffect(() => {
    if (restored.current || !(player.duration > 0)) return;
    restored.current = true;
    if (startAt > 0 && player.currentTime < 1) player.seekBy(Math.min(startAt, player.duration - 1) - player.currentTime);
  }, [player, startAt, time]);

  useEffect(() => {
    latest.current = current;
    if (Math.abs(current - lastSaved.current) >= 5) {
      lastSaved.current = current;
      onProgress(current);
    }
    if (!watched && duration > 0 && current / duration >= 0.9) onWatched();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [current]);

  useEventListener(player, 'playToEnd', () => {
    onProgress(0);
    lastSaved.current = player.currentTime;
    if (!watched) onWatched();
  });

  // Leaving the section saves the position, but only if it moved: saving updates every open page,
  // and a clip that has not loaded yet reports 0, which would erase the saved position. The player
  // itself may be released by now, so the last reported time is used.
  useEffect(
    () => () => {
      const at = latest.current;
      if (at > 0 && Math.abs(at - lastSaved.current) >= 1) onProgress(at);
    },
    [], // eslint-disable-line react-hooks/exhaustive-deps
  );

  return (
    <View>
      <FullscreenStage ref={stage} full={full} onChange={onFullChange}>
        <View style={full ? styles.frameFull : styles.frame}>
          <VideoView
            ref={ref}
            player={player}
            style={styles.video}
            contentFit="contain"
            nativeControls={system}
            fullscreenOptions={{ enable: true, orientation: 'landscape' }}
            onFullscreenEnter={() => setSystem(true)}
            onFullscreenExit={() => setSystem(false)}
          />
          {full ? (
            <Pressable
              style={StyleSheet.absoluteFill}
              onPress={() => setControls((c) => !c)}
              accessibilityRole="button"
              accessibilityLabel={controls ? 'Басқару батырмаларын жасыру' : 'Басқару батырмаларын көрсету'}
              testID="video-surface"
            />
          ) : null}
        </View>
        <GlassView
          material={full ? 'panel' : 'control'}
          radius={radius.lg}
          style={[styles.controls, full && styles.controlsFull, full && !controls && styles.gone]}
          onTouchStart={() => setTouched((n) => n + 1)}
        >
          <View style={styles.row}>
            <GlassIconButton icon={RotateCcw} label="10 секунд артқа" size={38} onPress={() => player.seekBy(-10)} />
            <GlassIconButton
              icon={isPlaying ? Pause : Play}
              label={isPlaying ? 'Тоқтату' : 'Ойнату'}
              size={50}
              active
              onPress={() => (isPlaying ? player.pause() : player.play())}
              testID="video-play"
            />
            <GlassIconButton icon={RotateCw} label="10 секунд алға" size={38} onPress={() => player.seekBy(10)} />
            <View style={{ flex: 1 }} />
            <Chip
              label={`${rate}×`}
              onPress={() => {
                const next = SPEEDS[(SPEEDS.indexOf(rate) + 1) % SPEEDS.length];
                // eslint-disable-next-line react-hooks/immutability -- expo-video player rate is set by assignment
                player.playbackRate = next;
                setRate(next);
              }}
            />
            <GlassIconButton
              icon={full ? Minimize2 : Expand}
              label={full ? 'Толық экраннан шығу' : 'Толық экран'}
              size={38}
              onPress={() => {
                if (full) stage.current?.exit();
                else if (!stage.current?.enter()) ref.current?.enterFullscreen().catch(() => toast('Бұл құрылғыда толық экран ашылмады', 'error'));
              }}
              testID="video-fullscreen"
            />
          </View>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.sm, marginTop: spacing.md }}>
            <Text variant="micro" tone="secondary" style={{ fontVariant: ['tabular-nums'] }}>
              {formatClock(current)}
            </Text>
            <ProgressBar value={current / duration} height={5} style={{ flex: 1 }} accessibilityLabel="Бейне барысы" />
            <Text variant="micro" tone="secondary" style={{ fontVariant: ['tabular-nums'] }}>
              {formatClock(duration)}
            </Text>
          </View>
        </GlassView>
      </FullscreenStage>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.sm, marginTop: spacing.md, flexWrap: 'wrap' }}>
        <DemoBadge label="Демо бейне" />
        <Text variant="caption" tone="muted" style={{ flex: 1 }}>
          Орын толтырғыш клип. Нақты сабақтың ұзақтығы: {durationLabel}.
        </Text>
        {watched ? <Chip label="Көрілді" tone="success" size="sm" /> : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  // Explicit size: on web a <video> with only inset:0 keeps its intrinsic 960×540 size.
  video: { ...StyleSheet.absoluteFill, width: '100%', height: '100%' },
  frame: { aspectRatio: 16 / 9, borderRadius: radius.lg, overflow: 'hidden', backgroundColor: colors.videoBackdrop, borderWidth: 1, borderColor: colors.border },
  frameFull: { flex: 1, backgroundColor: colors.videoBackdrop },
  controlsFull: { position: 'absolute', left: spacing.xxl, right: spacing.xxl, bottom: spacing.xl, marginTop: 0 },
  gone: { display: 'none' },
  controls: { marginTop: spacing.md, padding: spacing.md },
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
});
