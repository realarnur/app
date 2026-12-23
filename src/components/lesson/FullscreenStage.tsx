/**
 * Full screen for the lesson video. On iOS and Android the system player does it (see
 * `LessonVideo`), so here this is a plain wrapper; `FullscreenStage.web.tsx` has the browser version.
 */
import React from 'react';
import { View } from 'react-native';

export interface FullscreenStageHandle {
  /** Must be called from a press. Resolves to false when the platform's own player should be used. */
  enter: () => boolean;
  exit: () => void;
}

export interface FullscreenStageProps {
  ref?: React.Ref<FullscreenStageHandle>;
  full: boolean;
  onChange: (full: boolean) => void;
  children?: React.ReactNode;
}

export function FullscreenStage({ ref, children }: FullscreenStageProps) {
  React.useImperativeHandle(ref, () => ({ enter: () => false, exit: () => undefined }), []);
  return <View>{children}</View>;
}
