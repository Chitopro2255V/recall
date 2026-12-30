"use client";

import { useEffect } from "react";
import { CenteredPage } from "@/components/centered-page";
import { Button } from "@/components/ui/button";

export default function ErrorPage({ error, retry }: { error: Error & { digest?: string }; retry: () => void }) {
  useEffect(() => console.error(error), [error]);

  return (
    <CenteredPage className="text-center">
      <h1 className="text-2xl font-bold tracking-tight">This page didn&apos;t load</h1>
      <p className="mt-2 text-muted-foreground">
        Something failed on our side. Your decks are safe, so try again in a moment.
      </p>
      <Button className="mt-6" onClick={() => retry()}>
        Try again
      </Button>
    </CenteredPage>
  );
}
