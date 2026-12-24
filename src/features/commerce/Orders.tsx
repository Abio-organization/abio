import { useEffect, useState } from "react";
import { Link } from "@tanstack/react-router";
import axios from "axios";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Check,
  ChevronRight,
  Clock,
  Printer,
  X,
} from "lucide-react";
import { useAuthStore } from "@/features/auth/store/auth-store";
import { getApiErrorMessage } from "@/shared/lib/api-error";
import { commerce, canPay, paymentUrl, money } from "./api";
import { RequireCustomer } from "./RequireCustomer";
import { CommerceLayout, OrderSummary, Loading, ErrorBox } from "./ui";

/* ---------- Shared style strings (Tailwind) ---------- */
const INK = "text-[#331400] dark:text-[#F5EEE4]";
const MUTED = "text-[#331400]/65 dark:text-[#F5EEE4]/65";
const LINE = "border-[#331400]/15 dark:border-[#F5EEE4]/15";
const FOCUS =
  "focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-[3px] focus-visible:outline-[#ffad19]";
const BTN_OUTLINE = `inline-flex min-h-[48px] items-center justify-center gap-2 border-[1.5px] border-[#331400] bg-white px-5 text-sm font-bold text-[#331400] transition-colors hover:bg-[#331400]/5 disabled:cursor-not-allowed disabled:opacity-40 dark:border-[#F5EEE4] dark:bg-transparent dark:text-[#F5EEE4] dark:hover:bg-white/5 ${FOCUS}`;
const BTN_YELLOW = `inline-flex min-h-[52px] items-center justify-center gap-2 border-2 border-[#331400] bg-[#FED45C] px-6 text-base font-extrabold text-[#331400] shadow-[4px_4px_0_#331400] transition-[transform,box-shadow] hover:-translate-x-0.5 hover:-translate-y-0.5 hover:shadow-[6px_6px_0_#331400] active:translate-x-0.5 active:translate-y-0.5 active:shadow-none disabled:cursor-not-allowed disabled:opacity-45 disabled:shadow-none disabled:translate-x-0 disabled:translate-y-0 motion-reduce:transition-none ${FOCUS}`;
const BTN_DARK = `inline-flex min-h-[48px] items-center justify-center bg-[#331400] px-6 text-sm font-bold text-[#FED45C] transition-opacity hover:opacity-90 dark:bg-[#FED45C] dark:text-[#331400] ${FOCUS}`;
const BACK_LINK = `inline-flex min-h-[44px] items-center gap-2 font-semibold underline decoration-[1.5px] underline-offset-[5px] hover:decoration-[2.5px] ${INK} ${FOCUS}`;
const KICKER = "text-xs font-extrabold uppercase tracking-[0.1em]";

/* ---------- Status helpers (plain functions, not components) ---------- */
const DELIVERY_STEPS = ["Placed", "Being prepared", "On its way", "Delivered"];

function deliveryStep(status: string) {
  switch (status) {
    case "delivered":
      return 4;
    case "shipped":
    case "in_transit":
    case "out_for_delivery":
      return 3;
    case "processing":
    case "paid":
    case "confirmed":
      return 2;
    case "cancelled":
      return 0;
    default:
      return 1;
  }
}

function deliveryLabel(status: string) {
  if (status === "cancelled") return "Cancelled";
  return DELIVERY_STEPS[deliveryStep(status) - 1] ?? status;
}

function paymentLabel(status?: string) {
  if (status === "success") return "Paid";
  if (status === "pending") return "Awaiting payment";
  if (status === "reversed") return "Reversed";
  if (!status) return "Unavailable";
  return "Not completed";
}

/* ======================================================
   Orders list
   ====================================================== */
