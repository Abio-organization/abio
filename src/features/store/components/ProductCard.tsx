import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { motion, useReducedMotion } from "framer-motion";

import { addToCart } from "@/features/commerce/cart-actions";
import { getApiErrorMessage } from "@/shared/lib/api-error";
import { cn } from "@/shared/lib/utils";
import { toast } from "@/shared/lib/toast";

import { hasPriceRange, lowestPrice, typeLabels } from "../lib/catalog-filters";
import { formatNaira } from "../lib/pricing";
import type { Product, ProductColor } from "../types";

const ctaClass =
  "inline-flex h-11 w-full shrink-0 items-center justify-center border-r-[3px] border-b-[3px] border-[#1a0800] bg-[#FED45C] px-4 text-sm font-semibold text-[#1a0800] transition-[filter] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#331400] dark:border-[#F5EEE4] dark:focus-visible:outline-[#FED45C]";

const MAX_SWATCHES = 5;

export function ProductCard({
  product,
  onClick,
  view = "grid",
}: {
  product: Product;
  onClick: () => void;
  view?: "grid" | "list";
}) {
  const cache = useQueryClient();
  const reduceMotion = useReducedMotion();
  const [saving, setSaving] = useState(false);
  const [selected, setSelected] = useState<ProductColor | null>(null);
  const [needsColor, setNeedsColor] = useState(false);

  const colors = product.type === "standard" ? (product.colors ?? []) : [];
  const inStock = colors.some((c) => c.stockQty > 0);
  const isCustom = product.type === "custom";

  // Same add-to-cart call and rules as before: one colour adds straight away,
  // several need a colour picked first, custom products open the product page.
  const addColor = async (color: ProductColor) => {
    if (saving) return;
    setSaving(true);
    try {
      await addToCart(
        {
          productId: product.id,
          variantId: color.id,
          colorName: color.name,
          quantity: 1,
        },
        cache,
      );
      setNeedsColor(false);
      toast.success(`Added ${product.name} to cart`, {
        description: `Color: ${color.name}`,
      });
    } catch (error) {
      toast.error(getApiErrorMessage(error, "Could not add to cart."));
    } finally {
      setSaving(false);
    }
  };

  const onAdd = () => {
    if (selected) void addColor(selected);
    else if (colors.length === 1) void addColor(colors[0]);
    else setNeedsColor(true);
  };

  const pick = (color: ProductColor) => {
    setSelected((current) => (current?.id === color.id ? null : color));
    setNeedsColor(false);
  };

  const price = selected ? selected.price : lowestPrice(product);
  const fromPrice = !selected && hasPriceRange(product);
  const image =
    selected?.mainImage || product.defaultImage || "/icons/A.bio.svg";
  const selectedOut = selected ? selected.stockQty <= 0 : false;
  const isList = view === "list";

  const cta = isCustom ? (
    <button
      type="button"
      onClick={onClick}
      className={cn(ctaClass, "cursor-pointer hover:brightness-95")}
    >
      Customise
    </button>
  ) : !inStock || selectedOut ? (
    <span
      className={cn(
        ctaClass,
        "cursor-not-allowed border-[#1a0800]/30 bg-[#331400]/10 text-[#331400]/60 dark:border-[#F5EEE4]/30 dark:bg-[#F5EEE4]/10 dark:text-[#F5EEE4]/60",
      )}
    >
      Out of stock
    </span>
  ) : (
    <button
      type="button"
      aria-label={`Add ${product.name}${selected ? `, ${selected.name},` : ""} to cart`}
      disabled={saving}
      onClick={onAdd}
      className={cn(
        ctaClass,
        "cursor-pointer hover:brightness-95 disabled:cursor-wait disabled:opacity-70",
      )}
    >
      {saving ? "Adding…" : "Add to cart"}
    </button>
  );

  const swatches = colors.length > 0 && (
    <div>
      <div
        role="group"
        aria-label={`Colours for ${product.name}`}
        className={cn(
          "flex flex-wrap items-center gap-1.5",
          needsColor && "outline-2 outline-offset-4 outline-[#B3261E]",
        )}
      >
        {colors.slice(0, MAX_SWATCHES).map((c) => {
          const out = c.stockQty <= 0;
          const active = selected?.id === c.id;
          return (
            <button
              key={c.id}
              type="button"
              title={out ? `${c.name} (out of stock)` : c.name}
              aria-label={out ? `${c.name}, out of stock` : c.name}
              aria-pressed={active}
              disabled={out}
              onClick={() => pick(c)}
              className={cn(
                "relative h-7 w-7 cursor-pointer border border-[#331400]/25 p-0.5 transition-shadow focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#331400] disabled:cursor-not-allowed dark:border-[#F5EEE4]/25",
                active &&
                  "border-[#1a0800] ring-1 ring-[#1a0800] dark:border-[#FED45C] dark:ring-[#FED45C]",
              )}
            >
              <span
                className="block h-full w-full"
                style={{ backgroundColor: c.code }}
              />
              {out && (
                <span
                  aria-hidden="true"
                  className="absolute inset-0 m-auto h-px w-[130%] -translate-x-[12%] rotate-45 bg-[#331400]/70 dark:bg-[#F5EEE4]/70"
                />
              )}
            </button>
          );
        })}
        {colors.length > MAX_SWATCHES && (
          <button
            type="button"
            onClick={onClick}
            className="h-7 px-1 text-xs font-medium text-[#331400]/70 hover:underline dark:text-[#F5EEE4]/70"
          >
            +{colors.length - MAX_SWATCHES}
          </button>
        )}
      </div>
      <p
        aria-live="polite"
        className="mt-1 min-h-4 text-[11px] leading-4 text-[#B3261E] dark:text-[#FF8A80]"
      >
        {needsColor ? "Choose a colour first" : selected ? selected.name : ""}
      </p>
    </div>
  );

  const priceLine = (
    <p className="flex flex-wrap items-baseline gap-x-1.5 text-[#1a0800] dark:text-[#F5EEE4]">
      {fromPrice && (
        <span className="text-xs font-medium text-[#331400]/65 dark:text-[#F5EEE4]/65">
          From
        </span>
      )}
      <span className="text-lg font-bold tracking-tight">
        {formatNaira(price)}
      </span>
    </p>
  );

  const badge = product.badge && (
    <span className="absolute top-2.5 left-2.5 z-10 bg-[#FED45C] px-2 py-1 text-[10px] font-extrabold tracking-wide text-[#1a0800] uppercase">
      {product.badge}
    </span>
  );

  return (
    <motion.article
      initial={reduceMotion ? false : { opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.25 }}
      className={cn(
        "group flex h-full border border-[#331400]/10 bg-white transition-shadow duration-200 hover:shadow-[0_6px_20px_rgba(26,8,0,0.08)] dark:border-[#F5EEE4]/10 dark:bg-[#2B2119]",
        isList ? "flex-row items-stretch gap-4 p-3 sm:gap-5" : "flex-col",
      )}
    >
      <button
        type="button"
        onClick={onClick}
        aria-label={`View ${product.name}`}
        className={cn(
          "relative block shrink-0 cursor-pointer overflow-hidden bg-[#F4F1EC] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#331400] dark:bg-[#1C1611] dark:focus-visible:outline-[#FED45C]",
          isList ? "aspect-square w-28 sm:w-40" : "aspect-square w-full",
        )}
      >
        <img
          src={image}
          alt=""
          loading="lazy"
          decoding="async"
          width={700}
          height={700}
          className="absolute inset-0 h-full w-full scale-[1.15] object-contain p-0 transition-transform duration-500 group-hover:scale-[1.4] motion-reduce:transition-none motion-reduce:group-hover:scale-[1.15]"
        />
        {!isList && badge}
      </button>

      <div
        className={cn(
          "flex min-w-0 flex-1 flex-col",
          isList
            ? "gap-1.5 py-1 sm:flex-row sm:items-center sm:gap-6"
            : "gap-1.5 p-3 md:p-4",
        )}
      >
        <div className="flex min-w-0 flex-1 flex-col gap-1.5">
          <p className="text-[11px] font-medium tracking-[0.08em] text-[#331400]/60 uppercase dark:text-[#F5EEE4]/60">
            {typeLabels[product.type]}
            {isList && product.badge && (
              <span className="ml-2 bg-[#FED45C] px-1.5 py-0.5 text-[10px] font-extrabold text-[#1a0800]">
                {product.badge}
              </span>
            )}
          </p>
          <h3 className="text-[15px] leading-snug font-semibold text-[#1a0800] md:text-base dark:text-[#F5EEE4]">
            <button
              type="button"
              onClick={onClick}
              className="line-clamp-2 cursor-pointer text-left hover:underline focus-visible:outline-2 focus-visible:outline-[#331400] dark:focus-visible:outline-[#FED45C]"
            >
              {product.name}
            </button>
          </h3>
          {isList && (product.tagline || product.description) && (
            <p className="line-clamp-2 text-sm text-[#331400]/70 dark:text-[#F5EEE4]/70">
              {product.tagline || product.description}
            </p>
          )}
          {swatches}
          {!isList && priceLine}
        </div>

        <div
          className={cn(
            "flex flex-col gap-2",
            isList ? "sm:w-44 sm:items-end" : "mt-auto pt-1",
          )}
        >
          {isList && priceLine}
          {cta}
        </div>
      </div>
    </motion.article>
  );
}

export function ProductCardSkeleton({
  view = "grid",
}: {
  view?: "grid" | "list";
}) {
  const bar = "animate-pulse bg-[#331400]/8 dark:bg-[#F5EEE4]/10";
  return (
    <div
      aria-hidden="true"
      className={cn(
        "flex border border-[#331400]/10 bg-white dark:border-[#F5EEE4]/10 dark:bg-[#2B2119]",
        view === "list" ? "flex-row gap-4 p-3" : "flex-col",
      )}
    >
      <div
        className={cn(bar, view === "list" ? "aspect-square w-28 sm:w-40" : "aspect-square w-full")}
      />
      <div className="flex flex-1 flex-col gap-2.5 p-3 md:p-4">
        <div className={cn(bar, "h-3 w-1/3")} />
        <div className={cn(bar, "h-4 w-4/5")} />
        <div className={cn(bar, "h-7 w-1/2")} />
        <div className={cn(bar, "h-5 w-2/5")} />
        <div className={cn(bar, "mt-2 h-11 w-full")} />
      </div>
    </div>
  );
}