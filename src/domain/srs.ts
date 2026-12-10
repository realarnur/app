/**
 * Basic spaced repetition (Leitner system, 6 boxes).
 * «Білемін» moves a card up one box; «Қайталау қажет» sends it back to box 0.
 */
import type { Flashcard, FlashcardProgress } from '@/types/models';
import { DAY_MS } from './time';

/** Review interval per box, in days. Box 0 = same session (10 minutes). */
export const BOX_INTERVAL_DAYS = [0, 1, 3, 7, 14, 30];
export const MAX_BOX = BOX_INTERVAL_DAYS.length - 1;

export function newProgress(cardId: string, now: number): FlashcardProgress {
  return { cardId, box: 0, dueAt: new Date(now).toISOString(), lastReviewedAt: null, known: 0, again: 0 };
}

export function review(p: FlashcardProgress, knew: boolean, now: number): FlashcardProgress {
  const box = knew ? Math.min(MAX_BOX, p.box + 1) : 0;
  const delay = box === 0 ? 10 * 60_000 : BOX_INTERVAL_DAYS[box] * DAY_MS;
  return {
    ...p,
    box,
    dueAt: new Date(now + delay).toISOString(),
    lastReviewedAt: new Date(now).toISOString(),
    known: p.known + (knew ? 1 : 0),
    again: p.again + (knew ? 0 : 1),
  };
}

export function isDue(p: FlashcardProgress | undefined, now: number): boolean {
  return !p || new Date(p.dueAt).getTime() <= now;
}

/** A card is "difficult" if it was failed more often than recalled or sits in box 0 after a review. */
export function isDifficult(p: FlashcardProgress | undefined): boolean {
  if (!p || !p.lastReviewedAt) return false;
  return p.again > p.known || p.box === 0;
}

export function isMastered(p: FlashcardProgress | undefined): boolean {
  return !!p && p.box >= 3;
}

export type DeckMode = 'due' | 'all' | 'difficult' | 'random';

export function buildDeck(
  cards: Flashcard[],
  progress: Record<string, FlashcardProgress>,
  mode: DeckMode,
  now: number,
  rng: () => number = Math.random,
): Flashcard[] {
  let deck: Flashcard[];
  switch (mode) {
    case 'due':
      deck = cards.filter((c) => isDue(progress[c.id], now));
      deck.sort((a, b) => (progress[a.id]?.box ?? -1) - (progress[b.id]?.box ?? -1));
      return deck;
    case 'difficult':
      return cards.filter((c) => isDifficult(progress[c.id]));
    case 'random': {
      deck = cards.slice();
      for (let i = deck.length - 1; i > 0; i--) {
        const j = Math.floor(rng() * (i + 1));
        [deck[i], deck[j]] = [deck[j], deck[i]];
      }
      return deck;
    }
    default:
      return cards.slice();
  }
}
