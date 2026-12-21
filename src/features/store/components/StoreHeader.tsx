import { Link } from "@tanstack/react-router";
import { Moon, ReceiptText, ShoppingCart, Sun, UserRound } from "lucide-react";
import type { ReactNode } from "react";

import { useAuthStore } from "@/features/auth/store/auth-store";
import { NavUserMenu } from "@/features/landing/components/NavUserMenu";
import { useTheme } from "@/shared/hooks/use-theme";
import { cn } from "@/shared/lib/utils";

import type { ProductTypeFilter } from "../lib/catalog-filters";

const iconLink =
  "relative flex h-11 min-w-11 flex-col items-center justify-center gap-0.5 px-2 text-[11px] font-medium text-[#1a0800] transition-colors hover:bg-[#331400]/5 dark:text-[#F5EEE4] dark:hover:bg-[#F5EEE4]/10";

export function CartLink({ count }: { count: number }) {
  return (
    <Link
      to="/store/cart"
      aria-label={`Open cart${count ? `, ${count} items` : ""}`}
      className={iconLink}
    >
      <ShoppingCart className="h-[22px] w-[22px]" strokeWidth={1.8} />
      <span className="hidden sm:block">Cart</span>
      {count > 0 && (
        <span className="absolute top-0.5 right-0.5 flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-[#FED45C] px-1 text-[11px] font-bold text-[#1a0800]">
          {count > 99 ? "99+" : count}
        </span>
      )}
    </Link>
  );
}

export function OrdersLink() {
  return (
    <Link to="/orders" aria-label="My orders" className={iconLink}>
      <ReceiptText className="h-[22px] w-[22px]" strokeWidth={1.8} />
      <span className="hidden sm:block">Orders</span>
    </Link>
  );
}

/** Full store header for shoppers who are not inside the dashboard. */
export function StoreHeader({
  search,
  cartCount,
  categories,
}: {
  search: ReactNode;
  cartCount: number;
  categories: ReactNode;
}) {
  const { theme, toggleTheme } = useTheme();
  const signedIn = useAuthStore((s) => Boolean(s.user?.id));

  return (
    <header className="sticky top-0 z-30 border-b border-[#331400]/10 bg-white/95 backdrop-blur supports-[backdrop-filter]:bg-white/85 dark:border-[#F5EEE4]/10 dark:bg-[#1C1611]/95">
      <div className="mx-auto flex w-[95%] flex-wrap items-center gap-x-6 gap-y-3 px-4 pt-3 pb-3 sm:px-6 md:w-[90%] md:flex-nowrap md:pb-3">
        <Link
          to="/"
          aria-label="Abio home"
          className="group flex shrink-0 items-center gap-[1.5px]"
        >
          <img
            src="/icons/A.bio.svg"
            alt=""
            width={24}
            height={24}
            className="transition-transform group-hover:scale-105"
          />
          <span className="text-3xl font-medium tracking-wide text-black dark:text-[#F5EEE4]">
            store
          </span>
        </Link>

        <div className="order-last w-full md:order-none md:max-w-2xl md:flex-1">
          {search}
        </div>

        <nav
          aria-label="Shopping"
          className="ml-auto flex shrink-0 items-center gap-1"
        >
          <button
            type="button"
            onClick={toggleTheme}
            aria-label={
              theme === "dark" ? "Switch to light mode" : "Switch to dark mode"
            }
            className={iconLink}
          >
            {theme === "dark" ? (
              <Sun className="h-5 w-5" />
            ) : (
              <Moon className="h-5 w-5" />
            )}
          </button>
          {signedIn ? (
            <>
              <OrdersLink />
              <NavUserMenu variant="desktop" />
            </>
          ) : (
            <Link to="/auth/sign-in" aria-label="Account, log in" className={iconLink}>
              <UserRound className="h-[22px] w-[22px]" strokeWidth={1.8} />
              <span className="hidden sm:block">Log in</span>
            </Link>
          )}
          <CartLink count={cartCount} />
        </nav>
      </div>
      <div className="mx-auto w-[95%] md:w-[90%]">{categories}</div>
    </header>
  );
}

/** Horizontal shopping categories, built only from product types that exist. */
export function CategoryNav({
  value,
  counts,
  onChange,
  className,
}: {
  value: ProductTypeFilter;
  counts: { all: number; standard: number; custom: number };
  onChange: (value: ProductTypeFilter) => void;
  className?: string;
}) {
  const items: { id: ProductTypeFilter; label: string; count: number }[] = [
    { id: "all", label: "All products", count: counts.all },
    { id: "standard", label: "Ready-made", count: counts.standard },
    { id: "custom", label: "Custom design", count: counts.custom },
  ];
  return (
    <div
      role="tablist"
      aria-label="Shop by category"
      className={cn(
        "-mb-px flex gap-6 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden",
        className,
      )}
    >
      {items
        .filter((i) => i.id === "all" || i.count > 0)
        .map((i) => (
          <button
            key={i.id}
            type="button"
            role="tab"
            aria-selected={value === i.id}
            onClick={() => onChange(i.id)}
            className={cn(
              "shrink-0 border-b-2 py-3 text-sm whitespace-nowrap transition-colors",
              value === i.id
                ? "border-[#1a0800] font-semibold text-[#1a0800] dark:border-[#FED45C] dark:text-[#F5EEE4]"
                : "border-transparent text-[#331400]/70 hover:text-[#1a0800] dark:text-[#F5EEE4]/65 dark:hover:text-[#F5EEE4]",
            )}
          >
            {i.label}
            <span className="ml-1.5 text-xs font-normal opacity-60">
              {i.count}
            </span>
          </button>
        ))}
    </div>
  );
}