import type { Flashcard, FlashcardCategory } from '@/types/models';

export const flashcardCategories: { id: FlashcardCategory; title: string; hint: string }[] = [
  { id: 'dates', title: 'Тарихи даталар', hint: 'Жыл — оқиға' },
  { id: 'persons', title: 'Тарихи тұлғалар', hint: 'Тұлға — еңбегі' },
  { id: 'states', title: 'Мемлекеттер', hint: 'Мемлекет — астана, жылдар' },
  { id: 'terms', title: 'Терминдер', hint: 'Термин — анықтама' },
  { id: 'events', title: 'Тарихи оқиғалар', hint: 'Оқиға — мәні' },
];

/** Two cards from one topic, only to exercise the flashcard screens. The real set comes from the owner's material. */
export const seedFlashcards: Flashcard[] = [
  { id: 'f01', category: 'terms', moduleId: 'm01', front: 'Палеолит', back: 'Көне тас дәуірі — адамзат тарихындағы ең ұзақ кезең.' },
  { id: 'f02', category: 'terms', moduleId: 'm01', front: 'Неолит', back: 'Жаңа тас дәуірі: қыш ыдыс, тегістелген құралдар, өндіруші шаруашылықтың басталуы.' },
];
