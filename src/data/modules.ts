import type { Course, Module } from '@/types/models';

/** Editable initial curriculum (demonstration — not a verified complete ҰБТ programme). */
/** One topic only, to exercise the app. The real curriculum comes from the owner's material. */
export const seedModules: Module[] = [
  {
    id: 'm01',
    order: 1,
    title: 'Тас дәуірі',
    period: 'шамамен 1 млн – б.з.б. III мыңжылдық',
    description:
      'Қазақстан жеріндегі алғашқы адамдар, палеолит тұрақтары, мезолит пен неолиттегі өзгерістер және энеолиттік Ботай мәдениеті.',
    cover: 'stone',
    lessonIds: ['l01a', 'l01b'],
    examTestId: 't-m01',
    published: true,
  },
];

export const seedCourse: Course = {
  id: 'course-kz-history',
  title: 'Қазақстан тарихы — ҰБТ дайындығы',
  description: 'Курс материалы иесінің деректерінен жүктеледі.',
  moduleIds: seedModules.map((m) => m.id),
};
