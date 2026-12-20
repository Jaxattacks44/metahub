import {
  ArrowLeftRight,
  BookOpen,
  Bot,
  CirclePlus,
  Globe,
  GraduationCap,
  Layers,
  LayoutGrid,
  Library,
  Search,
  Swords,
  Target,
  TrendingUp,
  WalletCards,
  type LucideIcon,
} from "lucide-react";

export type HubNode = {
  id: string;
  label: string;
  icon: LucideIcon;
};

export type SubHub = HubNode & { nodes: HubNode[] };

/** The whole navigation tree: Home Hub -> sub-hubs -> placeholder screens. */
export const SUB_HUBS: SubHub[] = [
  {
    id: "collection",
    label: "Collection",
    icon: Library,
    nodes: [
      { id: "view-collection", label: "View Collection", icon: LayoutGrid },
      { id: "add-to-collection", label: "Add to Collection", icon: CirclePlus },
      { id: "center-card", label: "Center Card", icon: Target },
    ],
  },
  {
    id: "battle",
    label: "Battle",
    icon: Swords,
    nodes: [
      { id: "battle-online", label: "Battle Online", icon: Globe },
      { id: "battle-assistant", label: "Battle Assistant", icon: Bot },
      { id: "lessons", label: "Lessons", icon: GraduationCap },
    ],
  },
  {
    id: "metacard",
    label: "MetaCard",
    icon: WalletCards,
    nodes: [
      { id: "card-search", label: "Card Search", icon: Search },
      { id: "trade-hub", label: "Trade Hub", icon: ArrowLeftRight },
      { id: "deck-builder", label: "Deck Builder", icon: Layers },
      { id: "market-values", label: "Market & Values", icon: TrendingUp },
      { id: "meta-guides", label: "Meta & Guides", icon: BookOpen },
    ],
  },
];

export function getSubHub(hubId: string): SubHub | undefined {
  return SUB_HUBS.find((h) => h.id === hubId);
}

export function getPage(hubId: string, pageId: string): HubNode | undefined {
  return getSubHub(hubId)?.nodes.find((n) => n.id === pageId);
}
