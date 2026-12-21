import { Link } from "@tanstack/react-router";
import { motion, useReducedMotion } from "framer-motion";
import { ArrowRight } from "lucide-react";

import type { Product } from "../types";
import { ProductCard } from "./ProductCard";

/**
 * Short promotional banner. The words are fixed; the pictures are real
 * product images from the catalogue, so nothing here invents stock or prices.
 */
export function StoreHero({
  products,
  hasCustom,
  onShopAll,
  onCustomise,
}: {
  products: Product[];
  hasCustom: boolean;
  onShopAll: () => void;
  onCustomise: () => void;
}) {
  const reduceMotion = useReducedMotion();
  const pictures = products
    .filter((p) => p.defaultImage)
    .sort((a, b) => Number(Boolean(b.badge)) - Number(Boolean(a.badge)))
    .slice(0, 2);

  return (
    <section
      aria-labelledby="store-hero-title"
      className="grid gap-3 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)] lg:gap-4"
    >
      <div className="relative flex min-h-[260px] flex-col justify-center overflow-hidden bg-[#FFF6DC] px-6 py-8 sm:px-10 md:min-h-[320px] md:flex-row md:items-center md:gap-6 dark:bg-[#2B2119]">
        <motion.div
          initial={reduceMotion ? false : { opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.35 }}
          className="relative z-10 flex max-w-md flex-col gap-3 md:flex-1"
        >
          <p className="text-xs font-semibold tracking-[0.12em] text-[#8A5A00] uppercase dark:text-[#FED45C]">
            The Abio Store
          </p>
          <h2
            id="store-hero-title"
            className="text-3xl leading-[1.08] font-bold tracking-tight text-[#1a0800] sm:text-4xl lg:text-[2.75rem] dark:text-[#F5EEE4]"
          >
            One tap. Your whole brand.
          </h2>
          <p className="text-[15px] leading-relaxed text-[#4D3A2E] dark:text-[#F5EEE4]/75">
            NFC cards, keychains, wristbands and merch that share your Abio
            profile in one tap. Pick one ready-made or design your own.
          </p>
          <div className="mt-2 flex flex-wrap gap-3">
            <button
              type="button"
              onClick={onShopAll}
              className="inline-flex h-12 items-center gap-2 border-r-[3px] border-b-[3px] border-[#1a0800] bg-[#FED45C] px-6 text-[15px] font-semibold text-[#1a0800] hover:brightness-95 dark:border-[#F5EEE4]"
            >
              Shop all products
              <ArrowRight className="h-4 w-4" />
            </button>
            {hasCustom && (
              <button
                type="button"
                onClick={onCustomise}
                className="inline-flex h-12 items-center border-[1.5px] border-[#1a0800] px-5 text-[15px] font-semibold text-[#1a0800] hover:bg-[#1a0800]/5 dark:border-[#F5EEE4] dark:text-[#F5EEE4] dark:hover:bg-[#F5EEE4]/10"
              >
                Customise yours
              </button>
            )}
          </div>
        </motion.div>

        <div
          aria-hidden="true"
          className="relative mt-8 hidden h-56 md:mt-0 md:block md:w-[44%]"
        >
          {pictures.length ? (
            pictures.map((p, i) => (
              <img
                key={p.id}
                src={p.defaultImage}
                alt=""
                decoding="async"
                className={
                  i === 0
                    ? "absolute top-0 right-10 h-48 w-60 -rotate-6 object-contain drop-shadow-[0_18px_28px_rgba(26,8,0,0.22)]"
                    : "absolute right-0 bottom-0 h-44 w-56 rotate-6 object-contain drop-shadow-[0_18px_28px_rgba(26,8,0,0.18)]"
                }
              />
            ))
          ) : (
            <>
              <div className="absolute top-2 right-12 aspect-[1.6] w-60 -rotate-6 rounded-xl bg-[#1a0800] shadow-[0_18px_40px_rgba(26,8,0,0.25)]" />
              <div className="absolute right-0 bottom-0 flex aspect-[1.6] w-60 rotate-6 items-end rounded-xl bg-[#FED45C] p-4 text-xl font-bold text-[#1a0800] shadow-[0_18px_40px_rgba(26,8,0,0.2)]">
                abio.
              </div>
            </>
          )}
        </div>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-1 lg:gap-4">
        <Link
          to="/business"
          className="group flex min-h-36 flex-col justify-between bg-[#1a0800] p-6 text-left text-[#F5EEE4] hover:text-[#F5EEE4]"
        >
          <span className="text-xs font-semibold tracking-[0.12em] text-[#FED45C] uppercase">
            For business
          </span>
          <span className="text-xl leading-tight font-semibold">
            Kitting out a team? Order NFC cards in bulk
          </span>
          <span className="flex items-center gap-1.5 text-sm font-semibold">
            Talk to our team
            <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5 motion-reduce:transition-none" />
          </span>
        </Link>
        {hasCustom && (
          <button
            type="button"
            onClick={onCustomise}
            className="group flex min-h-36 flex-col justify-between bg-[#F4F1EC] p-6 text-left text-[#1a0800] dark:bg-[#2B2119] dark:text-[#F5EEE4]"
          >
            <span className="text-xs font-semibold tracking-[0.12em] text-[#8A5A00] uppercase dark:text-[#FED45C]">
              Made for you
            </span>
            <span className="text-xl leading-tight font-semibold">
              Your logo and colours — we design it with you
            </span>
            <span className="flex items-center gap-1.5 text-sm font-semibold">
              Start customising
              <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5 motion-reduce:transition-none" />
            </span>
          </button>
        )}
      </div>
    </section>
  );
}

/** Products the admin has given a badge (e.g. "Best seller", "New"). */
export function FeaturedProducts({
  products,
  wide,
  onOpen,
}: {
  products: Product[];
  wide: boolean;
  onOpen: (product: Product) => void;
}) {
  const featured = products.filter((p) => p.badge).slice(0, 4);
  if (!featured.length) return null;
  return (
    <section aria-labelledby="store-featured-title" className="flex flex-col gap-4">
      <h2
        id="store-featured-title"
        className="text-xl font-semibold tracking-tight text-[#1a0800] md:text-2xl dark:text-[#F5EEE4]"
      >
        Featured
      </h2>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {featured.map((product) => (
          <ProductCard
            key={product.id}
            product={product}
            onClick={() => onOpen(product)}
          />
        ))}
      </div>
    </section>
  );
}