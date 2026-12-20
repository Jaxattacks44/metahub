import { createFileRoute, notFound } from "@tanstack/react-router";

import { BackLink } from "@/components/back-link";
import { HubView } from "@/components/hub-view";
import { RouteError, RouteNotFound } from "@/components/route-fallbacks";
import { getSubHub } from "@/lib/hubs";

export const Route = createFileRoute("/hub/$hubId/")({
  loader: ({ params }) => {
    if (!getSubHub(params.hubId)) throw notFound();
  },
  head: ({ params }) => {
    const hub = getSubHub(params.hubId);
    const title = hub ? `${hub.label} — MetaHub` : "MetaHub";
    const description = hub
      ? `${hub.label} hub: ${hub.nodes.map((n) => n.label).join(", ")}.`
      : "This MetaHub screen doesn't exist.";
    return {
      meta: [
        { title },
        { name: "description", content: description },
        { property: "og:title", content: title },
        { property: "og:description", content: description },
        { property: "og:type", content: "website" },
        { name: "twitter:card", content: "summary_large_image" },
        ...(hub ? [] : [{ name: "robots", content: "noindex" }]),
      ],
    };
  },
  component: SubHubPage,
  notFoundComponent: RouteNotFound,
  errorComponent: RouteError,
});

function SubHubPage() {
  const { hubId } = Route.useParams();
  const hub = getSubHub(hubId);
  if (!hub) return <RouteNotFound />;
  return <HubView title={hub.label} nodes={hub.nodes} parentId={hub.id} back={<BackLink />} />;
}
