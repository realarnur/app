/**
 * Full screen for the lesson video in a browser. The same elements are shown full screen in place,
 * so the clip keeps playing and our own controls stay available.
 *
 * 1. The browser's Fullscreen API, turned to landscape where the browser allows it.
 * 2. Where that is refused or missing (the web view inside another app, an embedded page), the
 *    stage covers the page instead: a `popover` sits in the browser's top layer, above the header
 *    and the bottom menu, whatever transforms or clipping its parents have.
 *
 * In a portrait window the stage is turned by 90°, so the clip uses the whole screen either way.
 */
import React, { useCallback, useEffect, useImperativeHandle, useRef, useState } from 'react';
import { StyleSheet, View, useWindowDimensions, type ViewStyle } from 'react-native';
import { useBackClose } from '@/hooks/useBackClose';
import { colors } from '@/theme/tokens';
import type { FullscreenStageProps } from './FullscreenStage';

type LockableOrientation = ScreenOrientation & { lock?: (to: string) => Promise<void> };

/** Android web views report themselves as "; wv)"; their full screen depends on the host app, so it is not relied on. */
const isWebView = () => /; wv\)/.test(navigator.userAgent);

export function FullscreenStage({ ref, full, onChange, children }: FullscreenStageProps) {
  const host = useRef<React.ComponentRef<typeof View>>(null);
  const element = () => host.current as unknown as HTMLElement | null;
  const { width, height } = useWindowDimensions();
  // Holds the stage's place in the page while it is full screen, so the page does not jump.
  const [held, setHeld] = useState<number>();

  const close = useCallback(() => {
    const el = host.current as unknown as HTMLElement | null;
    if (el && document.fullscreenElement === el) {
      document.exitFullscreen().catch(() => undefined);
      return;
    }
    if (el?.hasAttribute('popover')) {
      el.hidePopover();
      el.removeAttribute('popover');
    }
    onChange(false);
  }, [onChange]);

  useImperativeHandle(ref, () => ({
    enter: () => {
      const el = element();
      if (!el) return true;
      const canCover = typeof el.showPopover === 'function';
      const canFill = !!document.fullscreenEnabled && !isWebView();
      if (!canCover && !canFill) return false;
      setHeld(el.offsetHeight);
      const cover = () => {
        if (!canCover || !el.isConnected) return;
        el.setAttribute('popover', 'manual');
        el.showPopover();
        onChange(true);
      };
      if (!canFill) {
        cover();
        return true;
      }
      el.requestFullscreen({ navigationUI: 'hide' }).then(() => {
        onChange(true);
        const orientation = screen.orientation as LockableOrientation | undefined;
        orientation?.lock?.('landscape').catch(() => undefined);
      }, cover);
      return true;
    },
    exit: close,
  }));

  useBackClose(full, close);

  useEffect(() => {
    if (!full) return;
    const onFullscreen = () => {
      if (!document.fullscreenElement) close();
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') close();
    };
    document.addEventListener('fullscreenchange', onFullscreen);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('fullscreenchange', onFullscreen);
      document.removeEventListener('keydown', onKey);
    };
  }, [full, close]);

  const turned: ViewStyle | null =
    height > width
      ? { width: height, height: width, left: (width - height) / 2, top: (height - width) / 2, transform: [{ rotate: '90deg' }] }
      : { width, height, left: 0, top: 0 };

  return (
    <View style={full ? { height: held } : null}>
      <View ref={host} style={full ? styles.host : null}>
        <View style={full ? [styles.stage, turned] : null}>{children}</View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  host: { position: 'fixed' as 'absolute', top: 0, left: 0, width: '100%', height: '100%', overflow: 'hidden', backgroundColor: colors.videoBackdrop },
  stage: { position: 'absolute' },
});
