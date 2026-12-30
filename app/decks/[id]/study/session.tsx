"use client";

import { useCallback, useEffect, useReducer, useRef, useState } from "react";
import { ArrowLeft, Loader2 } from "lucide-react";
import Link from "next/link";
import { toast } from "sonner";
import { CenteredPage } from "@/components/centered-page";
import { Flashcard } from "@/components/flashcard";
import { RatingBar } from "@/components/rating-bar";
import { Button } from "@/components/ui/button";
import { ButtonLink } from "@/components/ui/button-link";
import { Progress } from "@/components/ui/progress";
import { api, errorMessage } from "@/lib/api-client";
import type { StudyCard } from "@/lib/card-types";
import { RATINGS, type Rating } from "@/lib/sm2";
import { allowedRatings, currentCard, isQuiz, startSession, studyReducer } from "@/lib/study-session";
import { QuizCard } from "./quiz-card";
import { Summary, type Mode } from "./summary";

type Load = { status: "loading" } | { status: "error"; message: string } | { status: "ready"; hasMore: boolean };

export function StudySession({ deckId, deckTitle, mode }: { deckId: string; deckTitle: string; mode: Mode }) {
  const [load, setLoad] = useState<Load>({ status: "loading" });
  const [batch, setBatch] = useState(0); // bumping it loads the next due cards
  const [session, dispatch] = useReducer(studyReducer, [], startSession);
  // Ratings are saved one at a time, in order: two for the same card at once
  // would both start from the same schedule and one would be lost.
  const saving = useRef<Promise<unknown>>(Promise.resolve());

  useEffect(() => {
    const controller = new AbortController();
    const query = new URLSearchParams({ deckId, mode });
    saving.current
      .then(() =>
        api<{ cards: StudyCard[]; hasMore: boolean }>(`/api/study?${query}`, { signal: controller.signal })
      )
      .then(({ cards, hasMore }) => {
        dispatch({ type: "start", cards });
        setLoad({ status: "ready", hasMore });
      })
      .catch((e) => {
        if (!controller.signal.aborted) setLoad({ status: "error", message: errorMessage(e) });
      });
    return () => controller.abort();
  }, [deckId, mode, batch]);

  const card = currentCard(session);
  const ratings = allowedRatings(session);

  const flip = () => dispatch({ type: "flip" });
  const next = () => dispatch({ type: "next" });

  const rate = (rating: Rating) => {
    if (!card) return;
    dispatch({ type: "rate", rating });
    saving.current = saving.current.then(() =>
      api("/api/study", { body: { cardId: card.id, rating }, keepalive: true }).catch(() =>
        toast.error("That rating wasn't saved. The card stays due, so you'll see it again.")
      )
    );
  };

  // ── Keyboard: Space/Enter reveal · 1–4 answer, then rate · Enter continues ──
  const onKey = (e: KeyboardEvent) => {
    if (!card || e.repeat || e.ctrlKey || e.metaKey || e.altKey) return;
    // Space and Enter already mean something on a focused button or link.
    const onControl = e.target instanceof Element && e.target.closest("a, button") !== null;

    if (e.key === " " && !onControl) {
      e.preventDefault(); // don't scroll
      flip();
    } else if (e.key === "Enter" && !onControl) {
      if (!session.revealed) flip();
      else if (mode === "practice") next();
      else if (ratings.length === 1) rate(ratings[0]);
    } else if (/^[1-4]$/.test(e.key)) {
      const i = Number(e.key) - 1;
      if (!session.revealed) dispatch({ type: "choose", option: i });
      else if (mode === "due" && ratings.includes(RATINGS[i])) rate(RATINGS[i]);
    }
  };
  useWindowKeydown(onKey);

  if (load.status === "loading") {
    return (
      <CenteredPage className="flex justify-center">
        <Loader2 className="size-8 animate-spin text-muted-foreground" aria-label="Loading cards" />
      </CenteredPage>
    );
  }

  if (load.status === "error") {
    return (
      <CenteredPage className="text-center">
        <h1 className="text-2xl font-bold tracking-tight">Couldn&apos;t load your cards</h1>
        <p className="mt-2 text-muted-foreground">{load.message}</p>
        <div className="mt-6 flex justify-center gap-3">
          <Button
            onClick={() => {
              setLoad({ status: "loading" });
              setBatch((n) => n + 1);
            }}
          >
            Try again
          </Button>
          <ButtonLink href={`/decks/${deckId}`} variant="outline">
            Back to deck
          </ButtonLink>
        </div>
      </CenteredPage>
    );
  }

  if (session.queue.length === 0) {
    return (
      <CenteredPage className="max-w-md text-center">
        <h1 className="text-3xl font-bold tracking-tight">All caught up</h1>
        <p className="mt-3 text-muted-foreground">
          No cards in this deck are due right now. That&apos;s the schedule working: seeing them again
          just before you&apos;d forget is what makes them stick.
        </p>
        <div className="mt-8 flex flex-wrap justify-center gap-3">
          {mode === "due" && (
            <ButtonLink href={`/decks/${deckId}/study?mode=practice`}>Practice anyway</ButtonLink>
          )}
          <ButtonLink href="/decks" variant="outline">
            All decks
          </ButtonLink>
        </div>
      </CenteredPage>
    );
  }

  if (!card) {
    return (
      <Summary
        session={session}
        mode={mode}
        deckId={deckId}
        onContinue={
          load.hasMore
            ? () => {
                setLoad({ status: "loading" });
                setBatch((n) => n + 1);
              }
            : undefined
        }
      />
    );
  }

  return (
    <main className="mx-auto flex w-full max-w-2xl flex-1 flex-col px-4 py-6">
      <h1 className="sr-only">
        {mode === "practice" ? "Practicing" : "Studying"} {deckTitle}
      </h1>
      <div className="flex items-center justify-between gap-4 text-sm text-muted-foreground">
        <Link href={`/decks/${deckId}`} className="flex min-w-0 items-center gap-1.5 hover:text-foreground">
          <ArrowLeft className="size-4 shrink-0" aria-hidden="true" />
          <span className="truncate">{deckTitle}</span>
        </Link>
        <span className="shrink-0 tabular-nums">
          {mode === "practice" && "Practice, "}
          {session.index + 1} of {session.queue.length}
        </span>
      </div>
      <Progress
        className="mt-3"
        value={(session.index / session.queue.length) * 100}
        aria-label="Session progress"
      />

      <div className="flex flex-1 flex-col justify-center gap-6 py-6">
        {isQuiz(card) ? (
          <QuizCard
            question={card.front}
            options={card.options}
            correctIndex={card.correctIndex}
            choice={session.choice}
            onChoose={(option) => dispatch({ type: "choose", option })}
          />
        ) : (
          // The key gives each card a fresh, face-up element. Reusing one would
          // animate it back from "flipped" and flash the next card's answer.
          <Flashcard
            key={session.index}
            front={card.front}
            back={card.back}
            flipped={session.revealed}
            onFlip={flip}
          />
        )}

        <div className="flex min-h-30 flex-col items-center justify-start gap-3 sm:min-h-24">
          {!session.revealed ? (
            isQuiz(card) ? (
              <Hint>
                Pick an answer, or press {card.options.map((_, i) => i + 1).join(", ").replace(/, (\d)$/, " or $1")}.
              </Hint>
            ) : (
              <>
                <Button size="lg" className="w-full sm:w-56" onClick={flip}>
                  Show answer
                </Button>
                <Hint>Try to recall it first. Space flips the card.</Hint>
              </>
            )
          ) : mode === "practice" ? (
            <>
              <Button size="lg" className="w-full sm:w-56" onClick={next}>
                Next card
              </Button>
              <Hint>Enter goes to the next card.</Hint>
            </>
          ) : ratings.length === 1 ? (
            <>
              <Button size="lg" className="w-full sm:w-56" onClick={() => rate(ratings[0])}>
                Continue
              </Button>
              <p className="text-center text-sm text-muted-foreground">
                This one comes back before the session ends.
              </p>
            </>
          ) : (
            <div className="w-full space-y-3">
              <RatingBar card={card} allowed={ratings} onRate={rate} />
              <Hint>
                How well did you know it? Keys {RATINGS.indexOf(ratings[0]) + 1} to 4 also work.
              </Hint>
            </div>
          )}
        </div>
      </div>
    </main>
  );
}

/** Keyboard tips, hidden on touch screens where they're just noise. */
function Hint({ children }: { children: React.ReactNode }) {
  return <p className="text-center text-sm text-muted-foreground pointer-coarse:hidden">{children}</p>;
}

/** Subscribes once and always calls the latest handler. */
function useWindowKeydown(handler: (e: KeyboardEvent) => void) {
  const latest = useRef(handler);
  useEffect(() => {
    latest.current = handler;
  });
  const listener = useCallback((e: KeyboardEvent) => latest.current(e), []);
  useEffect(() => {
    window.addEventListener("keydown", listener);
    return () => window.removeEventListener("keydown", listener);
  }, [listener]);
}
