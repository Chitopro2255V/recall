import { CenteredPage } from "@/components/centered-page";
import { RATING_STYLE } from "@/components/rating-bar";
import { Button } from "@/components/ui/button";
import { ButtonLink } from "@/components/ui/button-link";
import { count } from "@/lib/format";
import { RATINGS } from "@/lib/sm2";
import type { SessionState } from "@/lib/study-session";

export type Mode = "due" | "practice";

/** End of a session: what happened, and what to do next. */
export function Summary({
  session,
  mode,
  deckId,
  onContinue,
}: {
  session: SessionState;
  mode: Mode;
  deckId: string;
  /** Present when more due cards are waiting. */
  onContinue?: () => void;
}) {
  const { tally, queue, correct } = session;
  const quizzes = queue.filter((c) => c.type !== "basic").length;
  const recalled = queue.length - tally.again;

  return (
    <CenteredPage className="max-w-md text-center">
      <h1 className="text-3xl font-bold tracking-tight">
        {mode === "practice" ? "Practice complete" : "Session complete"}
      </h1>

      {mode === "practice" ? (
        <p className="mt-3 text-muted-foreground">
          You went through {count(queue.length, "card")}
          {quizzes > 0 && ` and got ${correct} of ${count(quizzes, "question")} right`}. Practice never
          changes your review schedule.
        </p>
      ) : (
        <>
          <p className="mt-3 text-muted-foreground">
            {count(queue.length, "answer")}, {Math.round((recalled / queue.length) * 100)}% recalled.
          </p>
          <dl className="mt-8 grid grid-cols-4 gap-2">
            {RATINGS.map((rating) => (
              <div key={rating} className={`flex flex-col-reverse rounded-md border bg-card py-3 ${RATING_STYLE[rating].className}`}>
                <dt className="text-sm">{RATING_STYLE[rating].label}</dt>
                <dd className="text-2xl font-bold tabular-nums">{tally[rating]}</dd>
              </div>
            ))}
          </dl>
        </>
      )}

      <div className="mt-8 flex flex-wrap justify-center gap-3">
        {onContinue && <Button onClick={onContinue}>Study more due cards</Button>}
        <ButtonLink href={`/decks/${deckId}`} variant={onContinue ? "outline" : "default"}>
          Back to deck
        </ButtonLink>
        <ButtonLink href="/decks" variant="outline">
          All decks
        </ButtonLink>
      </div>
    </CenteredPage>
  );
}
