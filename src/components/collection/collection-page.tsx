import type { ReactNode } from "react";

import { useAppSettings } from "@/components/app-settings";
import { BackLink } from "@/components/back-link";

export const dialogClass =
  "max-h-[calc(100dvh-2rem)] w-[calc(100%-2rem)] max-w-md overflow-y-auto rounded-2xl border-primary/30 bg-popover p-5 sm:rounded-2xl sm:p-6";

/** Shared frame for the Collection screens: Back button, heading and content. */
export function CollectionPage({
  title,
  subtitle,
  aside,
  children,
}: {
  title: string;
  subtitle: string;
  aside?: ReactNode;
  children: ReactNode;
}) {
  const { game } = useAppSettings();

  return (
    <main className="mx-auto flex min-h-[calc(100dvh-3.5rem)] w-full max-w-6xl flex-col px-4 pt-4 pb-10 sm:px-6">
      <div className="flex h-9 items-center">
        <BackLink hubId="collection" />
      </div>

      <div className="animate-hub-in mt-5 flex flex-1 flex-col">
        <header className="flex flex-wrap items-end justify-between gap-x-6 gap-y-3">
          <div className="min-w-0">
            <p className="text-xs font-medium tracking-[0.2em] text-muted-foreground uppercase">
              Collection
            </p>
            <h1 className="mt-1 text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
              {title}
            </h1>
            <p className="mt-1 text-sm text-muted-foreground">{subtitle}</p>
          </div>
          {aside}
        </header>

        {game !== "pokemon" && (
          <p className="mt-4 rounded-xl border border-border bg-card/50 px-4 py-2.5 text-sm text-muted-foreground">
            Collection works with Pokémon TCG cards for now, whichever game is selected.
          </p>
        )}

        {children}
      </div>
    </main>
  );
}
