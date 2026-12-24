import { create } from "zustand";
import { persist } from "zustand/middleware";
import { useAuthStore } from "@/features/auth/store/auth-store";
import {
  emptyFilters,
  type CatalogFilters,
  type SortKey,
} from "../lib/catalog-filters";
import type { Product } from "../types";

export type Category = "all" | "cards" | "gear" | "custom";
export const categoryTitles = {
  all: "Shop all",
  cards: "NFC cards",
  gear: "Accessories",
  custom: "Custom studio",
};
export function categoryOf(p: Product): Category {
  if (p.type === "custom") return "custom";
  return /\b(?:tags?|keychains?|key[ -]?rings?|bands?|wristbands?|bracelets?|loops?|fobs?|stickers?|rings?|accessor(?:y|ies))\b/i.test(
    [p.name, p.slug, p.tagline].join(" "),
  )
    ? "gear"
    : "cards";
}
export type Panel =
  | "search"
  | "menu"
  | "saved"
  | "bag"
  | "filter"
  | "sort"
  | "help";
interface Browse {
  category: Category;
  filters: CatalogFilters;
  search: string;
  sort: SortKey;
  view: "grid" | "list";
  page: number;
}
export const initialBrowse: Browse = {
  category: "all",
  filters: emptyFilters,
  search: "",
  sort: "featured",
  view: "grid",
  page: 1,
};
interface Session {
  browse: Browse;
  variants: Record<string, string>;
  setBrowse: (next: Partial<Browse>) => void;
  select: (id: string, variantId: string) => void;
}
// Keep the chosen finish and filters when returning from a product route.
export const useStoreSession = create<Session>()((set) => ({
  browse: initialBrowse,
  variants: {},
  setBrowse: (patch) =>
    set((state) => ({ browse: { ...state.browse, page: 1, ...patch } })),
  select: (id, variantId) =>
    set((state) => ({ variants: { ...state.variants, [id]: variantId } })),
}));

type Saved = {
  ids: Record<string, string[]>;
  toggle: (owner: string, id: string) => void;
};
const useSaved = create<Saved>()(
  persist(
    (set) => ({
      ids: {},
      toggle: (owner, id) =>
        set((state) => {
          const current = state.ids[owner] ?? [];
          return {
            ids: {
              ...state.ids,
              [owner]: current.includes(id)
                ? current.filter((value) => value !== id)
                : [...current, id],
            },
          };
        }),
    }),
    { name: "abio-store-saved" },
  ),
);
const none: string[] = [];
export function useFavourites() {
  const owner = useAuthStore((s) => s.user?.id ?? "guest");
  const ids = useSaved((s) => s.ids[owner] ?? none);
  const toggle = useSaved((s) => s.toggle);
  return { ids, toggle: (id: string) => toggle(owner, id) };
}
export const priceLabel = (amount: number) =>
  new Intl.NumberFormat("en-NG", {
    style: "currency",
    currency: "NGN",
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  }).format(amount);
