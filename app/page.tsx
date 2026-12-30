import { Dashboard } from "@/components/dashboard";
import { DemoCard } from "@/components/demo-card";
import { ButtonLink } from "@/components/ui/button-link";
import { getUser } from "@/lib/session";

const steps = [
  {
    title: "Drop a PDF",
    description:
      "Its text is read right in your browser. The file never leaves your computer: only the text is sent to write your cards.",
  },
  {
    title: "Review the cards",
    description:
      "The AI drafts flashcards, multiple choice or true/false questions. Fix or delete any of them. Nothing is saved until you say so.",
  },
  {
    title: "Study what's due",
    description:
      "Each card is scheduled with SM-2, the algorithm Anki grew from, so it returns shortly before you'd forget it.",
  },
];

export default async function Home() {
  const user = await getUser();

  if (user) {
    const firstName = user.name?.trim().split(/\s+/)[0];
    return (
      <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-10">
        <h1 className="text-3xl font-bold tracking-tight">Welcome back{firstName && `, ${firstName}`}</h1>
        <Dashboard userId={user.id} />
      </main>
    );
  }

  return (
    <>
      <main className="mx-auto w-full max-w-5xl flex-1 px-4">
        <section className="grid items-center gap-12 py-14 lg:grid-cols-2 lg:gap-16 lg:py-24">
          <div>
            <h1 className="text-4xl leading-[1.08] font-bold tracking-tight text-balance sm:text-5xl lg:text-6xl">
              Turn any PDF into flashcards you&apos;ll actually remember
            </h1>
            <p className="mt-6 max-w-[46ch] text-lg text-muted-foreground">
              Recall pulls out the key concepts with AI, then brings each card back right when
              you&apos;re about to forget it.
            </p>
            <div className="mt-8 flex flex-wrap items-center gap-x-5 gap-y-3">
              <ButtonLink href="/login" className="h-12 px-6 text-base">
                Create your first deck
              </ButtonLink>
              <span className="text-muted-foreground">Free, no password needed</span>
            </div>
          </div>
          <DemoCard />
        </section>

        <section className="border-t py-14 lg:py-20">
          <h2 className="text-2xl font-bold tracking-tight">How it works</h2>
          <ol className="mt-8 grid gap-10 sm:grid-cols-3">
            {steps.map((step, i) => (
              <li key={step.title}>
                <h3 className="text-lg font-semibold">
                  <span className="mr-2 text-primary tabular-nums">{i + 1}</span>
                  {step.title}
                </h3>
                <p className="mt-2 text-muted-foreground">{step.description}</p>
              </li>
            ))}
          </ol>
        </section>
      </main>

      <footer className="border-t px-4 py-8 text-center text-sm text-muted-foreground">
        Built with Next.js, Neon and Gemini.{" "}
        <a
          href="https://github.com/Chitopro2255V/recall"
          target="_blank"
          rel="noreferrer"
          className="underline underline-offset-4 hover:text-foreground"
        >
          View the source on GitHub
        </a>
      </footer>
    </>
  );
}
