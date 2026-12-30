import { cn } from "cn";
import { IndexCard } from "@/components/index-card";

const FACE = "absolute inset-0 [backface-visibility:hidden]";

/**
 * Two-sided card. Clicking it is a shortcut: callers also render a real
 * "Show answer" button, which is what keyboards and screen readers use.
 */
export function Flashcard({
  front,
  back,
  flipped,
  onFlip,
  className,
}: {
  front: string;
  back: string;
  flipped: boolean;
  onFlip: () => void;
  className?: string;
}) {
  return (
    <div className={cn("h-80 w-full cursor-pointer [perspective:1200px] sm:h-88", className)} onClick={onFlip}>
      <div
        className={cn(
          "relative size-full transition-transform duration-500 [transform-style:preserve-3d] motion-reduce:transition-none",
          flipped && "[transform:rotateY(180deg)]"
        )}
      >
        <IndexCard label="Question" className={FACE} inert={flipped}>
          {front}
        </IndexCard>
        {/* Pre-rotated so it lands face up */}
        <IndexCard label="Answer" className={cn(FACE, "[transform:rotateY(180deg)]")} inert={!flipped}>
          {back}
        </IndexCard>
      </div>
    </div>
  );
}
