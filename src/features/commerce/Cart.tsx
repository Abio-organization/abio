import { useEffect, type ReactNode } from "react";
import "../store/components/storefront.css";
import { Link } from "@tanstack/react-router";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useAuthStore } from "@/features/auth/store/auth-store";
import { useCartStore, itemKey } from "@/features/store/store/cart-store";
import { canOrder, restriction } from "@/features/store/lib/product-access";
import { useCatalog } from "@/features/store/catalog";
import { getApiErrorMessage } from "@/shared/lib/api-error";
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Lock,
  Minus,
  Plus,
  ShoppingBag,
  Trash2,
} from "lucide-react";
import { commerce, money } from "./api";
import { useServerCart } from "./hooks";
import { CommerceLayout, ErrorBox, Loading } from "./ui";
import { DELIVERY_SUMMARY } from "./delivery";

type Line = {
  key: string;
  image: string;
  name: string;
  color: string;
  notes?: string[];
  quantity: number;
  total: string;
  busy?: boolean;
  removing?: boolean;
  warning?: boolean;
  restricted?: string | null;
  onChange: (quantity: number) => void;
  onRemove: () => void;
};

/* Drawer keeps the original storefront.css classes. */
const checkoutClass = "cta wide yellow";
const checkoutDisabledClass = "cta wide";

/* Full bag page: Tailwind only.
   Text colour is forced to #331400 by storefront.css, so muted text uses
   opacity instead of a lighter text colour. */
const FOCUS =
  "focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#ffad19]";
const PAGE_CTA = `inline-flex min-h-[56px] w-full items-center justify-center gap-2 border-2 border-[#331400] bg-[#ffd559] px-6 text-base font-extrabold shadow-[4px_4px_0_#331400] transition-[transform,box-shadow] duration-150 hover:-translate-x-0.5 hover:-translate-y-0.5 hover:shadow-[6px_6px_0_#331400] active:translate-x-0.5 active:translate-y-0.5 active:shadow-none motion-reduce:transition-none ${FOCUS}`;
const PAGE_CTA_DISABLED =
  "inline-flex min-h-[56px] w-full cursor-not-allowed items-center justify-center border-2 border-dashed border-[#331400] px-6 text-sm font-bold opacity-50";
const STEP_BTN = `flex h-11 w-11 items-center justify-center transition-colors hover:bg-[#ffd559] disabled:cursor-not-allowed disabled:opacity-30 disabled:hover:bg-transparent motion-reduce:transition-none ${FOCUS}`;

const itemCount = (n: number) => `${n} ${n === 1 ? "item" : "items"}`;

