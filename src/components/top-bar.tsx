import { Link } from "@tanstack/react-router";
import { ChevronDown, Gamepad2, Palette } from "lucide-react";

import { useAppSettings } from "@/components/app-settings";
import { LogoMark } from "@/components/logo-mark";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { ACCENTS, GAMES, gameLabel, isAccentId, isGameId } from "@/lib/games";

const triggerClass =
  "inline-flex h-9 items-center gap-2 rounded-full border border-border bg-card/50 px-3 text-sm font-medium text-foreground backdrop-blur-md transition-colors hover:border-primary/60 hover:bg-card/80 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring data-[state=open]:border-primary/60";

export function TopBar() {
  const { game, setGame, accent, setAccent } = useAppSettings();
  const currentAccent = ACCENTS.find((a) => a.id === accent);

  return (
    <header className="sticky top-0 z-40 border-b border-border bg-background/70 backdrop-blur-xl">
      <div className="mx-auto grid h-14 max-w-6xl grid-cols-[minmax(0,1fr)_auto] items-center gap-3 px-4 sm:px-6">
        <Link
          to="/"
          aria-label="MetaHub home"
          className="group inline-flex min-w-0 items-center gap-2 justify-self-start rounded-full focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring"
        >
          <LogoMark className="size-7 shrink-0 text-primary drop-shadow-glow transition-transform duration-300 group-hover:rotate-[60deg]" />
          <span className="truncate text-lg font-semibold tracking-tight text-foreground">
            Meta<span className="text-primary">Hub</span>
          </span>
        </Link>

        <div className="flex shrink-0 items-center gap-2">
          <DropdownMenu>
            <DropdownMenuTrigger className={triggerClass} aria-label={`Game: ${gameLabel(game)}`}>
              <Gamepad2 className="hidden size-4 shrink-0 text-primary sm:block" />
              <span className="max-w-[6.75rem] truncate sm:max-w-none">{gameLabel(game)}</span>
              <ChevronDown className="size-4 shrink-0 text-muted-foreground" />
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="min-w-52">
              <DropdownMenuLabel>Game</DropdownMenuLabel>
              <DropdownMenuSeparator />
              <DropdownMenuRadioGroup
                value={game}
                onValueChange={(v) => {
                  if (isGameId(v)) setGame(v);
                }}
              >
                {GAMES.map((g) => (
                  <DropdownMenuRadioItem key={g.id} value={g.id}>
                    {g.label}
                  </DropdownMenuRadioItem>
                ))}
              </DropdownMenuRadioGroup>
            </DropdownMenuContent>
          </DropdownMenu>

          <DropdownMenu>
            <DropdownMenuTrigger
              className={triggerClass}
              aria-label={`Accent color: ${currentAccent?.label ?? ""}`}
            >
              <Palette className="size-4 shrink-0 text-primary" />
              <span className="hidden sm:inline">{currentAccent?.label}</span>
              <span className="size-3 shrink-0 rounded-full bg-primary shadow-glow-sm" />
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="min-w-44">
              <DropdownMenuLabel>Accent color</DropdownMenuLabel>
              <DropdownMenuSeparator />
              <DropdownMenuRadioGroup
                value={accent}
                onValueChange={(v) => {
                  if (isAccentId(v)) setAccent(v);
                }}
              >
                {ACCENTS.map((a) => (
                  <DropdownMenuRadioItem key={a.id} value={a.id}>
                    <span className={`size-3 shrink-0 rounded-full ${a.swatch}`} />
                    {a.label}
                  </DropdownMenuRadioItem>
                ))}
              </DropdownMenuRadioGroup>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>
    </header>
  );
}
