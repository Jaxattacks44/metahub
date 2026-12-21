import { createFileRoute } from "@tanstack/react-router";

import { BattleAssistant } from "@/components/battle/battle-assistant";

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
  return <BattleAssistant />;
}
