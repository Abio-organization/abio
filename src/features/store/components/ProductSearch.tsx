import { useId, useMemo, useRef, useState } from "react";
import { Search, X } from "lucide-react";

import { cn } from "@/shared/lib/utils";

import { lowestPrice, matchesSearch } from "../lib/catalog-filters";
import { formatNaira } from "../lib/pricing";
import type { Product } from "../types";

/**
 * Live search: typing filters the catalogue straight away, and up to five
 * matching products are suggested underneath so a shopper can jump to one.
 */
export function ProductSearch({
  products,
  value,
  onChange,
  onOpen,
  onSubmit,
  className,
}: {
  products: Product[];
  value: string;
  onChange: (value: string) => void;
  onOpen: (product: Product) => void;
  onSubmit?: () => void;
  className?: string;
}) {
  const listId = useId();
  const inputRef = useRef<HTMLInputElement>(null);
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);

  const suggestions = useMemo(
    () =>
      value.trim()
        ? products.filter((p) => matchesSearch(p, value)).slice(0, 5)
        : [],
    [products, value],
  );
  const showList = open && suggestions.length > 0;

  const choose = (product: Product) => {
    setOpen(false);
    setActive(-1);
    onOpen(product);
  };

  return (
    <div
      className={cn("relative", className)}
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget)) setOpen(false);
      }}
    >
      <form
        role="search"
        onSubmit={(e) => {
          e.preventDefault();
          if (active >= 0 && suggestions[active]) choose(suggestions[active]);
          else {
            setOpen(false);
            if (onSubmit) return onSubmit();
            document
              .getElementById("store-results")
              ?.scrollIntoView({ behavior: "smooth", block: "start" });
          }
        }}
        className="flex h-11 items-center border-[1.5px] border-[#1a0800] bg-white focus-within:ring-2 focus-within:ring-[#FED45C] dark:border-[#F5EEE4]/40 dark:bg-[#2B2119]"
      >
        <input
          ref={inputRef}
          type="search"
          role="combobox"
          aria-label="Search products"
          aria-expanded={showList}
          aria-controls={listId}
          aria-autocomplete="list"
          aria-activedescendant={
            active >= 0 ? `${listId}-${active}` : undefined
          }
          autoComplete="off"
          placeholder="Search products or colours"
          value={value}
          onChange={(e) => {
            onChange(e.target.value);
            setOpen(true);
            setActive(-1);
          }}
          onFocus={() => setOpen(true)}
          onKeyDown={(e) => {
            if (!suggestions.length) return;
            if (e.key === "ArrowDown") {
              e.preventDefault();
              setOpen(true);
              setActive((i) => (i + 1) % suggestions.length);
            } else if (e.key === "ArrowUp") {
              e.preventDefault();
              setActive((i) => (i <= 0 ? suggestions.length - 1 : i - 1));
            } else if (e.key === "Escape") {
              setOpen(false);
              setActive(-1);
            }
          }}
          className="h-full min-w-0 flex-1 bg-transparent px-4 text-sm text-[#1a0800] outline-none placeholder:text-[#331400]/50 dark:text-[#F5EEE4] dark:placeholder:text-[#F5EEE4]/45 [&::-webkit-search-cancel-button]:hidden"
        />
        {value && (
          <button
            type="button"
            aria-label="Clear search"
            onClick={() => {
              onChange("");
              inputRef.current?.focus();
            }}
            className="flex h-full w-10 items-center justify-center text-[#331400]/60 hover:text-[#1a0800] dark:text-[#F5EEE4]/60 dark:hover:text-[#F5EEE4]"
          >
            <X className="h-4 w-4" />
          </button>
        )}
        <button
          type="submit"
          aria-label="Search"
          className="flex h-full w-12 shrink-0 items-center justify-center bg-[#FED45C] text-[#1a0800] hover:brightness-95 sm:w-14"
        >
          <Search className="h-[18px] w-[18px]" strokeWidth={2.4} />
        </button>
      </form>

      {showList && (
        <ul
          id={listId}
          role="listbox"
          aria-label="Suggested products"
          className="absolute top-full right-0 left-0 z-40 mt-1 border border-[#331400]/15 bg-white py-1 shadow-[0_10px_30px_rgba(26,8,0,0.12)] dark:border-[#F5EEE4]/15 dark:bg-[#2B2119]"
        >
          {suggestions.map((p, i) => (
            <li
              key={p.id}
              id={`${listId}-${i}`}
              role="option"
              aria-selected={i === active}
              tabIndex={-1}
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => choose(p)}
              onMouseEnter={() => setActive(i)}
              className={cn(
                "flex cursor-pointer items-center gap-3 px-3 py-2",
                i === active && "bg-[#FFF6DC] dark:bg-[#F5EEE4]/10",
              )}
            >
              <img
                src={p.defaultImage || "/icons/A.bio.svg"}
                alt=""
                className="h-10 w-10 shrink-0 bg-[#F4F1EC] object-contain p-1 dark:bg-[#1C1611]"
              />
              <span className="min-w-0 flex-1 truncate text-sm font-medium text-[#1a0800] dark:text-[#F5EEE4]">
                {p.name}
              </span>
              <span className="shrink-0 text-sm font-semibold text-[#331400] dark:text-[#F5EEE4]/80">
                {formatNaira(lowestPrice(p))}
              </span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
