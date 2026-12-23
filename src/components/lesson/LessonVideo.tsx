/**
 * Lesson video player (expo-video) with glass controls, resume position, playback speed,
 * ±10 s seeking, fullscreen and "watched" detection. Plays the bundled placeholder clip.
 */
import { useEvent, useEventListener } from 'expo';
import { useVideoPlayer, VideoView, type VideoPlayer } from 'expo-video';
import { Expand, Pause, Play, RotateCcw, RotateCw } from 'lucide-react-native';
import React, { useEffect, useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { formatClock } from '@/domain/time';
import { colors, radius, spacing } from '@/theme/tokens';
import { GlassIconButton } from '../glass/GlassIconButton';
import { ProgressBar } from '../glass/GlassProgressIndicator';
import { GlassView } from '../glass/GlassView';
import { Chip, DemoBadge } from '../ui/primitives';
import { Text } from '../ui/Text';

const DEMO_VIDEO = require('../../../assets/video/demo-lesson.mp4');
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
  const player = useVideoPlayer(DEMO_VIDEO, setupPlayer);
  const { isPlaying } = useEvent(player, 'playingChange', { isPlaying: player.playing });
  const time = useEvent(player, 'timeUpdate', { currentTime: 0, currentLiveTimestamp: null, currentOffsetFromLive: null, bufferedPosition: 0 });
  const [rate, setRate] = useState(1);
  const lastSaved = useRef(startAt);
  const restored = useRef(false);

  const current = time?.currentTime ?? 0;
  const duration = player.duration || 30;

  useEffect(() => {
    if (!restored.current && startAt > 0 && player.duration > 0) {
      player.seekBy(Math.min(startAt, player.duration - 1) - player.currentTime);
      restored.current = true;
    }
  }, [player, startAt, time]);

  useEffect(() => {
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
  // and a clip that has not loaded yet reports 0, which would erase the saved position.
  useEffect(
    () => () => {
      const at = player.currentTime ?? 0;
      if (at > 0 && Math.abs(at - lastSaved.current) >= 1) onProgress(at);
    },
    [], // eslint-disable-line react-hooks/exhaustive-deps
  );

  return (
    <View>
      <View style={styles.frame}>
        <VideoView ref={ref} player={player} style={styles.video} contentFit="contain" nativeControls={false} fullscreenOptions={{ enable: true }} />
      </View>
      <GlassView material="control" radius={radius.lg} style={styles.controls}>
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
          <GlassIconButton icon={Expand} label="Толық экран" size={38} onPress={() => ref.current?.enterFullscreen()} />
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
  controls: { marginTop: spacing.md, padding: spacing.md },
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
});
