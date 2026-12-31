const TRANSIENT = new Set([429, 500, 502, 503, 504]);

/** Failures where asking another model can help. A bad key (403) isn't one. */
export function isTransient(err: unknown): boolean {
  // The AI SDK wraps the real error in a RetryError when it retried.
  const e = ((err as { lastError?: unknown })?.lastError ?? err) as { name?: string; statusCode?: number };
  return e?.name === "TimeoutError" || TRANSIENT.has(e?.statusCode ?? 0);
}

/**
 * Tries each model in turn. A slow model is dropped after `attemptMs`, so one
 * hanging request can't use up the time the next model needs.
 */
export async function withFallback<T>(
  models: readonly string[],
  { attemptMs, deadline }: { attemptMs: number; deadline: AbortSignal },
  attempt: (model: string, signal: AbortSignal) => Promise<T>
): Promise<T> {
  for (let i = 0; ; i++) {
    try {
      return await attempt(models[i], AbortSignal.any([deadline, AbortSignal.timeout(attemptMs)]));
    } catch (err) {
      if (i === models.length - 1 || deadline.aborted || !isTransient(err)) throw err;
      console.warn(`${models[i]} failed, trying ${models[i + 1]}:`, String(err));
    }
  }
}
