import { SearchX, ShoppingBag } from "lucide-react";

import { cn } from "@/shared/lib/utils";

import type { Product } from "../types";
import { ProductCard, ProductCardSkeleton } from "./ProductCard";

export const PAGE_SIZE = 12;

const gridClass = (view: "grid" | "list", wide: boolean) =>
  view === "list"
    ? "flex flex-col gap-3"
    : cn(
        "grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3",
        wide ? "xl:grid-cols-4" : "2xl:grid-cols-4",
      );

export function ProductGrid({
  products,
  view,
  wide,
  onOpen,
}: {
  products: Product[];
  view: "grid" | "list";
  /** True when the grid has the full page width beside the sidebar. */
  wide: boolean;
  onOpen: (product: Product) => void;
}) {
  return (
    <ul className={gridClass(view, wide)}>
      {products.map((product) => (
        <li key={product.id} className="min-w-0">
          <ProductCard
            product={product}
            view={view}
            onClick={() => onOpen(product)}
          />
        </li>
      ))}
    </ul>
  );
}

export function ProductGridSkeleton({
  view,
  wide,
}: {
  view: "grid" | "list";
  wide: boolean;
}) {
  return (
    <div role="status" aria-label="Loading products">
      <div className={gridClass(view, wide)}>
        {Array.from({ length: 8 }, (_, i) => (
          <ProductCardSkeleton key={i} view={view} />
        ))}
      </div>
    </div>
  );
}

export function EmptyResults({
  searching,
  onReset,
}: {
  searching: boolean;
  onReset?: () => void;
}) {
  const Icon = searching ? SearchX : ShoppingBag;
  return (
    <div className="flex flex-col items-center gap-3 border border-dashed border-[#331400]/20 px-6 py-16 text-center dark:border-[#F5EEE4]/20">
      <span className="flex h-14 w-14 items-center justify-center bg-[#331400]/5 dark:bg-[#F5EEE4]/5">
        <Icon className="h-7 w-7 text-[#331400]/50 dark:text-[#F5EEE4]/50" />
      </span>
      <p className="text-base font-semibold text-[#1a0800] dark:text-[#F5EEE4]">
        {searching ? "No products match your search" : "No products yet"}
      </p>
      <p className="max-w-sm text-sm text-[#331400]/65 dark:text-[#F5EEE4]/65">
        {searching
          ? "Try a different word, or clear your filters to see everything."
          : "New products will show up here as soon as they are added."}
      </p>
      {searching && onReset && (
        <button
          type="button"
          onClick={onReset}
          className="mt-1 border-[1.5px] border-[#1a0800] px-5 py-2.5 text-sm font-semibold text-[#1a0800] hover:bg-[#331400]/5 dark:border-[#F5EEE4] dark:text-[#F5EEE4] dark:hover:bg-[#F5EEE4]/10"
        >
          Clear search and filters
        </button>
      )}
    </div>
  );
}

export function Pagination({
  page,
  pageCount,
  onPage,
}: {
  page: number;
  pageCount: number;
  onPage: (page: number) => void;
}) {
  if (pageCount <= 1) return null;
  const base =
    "flex h-10 min-w-10 items-center justify-center border px-3 text-sm font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-40";
  const idle =
    "border-[#331400]/20 bg-white text-[#1a0800] hover:bg-[#331400]/5 dark:border-[#F5EEE4]/20 dark:bg-[#2B2119] dark:text-[#F5EEE4] dark:hover:bg-[#F5EEE4]/10";
  return (
    <nav
      aria-label="Pagination"
      className="flex flex-wrap items-center justify-center gap-1.5 pt-4"
    >
      <button
        type="button"
        className={cn(base, idle)}
        disabled={page === 1}
        onClick={() => onPage(page - 1)}
      >
        Previous
      </button>
      {Array.from({ length: pageCount }, (_, i) => i + 1).map((n) => (
        <button
          key={n}
          type="button"
          aria-current={n === page ? "page" : undefined}
          onClick={() => onPage(n)}
          className={cn(
            base,
            n === page
              ? "border-[#1a0800] bg-[#1a0800] text-white dark:border-[#FED45C] dark:bg-[#FED45C] dark:text-[#1a0800]"
              : idle,
          )}
        >
          {n}
        </button>
      ))}
      <button
        type="button"
        className={cn(base, idle)}
        disabled={page === pageCount}
        onClick={() => onPage(page + 1)}
      >
        Next
      </button>
    </nav>
  );
}