import { z } from "zod";
import { db } from "@/db";
import { decks, cards } from "@/db/schema";
import { cardSchema } from "@/lib/cards";
import { MAX_CARDS, TITLE_MAX } from "@/lib/limits";
import { getUser, unauthorized } from "@/lib/session";

const createDeckSchema = z.object({
  title: z.string().trim().min(1).max(TITLE_MAX),
  sourceFilename: z.string().max(255).nullish(),
  cards: z.array(cardSchema).min(1).max(MAX_CARDS),
});

export async function POST(req: Request) {
  const user = await getUser();
  if (!user) return unauthorized();

  const parsed = createDeckSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return Response.json({ error: "Invalid deck data." }, { status: 400 });
  }
  const { title, sourceFilename, cards: cardData } = parsed.data;

  const deckId = crypto.randomUUID();
  const now = Date.now();

  try {
    // One transaction: a deck is never saved without its cards.
    await db.batch([
      db.insert(decks).values({ id: deckId, userId: user.id, title, sourceFilename }),
      db.insert(cards).values(
        cardData.map((c, i) => ({
          deckId,
          type: c.type,
          front: c.front,
          back: c.back,
          options: c.type === "basic" ? null : c.options,
          correctIndex: c.type === "basic" ? null : c.correctIndex,
          sourcePage: c.sourcePage,
          createdAt: new Date(now + i), // 1 ms apart: keeps the order the user approved
        }))
      ),
    ]);
  } catch (err) {
    console.error("Saving a deck failed:", err);
    return Response.json({ error: "Failed to save the deck. Try again." }, { status: 500 });
  }

  return Response.json({ deckId });
}