function CartLines({ lines, page }: { lines: Line[]; page?: boolean }) {
  if (!page)
    return (
      <div>
        {lines.map((l) => (
          <article key={l.key} className="list-item">
            <div className="thumb">
              <img alt="" src={l.image} />
            </div>
            <div className="list-text">
              <div className="between">
                <strong>{l.name}</strong>
                <span className="price">{l.total}</span>
              </div>
              <small>{l.color}</small>
              {l.notes?.map((text, i) => (
                <small key={i}>{text}</small>
              ))}
              <div className="line-actions">
                <div
                  className="stepper"
                  role="group"
                  aria-label={"Quantity for " + l.name}
                >
                  <button
                    className="ico"
                    aria-label="Decrease quantity"
                    disabled={l.busy || !!l.restricted || l.quantity <= 1}
                    onClick={() => l.onChange(l.quantity - 1)}
                  >
                    <Minus className="ic" />
                  </button>
                  <span>{l.quantity}</span>
                  <button
                    className="ico"
                    aria-label="Increase quantity"
                    disabled={l.busy || !!l.restricted || l.quantity >= 99}
                    onClick={() => l.onChange(l.quantity + 1)}
                  >
                    <Plus className="ic" />
                  </button>
                </div>
                <button
                  className="ico"
                  aria-label={"Remove " + l.name}
                  disabled={l.busy}
                  onClick={l.onRemove}
                >
                  <Trash2 className="ic" />
                </button>
              </div>
              {l.restricted ? (
                <p role="alert">
                  {l.restricted}. Remove this item to continue.
                </p>
              ) : (
                l.warning && (
                  <p role="alert">
                    Unavailable or insufficient stock. Reduce the quantity or
                    remove this item.
                  </p>
                )
              )}
            </div>
          </article>
        ))}
      </div>
    );

  return (
    <div className="min-w-0 border-t-2 border-[#331400]">
      {lines.map((l) => (
        <article
          key={l.key}
          className={`grid grid-cols-[88px_minmax(0,1fr)] gap-4 border-b border-[#dfdfdf] py-5 sm:grid-cols-[128px_minmax(0,1fr)] sm:gap-6 sm:py-6 ${
            l.warning ? "bg-[#ffd559]/10" : ""
          }`}
        >
          <div className="aspect-square overflow-hidden bg-[#f4f4f4]">
            <img
              alt=""
              src={l.image}
              className="h-full w-full object-contain"
            />
          </div>

          <div className="flex min-w-0 flex-col gap-1">
            <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
              <strong className="text-lg font-bold leading-tight tracking-[-0.02em] [overflow-wrap:anywhere] sm:text-xl">
                {l.name}
              </strong>
              <span className="whitespace-nowrap text-lg font-extrabold tracking-[-0.03em] sm:text-xl">
                {l.total}
              </span>
            </div>
            <small className="text-sm opacity-70">{l.color}</small>
            {l.notes?.map((text, i) => (
              <small
                key={i}
                className="text-sm opacity-70 [overflow-wrap:anywhere]"
              >
                {text}
              </small>
            ))}

            <div className="mt-3 flex flex-wrap items-center gap-3">
              <div
                className="inline-flex items-center border-[1.5px] border-[#331400]"
                role="group"
                aria-label={"Quantity for " + l.name}
              >
                <button
                  className={STEP_BTN}
                  aria-label="Decrease quantity"
                  disabled={l.busy || !!l.restricted || l.quantity <= 1}
                  onClick={() => l.onChange(l.quantity - 1)}
                >
                  <Minus size={18} />
                </button>
                <span className="min-w-[36px] text-center font-bold tabular-nums">
                  {l.quantity}
                </span>
                <button
                  className={STEP_BTN}
                  aria-label="Increase quantity"
                  disabled={l.busy || !!l.restricted || l.quantity >= 99}
                  onClick={() => l.onChange(l.quantity + 1)}
                >
                  <Plus size={18} />
                </button>
              </div>
              <button
                className={`inline-flex h-11 min-w-[44px] items-center justify-center gap-2 px-2 text-sm font-semibold decoration-[1.5px] underline-offset-4 hover:underline disabled:cursor-not-allowed disabled:opacity-40 ${FOCUS}`}
                aria-label={"Remove " + l.name}
                disabled={l.busy}
                onClick={l.onRemove}
              >
                <Trash2 size={18} />
                <span className="hidden sm:inline" aria-hidden="true">
                  {l.removing ? "Removing…" : "Remove"}
                </span>
              </button>
            </div>

            {l.restricted ? (
              <p role="alert">{l.restricted}. Remove this item to continue.</p>
            ) : (
              l.warning && (
                <p
                  role="alert"
                  className="mt-3 flex items-start gap-2 border-l-4 border-[#331400] bg-[#ffd559]/40 p-3 text-sm font-medium leading-snug"
                >
                  <AlertTriangle size={18} className="mt-px shrink-0" />
                  <span>
                    Unavailable or insufficient stock. Reduce the quantity or
                    remove this item.
                  </span>
                </p>
              )
            )}
          </div>
        </article>
      ))}
    </div>
  );
}

