import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Check } from "lucide-react";
import { cn } from "cn";
import { ButtonLink } from "@/components/ui/button-link";
import { count, dueLabel, formatDate } from "@/lib/format";
import { getDeck, listCards } from "@/lib/queries";
import { requireUser } from "@/lib/session";
import { DeleteDeckButton } from "./delete-button";

export const metadata: Metadata = { title: "Deck" };

type DeckCard = Awaited<ReturnType<typeof listCards>>[number];

export default async function DeckPage({ params }: { params: Promise<{ id: string }> }) {
  const user = await requireUser();
  const { id } = await params;

  const [deck, cards] = await Promise.all([getDeck(user.id, id), listCards(user.id, id)]);
  if (!deck) notFound();

  const now = new Date();
  const due = cards.filter((c) => c.status !== "suspended" && c.dueAt <= now).length;
  const studyHref = `/decks/${deck.id}/study`;

  return (
    <main className="mx-auto w-full max-w-3xl flex-1 px-4 py-10">
      <Link href="/decks" className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground">
        <ArrowLeft className="size-4" aria-hidden="true" />
        All decks
      </Link>
      <h1 className="mt-3 text-3xl font-bold tracking-tight break-words">{deck.title}</h1>
      <p className="mt-1 text-muted-foreground">
        {count(cards.length, "card")}, created {formatDate(deck.createdAt)}
      </p>

      <div className="mt-6 flex flex-wrap items-center gap-2">
        {due > 0 && <ButtonLink href={studyHref}>Study {due} due</ButtonLink>}
        <ButtonLink href={`${studyHref}?mode=practice`} variant={due > 0 ? "outline" : "default"}>
          Practice all
        </ButtonLink>
        <div className="ml-auto">
          <DeleteDeckButton deckId={deck.id} deckTitle={deck.title} />
        </div>
      </div>

      <ul className="mt-8 divide-y rounded-lg border bg-card shadow-xs">
        {cards.map((card) => (
          <li key={card.id} className="px-4 py-4 sm:px-5">
            <div className="flex flex-col gap-x-6 gap-y-1 sm:flex-row sm:items-baseline sm:justify-between">
              <p className="min-w-0 font-semibold break-words">{card.front}</p>
              <p className="shrink-0 text-sm text-muted-foreground">
                {dueLabel(card, now)}
                {card.sourcePage ? `, page ${card.sourcePage}` : ""}
              </p>
            </div>
            <Answer card={card} />
          </li>
        ))}
      </ul>
    </main>
  );
}

function Answer({ card }: { card: DeckCard }) {
  if (card.type !== "mc" || !card.options) {
    return <p className="mt-1 text-muted-foreground break-words">{card.back}</p>;
  }
  return (
    <ul className="mt-2 space-y-1">
      {card.options.map((option, i) => {
        const correct = i === card.correctIndex;
        return (
          <li key={i} className={cn("flex gap-2 break-words", !correct && "text-muted-foreground")}>
            <Check
              className={cn("mt-1 size-4 shrink-0 text-success", !correct && "invisible")}
              aria-label={correct ? "Correct answer" : undefined}
              aria-hidden={!correct}
            />
            <span className="min-w-0">{option}</span>
          </li>
        );
      })}
    </ul>
  );
}