export function Orders() {
  return (
    <RequireCustomer>
      <OrderList />
    </RequireCustomer>
  );
}
function OrderList() {
  const userId = useAuthStore((s) => s.user?.id);
  const [page, setPage] = useState(1);
  const query = useQuery({
    queryKey: ["commerce", "orders", userId, page],
    queryFn: ({ signal }) => commerce.orders(page, signal),
    retry: 1,
  });
  const orders = query.data?.orders ?? [];
  const paidCount = orders.filter((o) => o.payment?.status === "success").length;
  const waitingCount = orders.filter(
    (o) => o.payment?.status === "pending",
  ).length;
  const totalPages = query.data?.pagination.totalPages;

  return (
    <CommerceLayout back="/dashboard/store" backLabel="Back to store">
      <div className={`mx-auto w-full ${INK}`}>
        <div className="mb-7 mt-4 flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="text-[clamp(30px,2vw,14px)] font-black uppercase leading-[0.86] tracking-[-0.055em] text-[#331400] dark:text-[#F5EEE4]">
              Your orders
            </h1>
            <p className={`mt-3 text-base ${MUTED}`}>
              Payment status and delivery progress, in one place.
            </p>
          </div>
          {orders.length > 0 && (
            <div
              className="flex flex-wrap gap-2 text-sm font-bold"
              aria-label="On this page"
            >
              <span className="bg-[#FED45C] px-3 py-2 text-[#331400]">
                <b className="text-lg">{paidCount}</b> paid
              </span>
              <span className="border-[1.5px] border-dashed border-current px-3 py-[7px]">
                <b className="text-lg">{waitingCount}</b> awaiting payment
              </span>
            </div>
          )}
        </div>

        {query.isPending && <Loading />}
        {query.isError && (
          <ErrorBox
            message={getApiErrorMessage(query.error)}
            retry={() => void query.refetch()}
          />
        )}

        {orders.length > 0 && (
          <div className="border-t-2 border-[#331400] dark:border-[#F5EEE4]">
            {orders.map((order) => {
              const payStatus = order.payment?.status;
              const paid = payStatus === "success";
              const waiting = payStatus === "pending";
              const step = deliveryStep(order.status);
              return (
                <Link
                  key={order.id}
                  to="/orders/$id"
                  params={{ id: order.id }}
                  className={`group grid grid-cols-[48px_minmax(0,1fr)_auto] items-center gap-x-4 gap-y-3 border-b px-2 py-5 transition-colors hover:bg-[#FED45C]/10 dark:hover:bg-white/5 sm:grid-cols-[52px_minmax(0,1fr)_200px_auto_20px] sm:gap-x-5 ${LINE} ${FOCUS} ${!paid && !waiting ? "opacity-75" : ""}`}
                >
                  <span
                    aria-hidden="true"
                    className={`flex h-12 w-12 items-center justify-center ${
                      paid
                        ? "bg-[#FED45C] text-[#331400]"
                        : waiting
                          ? "border-2 border-dashed border-current"
                          : "bg-[#331400]/5 dark:bg-white/5"
                    }`}
                  >
                    {paid ? (
                      <Check size={24} strokeWidth={2.6} />
                    ) : waiting ? (
                      <Clock size={24} />
                    ) : (
                      <X size={24} />
                    )}
                  </span>

                  <span className="min-w-0">
                    <span className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
                      <span className="truncate text-lg font-bold tracking-[-0.02em]">
                        Order #{order.id.slice(0, 8)}
                      </span>
                      <span
                        className={`px-2 py-0.5 text-xs font-bold ${
                          paid
                            ? "bg-[#FED45C] text-[#331400]"
                            : waiting
                              ? "border-[1.5px] border-dashed border-current"
                              : "bg-[#331400]/5 dark:bg-white/5"
                        }`}
                      >
                        {paymentLabel(payStatus)}
                      </span>
                    </span>
                    <span className={`mt-1 block text-sm ${MUTED}`}>
                      {new Date(order.createdAt).toLocaleDateString()}
                    </span>
                  </span>

                  <span className="order-last col-span-full flex flex-col gap-2 sm:order-none sm:col-span-1">
                    <span
                      className="grid grid-cols-4 gap-1"
                      role="img"
                      aria-label={`Delivery: ${deliveryLabel(order.status)}`}
                    >
                      {DELIVERY_STEPS.map((name, i) => (
                        <span
                          key={name}
                          className={`h-1.5 ${
                            i < step
                              ? paid
                                ? "bg-[#331400] dark:bg-[#FED45C]"
                                : "bg-[#331400]/30 dark:bg-[#F5EEE4]/30"
                              : "bg-[#331400]/10 dark:bg-[#F5EEE4]/10"
                          }`}
                        />
                      ))}
                    </span>
                    <span className="text-[13px] font-semibold">
                      {deliveryLabel(order.status)}
                    </span>
                  </span>

                  <strong className="whitespace-nowrap text-right text-lg font-extrabold tracking-[-0.03em] sm:text-xl">
                    {money(order.totalAmountKobo)}
                  </strong>
                  <ChevronRight
                    aria-hidden="true"
                    className="hidden transition-transform group-hover:translate-x-1 motion-reduce:transition-none sm:block"
                    size={22}
                  />
                </Link>
              );
            })}
          </div>
        )}

        {query.data && !orders.length && (
          <div
            className={`flex flex-col items-center gap-4 border-2 border-dashed px-6 py-14 text-center ${LINE}`}
          >
            <Clock size={40} aria-hidden="true" />
            <p className="text-xl font-extrabold tracking-[-0.03em]">
              No orders yet
            </p>
            <p className={`text-sm ${MUTED}`}>
              Your purchases will appear here.
            </p>
            <Link to="/dashboard/store" className={BTN_DARK}>
              Browse the store
            </Link>
          </div>
        )}

        <nav
          aria-label="Pagination"
          className="mt-8 flex items-center justify-center gap-3"
        >
          <button
            className={BTN_OUTLINE}
            disabled={page <= 1 || query.isFetching}
            onClick={() => setPage((p) => p - 1)}
          >
            <ArrowLeft size={16} aria-hidden="true" />
            Previous
          </button>
          <span className="px-2 text-sm font-bold" aria-live="polite">
            Page {page}
            {totalPages ? ` of ${totalPages}` : ""}
          </span>
          <button
            className={BTN_OUTLINE}
            disabled={
              !query.data ||
              page >= query.data.pagination.totalPages ||
              query.isFetching
            }
            onClick={() => setPage((p) => p + 1)}
          >
            Next
            <ArrowRight size={16} aria-hidden="true" />
          </button>
        </nav>
      </div>
    </CommerceLayout>
  );
}

/* detail */
export function OrderDetail({ id }: { id: string }) {
  return (
    <RequireCustomer>
      <Detail id={id} key={id} />
    </RequireCustomer>
  );
}
function Detail({ id }: { id: string }) {
  const userId = useAuthStore((s) => s.user?.id);
  const cache = useQueryClient();
  const [started, setStarted] = useState(Date.now);
  const [polling, setPolling] = useState(true);
  const [copied, setCopied] = useState(false);
  useEffect(() => {
    const timer = setTimeout(() => setPolling(false), 60000);
    return () => clearTimeout(timer);
  }, [started]);
  useEffect(() => {
    if (!copied) return;
    const timer = setTimeout(() => setCopied(false), 1500);
    return () => clearTimeout(timer);
  }, [copied]);
  const [reviewNote] = useState(() =>
    sessionStorage.getItem(`payment-review:${id}`),
  );
  const [openError, setOpenError] = useState("");
  const query = useQuery({
    queryKey: ["commerce", "order", userId, id],
    queryFn: ({ signal }) => commerce.order(id, signal),
    retry: 1,
    refetchInterval: (q) =>
      q.state.data?.payment?.status === "pending" &&
      q.state.data.status !== "cancelled" &&
      polling
        ? 2500
        : false,
    refetchIntervalInBackground: false,
  });
  const order = query.data;
  // The API answers 404 both for a missing order and for one owned by another
  // account, e.g. when Bachs returns to a browser signed in as someone else.
  const notFound =
    axios.isAxiosError(query.error) && query.error.response?.status === 404;
  const email = useAuthStore((s) => s.user?.email);
  const signOut = useAuthStore((s) => s.signOut);
  useEffect(() => {
    if (!order) return;
    const key = `checkout-attempt:${userId}`;
    try {
      const attempt = JSON.parse(localStorage.getItem(key) || "{}");
      if (
        attempt.orderId === order.id ||
        (attempt.startedAt &&
          Date.parse(order.createdAt) >= Date.parse(attempt.startedAt) - 5000)
      )
        localStorage.removeItem(key);
    } catch {
      /* ignore malformed local journal */
    }
  }, [order, userId]);
  const pay = useMutation({
    mutationFn: () => commerce.pay(id),
    retry: false,
    onSuccess: (result) => {
      cache.setQueryData(["commerce", "order", userId, id], result);
      const url = paymentUrl(result.checkoutUrl);
      if (!url) {
        setOpenError(
          "Your order is saved, but no valid payment link was returned. Please try again later.",
        );
        return;
      }
      try {
        sessionStorage.removeItem(`payment-review:${id}`);
        window.location.assign(url);
      } catch {
        setOpenError("Could not open payment. Please try again.");
      }
    },
    onError: () => {
      void query.refetch();
    },
  });
  if (query.isPending)
    return (
      <CommerceLayout>
        <Loading text="Checking your order…" />
      </CommerceLayout>
    );
  if (!order && notFound)
    return (
      <CommerceLayout>
        <div
          className={`mx-auto max-w-xl border-2 border-dashed border-[#331400] p-8 text-center dark:border-[#F5EEE4] ${INK}`}
        >
          <AlertTriangle size={40} className="mx-auto mb-4" aria-hidden="true" />
          <h1 className="text-3xl font-black tracking-[-0.04em]">
            This order isn’t on this account
          </h1>
          <p className={`mt-3 text-sm leading-6 ${MUTED}`}>
            You’re signed in as <strong>{email}</strong>. If you paid with a
            different account, sign in with that one to see the order. Your
            payment is still recorded against the order.
          </p>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <button
              className={BTN_YELLOW}
              onClick={() => {
                sessionStorage.setItem(
                  "commerce-return",
                  window.location.pathname,
                );
                signOut();
              }}
            >
              Sign in with another account
            </button>
            <Link className={BTN_OUTLINE} to="/orders">
              View your orders
            </Link>
          </div>
        </div>
      </CommerceLayout>
    );
  if (!order)
    return (
      <CommerceLayout>
        <ErrorBox
          message={getApiErrorMessage(
            query.error,
            "Could not load this order.",
          )}
          retry={() => void query.refetch()}
        />
        <Link className={BACK_LINK} to="/orders">
          View your orders
        </Link>
      </CommerceLayout>
    );
  const paid = order.payment?.status === "success";
  const pending = canPay(order);
  const waiting = pending && polling;
  const cancelledReturn =
    new URLSearchParams(window.location.search).get("cancelled") === "1";
  const cancelled = order.status === "cancelled";

  const title = paid
    ? "Order confirmed"
    : pending
      ? reviewNote
        ? "Your order is saved"
        : waiting
          ? "Confirming payment…"
          : "Payment confirmation is taking longer"
      : order.payment?.status === "reversed"
        ? "Payment reversed"
        : cancelled
          ? "Order cancelled"
          : "Payment was not completed";

  const message = paid
    ? "Thank you. We’ll update your order as it moves toward delivery."
    : pending
      ? cancelledReturn
        ? "You returned without completing checkout. We are checking the latest payment status."
        : "Your order is saved. Only a confirmed payment will mark it paid."
      : "This payment cannot be resumed. Check the status before placing a new order.";

  // Delivery progress: 2 = done, 1 = current, 0 = not reached
  const shipStep = deliveryStep(order.status);
  const progress: { name: string; state: 0 | 1 | 2 }[] = [
    { name: "Placed", state: 2 },
    { name: "Paid", state: paid ? 2 : pending && !cancelled ? 1 : 0 },
    {
      name: "On its way",
      state: !paid ? 0 : shipStep >= 4 ? 2 : shipStep === 3 ? 2 : 1,
    },
    { name: "Delivered", state: paid && shipStep >= 4 ? 2 : 0 },
  ];

  return (
    <CommerceLayout back="/orders" backLabel="All orders">
      <div className={`mx-auto w-full max-w-4xl ${INK}`}>
        {reviewNote && pending && (
          <p
            role="status"
            className="mb-4 border-l-4 border-[#331400] bg-[#FED45C]/25 p-3 text-sm dark:border-[#FED45C]"
          >
            {reviewNote}
          </p>
        )}

        <section
          aria-label="Order status"
          className={`flex flex-wrap items-start gap-x-8 gap-y-6 p-6 sm:p-10 ${
            paid
              ? "bg-[#FED45C] text-[#331400]"
              : pending
                ? "border-2 border-dashed border-[#331400] bg-white dark:border-[#FED45C] dark:bg-[#2B2119]"
                : "bg-[#331400]/5 dark:bg-[#2B2119]"
          }`}
        >
          <span
            aria-hidden="true"
            className={`flex h-[76px] w-[76px] shrink-0 items-center justify-center ${
              paid || pending
                ? "bg-[#331400] text-[#FED45C]"
                : "bg-[#331400]/10 dark:bg-white/10"
            }`}
          >
            {paid ? (
              <Check size={40} strokeWidth={2.6} />
            ) : pending ? (
              <Clock size={38} />
            ) : (
              <AlertTriangle size={38} />
            )}
          </span>
          <div className="flex min-w-0 flex-[1_1_320px] flex-col gap-3">
            <h1 className="text-[clamp(34px,5.4vw,64px)] font-black leading-[0.95] tracking-[-0.05em]">
              {title}
            </h1>
            <p className="max-w-xl text-base leading-relaxed opacity-80">
              {message}
            </p>
            <div className="flex flex-wrap items-center gap-2 text-sm">
              <span className="opacity-70">Order ID</span>
              <code className="break-all bg-white/70 px-2 py-1 font-mono text-[13px] font-bold dark:bg-black/20">
                {order.id}
              </code>
              <button
                className={`min-h-[36px] border-[1.5px] border-current bg-white/80 px-3 text-xs font-bold text-[#331400] print:hidden ${FOCUS}`}
                onClick={() => {
                  void navigator.clipboard
                    ?.writeText(order.id)
                    .then(() => setCopied(true))
                    .catch(() => {});
                }}
              >
                {copied ? "Copied ✓" : "Copy"}
              </button>
            </div>
            <div className="mt-2 flex flex-wrap gap-3 print:hidden">
              {pending && (
                <button
                  className={BTN_YELLOW}
                  disabled={pay.isPending || query.isFetching}
                  onClick={() => {
                    setOpenError("");
                    pay.mutate();
                  }}
                >
                  {pay.isPending ? "Opening payment…" : "Continue payment"}
                  {!pay.isPending && <ArrowRight size={18} aria-hidden="true" />}
                </button>
              )}
              <button
                className={BTN_OUTLINE}
                disabled={query.isFetching}
                onClick={() => {
                  setPolling(true);
                  setStarted(Date.now());
                  void query.refetch();
                }}
              >
                {query.isFetching ? "Checking…" : "Check again"}
              </button>
            </div>
          </div>
        </section>

        <div className="mt-4 empty:hidden">
          {query.isError && (
            <ErrorBox message="We could not refresh the payment status. This does not mean your payment failed." />
          )}
          {pay.isError && (
            <ErrorBox
              message={getApiErrorMessage(pay.error, "Could not open payment.")}
            />
          )}
          {openError && <ErrorBox message={openError} />}
        </div>

        <section aria-label="Delivery progress" className="mt-10">
          <h2 className={`mb-4 ${KICKER}`}>
            Delivery progress
            {cancelled && <span className={`ml-2 ${MUTED}`}>· Cancelled</span>}
          </h2>
          <ol className="grid grid-cols-2 gap-x-1.5 gap-y-5 sm:grid-cols-4">
            {progress.map((s) => (
              <li
                key={s.name}
                className="flex min-w-0 flex-col gap-2.5"
                aria-current={s.state === 1 ? "step" : undefined}
              >
                <span
                  className={`h-2 ${
                    s.state === 2
                      ? "bg-[#331400] dark:bg-[#F5EEE4]"
                      : s.state === 1
                        ? "bg-[#FED45C]"
                        : "bg-[#331400]/10 dark:bg-[#F5EEE4]/10"
                  }`}
                />
                <span
                  className={`flex items-center gap-2 text-[15px] font-bold ${
                    s.state === 0 ? MUTED : ""
                  }`}
                >
                  <span
                    className={`flex h-[22px] w-[22px] shrink-0 items-center justify-center ${
                      s.state === 2
                        ? "bg-[#331400] text-[#FED45C] dark:bg-[#F5EEE4] dark:text-[#331400]"
                        : s.state === 1
                          ? "bg-[#FED45C]"
                          : "border-2 border-[#331400]/25 dark:border-[#F5EEE4]/25"
                    }`}
                    aria-hidden="true"
                  >
                    {s.state === 2 && <Check size={14} strokeWidth={3} />}
                  </span>
                  {s.name}
                  <span className="sr-only">
                    {s.state === 2
                      ? " (done)"
                      : s.state === 1
                        ? " (in progress)"
                        : " (not yet)"}
                  </span>
                </span>
              </li>
            ))}
          </ol>
        </section>

        <div className="mt-11 flex flex-wrap items-start gap-8">
          <div className="min-w-0 flex-[999_1_420px] border-t-2 border-[#331400] pt-4 dark:border-[#F5EEE4]">
            <OrderSummary order={order} />
          </div>

          <section
            aria-label="Delivery details"
            className="flex flex-[1_1_300px] flex-col gap-3.5 bg-[#331400]/[0.04] p-6 dark:bg-[#2B2119]"
          >
            <h2 className={KICKER}>Delivery details</h2>
            <p className="whitespace-pre-wrap text-base leading-relaxed">
              {order.shippingAddress}
            </p>
            <div
              className={`flex justify-between gap-3 border-t pt-3 text-sm ${LINE}`}
            >
              <span className={MUTED}>Status</span>
              <strong className="capitalize">{order.status}</strong>
            </div>
            <div className="flex items-center justify-between gap-3 text-sm">
              <span className={MUTED}>Tracking ID</span>
              <strong className="break-all text-right font-mono">
                {order.trackingNumber ?? "Not assigned yet"}
              </strong>
            </div>
          </section>
        </div>

        <div className="mt-10 flex flex-wrap gap-3 print:hidden">
          <Link className={BTN_DARK} to="/store">
            Shop again
          </Link>
          {paid && (
            <button className={BTN_OUTLINE} onClick={() => window.print()}>
              <Printer size={18} aria-hidden="true" />
              Print / save receipt
            </button>
          )}
        </div>
      </div>
    </CommerceLayout>
  );
}