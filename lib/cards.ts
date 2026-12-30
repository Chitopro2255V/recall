import { z } from "zod";
import type { GeneratedCard } from "./card-types";
import type { Chunk } from "./chunker";
import { BACK_MAX, FRONT_MAX } from "./limits";

const front = z.string().trim().min(1).max(FRONT_MAX);
const back = z.string().trim().min(1).max(BACK_MAX);
const sourcePage = z.number().int().min(0).nullish();

const basicCard = z.object({ type: z.literal("basic"), front, back, sourcePage });

const quizCard = z
  .object({
    type: z.enum(["mc", "tf"]),
    front,
    back,
    options: z.array(z.string().trim().min(1).max(FRONT_MAX)).min(2).max(4),
    correctIndex: z.number().int().min(0),
    sourcePage,
  })
  .refine((c) => c.correctIndex < c.options.length, {
    message: "correctIndex must point at a real option",
  });

/** The one definition of a card that can be saved. */
export const cardSchema = z.union([basicCard, quizCard]);

const hasDistinctOptions = (options: string[]) =>
  new Set(options.map((o) => o.toLowerCase())).size === options.length;

/**
 * Keeps the usable cards from an AI response and drops the rest. The model
 * isn't told about length limits (Gemini's schema doesn't support them), so
 * one oversized answer must not throw away the whole batch.
 */
export function cleanCards(
  cards: GeneratedCard[],
  { startPage, endPage }: Pick<Chunk, "startPage" | "endPage">
): GeneratedCard[] {
  return cards.flatMap((card) => {
    const parsed = cardSchema.safeParse(card);
    if (!parsed.success) return [];
    if (parsed.data.type !== "basic" && !hasDistinctOptions(parsed.data.options)) return [];

    const inRange = card.sourcePage >= startPage && card.sourcePage <= endPage;
    return [{ ...parsed.data, sourcePage: inRange ? card.sourcePage : startPage }];
  });
}

/** Overlapping chunks can produce the same question twice. */
export function dedupeCards(cards: GeneratedCard[]): GeneratedCard[] {
  const seen = new Set<string>();
  return cards.filter((c) => {
    const key = c.front.toLowerCase();
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}
