import { and, asc, desc, eq, lte, ne, sql } from "drizzle-orm";
import { db } from "@/db";
import { cards, decks, reviews } from "@/db/schema";

/** A card is due when its date has passed and it isn't suspended. */
export const isDue = and(lte(cards.dueAt, sql`now()`), ne(cards.status, "suspended"));

/** Document order. A deck's cards can share one createdAt, so without the
 *  tie-breakers Postgres reshuffles them every time one is updated. */
export const inDocumentOrder = [asc(cards.createdAt), asc(cards.sourcePage), asc(cards.id)];

/**
 * One query for every deck + per-deck counts. The FILTER clause is
 * conditional aggregation: count only rows matching the condition —
 * the alternative is one extra query per deck (the classic N+1 problem).
 */
export function listDecks(userId: string) {
  return db
    .select({
      id: decks.id,
      title: decks.title,
      createdAt: decks.createdAt,
      totalCards: sql<number>`count(${cards.id})::int`,
      dueCards: sql<number>`(count(${cards.id}) filter (where ${isDue}))::int`,
    })
    .from(decks)
    .leftJoin(cards, eq(cards.deckId, decks.id))
    .where(eq(decks.userId, userId))
    .groupBy(decks.id)
    .orderBy(desc(decks.createdAt));
}

export type DeckSummary = Awaited<ReturnType<typeof listDecks>>[number];

/** Reviews have no userId column — ownership comes from cards → decks. */
export async function countReviews(userId: string) {
  const [row] = await db
    .select({ n: sql<number>`count(*)::int` })
    .from(reviews)
    .innerJoin(cards, eq(reviews.cardId, cards.id))
    .innerJoin(decks, eq(cards.deckId, decks.id))
    .where(eq(decks.userId, userId));
  return row?.n ?? 0;
}

const uuidRe = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** Postgres throws on malformed ids, so check before querying. */
export const isUuid = (id: string) => uuidRe.test(id);

export async function getDeck(userId: string, deckId: string) {
  if (!isUuid(deckId)) return undefined;
  const [deck] = await db
    .select()
    .from(decks)
    .where(and(eq(decks.id, deckId), eq(decks.userId, userId)))
    .limit(1);
  return deck;
}

/** Ownership is checked here too, so this can run in parallel with getDeck. */
export async function listCards(userId: string, deckId: string) {
  if (!isUuid(deckId)) return [];
  return db
    .select({
      id: cards.id,
      type: cards.type,
      front: cards.front,
      back: cards.back,
      options: cards.options,
      correctIndex: cards.correctIndex,
      status: cards.status,
      dueAt: cards.dueAt,
      sourcePage: cards.sourcePage,
    })
    .from(cards)
    .innerJoin(decks, eq(cards.deckId, decks.id))
    .where(and(eq(cards.deckId, deckId), eq(decks.userId, userId)))
    .orderBy(...inDocumentOrder);
}
