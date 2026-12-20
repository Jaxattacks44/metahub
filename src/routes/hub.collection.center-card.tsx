import { createFileRoute } from "@tanstack/react-router";

import { CardCenteringTool } from "@/components/collection/card-centering-tool";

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
  return <CardCenteringTool />;
}
