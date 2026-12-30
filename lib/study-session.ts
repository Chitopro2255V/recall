import type { StudyCard } from "./card-types";
import { RATINGS, review, type Rating } from "./sm2";

/**
 * The study session as a pure state machine: no React, no network.
 * session.tsx renders it and syncs ratings with the server.
 */
export type SessionState = {
  queue: StudyCard[];
  index: number;
  /** Is the current card's answer visible? */
  revealed: boolean;
  /** Option picked on a quiz card. */
  choice: number | null;
  /** Quiz questions answered right. */
  correct: number;
  tally: Record<Rating, number>;
};

export type SessionAction =
  | { type: "start"; cards: StudyCard[] }
  | { type: "flip" }
  | { type: "choose"; option: number }
  | { type: "rate"; rating: Rating }
  | { type: "next" };

export const startSession = (cards: StudyCard[]): SessionState => ({
  queue: cards,
  index: 0,
  revealed: false,
  choice: null,
  correct: 0,
  tally: { again: 0, hard: 0, good: 0, easy: 0 },
});

/** The card on screen, or undefined once the session is over. */
export const currentCard = (s: SessionState): StudyCard | undefined => s.queue[s.index];

export const isQuiz = (card: StudyCard): card is StudyCard & { options: string[]; correctIndex: number } =>
  card.type !== "basic" && card.options !== null && card.correctIndex !== null;

/** A wrong quiz answer is "again" by definition; a right one never is. */
export function allowedRatings(s: SessionState): Rating[] {
  const card = currentCard(s);
  if (!card || !s.revealed) return [];
  if (!isQuiz(card)) return [...RATINGS];
  return s.choice === card.correctIndex ? ["hard", "good", "easy"] : ["again"];
}

export function studyReducer(s: SessionState, action: SessionAction): SessionState {
  if (action.type === "start") return startSession(action.cards);

  const card = currentCard(s);
  if (!card) return s;
  const advanced = { ...s, index: s.index + 1, revealed: false, choice: null };

  switch (action.type) {
    case "flip":
      return isQuiz(card) ? s : { ...s, revealed: !s.revealed };

    case "choose":
      if (!isQuiz(card) || s.revealed || !(action.option in card.options)) return s;
      return {
        ...s,
        revealed: true,
        choice: action.option,
        correct: s.correct + (action.option === card.correctIndex ? 1 : 0),
      };

    case "rate": {
      const { rating } = action;
      if (!allowedRatings(s).includes(rating)) return s;
      return {
        ...advanced,
        // "Again" cards come back before the session ends.
        queue: rating === "again" ? [...s.queue, { ...card, ...review(card, rating) }] : s.queue,
        tally: { ...s.tally, [rating]: s.tally[rating] + 1 },
      };
    }

    case "next":
      return s.revealed ? advanced : s;
  }
}
