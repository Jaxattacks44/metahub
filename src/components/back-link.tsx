import { Link } from "@tanstack/react-router";
import { ChevronLeft } from "lucide-react";

const backClass =
  "inline-flex h-9 items-center gap-1 rounded-full border border-border bg-card/50 pr-4 pl-2.5 text-sm font-medium text-foreground backdrop-blur-md transition-colors hover:border-primary/60 hover:text-primary focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring";

/** "< Back" button. Without a hubId it returns to the Home Hub. */
export function BackLink({ hubId }: { hubId?: string }) {
  const content = (
    <>
      <ChevronLeft className="size-4" />
      Back
    </>
  );
  if (hubId) {
    return (
      <Link to="/hub/$hubId" params={{ hubId }} className={backClass}>
        {content}
      </Link>
    );
  }
  return (
    <Link to="/" className={backClass}>
      {content}
    </Link>
  );
}
