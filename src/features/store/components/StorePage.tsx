import { DashboardLayout } from "@/features/dashboard/components/DashboardLayout";
import { useQuery } from "@tanstack/react-query";
import { commerce } from "@/features/commerce/api";
import { useAuthStore } from "@/features/auth/store/auth-store";
import { useNavigate } from "@tanstack/react-router";
import { useMemo, useRef, useState } from "react";

import { Footer } from "@/features/landing";
import { cn } from "@/shared/lib/utils";

import { useCatalog } from "../catalog";
import {
  activeFilterCount,
  browseProducts,
  colorFacets,
  emptyFilters,
  typeCounts,
  typeLabels,
  type CatalogFilters,
  type ProductTypeFilter,
  type SortKey,
} from "../lib/catalog-filters";
import { useCartCount } from "../store/cart-store";
import type { Product } from "../types";
import {
  EmptyResults,
  PAGE_SIZE,
  Pagination,
  ProductGrid,
  ProductGridSkeleton,
} from "./ProductGrid";
import {
  FilterDrawer,
  FilterSidebar,
  SortSelect,
  ViewToggle,
} from "./ProductFilters";
import { ProductSearch } from "./ProductSearch";
import {
  CartLink,
  CategoryNav,
  OrdersLink,
  StoreHeader,
} from "./StoreHeader";
import { FeaturedProducts, StoreHero } from "./StoreHero";

export function StorePage({ embedded = false }: { embedded?: boolean }) {
  const authenticated = useAuthStore((s) => s.isAuthenticated);
  return authenticated && !embedded ? (
    <DashboardLayout>
      <StoreContent embedded publicEntry />
    </DashboardLayout>
  ) : (
    <StoreContent embedded={embedded} publicEntry={!embedded} />
  );
}

/** Guest cart + signed-in server cart, counted exactly as before. */
function useStoreCartCount() {
  const guestCount = useCartCount();
  const userId = useAuthStore((s) => s.user?.id);
  const accountCart = useQuery({
    queryKey: ["commerce", "cart-count", userId],
    queryFn: () => commerce.cart(),
    enabled: !!userId,
  });
  return { cartCount: guestCount + (accountCart.data?.itemCount ?? 0), userId };
}

