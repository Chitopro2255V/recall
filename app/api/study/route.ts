import { z } from "zod";
import { and, asc, eq, ne } from "drizzle-orm";
import { db } from "@/db";
import { decks, cards, reviews } from "@/db/schema";
import { MAX_CARDS, SESSION_SIZE } from "@/lib/limits";
import { inDocumentOrder, isDue, isUuid } from "@/lib/queries";
import { getUser, unauthorized } from "@/lib/session";
import { QUALITY, RATINGS, review as sm2Review } from "@/lib/sm2";

const schedule = {
  ease: cards.ease,
  intervalDays: cards.intervalDays,
  reps: cards.reps,
  lapses: cards.lapses,
};

// ── GET: the study queue ─────────────────────────────────────────
//   ?deckId=...               → due cards only (SM-2 scheduled)
//   ?deckId=...&mode=practice → ALL cards, no schedule impact
export async function GET(req: Request) {
  const user = await getUser();
  if (!user) return unauthorized();

  const params = new URL(req.url).searchParams;
  const deckId = params.get("deckId") ?? "";
  const practice = params.get("mode") === "practice";

  if (!isUuid(deckId)) {
    return Response.json({ error: "Invalid deckId" }, { status: 400 });
  }

  const limit = practice ? MAX_CARDS : SESSION_SIZE;
  const rows = await db
    .select({
      id: cards.id,
      type: cards.type,
      front: cards.front,
      back: cards.back,
      options: cards.options,
      correctIndex: cards.correctIndex,
      ...schedule,
    })
    .from(cards)
    .innerJoin(decks, eq(cards.deckId, decks.id))
    // Ownership via join (IDOR protection, as always).
    // Practice ignores dueAt; scheduled study enforces it.
    .where(
      and(
        eq(decks.id, deckId),
        eq(decks.userId, user.id),
        practice ? ne(cards.status, "suspended") : isDue
      )
    )
    .orderBy(...(practice ? inDocumentOrder : [asc(cards.dueAt), ...inDocumentOrder]))
    .limit(limit + 1); // one extra tells us whether another session is waiting

  return Response.json({ cards: rows.slice(0, limit), hasMore: rows.length > limit });
}

// ── POST: rate a card — SM-2 update + review log ─────────────────
// (practice mode never calls this; that's the whole point)

const ratingSchema = z.object({
  cardId: z.uuid(),
  rating: z.enum(RATINGS),
});

export async function POST(req: Request) {
  const user = await getUser();
  if (!user) return unauthorized();

  const parsed = ratingSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return Response.json({ error: "Invalid rating" }, { status: 400 });
  }
  const { cardId, rating } = parsed.data;

  const [card] = await db
    .select(schedule)
    .from(cards)
    .innerJoin(decks, eq(cards.deckId, decks.id))
    .where(and(eq(cards.id, cardId), eq(decks.userId, user.id)))
    .limit(1);

  if (!card) {
    return Response.json({ error: "Card not found" }, { status: 404 });
  }

  const next = sm2Review(card, rating);

  // One transaction: the schedule and the review log never disagree.
  await db.batch([
    db.update(cards).set({ ...next, status: "review" }).where(eq(cards.id, cardId)),
    db.insert(reviews).values({
      cardId,
      rating: QUALITY[rating],
      intervalAfter: next.intervalDays,
    }),
  ]);

  return Response.json({ nextDueAt: next.dueAt, intervalDays: next.intervalDays });
}
