import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { CenteredPage } from "@/components/centered-page";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { getUser } from "@/lib/session";
import { googleLogin } from "./actions";
import { EmailForm } from "./email-form";

export const metadata: Metadata = { title: "Sign in" };

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  if (await getUser()) redirect("/");
  const { error } = await searchParams; // set by Auth.js when a sign-in fails

  return (
    <CenteredPage>
      <Card>
        <CardHeader>
          <CardTitle className="text-2xl font-bold tracking-tight">Sign in to Recall</CardTitle>
          <CardDescription>
            Use Google, or get a login link by email. No passwords.
          </CardDescription>
        </CardHeader>
        <CardContent className="gap-5">
          {error && (
            <p role="alert" className="rounded-md border border-destructive/40 bg-destructive/10 p-3 text-destructive">
              {error === "Verification"
                ? "That login link expired or was already used. Request a new one below."
                : "Signing in didn't work. Try again, or use the other option."}
            </p>
          )}
          <form action={googleLogin}>
            <Button variant="outline" type="submit" className="w-full">
              Continue with Google
            </Button>
          </form>

          <div className="flex items-center gap-3 text-muted-foreground">
            <div className="h-px flex-1 bg-border" />
            or
            <div className="h-px flex-1 bg-border" />
          </div>

          <EmailForm />
        </CardContent>
      </Card>
    </CenteredPage>
  );
}
