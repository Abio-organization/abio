import { useState } from "react";
import { LayoutGrid, List } from "lucide-react";

import { cn } from "@/shared/lib/utils";

import { type CatalogFilters, type ColorFacet } from "../lib/catalog-filters";

const heading =
  "mb-3 text-xs font-bold tracking-[0.08em] text-[#1a0800] uppercase dark:text-[#F5EEE4]";
const section = "border-t border-[#331400]/10 pt-4 dark:border-[#F5EEE4]/10";
const field =
  "h-11 w-0 min-w-0 flex-1 border border-[#331400]/25 bg-white px-3 text-sm text-[#1a0800] outline-none placeholder:text-[#331400]/45 focus:border-[#1a0800] dark:border-[#F5EEE4]/25 dark:bg-[#2B2119] dark:text-[#F5EEE4] dark:focus:border-[#FED45C]";

interface PanelProps {
  filters: CatalogFilters;
  onChange: (filters: CatalogFilters) => void;
  typeCounts: { all: number; standard: number; custom: number };
  colors: ColorFacet[];
}

const toNumber = (v: string) => {
  const n = Number(v.replace(/[^\d.]/g, ""));
  return v.trim() && Number.isFinite(n) ? n : null;
};

export function FilterPanel({
  filters,
  onChange,
  typeCounts,
  colors,
}: PanelProps) {
  const [min, setMin] = useState(filters.minPrice?.toString() ?? "");
  const [max, setMax] = useState(filters.maxPrice?.toString() ?? "");
  const set = (patch: Partial<CatalogFilters>) =>
    onChange({ ...filters, ...patch });

  const types = [
    { id: "all", label: "All categories", count: typeCounts.all },
    { id: "standard", label: "Ready-made", count: typeCounts.standard },
    { id: "custom", label: "Custom design", count: typeCounts.custom },
  ] as const;

  return (
    <div className="flex flex-col gap-5">
      <fieldset className={section}>
        <legend className={heading}>Category</legend>
        <div className="flex flex-col">
          {types
            .filter((t) => t.id === "all" || t.count > 0)
            .map((t) => (
              <label
                key={t.id}
                className={cn(
                  "flex min-h-10 cursor-pointer items-center justify-between gap-2 px-2.5 text-sm text-[#1a0800] dark:text-[#F5EEE4]",
                  filters.type === t.id &&
                    "bg-[#FFF6DC] font-semibold dark:bg-[#F5EEE4]/10",
                )}
              >
                <span className="flex items-center gap-2.5">
                  <input
                    type="radio"
                    name="store-type"
                    checked={filters.type === t.id}
                    onChange={() => set({ type: t.id })}
                    className="h-4 w-4 accent-[#1a0800] dark:accent-[#FED45C]"
                  />
                  {t.label}
                </span>
                <span className="text-xs text-[#331400]/60 dark:text-[#F5EEE4]/60">
                  {t.count}
                </span>
              </label>
            ))}
        </div>
      </fieldset>

      <fieldset className={section}>
        <legend className={heading}>Price (₦)</legend>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            let lo = toNumber(min);
            let hi = toNumber(max);
            if (lo != null && hi != null && lo > hi) [lo, hi] = [hi, lo];
            set({ minPrice: lo, maxPrice: hi });
          }}
          className="flex flex-col gap-2.5"
        >
          <div className="flex items-center gap-2">
            <input
              inputMode="numeric"
              aria-label="Minimum price"
              placeholder="Min"
              value={min}
              onChange={(e) => setMin(e.target.value)}
              className={field}
            />
            <span aria-hidden="true" className="text-[#331400]/50">
              –
            </span>
            <input
              inputMode="numeric"
              aria-label="Maximum price"
              placeholder="Max"
              value={max}
              onChange={(e) => setMax(e.target.value)}
              className={field}
            />
          </div>
          <button
            type="submit"
            className="h-10 border-[1.5px] border-[#1a0800] text-sm font-semibold text-[#1a0800] hover:bg-[#331400]/5 dark:border-[#F5EEE4] dark:text-[#F5EEE4] dark:hover:bg-[#F5EEE4]/10"
          >
            Apply price
          </button>
        </form>
      </fieldset>

      <fieldset className={section}>
        <legend className={heading}>Availability</legend>
        <label className="flex min-h-10 cursor-pointer items-center gap-2.5 text-sm text-[#1a0800] dark:text-[#F5EEE4]">
          <input
            type="checkbox"
            checked={filters.inStockOnly}
            onChange={(e) => set({ inStockOnly: e.target.checked })}
            className="h-4 w-4 accent-[#1a0800] dark:accent-[#FED45C]"
          />
          In stock only
        </label>
      </fieldset>

      {colors.length > 0 && (
        <fieldset className={section}>
          <legend className={heading}>Colour</legend>
          <div className="flex flex-wrap gap-2">
            {colors.map((c) => {
              const on = filters.colors.includes(c.key);
              return (
                <button
                  key={c.key}
                  type="button"
                  aria-pressed={on}
                  title={`${c.name} (${c.count})`}
                  onClick={() =>
                    set({
                      colors: on
                        ? filters.colors.filter((k) => k !== c.key)
                        : [...filters.colors, c.key],
                    })
                  }
                  className={cn(
                    "flex h-9 items-center gap-2 border px-2 text-xs text-[#1a0800] dark:text-[#F5EEE4]",
                    on
                      ? "border-[#1a0800] bg-[#FFF6DC] font-semibold dark:border-[#FED45C] dark:bg-[#F5EEE4]/10"
                      : "border-[#331400]/20 hover:border-[#331400]/50 dark:border-[#F5EEE4]/20",
                  )}
                >
                  <span
                    aria-hidden="true"
                    className="h-4 w-4 border border-[#331400]/25 dark:border-[#F5EEE4]/25"
                    style={{ backgroundColor: c.code }}
                  />
                  {c.name}
                </button>
              );
            })}
          </div>
        </fieldset>
      )}
    </div>
  );
}

export function ViewToggle({
  value,
  onChange,
}: {
  value: "grid" | "list";
  onChange: (value: "grid" | "list") => void;
}) {
  const btn = (on: boolean) =>
    cn(
      "flex h-full w-11 items-center justify-center transition-colors",
      on
        ? "bg-[#FED45C] text-[#1a0800]"
        : "text-[#331400]/70 hover:bg-[#331400]/5 dark:text-[#F5EEE4]/70 dark:hover:bg-[#F5EEE4]/10",
    );
  return (
    <div
      role="group"
      aria-label="Product layout"
      className="hidden h-11 shrink-0 border border-[#331400]/25 sm:flex dark:border-[#F5EEE4]/25"
    >
      <button
        type="button"
        aria-label="Grid view"
        aria-pressed={value === "grid"}
        onClick={() => onChange("grid")}
        className={btn(value === "grid")}
      >
        <LayoutGrid className="h-4 w-4" />
      </button>
      <button
        type="button"
        aria-label="List view"
        aria-pressed={value === "list"}
        onClick={() => onChange("list")}
        className={cn(
          btn(value === "list"),
          "border-l border-[#331400]/25 dark:border-[#F5EEE4]/25",
        )}
      >
        <List className="h-4 w-4" />
      </button>
    </div>
  );
}
