import { createFileRoute, notFound } from "@tanstack/react-router";

import { useAppSettings } from "@/components/app-settings";
import { BackLink } from "@/components/back-link";
import { RouteError, RouteNotFound } from "@/components/route-fallbacks";
import { gameLabel } from "@/lib/games";
import { getPage, getSubHub } from "@/lib/hubs";

export const Route = createFileRoute("/hub/$hubId/$pageId")({
  loader: ({ params }) => {
    if (!getPage(params.hubId, params.pageId)) throw notFound();
  },
  head: ({ params }) => {
    const page = getPage(params.hubId, params.pageId);
    const title = page ? `${page.label} — MetaHub` : "MetaHub";
    const description = page
      ? `${page.label} is coming soon to MetaHub.`
      : "This MetaHub screen doesn't exist.";
    return {
      meta: [
        { title },
        { name: "description", content: description },
        { property: "og:title", content: title },
        { property: "og:description", content: description },
        { property: "og:type", content: "website" },
        { name: "twitter:card", content: "summary_large_image" },
        ...(page ? [] : [{ name: "robots", content: "noindex" }]),
      ],
    };
  },
  component: PlaceholderPage,
  notFoundComponent: RouteNotFound,
  errorComponent: RouteError,
});

function PlaceholderPage() {
  const { hubId, pageId } = Route.useParams();
  const { game } = useAppSettings();
  const hub = getSubHub(hubId);
  const page = getPage(hubId, pageId);
  if (!hub || !page) return <RouteNotFound />;
  const Icon = page.icon;

  return (
    <main className="mx-auto flex min-h-[calc(100dvh-3.5rem)] w-full max-w-6xl flex-col px-4 pt-4 pb-8 sm:px-6">
      <div className="flex h-9 items-center">
        <BackLink hubId={hub.id} />
      </div>

      <div className="flex flex-1 items-center justify-center py-8">
        <section
          key={page.id}
          className="glass-panel animate-hub-in flex w-full max-w-md flex-col items-center rounded-3xl px-6 py-10 text-center sm:px-10 sm:py-12"
        >
          <div className="hub-core flex size-24 items-center justify-center rounded-full">
            <Icon className="size-10 text-primary drop-shadow-glow" />
          </div>
          <p className="mt-6 text-xs font-medium tracking-[0.2em] text-muted-foreground uppercase">
            {hub.label}
          </p>
          <h1 className="mt-2 text-3xl font-semibold tracking-tight text-foreground">
            {page.label}
          </h1>
          <span className="mt-5 inline-flex items-center gap-2 rounded-full border border-primary/40 bg-primary/10 px-4 py-1.5 text-sm font-medium text-primary">
            <span className="size-1.5 rounded-full bg-primary shadow-glow-sm" />
            Coming Soon
          </span>
          <p className="mt-5 text-sm leading-relaxed text-muted-foreground">
            We're still building {page.label} for {gameLabel(game)}. Check back soon.
          </p>
        </section>
      </div>
    </main>
  );
}
