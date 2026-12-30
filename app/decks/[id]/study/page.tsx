import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getDeck } from "@/lib/queries";
import { requireUser } from "@/lib/session";
import { StudySession } from "./session";

export const metadata: Metadata = { title: "Study" };

export default async function StudyPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ mode?: string }>;
}) {
  const user = await requireUser();
  const [{ id }, { mode }] = await Promise.all([params, searchParams]);

  const deck = await getDeck(user.id, id);
  if (!deck) notFound();

  const studyMode = mode === "practice" ? "practice" : "due";
  // The key restarts the session when switching between due and practice.
  return <StudySession key={studyMode} deckId={deck.id} deckTitle={deck.title} mode={studyMode} />;
}
