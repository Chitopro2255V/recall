import { cn } from "cn";
import { Button } from "@/components/ui/button";
import { formatInterval } from "@/lib/format";
import { RATINGS, review, type CardState, type Rating } from "@/lib/sm2";

export const RATING_STYLE: Record<Rating, { label: string; className: string }> = {
  again: { label: "Again", className: "border-destructive/50 text-destructive hover:text-destructive" },
  hard: { label: "Hard", className: "border-warning/50 text-warning hover:text-warning" },
  good: { label: "Good", className: "border-primary/60 text-primary hover:text-primary" },
  easy: { label: "Easy", className: "border-success/50 text-success hover:text-success" },
};

/** Rating buttons that say when each choice brings the card back. */
export function RatingBar({
  card,
  allowed,
  onRate,
}: {
  card: CardState;
  allowed: readonly Rating[];
  onRate: (rating: Rating) => void;
}) {
  return (
    <div className="grid auto-cols-fr grid-cols-2 gap-2 sm:grid-flow-col sm:grid-cols-none">
      {allowed.map((rating) => (
        <Button
          key={rating}
          variant="outline"
          className={cn("h-14 flex-col gap-0 text-base", RATING_STYLE[rating].className)}
          onClick={() => onRate(rating)}
          aria-keyshortcuts={String(RATINGS.indexOf(rating) + 1)}
        >
          {RATING_STYLE[rating].label}
          <span className="text-xs font-normal text-muted-foreground">
            {rating === "again" ? "this session" : formatInterval(review(card, rating).intervalDays)}
          </span>
        </Button>
      ))}
    </div>
  );
}
