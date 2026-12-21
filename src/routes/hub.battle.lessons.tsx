import { createFileRoute } from "@tanstack/react-router";

import { Lessons } from "@/components/battle/lessons";

export const Route = createFileRoute("/hub/battle/lessons")({
  head: () => ({
    meta: [
      { title: "Lessons — MetaHub" },
      {
        name: "description",
        content:
          "Learn Pokémon TCG basics with interactive lessons, guided practice boards, hints, and a coach walkthrough.",
      },
    ],
  }),
  component: LessonsPage,
});

function LessonsPage() {
  return <Lessons />;
}
