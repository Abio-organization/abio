import { useState, useRef } from "react";
import { useNavigate, Link } from "@tanstack/react-router";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import axios from "axios";
import { useAuthStore } from "@/features/auth/store/auth-store";
import { getApiErrorMessage } from "@/shared/lib/api-error";
import { commerce, money, paymentUrl, type Order } from "./api";
import { useServerCart } from "./hooks";
import { RequireCustomer } from "./RequireCustomer";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/shared/components/ui/select";
import { CommerceLayout, Loading, ErrorBox, OrderSummary } from "./ui";
import {
  NIGERIAN_STATES,
  buildShippingAddress,
  deliveryFeeKobo,
  isValidPhone,
  zoneForState,
} from "./delivery";
export function Checkout() {
  return (
    <RequireCustomer>
      <CheckoutForm />
    </RequireCustomer>
  );
}
function CheckoutForm() {
  const user = useAuthStore((s) => s.user)!;
  const query = useServerCart();
  const cache = useQueryClient();
  const navigate = useNavigate();
  const key = `checkout-attempt:${user.id}`;
  const draftKey = `shipping:${user.id}`;
  const stored = (() => {
    try {
      return JSON.parse(sessionStorage.getItem(draftKey) || "{}");
    } catch {
      return {};
    }
  })();
  const [name, setName] = useState<string>(stored.name ?? user.name ?? "");
  const [phone, setPhone] = useState<string>(stored.phone ?? "");
  const [state, setState] = useState<string>(stored.state ?? "");
  const [city, setCity] = useState<string>(stored.city ?? "");
  const [address, setAddress] = useState<string>(stored.address ?? "");
  const [notes, setNotes] = useState<string>(stored.notes ?? "");
  const [showProblem, setShowProblem] = useState(false);
  const zone = zoneForState(state);
  const saveDraft = () =>
    sessionStorage.setItem(
      draftKey,
      JSON.stringify({ name, phone, state, city, address, notes }),
    );
  const [uncertain, setUncertain] = useState(
    Boolean(localStorage.getItem(key)),
  );
  const [saved, setSaved] = useState<Order | null>(null);
  const lock = useRef(false);
  const [redirectError, setRedirectError] = useState("");
  const mutation = useMutation({
    mutationFn: async () => {
      if (lock.current || localStorage.getItem(key))
        throw new Error(
          "Checkout is already in progress. Check your recent orders.",
        );
      lock.current = true;
      localStorage.setItem(
        key,
        JSON.stringify({ startedAt: new Date().toISOString() }),
      );
      try {
        return await commerce.checkout({
          deliveryZone: zone,
          shippingAddress: buildShippingAddress({
            name,
            phone,
            state,
            city,
            address,
            notes,
          }),
        });
      } finally {
        lock.current = false;
      }
    },
    retry: false,
    onSuccess: async (order) => {
      setSaved(order);
      localStorage.setItem(key, JSON.stringify({ orderId: order.id }));
      cache.setQueryData(["commerce", "order", user.id, order.id], order);
      void cache.invalidateQueries({ queryKey: ["commerce", "cart", user.id] });
      sessionStorage.removeItem(draftKey);
      const expectedTotal =
        (query.data?.subtotalKobo ?? 0) + deliveryFeeKobo(zone);
      const changedTotal = order.totalAmountKobo !== expectedTotal;
      const url = paymentUrl(order.checkoutUrl);
      if (!url || changedTotal)
        sessionStorage.setItem(
          `payment-review:${order.id}`,
          changedTotal
            ? "The total changed after checking current prices. Review the new total before continuing payment."
            : "Your order is saved, but payment could not be opened. Continue payment below when you are ready.",
        );
      // Swap /checkout for the order page first, so the browser Back button on
      // Bachs lands on the order (with "Continue payment"), not a dead checkout.
      await navigate({
        to: "/orders/$id",
        params: { id: order.id },
        replace: true,
      });
      if (url && !changedTotal) {
        try {
          window.location.assign(url);
        } catch {
          setRedirectError("Could not open payment. Continue from your order.");
        }
      }
    },
    onError: (error) => {
      if (
        axios.isAxiosError(error) &&
        error.response &&
        [400, 401, 403, 404, 409, 422].includes(error.response.status)
      ) {
        localStorage.removeItem(key);
        void query.refetch();
      } else setUncertain(true);
    },
  });
  if (saved)
    return (
      <CommerceLayout>
        <Loading text="Opening secure payment…" />
        {redirectError && <ErrorBox message={redirectError} />}
        <Link
          className="mt-4 inline-block text-sm font-semibold text-[#331400] underline underline-offset-4 dark:text-[#F5EEE4]"
          to="/orders/$id"
          params={{ id: saved.id }}
        >
          Continue to your order
        </Link>
      </CommerceLayout>
    );
  if (uncertain) {
    let orderId: string | undefined;
    try {
      orderId = JSON.parse(localStorage.getItem(key) || "{}").orderId;
    } catch {
      /* malformed local data */
    }
    return (
      <CommerceLayout>
        <h1 className="text-2xl font-extrabold text-[#1a0800] dark:text-[#F5EEE4]">
          {orderId
            ? "Your order is saved"
            : "Check your order before trying again"}
        </h1>
        <p className="mt-3 max-w-xl text-sm leading-6 text-[#331400]/65 dark:text-[#F5EEE4]/65">
          {orderId
            ? "Open your order to finish or check payment."
            : "Your previous checkout may already have created an order. Open it to continue payment."}
        </p>
        {orderId ? (
          <Link
            className="mt-5 inline-block bg-[#331400] px-5 py-4 text-center text-sm font-bold text-white hover:bg-[#1a0800]"
            to="/orders/$id"
            params={{ id: orderId }}
          >
            View saved order
          </Link>
        ) : (
          <Link
            className="mt-5 inline-block bg-[#331400] px-5 py-4 text-center text-sm font-bold text-white hover:bg-[#1a0800]"
            to="/orders"
          >
            Check recent orders
          </Link>
        )}
        <p className="mt-4 max-w-xl border border-[#331400]/10 bg-white p-4 text-xs leading-5 text-[#331400]/65 dark:border-[#F5EEE4]/10 dark:bg-[#2B2119] dark:text-[#F5EEE4]/65">
          We have paused new checkout attempts to avoid duplicate orders. If no
          order appears, contact support before starting again.
        </p>
      </CommerceLayout>
    );
  }
  if (query.isPending)
    return (
      <CommerceLayout>
        <Loading text="Preparing your checkout…" />
      </CommerceLayout>
    );
  if (query.isError)
    return (
      <CommerceLayout>
        <ErrorBox
          message={getApiErrorMessage(query.error)}
          retry={() => void query.refetch()}
        />
      </CommerceLayout>
    );
  const cart = query.data!;
  if (!cart.items.length)
    return (
      <CommerceLayout>
        <h1 className="text-2xl font-extrabold text-[#1a0800] dark:text-[#F5EEE4]">
          Your cart is empty
        </h1>
        <Link
          className="mt-4 inline-block text-sm font-semibold underline underline-offset-4"
          to="/orders"
        >
          View your orders
        </Link>
      </CommerceLayout>
    );
  const fee = state ? deliveryFeeKobo(zone) : 0;
  const estimate = {
    subtotalKobo: cart.subtotalKobo,
    shippingFeeKobo: fee,
    totalAmountKobo: cart.subtotalKobo + fee,
    items: cart.items.map((i) => ({
      ...i,
      productName: i.product.name,
      productType: i.product.type,
      variantColorName: i.variant?.colorName ?? null,
      imageUrls: i.variant?.imageUrls ?? [],
    })),
  };
  const blocked = cart.items.some(
    (i) =>
      !i.product.active ||
      (i.product.type === "standard" &&
        (!i.variant?.active || i.variant.stockQty < i.quantity)),
  );
  // First problem with the form, shown when Pay is pressed.
  const formProblem =
    name.trim().length < 2
      ? "Enter your full name."
      : !isValidPhone(phone)
        ? "Enter a valid Nigerian phone number, for example 0803 000 0000."
        : !state
          ? "Select your state."
          : city.trim().length < 2
            ? "Enter your city or area."
            : address.trim().length < 5
              ? "Enter your full delivery address."
              : "";
  return (
    <CommerceLayout back="/store/cart" backLabel="Back to cart">
      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1.1fr)_minmax(320px,0.9fr)] lg:gap-8">
        <section className="min-w-0 border border-[#331400]/10 bg-white p-4 dark:border-[#3A2C20] dark:bg-[#2B2119] sm:p-6">
          <h1 className="text-2xl font-bold text-[#1a0800] dark:text-[#F5EEE4]">
            Checkout
          </h1>
          <form
            noValidate
            className="mt-5 grid gap-4"
            onSubmit={(e) => {
              e.preventDefault();
              if (blocked) return;
              setShowProblem(Boolean(formProblem));
              if (formProblem) return;
              saveDraft();
              mutation.mutate();
            }}
          >
            <div className="grid gap-4 sm:grid-cols-2">
              <label className="grid gap-1.5 text-[10px] font-bold uppercase tracking-widest text-[#331400]/65 dark:text-[#F5EEE4]/65">
                Full name
                <input
                  className="h-10 border border-[#331400]/20 bg-white px-3 text-sm font-medium normal-case tracking-normal text-[#331400] outline-none focus:border-[#331400] focus:ring-1 focus:ring-[#FED45C] dark:border-[#F5EEE4]/20 dark:bg-[#1C1611] dark:text-[#F5EEE4]"
                  required
                  maxLength={60}
                  autoComplete="name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                />
              </label>
              <label className="grid gap-1.5 text-[10px] font-bold uppercase tracking-widest text-[#331400]/65 dark:text-[#F5EEE4]/65">
                Phone number
                <input
                  className="h-10 border border-[#331400]/20 bg-white px-3 text-sm font-medium normal-case tracking-normal text-[#331400] outline-none focus:border-[#331400] focus:ring-1 focus:ring-[#FED45C] dark:border-[#F5EEE4]/20 dark:bg-[#1C1611] dark:text-[#F5EEE4]"
                  required
                  type="tel"
                  inputMode="tel"
                  maxLength={20}
                  autoComplete="tel"
                  placeholder="0803 000 0000"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                />
              </label>
            </div>
            <label className="grid gap-1.5 text-[10px] font-bold uppercase tracking-widest text-[#331400]/65 dark:text-[#F5EEE4]/65">
              Email
              <input className="h-10 border border-[#331400]/20 bg-[#FEF4EA]/50 px-3 text-sm font-medium normal-case tracking-normal text-[#331400] outline-none dark:border-[#F5EEE4]/20 dark:bg-[#1C1611] dark:text-[#F5EEE4]" value={user.email} readOnly />
            </label>
            <div className="grid gap-4 sm:grid-cols-2">
              <label className="grid gap-1.5 text-[10px] font-bold uppercase tracking-widest text-[#331400]/65 dark:text-[#F5EEE4]/65">
                State
                <Select value={state || null} onValueChange={(value) => setState(String(value ?? ""))}>
                  <SelectTrigger className="h-10 w-full border border-[#331400]/20 bg-white px-3 text-sm font-medium normal-case tracking-normal text-[#331400] outline-none focus:border-[#331400] focus:ring-1 focus:ring-[#FED45C] dark:border-[#F5EEE4]/20 dark:bg-[#1C1611] dark:text-[#F5EEE4]">
                    <SelectValue placeholder="Select your state" />
                  </SelectTrigger>
                  <SelectContent>
                    {NIGERIAN_STATES.map((s) => (
                      <SelectItem key={s} value={s}>
                        {s === "Lagos" ? "Lagos (free delivery)" : s}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </label>
              <label className="grid gap-1.5 text-[10px] font-bold uppercase tracking-widest text-[#331400]/65 dark:text-[#F5EEE4]/65">
                City / area
                <input
                  className="h-10 border border-[#331400]/20 bg-white px-3 text-sm font-medium normal-case tracking-normal text-[#331400] outline-none focus:border-[#331400] focus:ring-1 focus:ring-[#FED45C] dark:border-[#F5EEE4]/20 dark:bg-[#1C1611] dark:text-[#F5EEE4]"
                  required
                  maxLength={60}
                  autoComplete="address-level2"
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                />
              </label>
            </div>
            <label className="grid gap-1.5 text-[10px] font-bold uppercase tracking-widest text-[#331400]/65 dark:text-[#F5EEE4]/65">
              Delivery address
              <textarea
                className="min-h-20 border border-[#331400]/20 bg-white px-3 py-2 text-sm font-normal normal-case tracking-normal text-[#331400] outline-none focus:border-[#331400] focus:ring-1 focus:ring-[#FED45C] dark:border-[#F5EEE4]/20 dark:bg-[#1C1611] dark:text-[#F5EEE4]"
                required
                minLength={5}
                maxLength={200}
                rows={3}
                autoComplete="street-address"
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                placeholder="House number, street and landmark"
              />
            </label>
            <label className="grid gap-1.5 text-[10px] font-bold uppercase tracking-widest text-[#331400]/65 dark:text-[#F5EEE4]/65">
              Delivery instructions (optional)
              <textarea
                className="min-h-16 border border-[#331400]/20 bg-white px-3 py-2 text-sm font-normal normal-case tracking-normal text-[#331400] outline-none focus:border-[#331400] focus:ring-1 focus:ring-[#FED45C] dark:border-[#F5EEE4]/20 dark:bg-[#1C1611] dark:text-[#F5EEE4]"
                maxLength={80}
                rows={2}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
              />
            </label>
            {showProblem && formProblem && <ErrorBox message={formProblem} />}
            {blocked && (
              <ErrorBox message="Some items are unavailable. Return to your cart to update them." />
            )}
            {mutation.isError && (
              <ErrorBox
                message={getApiErrorMessage(
                  mutation.error,
                  "Could not create your order.",
                )}
              />
            )}
            <button
              type="submit"
              className="mt-2 w-full bg-[#FFCF5C] px-5 py-4 text-sm font-extrabold text-[#1a0800] shadow-[4px_4px_0_#1a0800] transition-[filter] hover:brightness-95 disabled:cursor-not-allowed disabled:opacity-45"
              disabled={
                blocked || mutation.isPending || query.isFetching
              }
            >
              {mutation.isPending
                ? "Opening secure payment…"
                : `Pay ${money(estimate.totalAmountKobo)}`}
            </button>
            <p className="text-center text-[10px] leading-5 text-[#331400]/55 dark:text-[#F5EEE4]/55">
              Secure payment by Bachs (card or bank transfer). Prices and stock
              are checked again before payment.
            </p>
          </form>
        </section>
        <OrderSummary order={estimate} deliveryPending={!state} />
      </div>
    </CommerceLayout>
  );
}
