import { Link, useRouter, type ErrorComponentProps } from "@tanstack/react-router";

const buttonClass =
  "inline-flex h-10 items-center rounded-full border border-primary/50 bg-card/60 px-5 text-sm font-medium text-foreground transition-colors hover:text-primary";

export function RouteNotFound() {
  return (
    <main className="flex min-h-[calc(100dvh-3.5rem)] flex-col items-center justify-center gap-4 px-4 text-center">
      <h1 className="text-2xl font-semibold text-foreground">This screen doesn't exist</h1>
      <p className="text-sm text-muted-foreground">Head back to the hub to pick a path.</p>
      <Link to="/" className={buttonClass}>
        Back to MetaHub
      </Link>
    </main>
  );
}

export function RouteError({ reset }: ErrorComponentProps) {
  const router = useRouter();
  return (
    <main className="flex min-h-[calc(100dvh-3.5rem)] flex-col items-center justify-center gap-4 px-4 text-center">
      <h1 className="text-2xl font-semibold text-foreground">This screen didn't load</h1>
      <button
        type="button"
        className={buttonClass}
        onClick={() => {
          router.invalidate();
          reset();
        }}
      >
        Try again
      </button>
    </main>
  );
}
