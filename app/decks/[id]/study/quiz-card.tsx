import { Check, X } from "lucide-react";
import { cn } from "cn";
import { IndexCard } from "@/components/index-card";

/** Multiple choice or true/false: pick an option, then see how it went. */
export function QuizCard({
  question,
  options,
  correctIndex,
  choice,
  onChoose,
}: {
  question: string;
  options: string[];
  correctIndex: number;
  /** null until the user answers */
  choice: number | null;
  onChoose: (option: number) => void;
}) {
  const answered = choice !== null;

  return (
    <div className="space-y-4">
      <IndexCard label="Question" className="min-h-44">
        {question}
      </IndexCard>

      <div className={cn("grid gap-2", options.length === 2 && "sm:grid-cols-2")}>
        {options.map((option, i) => {
          const isCorrect = i === correctIndex;
          const isWrongChoice = i === choice && !isCorrect;
          return (
            <button
              key={i}
              type="button"
              disabled={answered}
              onClick={() => onChoose(i)}
              aria-keyshortcuts={String(i + 1)}
              className={cn(
                "flex min-h-12 items-center gap-3 rounded-md border border-input bg-card px-4 py-2.5 text-left break-words outline-none",
                "focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50",
                !answered && "cursor-pointer hover:border-primary hover:bg-muted",
                answered && !isCorrect && !isWrongChoice && "text-muted-foreground",
                answered && isCorrect && "border-success bg-success/10 font-semibold",
                isWrongChoice && "border-destructive bg-destructive/10"
              )}
            >
              <span className="flex size-6 shrink-0 items-center justify-center text-sm text-muted-foreground">
                {answered && isCorrect ? (
                  <Check className="size-5 text-success" aria-hidden="true" />
                ) : isWrongChoice ? (
                  <X className="size-5 text-destructive" aria-hidden="true" />
                ) : (
                  i + 1
                )}
              </span>
              <span className="min-w-0">{option}</span>
            </button>
          );
        })}
      </div>

      <p role="status" className="min-h-6 text-center">
        {answered &&
          (choice === correctIndex ? (
            <span className="font-semibold text-success">Correct</span>
          ) : (
            <>
              <span className="font-semibold text-destructive">Not quite.</span> The answer is{" "}
              {options[correctIndex]}.
            </>
          ))}
      </p>
    </div>
  );
}
