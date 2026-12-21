import { createFileRoute } from "@tanstack/react-router";
import { lazy, Suspense } from "react";

import { RouteLoading } from "@/components/route-loading";

const Lessons = lazy(() =>
  import("@/components/battle/lessons").then((module) => ({ default: module.Lessons })),
);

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
  return (
    <Suspense fallback={<RouteLoading />}>
      <Lessons />
    </Suspense>
  );
}
