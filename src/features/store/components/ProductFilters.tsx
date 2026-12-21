import { useState } from "react";
import { LayoutGrid, List, SlidersHorizontal } from "lucide-react";

import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/shared/components/ui/select";
import {
  Sheet,
  SheetContent,
  SheetTitle,
} from "@/shared/components/ui/sheet";
import { cn } from "@/shared/lib/utils";

import {
  activeFilterCount,
  emptyFilters,
  sortLabels,
  type CatalogFilters,
  type ColorFacet,
  type SortKey,
} from "../lib/catalog-filters";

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

const isSortKey = (value: string | null): value is SortKey =>
  value !== null && Object.prototype.hasOwnProperty.call(sortLabels, value);

function FilterPanel({ filters, onChange, typeCounts, colors }: PanelProps) {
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

function ResetButton({ onReset }: { onReset: () => void }) {
  return (
    <button
      type="button"
      onClick={onReset}
      className="py-1 text-sm font-medium text-[#8A5A00] underline underline-offset-2 hover:text-[#1a0800] dark:text-[#FED45C] dark:hover:text-[#F5EEE4]"
    >
      Reset all
    </button>
  );
}

/** Desktop sidebar. `key` it on the filters reset so the price boxes clear. */
export function FilterSidebar(props: PanelProps & { resetKey: number }) {
  return (
    <aside aria-label="Filters" className="w-60 shrink-0">
      <div className="mb-4 flex items-baseline justify-between">
        <h2 className="text-lg font-semibold text-[#1a0800] dark:text-[#F5EEE4]">
          Filters
        </h2>
        {activeFilterCount(props.filters) > 0 && (
          <ResetButton onReset={() => props.onChange(emptyFilters)} />
        )}
      </div>
      <FilterPanel key={props.resetKey} {...props} />
    </aside>
  );
}

/** Phones and tablets: the same filters in a sheet from the bottom. */
export function FilterDrawer({
  resultCount,
  resetKey,
  className,
  ...props
}: PanelProps & { resultCount: number; resetKey: number; className?: string }) {
  const [open, setOpen] = useState(false);
  const count = activeFilterCount(props.filters);
  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className={cn(
          "flex h-11 items-center justify-center gap-2 border border-[#331400]/25 bg-white px-4 text-sm font-semibold text-[#1a0800] dark:border-[#F5EEE4]/25 dark:bg-[#2B2119] dark:text-[#F5EEE4]",
          className,
        )}
      >
        <SlidersHorizontal className="h-4 w-4" />
        Filters{count > 0 && ` · ${count}`}
      </button>
      <Sheet open={open} onOpenChange={setOpen}>
        <SheetContent
          side="bottom"
          className="max-h-[88dvh] gap-0 rounded-none border-[#331400]/10 bg-white p-0 text-[#1a0800] dark:border-[#F5EEE4]/10 dark:bg-[#1C1611] dark:text-[#F5EEE4]"
        >
          <div className="flex justify-center pt-2" aria-hidden="true">
            <span className="h-1 w-10 rounded-full bg-[#331400]/20 dark:bg-[#F5EEE4]/25" />
          </div>
          <div className="flex items-center justify-between border-b border-[#331400]/10 px-5 py-3 pr-14 dark:border-[#F5EEE4]/10">
            <SheetTitle className="text-lg font-semibold text-[#1a0800] dark:text-[#F5EEE4]">
              Filters
            </SheetTitle>
            {count > 0 && (
              <ResetButton onReset={() => props.onChange(emptyFilters)} />
            )}
          </div>
          <div className="min-h-0 flex-1 overflow-y-auto px-5 pb-6">
            <FilterPanel key={resetKey} {...props} />
          </div>
          <div className="border-t border-[#331400]/10 px-5 pt-3 pb-[max(1rem,env(safe-area-inset-bottom))] dark:border-[#F5EEE4]/10">
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="flex h-12 w-full items-center justify-center border-r-[3px] border-b-[3px] border-[#1a0800] bg-[#FED45C] text-[15px] font-semibold text-[#1a0800] dark:border-[#F5EEE4]"
            >
              Show {resultCount} {resultCount === 1 ? "product" : "products"}
            </button>
          </div>
        </SheetContent>
      </Sheet>
    </>
  );
}

export function SortSelect({
  value,
  onChange,
  className,
}: {
  value: SortKey;
  onChange: (value: SortKey) => void;
  className?: string;
}) {
  const updateSort = (next: string | null) => {
    if (isSortKey(next)) onChange(next);
  };

  return (
    <div
      className={cn(
        "flex h-11 min-w-0 items-center border border-[#331400]/25 bg-white dark:border-[#F5EEE4]/25 dark:bg-[#2B2119]",
        className,
      )}
    >
      <span
        aria-hidden="true"
        className="pl-3 text-xs whitespace-nowrap text-[#331400]/60 dark:text-[#F5EEE4]/60"
      >
        Sort:
      </span>
      <Select value={value} onValueChange={updateSort}>
        <SelectTrigger
          aria-label="Sort products"
          className="h-full min-w-0 flex-1 border-0 bg-transparent px-1.5 pr-2 text-sm font-semibold text-[#1a0800] shadow-none focus-visible:ring-0 dark:bg-transparent dark:text-[#F5EEE4]"
        >
          <SelectValue />
        </SelectTrigger>
        <SelectContent
          align="end"
          className="min-w-[220px] border-[#331400]/20 bg-white text-[#1a0800] dark:border-[#F5EEE4]/20 dark:bg-[#2B2119] dark:text-[#F5EEE4]"
        >
          {(Object.keys(sortLabels) as SortKey[]).map((key) => (
            <SelectItem
              key={key}
              value={key}
              className="py-2 text-[#1a0800] data-[highlighted]:bg-[#FED45C] data-[highlighted]:text-[#000] data-[selected]:bg-[#FED45C] data-[selected]:text-[#1a0800] dark:text-[#F5EEE4] dark:data-[highlighted]:bg-[#FED45C] dark:data-[highlighted]:text-[#000] dark:data-[selected]:bg-[#FED45C] dark:data-[selected]:text-[#1a0800]"
            >
              {sortLabels[key]}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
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