import type { Metadata } from "next";
import { CenteredPage } from "@/components/centered-page";
import { ButtonLink } from "@/components/ui/button-link";

export const metadata: Metadata = { title: "Check your inbox" };

export default function VerifyPage() {
  return (
    <CenteredPage className="text-center">
      <h1 className="text-2xl font-bold tracking-tight">Check your inbox</h1>
      <p className="mt-2 text-muted-foreground">
        We sent you a login link. It works once and expires in an hour. If it isn&apos;t there, look in spam.
      </p>
      {process.env.NODE_ENV === "development" && (
        <p className="mt-4 text-sm text-muted-foreground">
          Running locally without RESEND_API_KEY? The link is printed in your terminal.
        </p>
      )}
      <ButtonLink href="/login" variant="outline" className="mt-6">
        Use another email
      </ButtonLink>
    </CenteredPage>
  );
}
