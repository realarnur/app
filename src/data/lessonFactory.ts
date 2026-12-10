import type { Lesson } from '@/types/models';

type LessonInput = Omit<Lesson, 'published' | 'releaseAt' | 'passingScore' | 'video' | 'testId' | 'full'> & {
  full?: boolean;
  videoLabel?: string;
};

export function makeLesson(input: LessonInput): Lesson {
  const { videoLabel, full, ...rest } = input;
  return {
    ...rest,
    full: !!full,
    published: true,
    releaseAt: null,
    passingScore: null,
    video: { source: 'demo', durationLabel: videoLabel ?? '0:20', placeholder: true },
    testId: `t-${input.id}`,
  };
}
