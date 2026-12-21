/** Holds the page height while a lazily loaded screen downloads, so the layout doesn't jump. */
export function RouteLoading() {
  return (
    <main
      aria-busy="true"
      className="mx-auto min-h-[calc(100dvh-3.5rem)] w-full max-w-6xl px-4 pt-4 pb-8 sm:px-6"
    >
      <span className="sr-only">Loading…</span>
    </main>
  );
}
