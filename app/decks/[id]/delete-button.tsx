"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { deleteDeck } from "./actions";

export function DeleteDeckButton({ deckId, deckTitle }: { deckId: string; deckTitle: string }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();

  const onDelete = () => {
    if (!confirm(`Delete "${deckTitle}" and all its cards? This cannot be undone.`)) return;
    startTransition(async () => {
      try {
        await deleteDeck(deckId);
        toast.success("Deck deleted");
        router.push("/decks");
      } catch {
        toast.error("The deck wasn't deleted. Try again.");
      }
    });
  };

  return (
    <Button variant="ghost" className="text-destructive hover:text-destructive" disabled={pending} onClick={onDelete}>
      <Trash2 aria-hidden="true" />
      {pending ? "Deleting…" : "Delete"}
    </Button>
  );
}
