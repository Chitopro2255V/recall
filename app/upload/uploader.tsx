"use client";

import { useRef, useState } from "react";
import { FileUp, Loader2 } from "lucide-react";
import { cn } from "cn";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { api, errorMessage } from "@/lib/api-client";
import type { GeneratedCard, GenerationMode } from "@/lib/card-types";
import { count } from "@/lib/format";
import { MAX_CHARS, MAX_FILE_MB, MIN_CHARS } from "@/lib/limits";
import { extractPdfText } from "@/lib/pdf";
import { ReviewEditor } from "./review";
import { useLeaveWarning } from "./use-leave-warning";

type Phase =
  | { name: "idle" }
  | { name: "working"; message: string }
  /** `file` is set when trying the same PDF again could work. */
  | { name: "error"; message: string; file?: File }
  | { name: "review"; cards: GeneratedCard[] };

const MODES: { id: GenerationMode; label: string; desc: string }[] = [
  { id: "flashcard", label: "Flashcards", desc: "Question on one side, answer on the other" },
  { id: "quiz", label: "Multiple choice", desc: "Pick the right answer out of four" },
  { id: "tf", label: "True or false", desc: "Judge each statement" },
];

function checkFile(file: File) {
  if (file.type !== "application/pdf" && !file.name.toLowerCase().endsWith(".pdf")) {
    throw new Error("That isn't a PDF. Choose a .pdf file.");
  }
  if (file.size > MAX_FILE_MB * 1024 * 1024) {
    throw new Error(`That file is too large (max ${MAX_FILE_MB} MB).`);
  }
}

function checkLength(chars: number) {
  if (chars < MIN_CHARS) {
    throw new Error("This PDF has no readable text. It's probably a scan or an image, which Recall can't read yet.");
  }
  if (chars > MAX_CHARS) {
    const times = (chars / MAX_CHARS).toFixed(1);
    throw new Error(`This PDF has ${times} times more text than fits in one deck (about 22 pages). Split it and create one deck per part.`);
  }
}

export function Uploader() {
  const [mode, setMode] = useState<GenerationMode>("flashcard");
  const [phase, setPhase] = useState<Phase>({ name: "idle" });
  const [filename, setFilename] = useState("");

  const handleFile = async (file: File) => {
    setFilename(file.name);
    let canRetry = false;

    try {
      checkFile(file);
      setPhase({ name: "working", message: "Opening the PDF…" });
      const pages = await extractPdfText(file, (page, total) =>
        setPhase({ name: "working", message: `Reading page ${page} of ${total}…` })
      );
      checkLength(pages.reduce((n, p) => n + p.text.length, 0));

      setPhase({ name: "working", message: "Writing your cards. This usually takes a few seconds, or longer when the AI is busy." });
      canRetry = true;
      const { cards, partial } = await api<{ cards: GeneratedCard[]; partial: boolean }>("/api/generate", {
        body: { pages, mode },
      });
      if (cards.length === 0) {
        throw new Error("The AI didn't find enough to ask about. Try a PDF with more text.");
      }

      if (partial) toast.warning("Part of the PDF couldn't be processed, so some topics may be missing.");
      setPhase({ name: "review", cards });
    } catch (e) {
      setPhase({ name: "error", message: errorMessage(e), file: canRetry ? file : undefined });
    }
  };

  if (phase.name === "working") return <Working filename={filename} message={phase.message} />;

  if (phase.name === "review") {
    const startOver = () => {
      if (confirm(`Discard these ${count(phase.cards.length, "card")} and start over?`)) setPhase({ name: "idle" });
    };
    return <ReviewEditor initialCards={phase.cards} sourceFilename={filename} onDiscard={startOver} />;
  }

  return (
    <div className="mt-2 space-y-8">
      <p className="max-w-prose text-muted-foreground">
        The PDF is read in your browser and never uploaded. Only its text is sent to the AI, and you
        review every card before it&apos;s saved.
      </p>

      <fieldset>
        <legend className="mb-3 font-semibold">What should Recall make?</legend>
        <div className="grid gap-3 sm:grid-cols-3">
          {MODES.map((m) => (
            <label
              key={m.id}
              className="cursor-pointer rounded-lg border border-input bg-card p-4 transition-colors hover:border-primary/60 has-checked:border-primary has-checked:ring-1 has-checked:ring-primary has-focus-visible:ring-3 has-focus-visible:ring-ring/50"
            >
              <input
                type="radio"
                name="mode"
                className="sr-only"
                checked={mode === m.id}
                onChange={() => setMode(m.id)}
              />
              <span className="block font-semibold">{m.label}</span>
              <span className="mt-0.5 block text-sm text-muted-foreground">{m.desc}</span>
            </label>
          ))}
        </div>
      </fieldset>

      {phase.name === "error" && (
        <div role="alert" className="flex flex-wrap items-center justify-between gap-3 rounded-md border border-destructive/40 bg-destructive/10 p-4">
          <p className="min-w-0 flex-1 basis-64 text-destructive">{phase.message}</p>
          {phase.file && (
            <Button variant="outline" onClick={() => void handleFile(phase.file!)}>
              Try again
            </Button>
          )}
        </div>
      )}

      <Dropzone onFile={(file) => void handleFile(file)} />
    </div>
  );
}

function Dropzone({ onFile }: { onFile: (file: File) => void }) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);

  return (
    <>
      <input
        ref={inputRef}
        type="file"
        accept="application/pdf,.pdf"
        hidden
        onChange={(e) => {
          const file = e.target.files?.[0];
          e.target.value = ""; // so picking the same file again still fires
          if (file) onFile(file);
        }}
      />
      <button
        type="button"
        onClick={() => inputRef.current?.click()}
        onDragOver={(e) => {
          e.preventDefault();
          setDragging(true);
        }}
        onDragLeave={(e) => {
          // Moving over a child element also fires dragleave; ignore those.
          if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setDragging(false);
        }}
        onDrop={(e) => {
          e.preventDefault();
          setDragging(false);
          const file = e.dataTransfer.files[0];
          if (file) onFile(file);
        }}
        className={cn(
          "flex h-56 w-full cursor-pointer flex-col items-center justify-center gap-2 rounded-lg border-2 border-dashed border-input p-8 outline-none transition-colors hover:border-primary/60 focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50",
          dragging && "border-primary bg-primary/5"
        )}
      >
        <FileUp className="size-8 text-primary" aria-hidden="true" />
        <span className="text-lg font-semibold">
          <span className="pointer-coarse:hidden">Drop a PDF here, or click to browse</span>
          <span className="hidden pointer-coarse:inline">Choose a PDF</span>
        </span>
        <span className="text-sm text-muted-foreground">
          Up to about 22 pages of text, {MAX_FILE_MB} MB
        </span>
      </button>
    </>
  );
}

function Working({ filename, message }: { filename: string; message: string }) {
  useLeaveWarning();
  return (
    <div className="mt-8 flex h-56 flex-col items-center justify-center gap-3 rounded-lg border bg-card p-8 text-center">
      <Loader2 className="size-8 animate-spin text-primary" aria-hidden="true" />
      <p className="max-w-full truncate font-semibold">{filename}</p>
      <p role="status" className="text-muted-foreground">
        {message}
      </p>
    </div>
  );
}
