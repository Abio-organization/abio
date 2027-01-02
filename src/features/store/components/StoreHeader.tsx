import { Link } from "@tanstack/react-router";
import {
  ChevronRight,
  Heart,
  Menu,
  Moon,
  ReceiptText,
  Search,
  ShoppingBag,
  Sun,
  Truck,
  X,
} from "lucide-react";
import { useEffect, useRef, type ReactNode } from "react";
import { DELIVERY_SUMMARY } from "@/features/commerce/delivery";
import { useTheme } from "@/shared/hooks/use-theme";
import {
  useFavourites,
  categoryTitles,
  type Category,
  type Panel,
} from "../store/storefront";

interface Navigation {
  embedded: boolean;
  categories: Category[];
  current: Category;
  onShop: (value: Category) => void;
  open: (panel: Panel) => void;
}
export function StoreHeader({
  embedded,
  current,
  categories,
  onShop,
  open,
  cartCount,
  previewControl,
  menuOpen,
  close,
}: Navigation & {
  previewControl?: ReactNode;
  cartCount: number;
  menuOpen: boolean;
  close: () => void;
}) {
  const { ids } = useFavourites();
  const { theme, toggleTheme } = useTheme();
  const themeLabel =
    theme === "dark" ? "Switch to light mode" : "Switch to dark mode";
  const pages = (mobile: boolean) =>
    categories
      .filter(
        (value) => mobile || ["all", "cards", "gear", "custom"].includes(value),
      )
      .map((value) => (
        <button
          key={value}
          aria-pressed={current === value}
          className={`${mobile ? "choice" : ""} ${current === value ? "active" : ""}`}
          onClick={() => onShop(value)}
        >
          {categoryTitles[value]}
          {mobile && <ChevronRight className="ic" />}
        </button>
      ));
  return (
    <>
      {!embedded && (
        <div
          className={previewControl ? "utility [&_*]:text-white!" : "utility"}
        >
          <div className="wrap strip">
            {previewControl ?? (
              <Link to="/" className="deskOnly">
                Abio home
              </Link>
            )}
            <div className="row notice">
              <Truck className="ic" />
              {DELIVERY_SUMMARY}
            </div>
            <div className="row">
              {previewControl ? (
                <Link to="/orders">My orders</Link>
              ) : (
                <Link to="/auth/sign-in">Log in</Link>
              )}
              <button onClick={() => open("help")}>Help</button>
              <button onClick={toggleTheme} aria-label={themeLabel}>
                {theme === "dark" ? (
                  <Sun className="ic" />
                ) : (
                  <Moon className="ic" />
                )}
              </button>
            </div>
          </div>
        </div>
      )}
      <header className="store-top">
        <div className="wrap navbar">
          <button
            className="brand"
            onClick={() => onShop("all")}
            aria-label="Store home"
          >
            {embedded ? (
              "Store"
            ) : (
              <>
                <img src="/icons/A.bio.svg" alt="" width="36" height="36" />
                Abio Store
              </>
            )}
          </button>
          <nav className="navlinks" aria-label="Shop by category">
            {pages(false)}
          </nav>
          <nav className="navicons" aria-label="Shopping">
            <button
              className="searchbar"
              aria-label="Search store"
              onClick={() => open("search")}
            >
              <Search className="ic" />
              <span>Search</span>
            </button>
            {embedded && (
              <Link
                to="/orders"
                className="store-orders"
                aria-label="My orders"
              >
                <ReceiptText className="ic" />
                <span>Orders</span>
              </Link>
            )}
            <button
              className={"ico" + (ids.length ? " liked" : "")}
              onClick={() => open("saved")}
              aria-label="Saved products"
            >
              <Heart className="ic" />
            </button>
            <button
              className="ico"
              aria-label={`Shopping bag, ${cartCount} items`}
              onClick={() => open("bag")}
            >
              <ShoppingBag className="ic" />
              {cartCount > 0 && (
                <span className="badge">
                  {cartCount > 99 ? "99+" : cartCount}
                </span>
              )}
            </button>
            <button
              className="ico mobileOnly"
              onClick={() => open("menu")}
              aria-label="Store menu"
            >
              <Menu className="ic" />
            </button>
          </nav>
        </div>
      </header>
      {menuOpen && (
        <StoreDrawer title="Abio Store" close={close}>
          {pages(true)}
          <Link to="/business" className="choice">
            For teams
            <ChevronRight className="ic" />
          </Link>
          <Link to="/orders" className="choice">
            My orders
            <ChevronRight className="ic" />
          </Link>
          {!embedded && (
            <>
              <Link to="/auth/sign-in" className="choice">
                Log in
              </Link>
              <Link to="/" className="choice">
                Abio home
              </Link>
            </>
          )}
          <button onClick={() => open("help")} className="choice">
            How it works
          </button>
          <button className="choice" onClick={toggleTheme}>
            {themeLabel}
          </button>
        </StoreDrawer>
      )}
    </>
  );
}

export function StoreDrawer({
  title,
  children,
  close,
  bottom,
}: {
  title: string;
  children: ReactNode;
  close: () => void;
  bottom?: ReactNode;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const el = dialog.current!;
    el.showModal();
    el.querySelector<HTMLInputElement>('input[type="search"]')?.focus();
    return () => el.close();
  }, []);
  return (
    <dialog
      aria-labelledby="shop-drawer-title"
      ref={dialog}
      onCancel={(e) => {
        e.preventDefault();
        close();
      }}
      onClick={(e) => {
        if (
          e.target === e.currentTarget &&
          e.clientX < e.currentTarget.getBoundingClientRect().left
        )
          close();
      }}
    >
      <div className="drawer-top between">
        <h2 id="shop-drawer-title">{title}</h2>
        <button aria-label="Close" onClick={close} className="ico">
          <X className="ic" />
        </button>
      </div>
      <div className="drawer-content">{children}</div>
      {bottom && <div className="drawer-bottom">{bottom}</div>}
    </dialog>
  );
}
