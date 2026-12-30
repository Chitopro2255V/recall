import { CenteredPage } from "@/components/centered-page";
import { ButtonLink } from "@/components/ui/button-link";

export default function NotFound() {
  return (
    <CenteredPage className="text-center">
      <h1 className="text-2xl font-bold tracking-tight">Nothing here</h1>
      <p className="mt-2 text-muted-foreground">
        This page doesn&apos;t exist, or the deck was deleted.
      </p>
      <ButtonLink href="/" className="mt-6">
        Go home
      </ButtonLink>
    </CenteredPage>
  );
}
