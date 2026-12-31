export type Model = { id: string; timeoutMs: number };

const TRANSIENT = new Set([429, 500, 502, 503, 504]);

/** Failures where asking another model can help. A bad key (403) isn't one. */
export function isTransient(err: unknown): boolean {
  // The AI SDK wraps the real error in a RetryError when it retried.
  const e = ((err as { lastError?: unknown })?.lastError ?? err) as { name?: string; statusCode?: number };
  return e?.name === "TimeoutError" || TRANSIENT.has(e?.statusCode ?? 0);
}

/**
 * Tries each model in turn. A slow model is dropped after its `timeoutMs`, so
 * one hanging request can't use up the time the next model needs.
 */
export async function withFallback<T>(
  models: readonly Model[],
  deadline: AbortSignal,
  attempt: (model: string, signal: AbortSignal) => Promise<T>
): Promise<T> {
  for (let i = 0; ; i++) {
    const { id, timeoutMs } = models[i];
    try {
      return await attempt(id, AbortSignal.any([deadline, AbortSignal.timeout(timeoutMs)]));
    } catch (err) {
      if (i === models.length - 1 || deadline.aborted || !isTransient(err)) throw err;
      console.warn(`${id} failed, trying ${models[i + 1].id}:`, String(err));
    }
  }
}