function StoreContent({
  embedded,
  publicEntry,
}: {
  embedded: boolean;
  publicEntry: boolean;
}) {
  const catalog = useCatalog();
  const products = useMemo(() => catalog.data ?? [], [catalog.data]);
  const navigate = useNavigate();
  const { cartCount, userId } = useStoreCartCount();

  const [searchQuery, setSearchQuery] = useState("");
  const [filters, setFiltersState] = useState<CatalogFilters>(emptyFilters);
  const [sort, setSortState] = useState<SortKey>("featured");
  const [view, setView] = useState<"grid" | "list">("grid");
  const [page, setPage] = useState(1);
  const [resetKey, setResetKey] = useState(0);
  const resultsRef = useRef<HTMLElement>(null);

  const results = useMemo(
    () => browseProducts(products, searchQuery, filters, sort),
    [products, searchQuery, filters, sort],
  );
  const counts = useMemo(() => {
    const t = typeCounts(products);
    return { all: products.length, ...t };
  }, [products]);
  const colors = useMemo(() => colorFacets(products), [products]);

  const pageCount = Math.max(1, Math.ceil(results.length / PAGE_SIZE));
  const currentPage = Math.min(page, pageCount);
  const pageItems = results.slice(
    (currentPage - 1) * PAGE_SIZE,
    currentPage * PAGE_SIZE,
  );

  const filtering = activeFilterCount(filters) > 0;
  const searching = searchQuery.trim().length > 0;
  const browsingAll = !filtering && !searching;
  // Dashboards are narrower, so the sidebar only appears on wider screens there.
  const sidebarAt = embedded ? "xl" : "lg";

  const scrollToResults = () =>
    resultsRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });

  const setFilters = (next: CatalogFilters) => {
    if (next === emptyFilters) setResetKey((k) => k + 1);
    setFiltersState(next);
    setPage(1);
  };
  const setType = (type: ProductTypeFilter) =>
    setFilters({ ...filters, type });
  const setSearch = (value: string) => {
    setSearchQuery(value);
    setPage(1);
  };
  const setSort = (value: SortKey) => {
    setSortState(value);
    setPage(1);
  };
  const resetAll = () => {
    setSearchQuery("");
    setFilters(emptyFilters);
  };

  const openProduct = (product: Product) =>
    void navigate({
      to: "/store/$slug",
      params: { slug: product.slug },
      search: { from: publicEntry ? "/store" : "/dashboard/store" },
    });

  const search = (
    <ProductSearch
      products={products}
      value={searchQuery}
      onChange={setSearch}
      onOpen={openProduct}
    />
  );
  const categoryNav = (
    <CategoryNav value={filters.type} counts={counts} onChange={setType} />
  );
  const panelProps = {
    filters,
    onChange: setFilters,
    typeCounts: counts,
    colors,
    resetKey,
  };

  const title =
    filters.type === "all" ? "All Products" : typeLabels[filters.type];

  return (
    <div
      className={cn(
        "relative overflow-x-clip bg-white text-[#331400] dark:bg-[#1C1611] dark:text-[#F5EEE4]",
        embedded ? "flex h-full min-h-0 flex-col overflow-y-hidden" : "min-h-screen",
      )}
    >
      {!embedded && (
        <StoreHeader
          search={search}
          cartCount={cartCount}
          categories={categoryNav}
        />
      )}

      {embedded && (
        <div className="shrink-0 border-b border-[#331400]/10 pt-2 md:pt-4 dark:border-[#F5EEE4]/10">
          <div className="flex items-center gap-2">
            <div className="min-w-0 flex-1 md:max-w-xl">{search}</div>
            <div className="ml-auto flex items-center gap-1">
              {userId && <OrdersLink />}
              <CartLink count={cartCount} />
            </div>
          </div>
          {categoryNav}
        </div>
      )}

      <div
        className={cn(
          "w-full",
          embedded
            ? "min-h-0 flex-1 overflow-y-auto py-4"
            : "mx-auto w-[95%] py-5 md:w-[90%] md:py-6",
        )}
      >
        <div className="flex flex-col gap-10 md:gap-14">
          {browsingAll && currentPage === 1 && (
            <>
              <StoreHero
                products={products}
                hasCustom={counts.custom > 0}
                onShopAll={() => {
                  setType("all");
                  scrollToResults();
                }}
                onCustomise={() => {
                  setType("custom");
                  scrollToResults();
                }}
              />
              {/* Only worth a separate row when the catalogue is big enough
                  that featured items would not just repeat the grid below. */}
              {products.length > PAGE_SIZE && (
                <FeaturedProducts
                  products={products}
                  wide={!embedded}
                  onOpen={openProduct}
                />
              )}
            </>
          )}

          <section
            id="store-results"
            ref={resultsRef}
            aria-labelledby="store-title"
            className="scroll-mt-48 md:scroll-mt-36"
          >
            <div className="flex items-start gap-8">
              {!catalog.isPending && !catalog.isError && products.length > 0 && (
                <div className={cn("hidden", sidebarAt === "lg" ? "lg:block" : "xl:block")}>
                  <FilterSidebar {...panelProps} />
                </div>
              )}

              <div className="flex min-w-0 flex-1 flex-col gap-5">
                <div className="flex flex-col gap-4 border-b border-[#331400]/10 pb-4 md:flex-row md:items-end md:justify-between dark:border-[#F5EEE4]/10">
                  <div>
                    <h1
                      id="store-title"
                      className="text-2xl font-bold tracking-tight text-[#1a0800] md:text-3xl dark:text-[#F5EEE4]"
                    >
                      {title}{" "}
                      {!catalog.isPending && (
                        <span className="text-sm font-medium text-[#331400]/60 md:text-base dark:text-[#F5EEE4]/60">
                          ({results.length}{" "}
                          {results.length === 1 ? "product" : "products"})
                        </span>
                      )}
                    </h1>
                    <p className="mt-1 text-sm text-[#331400]/65 dark:text-[#F5EEE4]/65">
                      {searching
                        ? `Results for “${searchQuery.trim()}”`
                        : "Discover products selected for you."}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <FilterDrawer
                      {...panelProps}
                      resultCount={results.length}
                      className={cn(
                        "flex-1 sm:flex-none",
                        sidebarAt === "lg" ? "lg:hidden" : "xl:hidden",
                      )}
                    />
                    <SortSelect
                      value={sort}
                      onChange={setSort}
                      className="flex-1 sm:w-56 sm:flex-none"
                    />
                    <ViewToggle value={view} onChange={setView} />
                  </div>
                </div>

                {catalog.isPending ? (
                  <ProductGridSkeleton view={view} wide={!embedded} />
                ) : catalog.isError ? (
                  <div
                    role="alert"
                    className="flex flex-col items-start gap-3 border border-[#331400]/15 bg-white p-5 text-sm dark:border-[#F5EEE4]/15 dark:bg-[#2B2119] dark:text-[#F5EEE4]"
                  >
                    <p className="font-semibold">Could not load products.</p>
                    <p className="text-[#331400]/65 dark:text-[#F5EEE4]/65">
                      Check your connection and try again.
                    </p>
                    <button
                      type="button"
                      onClick={() => void catalog.refetch()}
                      className="h-10 border-r-[3px] border-b-[3px] border-[#1a0800] bg-[#FED45C] px-5 font-semibold text-[#1a0800] dark:border-[#F5EEE4]"
                    >
                      Try again
                    </button>
                  </div>
                ) : results.length === 0 ? (
                  <EmptyResults
                    searching={products.length > 0}
                    onReset={resetAll}
                  />
                ) : (
                  <>
                    <ProductGrid
                      products={pageItems}
                      view={view}
                      wide={!embedded}
                      onOpen={openProduct}
                    />
                    <Pagination
                      page={currentPage}
                      pageCount={pageCount}
                      onPage={(n) => {
                        setPage(n);
                        scrollToResults();
                      }}
                    />
                  </>
                )}
              </div>
            </div>
          </section>
        </div>
      </div>

      {!embedded && <Footer />}
    </div>
  );
}