import { createFileRoute } from "@tanstack/react-router";
import { lazy, Suspense } from "react";

import { RouteLoading } from "@/components/route-loading";

const CardCenteringTool = lazy(() =>
  import("@/components/collection/card-centering-tool").then((module) => ({
    default: module.CardCenteringTool,
  })),
);

export const Route = createFileRoute("/hub/collection/center-card")({
  head: () => ({
    meta: [
      { title: "Center Card — MetaHub" },
      {
        name: "description",
        content:
          "Measure trading card centering with draggable outer edge and inner border guides.",
      },
    ],
  }),
  component: CenterCardPage,
});

function CenterCardPage() {
  return (
    <Suspense fallback={<RouteLoading />}>
      <CardCenteringTool />
    </Suspense>
  );
}
