/** Calls our API from the browser. Failures become messages worth showing. */
export async function api<T>(
  url: string,
  { body, ...init }: { body?: unknown; signal?: AbortSignal; keepalive?: boolean } = {}
): Promise<T> {
  const res = await fetch(url, {
    ...init,
    ...(body !== undefined && {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    }),
  }).catch((err: unknown) => {
    if (init.signal?.aborted) throw err;
    throw new Error("Can't reach the server. Check your connection and try again.");
  });

  // A timeout or a crash upstream answers with HTML, not JSON.
  const data = await res.json().catch(() => null);
  if (!res.ok || data === null) {
    throw new Error(data?.error ?? `The server didn't answer as expected (${res.status}). Try again.`);
  }
  return data as T;
}

export const errorMessage = (e: unknown) => (e instanceof Error ? e.message : String(e));
