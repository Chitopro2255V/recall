import { cn } from "cn";

/** Full-height page for a single message or form. */
export function CenteredPage({ className, children }: { className?: string; children: React.ReactNode }) {
  return (
    <main className="flex flex-1 items-center justify-center px-4 py-12">
      <div className={cn("w-full max-w-sm", className)}>{children}</div>
    </main>
  );
}
