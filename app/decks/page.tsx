import type { Metadata } from "next";
import { NoDecks } from "@/components/dashboard";
import { DeckGrid } from "@/components/deck-card";
import { listDecks } from "@/lib/queries";
import { requireUser } from "@/lib/session";

export const metadata: Metadata = { title: "Your decks" };

export default async function DecksPage() {
  const user = await requireUser();
  const decks = await listDecks(user.id);

  return (
    <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-10">
      <h1 className="text-3xl font-bold tracking-tight">Your decks</h1>
      {decks.length === 0 ? (
        <NoDecks />
      ) : (
        <div className="mt-8">
          <DeckGrid decks={decks} />
        </div>
      )}
    </main>
  );
}
