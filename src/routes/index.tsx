import { createFileRoute } from "@tanstack/react-router";

import { HubView } from "@/components/hub-view";
import { SUB_HUBS } from "@/lib/hubs";

const description =
  "MetaHub is your trading card game hub: jump into your collection, battles and MetaCard tools from one place.";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "MetaHub — Your trading card game hub" },
      { name: "description", content: description },
      { property: "og:title", content: "MetaHub — Your trading card game hub" },
      { property: "og:description", content: description },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Index,
});

function Index() {
  return <HubView title="MetaHub" nodes={SUB_HUBS} />;
}
