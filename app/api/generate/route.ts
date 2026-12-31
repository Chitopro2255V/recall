import { generateObject } from "ai";
import { google } from "@ai-sdk/google";
import { z } from "zod";
import { chunkPages, type Chunk, type PageText } from "@/lib/chunker";
import { cleanCards, dedupeCards } from "@/lib/cards";
import { withFallback, type Model } from "@/lib/fallback";
import { detectLanguage, languageRule, type Language } from "@/lib/language";
import type { GeneratedCard, GenerationMode } from "@/lib/card-types";
import { MAX_CARDS, MAX_CHARS, MIN_CHARS } from "@/lib/limits";
import { getUser, unauthorized } from "@/lib/session";

export const maxDuration = 300; // the most Vercel allows on the free plan

// Read from globalThis, not process.env: Gemini's schema subset triggers a
// harmless warning on every call.
globalThis.AI_SDK_LOG_WARNINGS = false;

// Stop before the platform kills the function, so the chunks that did
// finish still reach the user.
const TIME_BUDGET_MS = 240_000;
const CONCURRENCY = 3;

// Flash-Lite goes first because it answers in seconds. Flash is the backup: on
// the free tier it's often overloaded or takes over a minute.
const MODELS: Model[] = [
  { id: "gemini-flash-lite-latest", timeoutMs: 20_000 },
  { id: "gemini-flash-latest", timeoutMs: 60_000 },
];

const BASE_RULES = `- Only use information present in the material. Never invent.
- Each item tests exactly ONE concept.
- sourcePage: the number in the [Page N] marker above the passage with the answer.
- Skip fluff, headers, page furniture, citations.`;

// Schemas stay loose on purpose: cleanCards() enforces the real limits card by
// card, instead of the SDK rejecting the whole response over one bad item.
const sourcePage = z.number().int();

/** One structured call to Gemini, normalized to GeneratedCard[]. */
function defineMode<T>(mode: {
  rules: string;
  schema: z.ZodType<T>;
  toCards: (output: T, language?: Language) => GeneratedCard[];
}) {
  return async (chunk: Chunk, deadline: AbortSignal, language?: Language): Promise<GeneratedCard[]> => {
    const { object } = await withFallback(
      MODELS,
      deadline,
      (model, abortSignal) =>
        generateObject({
          model: google(model),
          schema: mode.schema,
          system: `${BASE_RULES}\n${mode.rules}\n${languageRule(language)}`,
          prompt: `Material (pages ${chunk.startPage}–${chunk.endPage}):\n\n${chunk.text}`,
          // The least thinking that both models support.
          providerOptions: { google: { thinkingConfig: { thinkingLevel: "low" } } },
          maxRetries: 1,
          abortSignal,
        })
    );
    return cleanCards(mode.toCards(object as T, language), chunk);
  };
}

const GENERATE: Record<GenerationMode, ReturnType<typeof defineMode>> = {
  flashcard: defineMode({
    rules: `- Front: a specific question with exactly one correct answer.
- Back: 1-3 sentences, self-contained.
- Generate 5-12 cards.`,
    schema: z.object({
      cards: z.array(z.object({ front: z.string(), back: z.string(), sourcePage })),
    }),
    toCards: ({ cards }) => cards.map((c) => ({ type: "basic", ...c })),
  }),

  quiz: defineMode({
    rules: `- Exactly 4 options, exactly one correct.
- Distractors must be plausible but clearly wrong to someone who knows the material.
- Vary the correct answer's position across questions (don't always put it first).
- Generate 3-8 questions.`,
    schema: z.object({
      questions: z.array(
        z.object({
          question: z.string(),
          options: z.array(z.string()),
          correctIndex: z.number().int(),
          sourcePage,
        })
      ),
    }),
    toCards: ({ questions }) =>
      questions.map(({ question, options, correctIndex, sourcePage }) => ({
        type: "mc",
        front: question,
        back: options[correctIndex] ?? "", // blank → dropped by cleanCards
        options,
        correctIndex,
        sourcePage,
      })),
  }),

  tf: defineMode({
    rules: `- Statements must be unambiguously true or false based on the material.
- Aim for roughly half true and half false — a list of all-true is useless for studying.
- Generate 5-10 statements.`,
    schema: z.object({
      statements: z.array(z.object({ statement: z.string(), answer: z.boolean(), sourcePage })),
    }),
    toCards: ({ statements }, language) => {
      const options = language?.labels ?? ["True", "False"];
      return statements.map(({ statement, answer, sourcePage }) => {
        const correctIndex = answer ? 0 : 1;
        return { type: "tf", front: statement, back: options[correctIndex], options, correctIndex, sourcePage };
      });
    },
  }),
};

