import { ButtonLink } from "@/components/ui/button-link";
import { DeckGrid } from "@/components/deck-card";
import { count } from "@/lib/format";
import { countReviews, listDecks } from "@/lib/queries";

export function NoDecks() {
  return (
    <div className="mt-10 rounded-lg border border-dashed border-input p-10 text-center">
      <h2 className="text-xl font-semibold">No decks yet</h2>
      <p className="mt-2 text-muted-foreground">
        Drop in your first PDF and Recall will turn it into a study deck.
      </p>
      <ButtonLink href="/upload" className="mt-5">
        Create your first deck
      </ButtonLink>
    </div>
  );
}

export async function Dashboard({ userId }: { userId: string }) {
  const [decks, reviews] = await Promise.all([listDecks(userId), countReviews(userId)]);
  if (decks.length === 0) return <NoDecks />;

  const totalCards = decks.reduce((n, d) => n + d.totalCards, 0);
  const totalDue = decks.reduce((n, d) => n + d.dueCards, 0);
  // Send people straight into the deck that needs them most.
  const next = decks.reduce((a, b) => (b.dueCards > a.dueCards ? b : a));

  return (
    <div className="mt-8 space-y-12">
      <section className="flex flex-col justify-between gap-6 rounded-lg border bg-card p-6 shadow-xs sm:flex-row sm:items-center sm:p-8">
        {totalDue > 0 ? (
          <>
            <div className="min-w-0">
              <p className="text-2xl font-bold tracking-tight">
                {count(totalDue, "card")} to review today
              </p>
              <p className="mt-1 text-muted-foreground">
                Start with <span className="font-medium text-foreground">{next.title}</span>, which has{" "}
                {next.dueCards} due.
              </p>
            </div>
            <ButtonLink href={`/decks/${next.id}/study`} size="lg" className="px-6">
              Start studying
            </ButtonLink>
          </>
        ) : (
          <div>
            <p className="text-2xl font-bold tracking-tight">You&apos;re up to date</p>
            <p className="mt-1 text-muted-foreground">
              Nothing is due right now. Open a deck to practice without changing its schedule.
            </p>
          </div>
        )}
      </section>

      <section>
        <div className="mb-4 flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1">
          <h2 className="text-xl font-semibold tracking-tight">Your decks</h2>
          <p className="text-sm text-muted-foreground">
            {count(decks.length, "deck")}, {count(totalCards, "card")}, {count(reviews, "review")} so far
          </p>
        </div>
        <DeckGrid decks={decks} />
      </section>
    </div>
  );
}
