import Link from "next/link";
import { count } from "@/lib/format";
import type { DeckSummary } from "@/lib/queries";

export function DeckGrid({ decks }: { decks: DeckSummary[] }) {
  return (
    <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {decks.map((deck) => (
        <li key={deck.id} className="min-w-0">
          <DeckCard deck={deck} />
        </li>
      ))}
    </ul>
  );
}

function DeckCard({ deck }: { deck: DeckSummary }) {
  return (
    <Link
      href={`/decks/${deck.id}`}
      className="flex h-full flex-col overflow-hidden rounded-lg border bg-card shadow-xs outline-none transition-colors hover:border-primary/50 focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"
    >
      <span className="line-clamp-2 min-h-17 border-b-2 border-margin-line/70 px-4 pt-3 pb-1.5 leading-6 font-semibold break-words">
        {deck.title}
      </span>
      <span className="flex items-baseline justify-between gap-3 px-4 py-3 text-sm">
        {deck.dueCards > 0 ? (
          <span className="font-semibold text-primary">{deck.dueCards} due</span>
        ) : (
          <span className="text-muted-foreground">Up to date</span>
        )}
        <span className="text-muted-foreground">{count(deck.totalCards, "card")}</span>
      </span>
    </Link>
  );
}
