import { Link } from "@tanstack/react-router";
import type { ReactNode } from "react";

import type { HubNode } from "@/lib/hubs";

const RADIUS_X = 35;
const RADIUS_Y = 36;

const nodeClass =
  "glass-node animate-node-in absolute flex aspect-square w-[26cqw] -translate-x-1/2 -translate-y-1/2 flex-col items-center justify-center gap-[1.2cqw] rounded-full p-[2.5cqw] text-center text-foreground hover:scale-108 focus-visible:scale-108 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring";

type HubViewProps = {
  title: string;
  nodes: HubNode[];
  /** Set on a sub-hub: its nodes open placeholder screens instead of sub-hubs. */
  parentId?: string;
  back?: ReactNode;
};

export function HubView({ title, nodes, parentId, back }: HubViewProps) {
  const placed = nodes.map((node, i) => {
    const angle = ((-90 + (i * 360) / nodes.length) * Math.PI) / 180;
    return {
      node,
      x: 50 + RADIUS_X * Math.cos(angle),
      y: 50 + RADIUS_Y * Math.sin(angle),
    };
  });

  return (
    <main className="mx-auto flex min-h-[calc(100dvh-3.5rem)] w-full max-w-6xl flex-col px-4 pt-4 pb-8 sm:px-6">
      <div className="flex h-9 items-center">{back}</div>

      <div className="flex flex-1 items-center justify-center py-4">
        <div
          key={parentId ?? "home"}
          className="animate-hub-in @container relative aspect-[4/5] w-full max-w-md sm:aspect-square sm:max-w-[min(38rem,calc(100dvh-11rem))]"
        >
          <svg
            className="absolute inset-0 size-full overflow-visible"
            viewBox="0 0 100 100"
            preserveAspectRatio="none"
            aria-hidden="true"
          >
            {placed.map(({ node, x, y }) => (
              <g key={node.id}>
                <line x1="50" y1="50" x2={x} y2={y} className="hub-line" />
                <line x1="50" y1="50" x2={x} y2={y} className="hub-line-flow" />
              </g>
            ))}
          </svg>

          <div className="hub-core absolute top-1/2 left-1/2 flex aspect-square w-[32cqw] -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full p-[3cqw] text-center">
            <h1 className="text-[clamp(1rem,5cqw,1.875rem)] leading-tight font-semibold tracking-tight text-foreground">
              {title}
            </h1>
          </div>

          <nav aria-label={`${title} sections`}>
            {placed.map(({ node, x, y }, i) => {
              const Icon = node.icon;
              const style = {
                left: `${x}%`,
                top: `${y}%`,
                animationDelay: `${120 + i * 70}ms`,
              };
              const inner = (
                <>
                  <Icon className="size-[clamp(1.125rem,5.5cqw,2rem)] shrink-0 text-primary drop-shadow-glow" />
                  <span className="text-[clamp(0.625rem,2.6cqw,0.9375rem)] leading-tight font-medium text-balance">
                    {node.label}
                  </span>
                </>
              );
              return parentId ? (
                <Link
                  key={node.id}
                  to="/hub/$hubId/$pageId"
                  params={{ hubId: parentId, pageId: node.id }}
                  className={nodeClass}
                  style={style}
                >
                  {inner}
                </Link>
              ) : (
                <Link
                  key={node.id}
                  to="/hub/$hubId"
                  params={{ hubId: node.id }}
                  className={nodeClass}
                  style={style}
                >
                  {inner}
                </Link>
              );
            })}
          </nav>
        </div>
      </div>
    </main>
  );
}