function CartFooter({
  subtotal,
  note,
  action,
  count,
  page,
}: {
  subtotal: string;
  note: string;
  action: ReactNode;
  count?: number;
  page?: boolean;
}) {
  if (!page)
    return (
      <div className="bag-totals">
        <div className="between subtotal">
          <span>Subtotal</span>
          <span>{subtotal}</span>
        </div>
        <p className="shipping">{note}</p>
        {action}
      </div>
    );

  return (
    <aside
      aria-label="Order summary"
      className="flex flex-col gap-4 bg-[#f4f4f4] p-6 sm:p-7 lg:sticky lg:top-6"
    >
      <h2 className="text-xs font-extrabold uppercase tracking-[0.1em]">
        Order summary
      </h2>
      <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1 border-b border-[#dfdfdf] pb-4">
        <span className="text-base">
          Subtotal
          {count ? (
            <span className="opacity-70"> ({itemCount(count)})</span>
          ) : null}
        </span>
        <span className="text-3xl font-black tracking-[-0.04em] sm:text-4xl">
          {subtotal}
        </span>
      </div>
      <div className="flex items-center justify-between gap-3 text-sm">
        <span>Delivery</span>
        <span className="opacity-70">At checkout</span>
      </div>
      <p className="text-sm leading-relaxed opacity-70">{note}</p>

      {/* Desktop: sits in the panel. Mobile: pinned to the bottom of the screen.
          Set --bag-bar-offset to your bottom nav height if one overlaps it. */}
      <div className="fixed inset-x-0 bottom-[var(--bag-bar-offset,0px)] z-40 flex flex-col gap-2 border-t-2 border-[#331400] bg-white px-4 pb-[max(16px,env(safe-area-inset-bottom))] pt-3 md:static md:z-auto md:border-0 md:bg-transparent md:p-0">
        <div className="flex items-baseline justify-between text-sm font-bold md:hidden">
          <span>Subtotal{count ? ` · ${itemCount(count)}` : ""}</span>
          <span className="text-lg font-black">{subtotal}</span>
        </div>
        {action}
      </div>

      <p className="hidden items-center justify-center gap-2 text-xs font-semibold opacity-70 md:flex">
        <Lock size={14} />
        Secure checkout
      </p>
    </aside>
  );
}

function EmptyCart({ text, page }: { text?: string; page?: boolean }) {
  if (!page)
    return (
      <div className="empty">
        <ShoppingBag className="ic" />
        <h2>Your bag is empty</h2>
        {text && <p className="muted">{text}</p>}
      </div>
    );

  return (
    <div className="flex flex-col items-center gap-3 border-2 border-dashed border-[#dfdfdf] px-6 py-16 text-center">
      <ShoppingBag size={44} strokeWidth={1.6} />
      <h2 className="text-2xl font-black tracking-[-0.04em]">
        Your bag is empty
      </h2>
      {text && <p className="text-sm opacity-70">{text}</p>}
    </div>
  );
}

export function CartContents({
  onContinue,
  page,
}: {
  onContinue?: () => void;
  page?: boolean;
}) {
  const authenticated = useAuthStore((s) => s.isAuthenticated);
  return (
    <div className={page ? "" : "bag-view"}>
      {authenticated ? <AccountCart page={page} /> : <GuestCart page={page} />}
      {onContinue && (
        <div className="between bag-links">
          <button className="link" onClick={onContinue}>
            Keep shopping
          </button>
          <Link className="link" to="/store/cart">
            View full bag
          </Link>
        </div>
      )}
    </div>
  );
}

export function Cart() {
  const authenticated = useAuthStore((s) => s.isAuthenticated);
  return (
    <CommerceLayout>
      <div className="mx-auto min-h-[75dvh] w-full max-w-[1240px] pb-36 pt-2 text-[#331400] md:pb-10">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <Link
            className={`inline-flex min-h-[44px] items-center gap-2 font-semibold underline decoration-[1.5px] underline-offset-[5px] hover:decoration-[2.5px] ${FOCUS}`}
            to={authenticated ? "/dashboard/store" : "/store"}
          >
            <ArrowLeft size={18} />
            Continue shopping
          </Link>
          <ol
            className="flex items-center gap-1.5 text-sm font-bold"
            aria-label="Checkout steps"
          >
            {["Bag", "Delivery", "Payment"].map((name, i) => (
              <li
                key={name}
                aria-current={i === 0 ? "step" : undefined}
                className={`flex items-center gap-2 px-3 py-1.5 ${
                  i === 0 ? "bg-[#ffd559]" : "hidden opacity-50 sm:flex"
                }`}
              >
                <span className="flex h-6 w-6 items-center justify-center border-[1.5px] border-[#331400] text-xs">
                  {i + 1}
                </span>
                {name}
              </li>
            ))}
          </ol>
        </div>

        <h1 className="mb-8 mt-6 text-[clamp(30px,2vw,128px)] font-black uppercase leading-[0.85] tracking-[-0.06em] sm:mb-10">
          Your bag
        </h1>

        <CartContents page />
      </div>
    </CommerceLayout>
  );
}

const PAGE_LAYOUT =
  "grid items-start gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(320px,400px)] lg:gap-12";

function GuestCart({ page }: { page?: boolean }) {
  const catalog = useCatalog();
  const { items, removeItem, setQuantity } = useCartStore();
  if (catalog.isPending) return <Loading />;
  if (catalog.isError)
    return (
      <ErrorBox
        message="Could not load current products."
        retry={() => void catalog.refetch()}
      />
    );
  const lines = items.map((i) => {
    const p = catalog.data?.find((p) => p.id === i.productId);
    const v = p?.colors?.find((v) => v.id === i.variantId);
    const unit = Math.round((v?.price ?? p?.basePrice ?? 0) * 100);
    return { i, p, v, unit };
  });
  const subtotal = lines.reduce((sum, l) => sum + l.unit * l.i.quantity, 0);
  const count = items.reduce((sum, i) => sum + i.quantity, 0);

  if (!items.length)
    return <EmptyCart page={page} text="Choose a product to get started." />;

  const viewLines: Line[] = lines.map(({ i, p, v, unit }) => ({
    key: itemKey(i),
    image: v?.mainImage || p?.defaultImage || "/icons/A.bio.svg",
    name: p?.name ?? "Unavailable product",
    restricted: restriction(p ?? { id: i.productId }),
    color: v?.name ?? i.preferredColor ?? "Custom",
    notes: i.customUsername ? [i.customUsername] : undefined,
    quantity: i.quantity,
    total: money(unit * i.quantity),
    onChange: (q) => setQuantity(itemKey(i), q),
    onRemove: () => removeItem(itemKey(i)),
  }));

  return (
    <section className={page ? PAGE_LAYOUT : undefined}>
      <CartLines lines={viewLines} page={page} />
      <CartFooter
        page={page}
        subtotal={money(subtotal)}
        count={count}
        note={`${DELIVERY_SUMMARY}. Prices and stock are checked after sign-in.`}
        action={
          viewLines.some((line) => line.restricted) ? (
            <button
              className={page ? PAGE_CTA_DISABLED : checkoutDisabledClass}
              disabled
            >
              Update your cart to continue
            </button>
          ) : (
            <Link to="/checkout" className={page ? PAGE_CTA : checkoutClass}>
              Sign in to checkout
              {page && <ArrowRight size={18} />}
            </Link>
          )
        }
      />
    </section>
  );
}

function AccountCart({ page }: { page?: boolean }) {
  const query = useServerCart();
  const cache = useQueryClient();
  const catalog = useCatalog();
  const drafts = useCartStore((s) => s.items);
  const removeDraft = useCartStore((s) => s.removeItem);
  const userId = useAuthStore((s) => s.user?.id);
  useEffect(() => {
    if (query.data)
      cache.setQueryData(["commerce", "cart-count", userId], query.data);
  }, [query.data, userId, cache]);
  const mutation = useMutation({
    mutationFn: async ({ id, quantity }: { id: string; quantity?: number }) =>
      quantity === undefined
        ? commerce.remove(id)
        : commerce.update(id, quantity),
    onSettled: () => cache.invalidateQueries({ queryKey: ["commerce"] }),
  });
  if (query.isPending) return <Loading text="Syncing your cart…" />;
  if (query.isError)
    return (
      <>
        <ErrorBox
          message={getApiErrorMessage(
            query.error,
            "Could not sync your cart. Your saved selections are safe.",
          )}
          retry={() => void query.refetch()}
        />
        {drafts.map((i) => (
          <p
            key={itemKey(i)}
            className="my-3 border border-[#331400]/10 p-3 text-sm dark:border-[#F5EEE4]/10"
          >
            {catalog.data?.find((p) => p.id === i.productId)?.name ??
              "Saved selection"}{" "}
            · {i.colorName ?? i.customUsername ?? "Custom card"} × {i.quantity}{" "}
            <button
              className="mt-2 border border-[#331400]/20 px-3 py-2 text-xs font-semibold text-[#331400] hover:bg-[#331400]/5 dark:border-[#F5EEE4]/20 dark:text-[#F5EEE4] dark:hover:bg-white/5"
              onClick={() => {
                removeDraft(itemKey(i));
                localStorage.removeItem(`cart-sync:${userId}:${itemKey(i)}`);
                localStorage.removeItem(
                  `cart-sync:${userId}:${itemKey(i)}:uncertain`,
                );
                void query.refetch();
              }}
            >
              Discard saved selection
            </button>
          </p>
        ))}
      </>
    );
  const cart = query.data!;
  const blocked = cart.items.some(
    (i) =>
      !canOrder(i.product) ||
      !i.product.active ||
      (i.product.type === "standard" &&
        (!i.variant?.active || i.quantity > i.variant.stockQty)),
  );
  const count = cart.items.reduce((sum, i) => sum + i.quantity, 0);

  const viewLines: Line[] = cart.items.map((i) => ({
    key: i.id,
    image:
      i.variant?.imageUrls?.[0] ||
      catalog.data?.find((p) => p.id === i.product.id)?.defaultImage ||
      "/icons/A.bio.svg",
    name: i.product.name,
    restricted: restriction(i.product),
    color: i.variant?.colorName ?? i.preferredColor ?? "Custom",
    notes: [i.customUsername, i.instructions].filter(Boolean) as string[],
    quantity: i.quantity,
    total: money(i.lineTotalKobo),
    busy: mutation.isPending,
    removing: mutation.isPending && mutation.variables?.id === i.id,
    warning:
      !i.product.active ||
      (i.product.type === "standard" &&
        (!i.variant?.active || i.quantity > i.variant.stockQty)),
    onChange: (q) => mutation.mutate({ id: i.id, quantity: q }),
    onRemove: () => mutation.mutate({ id: i.id }),
  }));

  return (
    <section>
      {mutation.isError && (
        <ErrorBox
          message={getApiErrorMessage(
            mutation.error,
            "Could not update this item.",
          )}
        />
      )}
      {!cart.items.length ? (
        <EmptyCart page={page} />
      ) : (
        <div className={page ? PAGE_LAYOUT : undefined}>
          <CartLines lines={viewLines} page={page} />
          <CartFooter
            page={page}
            subtotal={money(cart.subtotalKobo)}
            count={count}
            note={DELIVERY_SUMMARY}
            action={
              !blocked && !mutation.isPending && !query.isFetching ? (
                <Link
                  to="/checkout"
                  className={page ? PAGE_CTA : checkoutClass}
                >
                  <span className="md:hidden">Proceed to Checkout</span>
                  <span className="hidden md:inline">Checkout</span>
                  {page && <ArrowRight size={18} />}
                </Link>
              ) : (
                <button
                  className={page ? PAGE_CTA_DISABLED : checkoutDisabledClass}
                  disabled
                >
                  Update your cart to continue
                </button>
              )
            }
          />
        </div>
      )}
    </section>
  );
}
