import { DashboardLayout } from "@/features/dashboard/components/DashboardLayout";
import { useQuery } from "@tanstack/react-query";
import { commerce } from "@/features/commerce/api";
import { CartContents } from "@/features/commerce/Cart";
import { DELIVERY_SUMMARY } from "@/features/commerce/delivery";
import { useAuthStore } from "@/features/auth/store/auth-store";
import { Link, useNavigate } from "@tanstack/react-router";
import { useMemo, useRef, useState, type ReactNode } from "react";
import {
  Check,
  ChevronDown,
  ChevronRight,
  Heart,
  Plus,
  SlidersHorizontal,
  Smartphone,
  Monitor,
  Truck,
  X,
} from "lucide-react";
import { useCatalog } from "../catalog";
import {
  activeFilterCount,
  browseProducts,
  colorFacets,
  emptyFilters,
  lowestPrice,
  sortLabels,
  typeCounts,
  type SortKey,
} from "../lib/catalog-filters";
import { useCartCount } from "../store/cart-store";
import {
  categoryOf,
  matchesCategory,
  categoryTitles,
  initialBrowse,
  priceLabel,
  useFavourites,
  useStoreSession,
  type Category,
  type Panel,
} from "../store/storefront";
import type { Product } from "../types";
import {
  EmptyResults,
  PAGE_SIZE,
  Pagination,
  ProductGrid,
  ProductGridSkeleton,
} from "./ProductGrid";
import { FilterPanel, ViewToggle } from "./ProductFilters";
import { ProductSearch } from "./ProductSearch";
import { StoreDrawer, StoreHeader } from "./StoreHeader";
import { StoreHero } from "./StoreHero";
import { canOrder, restriction } from "../lib/product-access";
import { AcardStudio } from "./AcardStudio";
import "./storefront.css";

type Detail = { back: "/" | "/store" | "/dashboard/store" } & (
  | { studio: true; product?: never }
  | {
      studio?: false;
      product?: Product;
      render: (onAdded: () => void) => ReactNode;
    }
);
export function StorePage({
  embedded = false,
  detail,
}: {
  embedded?: boolean;
  detail?: Detail;
}) {
  const authenticated = useAuthStore((s) => s.isAuthenticated);
  const content = (
    <StoreContent
      embedded={embedded || authenticated}
      origin={embedded ? "/dashboard/store" : "/store"}
      detail={detail}
    />
  );
  return authenticated && !embedded ? (
    <DashboardLayout>{content}</DashboardLayout>
  ) : (
    content
  );
}

const allCategories = Object.keys(categoryTitles) as Category[];
const noProducts: Product[] = [];

