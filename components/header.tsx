import Link from "next/link";
import { LogOut, Plus } from "lucide-react";
import { signOut } from "@/auth";
import { Logo } from "@/components/logo";
import { ThemeToggle } from "@/components/theme-toggle";
import { Button } from "@/components/ui/button";
import { ButtonLink } from "@/components/ui/button-link";
import { getUser } from "@/lib/session";

export async function Header() {
  const user = await getUser();

  return (
    <header className="sticky top-0 z-50 w-full border-b bg-background/90 backdrop-blur">
      <div className="mx-auto flex h-14 max-w-5xl items-center justify-between px-4">
        <Link href="/" className="flex items-center gap-2 text-lg font-bold tracking-tight">
          <Logo />
          Recall
        </Link>

        <nav className="flex items-center gap-1 sm:gap-2">
          {user ? (
            <>
              <ButtonLink href="/decks" variant="ghost" size="sm">
                Decks
              </ButtonLink>
              <ButtonLink href="/upload" size="sm">
                <Plus aria-hidden="true" />
                New deck
              </ButtonLink>
              <form
                action={async () => {
                  "use server";
                  await signOut({ redirectTo: "/login" });
                }}
              >
                <Button type="submit" variant="ghost" size="sm" title="Sign out">
                  <LogOut className="sm:hidden" aria-hidden="true" />
                  <span className="max-sm:sr-only">Sign out</span>
                </Button>
              </form>
            </>
          ) : (
            <ButtonLink href="/login" size="sm" variant="ghost">
              Sign in
            </ButtonLink>
          )}
          <ThemeToggle />
        </nav>
      </div>
    </header>
  );
}
