"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Trash2 } from "lucide-react";
import { cn } from "cn";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { api, errorMessage } from "@/lib/api-client";
import type { CardType, GeneratedCard } from "@/lib/card-types";
import { count } from "@/lib/format";
import { BACK_MAX, FRONT_MAX, TITLE_MAX } from "@/lib/limits";
import { useLeaveWarning } from "./use-leave-warning";

/** A card being edited. The id keeps React's inputs matched after a delete. */
type Draft = GeneratedCard & { id: number };

const FRONT_LABEL: Record<CardType, string> = { basic: "Question", mc: "Question", tf: "Statement" };

const isComplete = (c: Draft) =>
  Boolean(c.front.trim()) &&
  (c.type === "basic"
    ? Boolean(c.back.trim())
    : c.correctIndex !== undefined && (c.options ?? []).every((o) => o.trim()));

/** The answer of a quiz card is derived from its options, never typed. */
const toPayload = ({ type, front, back, options, correctIndex, sourcePage }: Draft): GeneratedCard =>
  type === "basic"
    ? { type, front, back, sourcePage }
    : { type, front, back: options![correctIndex!], options, correctIndex, sourcePage };

export function ReviewEditor({
  initialCards,
  sourceFilename,
  onDiscard,
}: {
  initialCards: GeneratedCard[];
  sourceFilename: string;
  onDiscard: () => void;
}) {
  const router = useRouter();
  const [title, setTitle] = useState(
    () => sourceFilename.replace(/\.pdf$/i, "").slice(0, TITLE_MAX) || "Untitled deck"
  );
  const [cards, setCards] = useState<Draft[]>(() => initialCards.map((c, id) => ({ ...c, id })));
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  useLeaveWarning();

  const update = (id: number, change: Partial<GeneratedCard>) =>
    setCards((prev) => prev.map((c) => (c.id === id ? { ...c, ...change } : c)));

  const complete = cards.filter(isComplete);

  const save = async () => {
    if (!title.trim()) return setError("Give your deck a title.");
    if (complete.length === 0) return setError("Keep at least one complete card.");

    setError("");
    setSaving(true);
    try {
      const { deckId } = await api<{ deckId: string }>("/api/decks", {
        body: { title, sourceFilename: sourceFilename.slice(0, 255), cards: complete.map(toPayload) },
      });
      toast.success("Deck saved");
      router.push(`/decks/${deckId}`);
    } catch (e) {
      setError(errorMessage(e));
      setSaving(false);
    }
  };

  return (
    <div className="mt-2 space-y-6">
      <p className="max-w-prose text-muted-foreground">
        Fix anything the AI got wrong and delete what you don&apos;t need. Nothing is stored until you save.
      </p>

      <div className="space-y-2">
        <Label htmlFor="title">Deck title</Label>
        <Input id="title" value={title} onChange={(e) => setTitle(e.target.value)} maxLength={TITLE_MAX} />
      </div>

      <ol className="space-y-4">
        {cards.map((card, i) => (
          <li key={card.id} className={cn("space-y-3 rounded-lg border bg-card p-4 shadow-xs", !isComplete(card) && "border-warning")}>
            <div className="flex items-center justify-between gap-3">
              <span className="text-sm text-muted-foreground">
                Card {i + 1}, page {card.sourcePage}
                {!isComplete(card) && (
                  <span className="ml-2 font-semibold text-warning">Incomplete, won&apos;t be saved</span>
                )}
              </span>
              <Button
                variant="ghost"
                size="icon-sm"
                onClick={() => setCards((prev) => prev.filter((c) => c.id !== card.id))}
                aria-label={`Delete card ${i + 1}`}
                title="Delete card"
              >
                <Trash2 aria-hidden="true" />
              </Button>
            </div>
            <CardFields card={card} number={i + 1} onChange={(change) => update(card.id, change)} />
          </li>
        ))}
      </ol>

      <div className="sticky bottom-0 -mx-4 space-y-3 border-t bg-background/95 px-4 py-3 backdrop-blur">
        {error && (
          <p role="alert" className="text-sm text-destructive">
            {error}
          </p>
        )}
        <div className="flex gap-2">
          <Button onClick={save} disabled={saving} className="flex-1">
            {saving ? "Saving…" : `Save deck with ${count(complete.length, "card")}`}
          </Button>
          <Button variant="outline" onClick={onDiscard} disabled={saving}>
            Start over
          </Button>
        </div>
      </div>
    </div>
  );
}

function CardFields({
  card,
  number,
  onChange,
}: {
  card: Draft;
  number: number;
  onChange: (change: Partial<GeneratedCard>) => void;
}) {
  const label = FRONT_LABEL[card.type];

  return (
    <>
      <Textarea
        value={card.front}
        onChange={(e) => onChange({ front: e.target.value })}
        aria-label={`${label} ${number}`}
        placeholder={label}
        maxLength={FRONT_MAX}
        className="min-h-9 font-semibold"
      />

      {card.type === "basic" && (
        <Textarea
          value={card.back}
          onChange={(e) => onChange({ back: e.target.value })}
          aria-label={`Answer ${number}`}
          placeholder="Answer"
          maxLength={BACK_MAX}
        />
      )}

      {card.type === "mc" && (
        <fieldset className="space-y-2">
          <legend className="mb-2 text-sm text-muted-foreground">Mark the correct answer</legend>
          {card.options?.map((option, i) => (
            <div key={i} className="flex items-center gap-3">
              <input
                type="radio"
                className="size-4 shrink-0 accent-primary"
                name={`correct-${card.id}`}
                checked={card.correctIndex === i}
                onChange={() => onChange({ correctIndex: i })}
                aria-label={`Option ${i + 1} is correct`}
              />
              <Input
                value={option}
                onChange={(e) =>
                  onChange({ options: card.options!.map((o, j) => (j === i ? e.target.value : o)) })
                }
                aria-label={`Option ${i + 1}`}
                placeholder={`Option ${i + 1}`}
                maxLength={FRONT_MAX}
              />
            </div>
          ))}
        </fieldset>
      )}

      {card.type === "tf" && (
        <div className="flex items-center gap-2" role="group" aria-label={`Answer ${number}`}>
          {(card.options ?? ["True", "False"]).map((answer, i) => (
            <Button
              key={answer}
              size="sm"
              variant={card.correctIndex === i ? "default" : "outline"}
              aria-pressed={card.correctIndex === i}
              onClick={() => onChange({ correctIndex: i })}
            >
              {answer}
            </Button>
          ))}
        </div>
      )}
    </>
  );
}
