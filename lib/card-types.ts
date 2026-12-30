import type { CardState } from "./sm2";

export type CardType = "basic" | "mc" | "tf";

/** What the user can ask the AI to generate. */
export type GenerationMode = "flashcard" | "quiz" | "tf";

/** Unified shape for all three card types — generation, review and
 *  saving all speak this one language. */
export type GeneratedCard = {
  type: CardType;
  front: string;
  back: string;
  options?: string[];
  correctIndex?: number;
  sourcePage: number;
};

/** A saved card as the study screen receives it. */
export type StudyCard = CardState & {
  id: string;
  type: string;
  front: string;
  back: string;
  options: string[] | null;
  correctIndex: number | null;
};