/** Promise.allSettled, running at most `limit` at a time. */
async function settleLimit<T, R>(
  items: T[],
  limit: number,
  fn: (item: T) => Promise<R>
): Promise<PromiseSettledResult<R>[]> {
  const out: PromiseSettledResult<R>[] = new Array(items.length);
  let next = 0;
  await Promise.all(
    Array.from({ length: Math.min(limit, items.length) }, async () => {
      while (next < items.length) {
        const i = next++;
        [out[i]] = await Promise.allSettled([fn(items[i])]);
      }
    })
  );
  return out;
}

const isRateLimit = (err: unknown) => {
  const e = err as { statusCode?: number; data?: { status?: number } };
  return (e?.statusCode ?? e?.data?.status) === 429 || /429|RESOURCE_EXHAUSTED|quota/i.test(String(err));
};

const requestSchema = z.object({
  mode: z.enum(["flashcard", "quiz", "tf"]).catch("flashcard"),
  pages: z.array(z.object({ page: z.number().int().min(1), text: z.string() })),
});

export async function POST(req: Request) {
  if (!(await getUser())) return unauthorized();

  const parsed = requestSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return Response.json({ error: "Invalid document." }, { status: 400 });
  }
  const { mode } = parsed.data;
  const pages: PageText[] = parsed.data.pages.filter((p) => p.text.trim());

  const totalChars = pages.reduce((n, p) => n + p.text.length, 0);
  if (totalChars < MIN_CHARS) {
    return Response.json({ error: "No usable text found in the document." }, { status: 400 });
  }
  if (totalChars > MAX_CHARS) {
    return Response.json(
      { error: "This document is too long (max ~22 pages of text). Try a shorter PDF." },
      { status: 400 }
    );
  }

  const startedAt = Date.now();
  const deadline = AbortSignal.timeout(TIME_BUDGET_MS);
  const chunks = chunkPages(pages);
  const language = detectLanguage(pages.map((p) => p.text).join("\n"));
  const results = await settleLimit(chunks, CONCURRENCY, (chunk) =>
    GENERATE[mode](chunk, deadline, language)
  );

  const failures = results.filter((r) => r.status === "rejected").map((r) => r.reason);
  for (const reason of failures) console.error("Card generation failed for a chunk:", reason);

  const cards = dedupeCards(
    results.flatMap((r) => (r.status === "fulfilled" ? r.value : []))
  ).slice(0, MAX_CARDS);
  console.info(`Generated ${cards.length} cards from ${chunks.length} chunks in ${Date.now() - startedAt} ms, language: ${language?.name ?? "unclear"}`);

  // Some parts of the document may have failed; what worked is still useful.
  if (cards.length > 0 || failures.length === 0) {
    return Response.json({ cards, partial: failures.length > 0 });
  }

  if (failures.some(isRateLimit)) {
    return Response.json(
      {
        error:
          "The AI hit its free-tier rate limit (it's shared by all users of this app). Wait about a minute and try again — if it persists, today's daily quota may be exhausted.",
      },
      { status: 429 }
    );
  }
  if (failures.some((e) => (e as Error)?.name === "TimeoutError")) {
    return Response.json(
      { error: "The AI took too long to answer. Try again, or use a shorter PDF." },
      { status: 504 }
    );
  }
  return Response.json({ error: "Card generation failed. Try again in a moment." }, { status: 500 });
}
