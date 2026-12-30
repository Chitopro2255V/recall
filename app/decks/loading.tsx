/** Shown instantly on navigation, while the database answers. */
export default function Loading() {
  return (
    <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-10" aria-busy="true" aria-label="Loading">
      <div className="h-9 w-48 animate-pulse rounded-md bg-muted motion-reduce:animate-none" />
      <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {Array.from({ length: 6 }, (_, i) => (
          <div key={i} className="h-28 animate-pulse rounded-lg bg-muted motion-reduce:animate-none" />
        ))}
      </div>
    </main>
  );
}
