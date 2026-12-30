"use client";

import { useState } from "react";
import { Flashcard } from "@/components/flashcard";
import { RatingBar } from "@/components/rating-bar";
import { Button } from "@/components/ui/button";
import { formatInterval } from "@/lib/format";
import { NEW_CARD, RATINGS, review, type CardState, type Rating } from "@/lib/sm2";

const CARDS = [
  {
    front: "Who first measured how fast we forget?",
    back: "Hermann Ebbinghaus. In 1885 he published tests he ran on himself with lists of nonsense syllables.",
  },
  {
    front: "Why is recalling an answer better than rereading it?",
    back: "Pulling something out of memory strengthens it. Rereading mostly makes it feel familiar.",
  },
  {
    front: "Rate a new card Good four times in a row. When does it come back?",
    back: "After 1 day, then 6, then 15, then 38. Every success buys a longer break.",
  },
];

/** The real card, the real rating buttons and the real scheduler. */
export function DemoCard() {
  const [index, setIndex] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [states, setStates] = useState<CardState[]>(() => CARDS.map(() => NEW_CARD));
  const [last, setLast] = useState("");

  const card = CARDS[index];

  const rate = (rating: Rating) => {
    const next = review(states[index], rating);
    setStates((prev) => prev.map((s, i) => (i === index ? next : s)));
    setLast(
      rating === "again"
        ? "You'd see that card again this session."
        : `That card would come back in ${formatInterval(next.intervalDays)}.`
    );
    setFlipped(false);
    setIndex((i) => (i + 1) % CARDS.length);
  };

  return (
    <div className="w-full">
      <Flashcard
        key={index}
        front={card.front}
        back={card.back}
        flipped={flipped}
        onFlip={() => setFlipped((f) => !f)}
        className="h-72 sm:h-72"
      />
      <div className="mt-4 min-h-30 sm:min-h-14">
        {flipped ? (
          <RatingBar card={states[index]} allowed={RATINGS} onRate={rate} />
        ) : (
          <Button variant="outline" className="h-14 w-full text-base" onClick={() => setFlipped(true)}>
            Show answer
          </Button>
        )}
      </div>
      <p role="status" className="mt-3 min-h-6 text-center text-sm text-muted-foreground">
        {last || "Try it: flip the card, then rate how well you knew it."}
      </p>
    </div>
  );
}