function StoreContent({
  embedded,
  origin,
  detail,
}: {
  embedded: boolean;
  origin: "/dashboard/store" | "/store";
  detail?: Detail;
}) {
  const catalog = useCatalog();
  const products = catalog.data ?? noProducts;
  const navigate = useNavigate();
  const guestCount = useCartCount();
  const userId = useAuthStore((s) => s.user?.id);
  const account = useQuery({
    queryKey: ["commerce", "cart-count", userId],
    queryFn: () => commerce.cart(),
    enabled: !!userId,
  });
  const isStudio =
    detail?.studio ||
    (detail?.product?.type === "custom" && canOrder(detail.product));
  const [mobilePreview, setMobilePreview] = useState(false);
  const previewControl = isStudio ? (
    <button
      type="button"
      className="deskOnly"
      aria-pressed={mobilePreview}
      onClick={() => setMobilePreview((value) => !value)}
    >
      {mobilePreview ? (
        <Monitor className="ic" />
      ) : (
        <Smartphone className="ic" />
      )}
      {mobilePreview ? "Desktop view" : "Mobile preview"}
    </button>
  ) : undefined;
  const [panel, open] = useState<Panel | null>(null);
  const close = () => open(null);
  const openBag = () => open("bag");
  const { ids, toggle } = useFavourites();
  const { category, filters, search, sort, view, page } = useStoreSession(
    (s) => s.browse,
  );
  const setBrowse = useStoreSession((s) => s.setBrowse);
  const ref = useRef<HTMLElement>(null);
  const [revision, resetKey] = useState(0);
  const categories = allCategories.filter(
    (c) =>
      c === "all" ||
      c === "custom" ||
      products.some((p) => matchesCategory(p, c)),
  );
  const scope = useMemo(
    () =>
      category === "all"
        ? products
        : products.filter((p) => matchesCategory(p, category)),
    [products, category],
  );
  const results = useMemo(
    () => browseProducts(scope, search, filters, sort),
    [scope, search, filters, sort],
  );
  const pageCount = Math.max(1, Math.ceil(results.length / PAGE_SIZE));
  const current = Math.min(page, pageCount);
  const count = activeFilterCount(filters);
  const filtered = !!(count || search.trim());
  const top = !filtered && category === "all" && current === 1;
  const featured = products.filter((p) => p.badge).slice(0, 4);
  const saved = products.filter((p) => ids.includes(p.id));
  const storeRoute =
    detail?.back === "/dashboard/store" ? "/dashboard/store" : origin;
  const showResults = () => {
    close();
    if (detail) {
      void navigate({ to: storeRoute });
      return;
    }
    requestAnimationFrame(() =>
      ref.current?.scrollIntoView({
        block: "start",
        behavior: matchMedia("(prefers-reduced-motion: reduce)").matches
          ? "instant"
          : "smooth",
      }),
    );
  };
  const clear = () => {
    setBrowse({ ...initialBrowse, view });
    resetKey((v) => v + 1);
  };
  const studio = () => {
    close();
    if (detail?.studio) return;
    void navigate({
      to: "/store/$slug",
      params: { slug: "studio" },
      search: { from: storeRoute },
    });
  };
  const shop = (category: Category) => {
    if (category === "custom") return studio();
    setBrowse({ ...initialBrowse, view, category });
    showResults();
  };
  const openProduct = (p: Product) => {
    close();
    void navigate({
      to: "/store/$slug",
      params: { slug: p.slug },
      search: { from: storeRoute },
    });
  };
  const grid = (items: Product[]) => (
    <ProductGrid
      products={items}
      view={view}
      wide={!embedded}
      onOpen={openProduct}
      onAdded={openBag}
    />
  );
  const searchResults = browseProducts(
    products,
    search,
    emptyFilters,
    "featured",
  );
  return (
    <div
      className={
        "ab-store" + (embedded ? " inDash" : "") + (detail ? "" : " hardware")
      }
    >
      <StoreHeader
        embedded={embedded}
        cartCount={guestCount + (account.data?.itemCount ?? 0)}
        categories={categories}
        previewControl={previewControl}
        current={
          detail?.studio
            ? "custom"
            : detail?.product
              ? categoryOf(detail.product)
              : category
        }
        onShop={shop}
        open={open}
        menuOpen={panel === "menu"}
        close={close}
      />
      {detail ? (
        <div
          className={
            isStudio && mobilePreview
              ? "wrap detail-wrap min-[941px]:max-w-[390px]! min-[941px]:px-[18px]!"
              : "wrap detail-wrap"
          }
        >
          <div className="between sub">
            <Link className="link" to={detail.back}>
              Back to{" "}
              {detail.back === "/" ? "Abio" : isStudio ? "shop" : "store"}
            </Link>
            {embedded && isStudio ? (
              <>
                {previewControl}
                <span className="crumb min-[941px]:hidden">
                  Custom NFC card
                </span>
              </>
            ) : (
              <span className={isStudio ? "crumb text-(--grey)!" : "crumb"}>
                {isStudio ? "Custom NFC card" : detail.product?.name}
              </span>
            )}
          </div>
          {detail.studio ? (
            <AcardStudio
              products={products.filter((p) => matchesCategory(p, "custom"))}
              loading={catalog.isPending}
              retry={catalog.isError ? () => void catalog.refetch() : undefined}
              onAdded={openBag}
            />
          ) : (
            detail.render(openBag)
          )}
          {detail.product && products.length > 1 && (
            <section className="related">
              <h2 className="display">You may also like</h2>
              {grid(
                products.filter((p) => p.id !== detail.product?.id).slice(0, 4),
              )}
            </section>
          )}
        </div>
      ) : (
        <>
          <div className="wrap hardware-wrap">
            <StoreHero onCustomise={studio} />
            <section
              ref={ref}
              id="store-results"
              className="collection"
              aria-labelledby="store-title"
            >
              <div className="catalog-title">
                <nav className="catalog-tabs" aria-label="Browse products">
                  {categories
                    .filter((key) => key !== "custom")
                    .map((key) => (
                      <button
                        key={key}
                        type="button"
                        aria-pressed={category === key}
                        onClick={() => {
                          setBrowse({ ...initialBrowse, view, category: key });
                          resetKey((v) => v + 1);
                        }}
                      >
                        {categoryTitles[key]}
                      </button>
                    ))}
                </nav>
                <div className="tools">
                  <button
                    className={"control" + (count ? " on" : "")}
                    onClick={() => open("filter")}
                  >
                    <SlidersHorizontal className="ic" />
                    Filter{count ? " (" + count + ")" : ""}
                  </button>
                  <button
                    className={"control" + (sort !== "featured" ? " on" : "")}
                    onClick={() => open("sort")}
                  >
                    Sort by
                    <ChevronDown className="ic" />
                  </button>
                </div>
              </div>
              {filtered && (
                <div className="between applied">
                  <span role="status">
                    {results.length}{" "}
                    {results.length === 1 ? "product" : "products"}
                    {search.trim() && " for “" + search.trim() + "”"}
                  </span>
                  <button onClick={clear}>
                    Clear all
                    <X className="ic" />
                  </button>
                </div>
              )}
              {catalog.isPending ? (
                <ProductGridSkeleton view={view} wide={!embedded} />
              ) : catalog.isError ? (
                <div className="empty" role="alert">
                  <h3>Could not load products.</h3>
                  <button
                    className="cta"
                    onClick={() => void catalog.refetch()}
                  >
                    Try again
                  </button>
                </div>
              ) : results.length === 0 ? (
                <EmptyResults searching={products.length > 0} onReset={clear} />
              ) : (
                <>
                  {grid(
                    results.slice(
                      (current - 1) * PAGE_SIZE,
                      current * PAGE_SIZE,
                    ),
                  )}
                  <Pagination
                    page={current}
                    pageCount={pageCount}
                    onPage={(page) => {
                      setBrowse({ page });
                      showResults();
                    }}
                  />
                </>
              )}
            </section>
            {top && products.length > PAGE_SIZE && featured.length > 0 && (
              <section className="related">
                <h2 className="display">Featured</h2>
                {grid(featured)}
              </section>
            )}
          </div>
        </>
      )}
      <footer className="store-foot">
        <div className="wrap foot">
          {embedded ? (
            <span className="row muted small-icon">
              <Truck className="ic" />
              {DELIVERY_SUMMARY}
            </span>
          ) : (
            <Link to="/" className="brand">
              <img src="/icons/A.bio.svg" alt="" />
              Abio Store
            </Link>
          )}
          <div className="cluster">
            <button onClick={() => open("help")}>How it works</button>
            <Link to="/orders">My orders</Link>
            <Link to="/business">For teams</Link>
            <Link to="/contact-us">Contact us</Link>
            {!embedded && (
              <>
                <Link to="/template">Themes</Link>
                <a href="/#faq">FAQ</a>
              </>
            )}
          </div>
        </div>
      </footer>
      {panel === "bag" && (
        <StoreDrawer title="Your bag" close={close}>
          <CartContents onContinue={close} />
        </StoreDrawer>
      )}
      {panel === "saved" && (
        <StoreDrawer title="Saved products" close={close}>
          {saved.length ? (
            saved.map((p) => (
              <div className="between saved-line" key={p.id}>
                <button className="list-item" onClick={() => openProduct(p)}>
                  <span className="thumb">
                    <img src={p.defaultImage || "/icons/A.bio.svg"} alt="" />
                  </span>
                  <span className="list-text">
                    <strong>{p.name}</strong>
                    <small>
                      {restriction(p) ?? priceLabel(lowestPrice(p))}
                    </small>
                  </span>
                </button>
                <button
                  className="ico liked"
                  aria-label={"Unsave " + p.name}
                  onClick={() => toggle(p.id)}
                >
                  <Heart className="ic" />
                </button>
              </div>
            ))
          ) : (
            <div className="empty">
              <Heart className="ic" />
              <h3>No saved products yet</h3>
              <p className="muted">
                Tap a heart to save a product on this device.
              </p>
              <button className="cta" onClick={close}>
                Keep shopping
              </button>
            </div>
          )}
        </StoreDrawer>
      )}
      {panel === "search" && (
        <StoreDrawer
          title="Search"
          close={close}
          bottom={
            <button className="cta wide" onClick={showResults}>
              Show results
            </button>
          }
        >
          <ProductSearch
            products={products}
            value={search}
            onChange={(search) =>
              setBrowse({ search, category: "all", filters: emptyFilters })
            }
            onOpen={openProduct}
            onSubmit={showResults}
          />
          {search.trim() && !searchResults.length && (
            <p className="muted">No matching products.</p>
          )}
          {!search.trim() &&
            categories.map((c) => (
              <button className="choice" key={c} onClick={() => shop(c)}>
                {categoryTitles[c]}
                <ChevronRight className="ic" />
              </button>
            ))}
        </StoreDrawer>
      )}
      {panel === "sort" && (
        <StoreDrawer title="Sort by" close={close}>
          {(Object.keys(sortLabels) as SortKey[]).map((key) => (
            <button
              key={key}
              className="choice"
              aria-pressed={sort === key}
              onClick={() => {
                setBrowse({ sort: key });
                showResults();
              }}
            >
              {sortLabels[key]}
              {sort === key && <Check className="ic" />}
            </button>
          ))}
          <div className="between layout-choice">
            Product layout
            <ViewToggle value={view} onChange={(view) => setBrowse({ view })} />
          </div>
        </StoreDrawer>
      )}
      {panel === "filter" && (
        <StoreDrawer
          title="Filter"
          close={close}
          bottom={
            <div className="between">
              <button className="link" onClick={clear}>
                Reset
              </button>
              <button className="cta yellow" onClick={showResults}>
                Show {results.length}{" "}
                {results.length === 1 ? "product" : "products"}
              </button>
            </div>
          }
        >
          <FilterPanel
            key={revision}
            filters={filters}
            colors={colorFacets(scope)}
            typeCounts={{ all: scope.length, ...typeCounts(scope) }}
            onChange={(next) =>
              setBrowse({
                filters: next,
                category,
              })
            }
          />
        </StoreDrawer>
      )}
      {panel === "help" && (
        <StoreDrawer title="How it works" close={close}>
          <details open>
            <summary>
              Share your profile
              <Plus className="ic" />
            </summary>
            <p>
              Hold your Acard near an NFC-enabled phone. Tap the notification to
              open your Abio profile.
            </p>
          </details>
          <details>
            <summary>
              Delivery
              <Plus className="ic" />
            </summary>
            <p>{DELIVERY_SUMMARY}</p>
          </details>
          <details>
            <summary>
              Orders and payment
              <Plus className="ic" />
            </summary>
            <p>
              Sign in to check out and track your orders. Pay by card or bank
              transfer through Bachs.
            </p>
          </details>
          <Link className="choice" to="/contact-us">
            Contact us
            <ChevronRight className="ic" />
          </Link>
        </StoreDrawer>
      )}
    </div>
  );
}
