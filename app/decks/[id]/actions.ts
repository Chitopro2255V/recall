"use server";

import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import { decks } from "@/db/schema";
import { isUuid } from "@/lib/queries";
import { getUser } from "@/lib/session";

export async function deleteDeck(deckId: string) {
  const user = await getUser();
  if (!user) throw new Error("Unauthorized");
  if (!isUuid(deckId)) throw new Error("Invalid deck");

  await db.delete(decks).where(and(eq(decks.id, deckId), eq(decks.userId, user.id)));
}
