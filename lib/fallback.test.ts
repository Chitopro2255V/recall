import { describe, it, expect, vi } from "vitest";
import { withFallback } from "./fallback";

const MODELS = ["main", "backup"];
const never = () => new AbortController().signal;

/** Like a Gemini call that never answers: it only ends when it's aborted. */
const hang = (signal: AbortSignal) =>
  new Promise<string>((_, reject) => signal.addEventListener("abort", () => reject(signal.reason)));

describe("withFallback", () => {
  it("moves to the next model when one hangs", async () => {
    const out = await withFallback(MODELS, { attemptMs: 20, deadline: never() }, (model, signal) =>
      model === "main" ? hang(signal) : Promise.resolve(model)
    );
    expect(out).toBe("backup");
  });

  it("moves on when the model is overloaded, also inside a RetryError", async () => {
    for (const err of [{ statusCode: 503 }, { lastError: { statusCode: 429 } }]) {
      const attempt = vi.fn(async (model: string) => {
        if (model === "main") throw err;
        return model;
      });
      expect(await withFallback(MODELS, { attemptMs: 1000, deadline: never() }, attempt)).toBe("backup");
    }
  });

  it("doesn't try again when the key is rejected", async () => {
    const attempt = vi.fn().mockRejectedValue({ statusCode: 403 });
    await expect(withFallback(MODELS, { attemptMs: 1000, deadline: never() }, attempt)).rejects.toEqual({ statusCode: 403 });
    expect(attempt).toHaveBeenCalledTimes(1);
  });

  it("stops at the overall deadline", async () => {
    const attempt = vi.fn((_: string, signal: AbortSignal) => hang(signal));
    await expect(
      withFallback(MODELS, { attemptMs: 1000, deadline: AbortSignal.timeout(20) }, attempt)
    ).rejects.toMatchObject({ name: "TimeoutError" });
    expect(attempt).toHaveBeenCalledTimes(1);
  });
});
