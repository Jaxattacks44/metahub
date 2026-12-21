import { createFileRoute } from "@tanstack/react-router";
import { lazy, Suspense } from "react";

import { RouteLoading } from "@/components/route-loading";

const BattleAssistant = lazy(() =>
  import("@/components/battle/battle-assistant").then((module) => ({
    default: module.BattleAssistant,
  })),
);

export const Route = createFileRoute("/hub/battle/battle-assistant")({
  head: () => ({
    meta: [
      { title: "Battle Assistant — MetaHub" },
      {
        name: "description",
        content:
          "Track active Pokémon HP, special conditions, turns, coin flips, and prize cards in a live tabletop match companion.",
      },
    ],
  }),
  component: BattleAssistantPage,
});

function BattleAssistantPage() {
  return (
    <Suspense fallback={<RouteLoading />}>
      <BattleAssistant />
    </Suspense>
  );
}
