import { useEffect, useMemo, useRef, useState } from "react";
import { Link } from "@tanstack/react-router";
import {
  Copy,
  Moon,
  RefreshCw,
  Settings as SettingsIcon,
  Share2,
  Sun,
  X,
} from "lucide-react";

import { useAuthStore } from "@/features/auth/store/auth-store";
import { useGetAllLinks } from "@/features/links";
import { LINK_PLATFORM_OPTIONS } from "@/features/links/platforms";
import { getApiErrorMessage } from "@/shared/lib/api-error";
import { useTheme } from "@/shared/hooks/use-theme";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/shared/components/ui/select";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/shared/components/ui/dialog";
import { FaFacebook, FaInstagram, FaPinterest, FaWhatsapp, FaXTwitter } from "react-icons/fa6";
import { useAnalyticsDaily, useAnalyticsLinks, useAnalyticsSummary } from "./hooks";
import type { AnalyticsDailyPoint, AnalyticsRange } from "./api";

type ViewRange = AnalyticsRange | "all";
type Metric = "clicks" | "share";
type Totals = { views: number; clicks: number };
type Period = Totals & {
  id: string;
  label: string;
  short: string;
  clickedViews: number;
};
type AudienceRow = { id: string; label: string; url: string | null; clicks: number };

const RANGES: Array<{ value: ViewRange; label: string }> = [
  { value: "7d", label: "7 days" },
  { value: "30d", label: "30 days" },
  { value: "all", label: "All time" },
];

const number = new Intl.NumberFormat();
const compact = new Intl.NumberFormat("en-US", { notation: "compact", maximumFractionDigits: 1 });
const weekday = new Intl.DateTimeFormat("en-US", { weekday: "long", timeZone: "UTC" });
const monthDay = new Intl.DateTimeFormat("en-US", { day: "numeric", month: "short", timeZone: "UTC" });

function clickRatePercent(views: number, clicks: number) {
  if (views <= 0) return "0%";
  return Math.round((clicks / views) * 100) + "%";
}

function count(value: number, noun: string) {
  return number.format(value) + " " + noun + (value === 1 ? "" : "s");
}

function periodsFor(range: ViewRange, days: AnalyticsDailyPoint[], lifetime: Totals): Period[] {
  if (range === "all") {
    // The profile and link counters have no dates. Never reuse cached 30-day points here.
    return [
      {
        ...lifetime,
        id: range,
        label: "All time",
        short: "All time",
        clickedViews: Math.min(lifetime.views, lifetime.clicks),
      },
    ];
  }

  // Work back from today, leaving any partial week at the beginning of the UTC window.
  const size = range === "7d" ? 1 : 7;
  const periods: Period[] = [];
  for (let end = days.length; end > 0; end -= size) {
    const group = days.slice(Math.max(0, end - size), end);
    const first = new Date(group[0].date + "T00:00:00Z");
    const last = new Date(group[group.length - 1].date + "T00:00:00Z");
    const label = size === 1 ? weekday.format(first) : monthDay.formatRange(first, last);
    periods.unshift({
      id: group[0].date,
      label,
      short: size === 1 ? label.slice(0, 3) : monthDay.format(first),
      views: group.reduce((sum, day) => sum + day.views, 0),
      clicks: group.reduce((sum, day) => sum + day.clicks, 0),
      // Counts have no visitor IDs. Extra clicks on one day cannot colour another day's views.
      clickedViews: group.reduce((sum, day) => sum + Math.min(day.views, day.clicks), 0),
    });
  }
  return periods;
}

function summaryText({ views, clicks }: Totals, period?: Period) {
  if (period) {
    if (!views && !clicks) return period.label + " had no views or clicks.";
    return (
      period.label +
      " brought " +
      count(views, "view") +
      (clicks ? " and " + count(clicks, "click") + "." : ", but no clicks.")
    );
  }
  if (!views) return "No views yet. Share your page to get started.";
  if (!clicks) return "People are looking. Now get them to click.";
  if (clicks > views) return count(views, "view") + " generated " + count(clicks, "click") + ".";
  return count(clicks, "view") + (clicks === 1 ? " turned into a click." : " turned into clicks.");
}

function Overview({ totals, label, period }: { totals: Totals; label: string; period?: Period }) {
  const current = period ?? totals;
  const { views, clicks } = current;
  const amount = views >= 10000 ? compact.format(views) : String(views);
  const rate = clickRatePercent(views, clicks);
  const stats = [
    { label: "Clicks", value: number.format(clicks) },
    { label: "Click rate", value: rate },
  ];
  return (
    <div className="ab-overview min-w-0" aria-live="polite" aria-atomic="true">
      <p className="text-[17px] leading-6 font-semibold tracking-tight">{period?.label ?? label}</p>
      <div className="ab-total" title={count(views, "view")}>
        <span className="sr-only">{count(views, "view")}</span>
        <strong
          aria-hidden="true"
          style={{
            fontSize: "min(var(--giant), calc((100cqw - 80px) / " + (amount.length * 0.565 + 0.06) + "))",
          }}
        >
          {amount}
        </strong>
        <span aria-hidden="true" className="text-[22px] leading-none font-bold tracking-[-.04em]">
          {views === 1 ? "view" : "views"}
        </span>
      </div>
      <p className="ab-headline">{summaryText(current, period)}</p>
      <dl className="mt-7 grid grid-cols-2 gap-3 border-t border-[var(--line)] pt-5">
        {stats.map((stat) => (
          <div key={stat.label} className="ab-stat flex min-w-0 flex-col-reverse items-start gap-1">
            <dt className="text-[15px] text-[var(--muted-text)]">{stat.label}</dt>
            <dd
              style={{ fontSize: "min(38px, calc(100cqw / " + stat.value.length * 0.63 + "))" }}
              className="leading-[1.1] font-bold tracking-[-.05em] tabular-nums"
            >
              {stat.value}
            </dd>
          </div>
        ))}
      </dl>
    </div>
  );
}

function BlockChart({
  periods,
  range,
  selected,
  onSelect,
}: {
  periods: Period[];
  range: ViewRange;
  selected?: Period;
  onSelect: (id: string | null) => void;
}) {
  const best = periods.reduce<Period | undefined>(
    (winner, item) => (!winner || item.views > winner.views ? item : winner),
    undefined,
  );
  const peak = best?.views ?? 0;
  let unit = 1;
  while (peak > 40 * unit) unit *= 10;
  const height = Math.min(56, 306 / Math.max(1, Math.ceil(peak / unit))) - 4;
  const lifetime = range === "all";
  return (
    <figure className="ab-chart min-w-0" aria-label="Views and clicks">
      <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-sm font-medium">
        <span className="flex items-center gap-2">
          <i aria-hidden="true" className="size-3 bg-current" />
          {unit === 1 ? "One view" : "One block = " + count(unit, "view")}
        </span>
        <span className="flex items-center gap-2">
          <i aria-hidden="true" className="size-3 bg-[var(--click)]" />
          {unit === 1 ? "A view that became a click" : "Views with clicks"}
        </span>
      </div>
      <div className="ab-columns" data-range={range}>
        {periods.map((item, column) => {
          const active = item === selected;
          const total = item.views >= 10000 ? compact.format(item.views) : number.format(item.views);
          const fullLabel =
            item.label + ": " + count(item.views, "view") + ", " + count(item.clicks, "click");
          return (
            <button
              key={item.id}
              type="button"
              className="ab-column"
              aria-pressed={active}
              aria-label={fullLabel}
              title={fullLabel}
              style={{ opacity: selected && !active ? 0.35 : 1 }}
              onClick={() => onSelect(active ? null : item.id)}
            >
              <span aria-hidden="true" className="ab-stack">
                {Array.from({ length: Math.ceil(item.views / unit) }, (_, block) => {
                  const start = block * unit;
                  const inBlock = Math.min(unit, item.views - start);
                  const red = Math.max(0, Math.min(inBlock, item.clickedViews - start));
                  return (
                    <span
                      key={block}
                      className="ab-block"
                      style={{
                        height: Math.max(1, (height * inBlock) / unit),
                        animationDelay: Math.min(580, 50 * column + 45 * block) + "ms",
                      }}
                    >
                      {red > 0 && (
                        <span
                          className="block w-full bg-[var(--click)]"
                          style={{ height: (100 * red) / inBlock + "%" }}
                        />
                      )}
                    </span>
                  );
                })}
                {item.views > 0 && (
                  <strong
                    className="mb-1 leading-6 tracking-[-.035em]"
                    style={{ fontSize: "min(20px, calc(100cqw / " + total.length * 0.64 + "))" }}
                  >
                    {total}
                  </strong>
                )}
              </span>
              <span aria-hidden="true" className="ab-axis">
                {range === "30d" ? (
                  <>
                    <span className="ab-full-date">{item.label}</span>
                    <span className="ab-start-date">{item.short}</span>
                  </>
                ) : (
                  item.short
                )}
              </span>
            </button>
          );
        })}
      </div>
      {lifetime && peak > 0 ? (
        <figcaption>All time shows lifetime totals. Choose 7 or 30 days to see trends.</figcaption>
      ) : best && peak > 0 ? (
        <figcaption>
          {best.label} was your best {range === "7d" ? "day" : "week"}, with {count(peak, "view")}. Select any
          column to look closer.
        </figcaption>
      ) : null}
    </figure>
  );
}

function ClickBar({ clicks, top }: { clicks: number; top: number }) {
  // Use a common scale so a less popular link can never look longer than the leader.
  const segments = Math.max(4, top);
  return (
    <span className="ab-click-bar flex h-5 min-w-0 gap-1" aria-hidden="true">
      {top > 12 ? (
        <span className="bg-[var(--click)]" style={{ width: (clicks / top) * 100 + "%" }} />
      ) : (
        Array.from({ length: segments }, (_, i) => (
          <span
            key={i}
            className={
              i < clicks ? "flex-1 bg-[var(--click)]" : "flex-1 border border-dashed border-[var(--control)]"
            }
          />
        ))
      )}
    </span>
  );
}

function Loading({ label, rows = 1 }: { label: string; rows?: number }) {
  return (
    <div role="status" aria-label={label} className="space-y-3">
      {Array.from({ length: rows }, (_, i) => (
        <div
          key={i}
          className="bg-[var(--panel)] motion-safe:animate-pulse"
          style={{ height: rows > 1 ? 56 : 120 }}
        />
      ))}
    </div>
  );
}
function ErrorMessage({ error }: { error: unknown }) {
  return (
    <p role="alert" className="py-5 text-base font-medium">
      {getApiErrorMessage(error)}
    </p>
  );
}

function LinkTable({
  rows,
  rangeClicks,
  metric,
  onMetric,
  pending,
  error,
  isError,
}: {
  rows: AudienceRow[];
  rangeClicks?: number;
  metric: Metric;
  onMetric: (value: Metric) => void;
  pending: boolean;
  error: unknown;
  isError: boolean;
}) {
  const total = rows.reduce((sum, row) => sum + row.clicks, 0);
  // The API can omit lower-ranked links. Keep the original share denominator.
  const acrossLinks = rangeClicks ?? total;
  if (!pending && !isError && acrossLinks === 0) return null;
  const top = rows[0];
  const heading = top?.clicks
    ? top.label + " gets the most clicks"
    : acrossLinks
      ? "Link performance"
      : "Your first click will land here";
  return (
    <section className="min-w-0" aria-label="Link performance">
      <div className="mb-6 grid grid-cols-[minmax(0,1fr)_auto] items-start gap-x-4">
        <h2 className="ab-headline wrap-anywhere">{pending || isError ? "Links" : heading}</h2>
        {!pending && !isError && (
          <p className="col-span-2 row-start-2 mt-2 text-base text-[var(--muted-text)]">
            {acrossLinks
              ? count(acrossLinks, "click") + " across your links."
              : "No link clicks in this range yet."}
          </p>
        )}
        <Select
          value={metric}
          onValueChange={(value) => {
            if (value === "clicks" || value === "share") onMetric(value);
          }}
        >
          <SelectTrigger
            aria-label="Link metric"
            className="col-start-2 row-start-1 min-h-11 min-w-24 cursor-pointer rounded-none border-[var(--control)] px-3 text-sm font-medium shadow-none focus-visible:ring-0 dark:bg-transparent dark:hover:bg-transparent"
          >
            <SelectValue>{metric === "share" ? "Click share" : "Clicks"}</SelectValue>
          </SelectTrigger>
          <SelectContent
            align="end"
            alignItemWithTrigger={false}
            className="ab-analytics-menu rounded-none border border-[#d4d4d9] bg-white text-[#111113] shadow-none ring-0 dark:border-[#46464c] dark:bg-[#171719] dark:text-white"
          >
            <SelectItem value="clicks">Clicks</SelectItem>
            <SelectItem value="share">Click share</SelectItem>
          </SelectContent>
        </Select>
      </div>
      {pending ? (
        <Loading label="Loading links" rows={5} />
      ) : isError ? (
        <ErrorMessage error={error} />
      ) : (
        <ul className="divide-y divide-[var(--line)]">
          {rows.map((row) => {
            const url = row.url?.replace(/^https?:\/\/(?:www\.)?/i, "").replace(/\/$/, "");
            return (
              <li key={row.id} className="ab-link-row">
                <div className="min-w-0">
                  <p title={row.label} className="truncate text-lg leading-6 font-bold tracking-tight">
                    {row.label}
                  </p>
                  {url && (
                    <p
                      title={row.url ?? undefined}
                      className="mt-0.5 truncate text-sm text-[var(--muted-text)]"
                    >
                      {url}
                    </p>
                  )}
                </div>
                <ClickBar clicks={row.clicks} top={top.clicks} />
                <span className="ab-count text-right text-[34px] leading-none font-bold tracking-[-.05em] tabular-nums">
                  {metric === "share" ? clickRatePercent(total, row.clicks) : number.format(row.clicks)}
                </span>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}

export function AnalyticsPage() {
  const user = useAuthStore((s) => s.user);
  const { theme, toggleTheme } = useTheme();
  const [range, setRange] = useState<ViewRange>("7d");
  const [metric, setMetric] = useState<Metric>("clicks");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [isShareOpen, setIsShareOpen] = useState(false);
  const [copyState, setCopyState] = useState<"idle" | "copied" | "error">("idle");
  const copyTimer = useRef<number | undefined>(undefined);
  useEffect(() => () => window.clearTimeout(copyTimer.current), []);

  const isAllTime = range === "all";
  const apiRange: AnalyticsRange = isAllTime ? "30d" : range;

  const summary = useAnalyticsSummary(apiRange, !isAllTime);
  const daily = useAnalyticsDaily(apiRange, !isAllTime);
  const links = useAnalyticsLinks(apiRange, !isAllTime);
  const allLinks = useGetAllLinks();

  const username = user?.profile?.username ?? null;
  const displayName = user?.name?.trim() || username || "Your profile";
  const profileUrl = username ? window.location.origin + "/" + username : "";
  const openShareUrl = (url: string) => window.open(url, "_blank", "noopener,noreferrer");
  const handleShare = async () => {
    if (!profileUrl) return;
    setIsShareOpen(true);
  };
  const copyProfile = async () => {
    if (!profileUrl) return;
    try {
      await navigator.clipboard.writeText(profileUrl);
      setCopyState("copied");
    } catch {
      setCopyState("error");
    }
    window.clearTimeout(copyTimer.current);
    copyTimer.current = window.setTimeout(() => setCopyState("idle"), 1800);
  };

  const isFetching = isAllTime
    ? allLinks.isFetching
    : summary.isFetching || daily.isFetching || links.isFetching;
  const refetchAll = () => {
    if (isAllTime) {
      void allLinks.refetch();
      return;
    }
    void summary.refetch();
    void daily.refetch();
    void links.refetch();
  };

  const lifetimeViews = user?.profile?.viewCount ?? 0;
  const lifetimeClicks = useMemo(
    () => (allLinks.data ?? []).reduce((sum, link) => sum + Math.max(0, link.clickCount || 0), 0),
    [allLinks.data],
  );
  const totals = isAllTime
    ? { views: lifetimeViews, clicks: lifetimeClicks }
    : { views: summary.data?.views ?? 0, clicks: summary.data?.clicks ?? 0 };
  const periods = useMemo(
    () =>
      periodsFor(range, daily.data?.days ?? [], {
        views: lifetimeViews,
        clicks: lifetimeClicks,
      }),
    [range, daily.data, lifetimeViews, lifetimeClicks],
  );
  const selected = periods.find((item) => item.id === selectedId);
  const rangeLabel = range === "7d" ? "Last 7 days" : range === "30d" ? "Last 30 days" : "All time";

  const audienceRows = useMemo<AudienceRow[]>(() => {
    const saved = allLinks.data ?? [];
    const byId = new Map(saved.map((link) => [link.id, link]));
    const rows = isAllTime
      ? saved.map((link) => ({
          id: link.id,
          label: link.title,
          url: link.url,
          clicks: Math.max(0, link.clickCount || 0),
        }))
      : (links.data?.links ?? []).map((link) => ({
          id: link.linkId,
          label: link.title,
          url: link.url,
          clicks: link.clicks,
        }));

    const ranked = rows.sort((a, b) => b.clicks - a.clicks);
    // Preserve the original lifetime leaderboard and its click-share denominator.
    return (isAllTime ? ranked.slice(0, 20) : ranked).map((row) => {
      const source = byId.get(row.id);
      const url = row.url || source?.url || null;
      const platform = LINK_PLATFORM_OPTIONS.find((item) => item.value === source?.platform);
      return { ...row, url, label: row.label || source?.title || platform?.label || url || row.id };
    });
  }, [allLinks.data, links.data, isAllTime]);

  const overview = isAllTime ? allLinks : summary;
  const chart = isAllTime ? allLinks : daily;
  const audience = isAllTime ? allLinks : links;
  const encoded = encodeURIComponent(profileUrl);
  // The same five destinations and URL formats as the original share dialog.
  const destinations = [
    { name: "WhatsApp", Icon: FaWhatsapp, href: "https://wa.me/?text=" + encoded },
    { name: "X", Icon: FaXTwitter, href: "https://twitter.com/intent/tweet?url=" + encoded },
    { name: "Facebook", Icon: FaFacebook, href: "https://www.facebook.com/sharer/sharer.php?u=" + encoded },
    { name: "Instagram", Icon: FaInstagram, href: "https://www.instagram.com/sharer.php?u=" + encoded },
    {
      name: "Pinterest",
      Icon: FaPinterest,
      href: "https://www.pinterest.com/pin/create/button/?url=" + encoded,
    },
  ];
  return (
    <div className="ab-analytics font-sans">
      <style>{analyticsStyles}</style>
      <div className="mx-auto w-full max-w-[1420px]">
        <header className="ab-analytics-header flex flex-col gap-5 pb-7 min-[900px]:flex-row min-[900px]:items-center min-[900px]:justify-between">
          <div className="flex items-center justify-between gap-3">
            <h1 className="text-[22px] leading-[1.12] font-bold tracking-[-.05em]">Analytics</h1>
            <div className="flex shrink-0 items-center gap-2 md:hidden">
              <Link
                to="/dashboard/settings"
                search={{ section: "account" }}
                aria-label="Settings"
                title="Settings"
                className="grid size-10 place-items-center border border-[var(--control)] hover:bg-[var(--line)]"
              >
                <SettingsIcon size={19} aria-hidden="true" />
              </Link>
              <button
                type="button"
                aria-label={
                  theme === "dark" ? "Switch to light mode" : "Switch to dark mode"
                }
                title={
                  theme === "dark" ? "Switch to light mode" : "Switch to dark mode"
                }
                aria-pressed={theme === "dark"}
                onClick={toggleTheme}
                className="grid size-10 place-items-center border border-[var(--control)] hover:bg-[var(--line)]"
              >
                {theme === "dark" ? (
                  <Sun size={19} aria-hidden="true" />
                ) : (
                  <Moon size={19} aria-hidden="true" />
                )}
              </button>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <div
              role="group"
              aria-label="Date range"
              className="ab-ranges grid h-11 min-w-0 flex-1 grid-cols-3 border border-[var(--control)] text-sm font-medium"
            >
              {RANGES.map((option) => (
                <button
                  key={option.value}
                  type="button"
                  aria-pressed={range === option.value}
                  onClick={() => {
                    if (range !== option.value) {
                      setSelectedId(null);
                      setRange(option.value);
                    }
                  }}
                >
                  {option.label}
                </button>
              ))}
            </div>
            <button
              type="button"
              aria-label="Refresh analytics"
              disabled={isFetching}
              onClick={refetchAll}
              className="grid size-12 shrink-0 place-items-center border border-[var(--control)] disabled:opacity-50"
            >
              <RefreshCw
                size={20}
                strokeWidth={1.8}
                aria-hidden="true"
                className={isFetching ? "motion-safe:animate-spin" : undefined}
              />
            </button>
          </div>
        </header>

        <section
          aria-label="Overview"
          className="ab-overview-grid grid items-center border-y border-[var(--line)]"
        >
          {overview.isPending ? (
            <Loading label="Loading overview" />
          ) : overview.isError ? (
            <ErrorMessage error={overview.error} />
          ) : (
            <Overview totals={totals} label={rangeLabel} period={chart.isError ? undefined : selected} />
          )}
          {chart.isPending ? (
            <Loading label="Loading chart" />
          ) : chart.isError ? (
            !isAllTime && <ErrorMessage error={chart.error} />
          ) : (
            <BlockChart
              key={range}
              periods={periods}
              selected={selected}
              range={range}
              onSelect={setSelectedId}
            />
          )}
        </section>

        {(!overview.isSuccess || totals.clicks > 0) && (
        <div className="ab-analytics-bottom grid">
          <LinkTable
            rows={audienceRows}
            rangeClicks={overview.isSuccess ? totals.clicks : undefined}
            metric={metric}
            onMetric={setMetric}
            pending={audience.isPending}
            isError={audience.isError}
            error={audience.error}
          />
          <section className="ab-share flex min-w-0 flex-col bg-[var(--panel)]" aria-label="Your profile">
            <div className="ab-share-inner flex min-w-0 flex-col justify-between">
              <div className="flex items-center gap-3">
                {user?.profile?.avatarUrl ? (
                  <img alt="" src={user.profile.avatarUrl} className="size-[52px] shrink-0 object-cover" />
                ) : (
                  <span
                    aria-hidden="true"
                    className="grid size-[52px] shrink-0 place-items-center bg-[#FED45C] text-xl font-bold text-[#331400]"
                  >
                    {displayName.slice(0, 1).toUpperCase()}
                  </span>
                )}
                <div className="min-w-0">
                  <h2 className="truncate text-lg leading-6 font-bold tracking-tight" title={displayName}>
                    {displayName}
                  </h2>
                  <p className="flow-root text-[15px] text-[var(--muted-text)]">
                    {profileUrl ? (
                      <a
                        href={profileUrl}
                        target="_blank"
                        rel="noreferrer"
                        title={profileUrl}
                        className="hover:underline"
                      >
                        {profileUrl.replace(/^https?:\/\//, "")}
                      </a>
                    ) : (
                      "Set a username to share your profile"
                    )}
                  </p>
                </div>
              </div>
              <div className="my-7">
                {username && (
                  <p
                    className="ab-username truncate text-[52px] leading-[1.12] font-bold tracking-[-.06em]"
                    title={"/" + username}
                  >
                    /{username}
                  </p>
                )}
                {username && (
                  <p className="mt-3 leading-snug">
                    {overview.isPending || overview.isError
                      ? "Share your page."
                      : totals.clicks
                        ? "Post it again to keep the clicks coming."
                        : "Share your page to get your first click."}
                  </p>
                )}
              </div>
              <div className="grid grid-cols-2 gap-2.5 text-[15px] font-semibold">
                <button
                  type="button"
                  onClick={() => void handleShare()}
                  disabled={!profileUrl}
                  className="ab-share-button ab-solid"
                >
                  <Share2 size={17} aria-hidden="true" /> Share
                </button>
                <button
                  type="button"
                  onClick={() => void copyProfile()}
                  disabled={!profileUrl}
                  className="ab-share-button border border-[var(--control)]"
                >
                  <Copy size={17} aria-hidden="true" />
                  <span aria-live="polite">
                    {copyState === "copied" ? "Copied" : copyState === "error" ? "Copy failed" : "Copy link"}
                  </span>
                </button>
              </div>
            </div>
          </section>
        </div>
        )}
      </div>

      <Dialog open={isShareOpen} onOpenChange={setIsShareOpen}>
        <DialogContent
          showCloseButton={false}
          className="ab-analytics-dialog gap-6 rounded-none border bg-white p-5 shadow-none sm:max-w-md"
        >
          <DialogHeader className="gap-1 pr-11">
            <DialogTitle className="m-0 text-2xl font-bold tracking-tight">Share Your Profile</DialogTitle>
            <DialogDescription className="text-sm text-[var(--muted-text)]">
              Abio is more effective when you connect with friends!
            </DialogDescription>
          </DialogHeader>
          <DialogClose aria-label="Close" className="absolute top-2 right-2 grid size-11 place-items-center">
            <X aria-hidden="true" size={22} />
          </DialogClose>
          <div>
            <label className="mb-2 block font-semibold" htmlFor="ab-share-url">
              Share your link
            </label>
            <div className="flex items-center gap-2 border border-[var(--control)] pl-3">
              <input
                readOnly
                id="ab-share-url"
                value={profileUrl}
                className="h-11 min-w-0 flex-1 truncate bg-transparent"
              />
              <button
                type="button"
                aria-label="Copy profile URL"
                onClick={() => void copyProfile()}
                className="grid size-11 place-items-center"
              >
                <Copy size={18} aria-hidden="true" />
              </button>
            </div>
            <span aria-live="polite" className="block min-h-5 text-sm">
              {copyState === "copied" ? "Copied" : copyState === "error" ? "Copy failed" : ""}
            </span>
          </div>
          <div>
            <p className="mb-3 font-semibold">Share to</p>
            <div className="grid grid-cols-3 gap-x-2 gap-y-4 min-[470px]:grid-cols-5">
              {destinations.map(({ name, Icon, href }) => (
                <button
                  key={name}
                  type="button"
                  onClick={() => profileUrl && openShareUrl(href)}
                  className="flex min-h-14 flex-col items-center justify-center gap-2 text-xs"
                >
                  <Icon className="size-5" aria-hidden="true" />
                  {name}
                </button>
              ))}
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}

// Scoped to the page and its two portalled controls. The dashboard shell supplies its own gutters.
const analyticsStyles = `
  :is(main:has(.ab-analytics),.ab-analytics,.ab-analytics-menu,.ab-analytics-dialog),
  :is(main:has(.ab-analytics),.ab-analytics,.ab-analytics-menu,.ab-analytics-dialog) * {
    scrollbar-width:none;
    -ms-overflow-style:none;
  }
  :is(main:has(.ab-analytics),.ab-analytics,.ab-analytics-menu,.ab-analytics-dialog)::-webkit-scrollbar,
  :is(main:has(.ab-analytics),.ab-analytics,.ab-analytics-menu,.ab-analytics-dialog) *::-webkit-scrollbar {
    display:none;
  }
  :is(.ab-analytics,.ab-analytics-menu,.ab-analytics-dialog) {
    --paper: #fff;
    --ink: #111113;
    --muted-text: #66666d;
    --line: #e6e6e9;
    --control: #d4d4d9;
    --panel: #f6f6f7;
    --click: #e3262b;
    color: var(--ink);
    background: var(--paper);
  }
  .dark :is(.ab-analytics,.ab-analytics-menu,.ab-analytics-dialog) {
    --paper: #1c1611;
    --ink: #fff;
    --muted-text: #b8afa6;
    --line: #3a2c20;
    --control: #3a2c20;
    --panel: #2b2119;
  }
  .ab-analytics {
    --giant: 140px;
    --gap: 6px;
    --bottom: calc(104px + env(safe-area-inset-bottom));
    margin: -1rem 0 calc(-1 * var(--bottom));
    min-height: calc(100% + 1rem + var(--bottom));
    padding: 24px 0 calc(24px + var(--bottom));
    scroll-padding-bottom: var(--bottom);
  }
  :is(.ab-analytics,.ab-analytics-dialog) button { cursor:pointer; border-radius: 0; }
  :is(.ab-analytics,.ab-analytics-dialog) button:disabled { cursor:default; opacity:.45; }
  :is(.ab-analytics,.ab-analytics-dialog) :is(button,a,input):focus-visible {
    outline: 2px solid var(--ink); outline-offset: 3px;
  }
  .ab-analytics-dialog {border-color:var(--control);max-height:100dvh;overflow-y:auto}
  .ab-analytics-menu [data-slot=select-item] { min-height:44px; padding-left:12px; cursor:pointer; }
  .ab-analytics-menu [data-slot=select-item]:is([data-highlighted],:focus) {
    background: var(--panel); color: var(--ink); outline: 2px solid var(--ink); outline-offset:-2px;
  }
  .ab-analytics-menu [data-slot=select-item] span { color:var(--ink); }
  .ab-ranges button { min-height:44px; margin-block:-1px; padding-inline:8px; white-space:nowrap; }
  .ab-ranges button[aria-pressed=true],.ab-analytics .ab-solid {background:#FED45C;color:#331400}
  .ab-analytics .ab-ranges button:focus-visible { position:relative; z-index:1; }
  .ab-analytics .ab-ranges button:not([aria-pressed=true]):hover { background:var(--panel); }
  .ab-overview-grid, .ab-analytics-bottom { grid-template-columns:minmax(0,1fr); gap:36px; }
  .ab-overview-grid { padding-block:32px; }
  .ab-overview, .ab-stat, .ab-chart, .ab-column { container-type:inline-size; }
  .ab-total { display:flex; align-items:baseline; gap:12px; margin:18px 0 22px; }
  .ab-total strong { line-height:.86; font-variant-numeric:tabular-nums; font-weight:600; letter-spacing:-.07em; }
  .ab-headline {font-size:26px;font-weight:700;line-height:1.12;letter-spacing:-.045em;text-wrap:balance;}
  .ab-columns {display:flex;align-items:stretch;margin:16px 0 0;}
  .ab-column { display:flex; flex-direction:column; align-items:stretch; min-width:0; flex:1; padding-inline:calc(var(--gap) / 2); transition:opacity .16s; }
  .ab-stack {
    display:flex; flex-direction:column-reverse; align-items:center; gap:4px;
    width:100%; height:350px; border-bottom:1px solid var(--line);
  }
  .ab-block {
    flex:none; display:flex; align-items:flex-end; width:min(100%,44px);
    background:#331400; animation:ab-views-fall 420ms cubic-bezier(.34,1.4,.64,1) both;
  }
  .dark .ab-analytics .ab-block { background:#fff; }
  .ab-axis { display:block; margin-top:10px; min-height:20px; font-size:14px; line-height:20px; color:var(--muted-text); }
  .ab-column[aria-pressed=true] .ab-axis { color:var(--ink); font-weight:700; }
  .ab-column:hover .ab-stack,.ab-column[aria-pressed=true] .ab-stack { border-color:var(--ink); }
  .ab-full-date { display:none; }
  .ab-chart figcaption {margin-top:22px;color:var(--muted-text);line-height:1.5;font-size:15px;}
  @container (min-width: 570px) {
    .ab-full-date {display:inline;}
    .ab-start-date {display:none;}
  }
  .ab-analytics-bottom { padding-top:32px; }
  .ab-link-row {
    display:grid; align-items:center; gap:12px 16px; padding-block:20px;
    grid-template-columns:minmax(0,1fr) auto;
  }
  .ab-click-bar {grid-row:2;grid-column:1 / -1;}
  .ab-share {padding:24px;}
  .ab-share-inner { position:sticky; top:24px; flex:1; max-height:420px; }
  .ab-share-button {display:flex;align-items:center;justify-content:center;height:56px;gap:8px;}
  .ab-share-button:active {opacity:.78;}
  .ab-share a {display:block;line-height:22px;padding-bottom:22px;margin-bottom:-22px;text-overflow:ellipsis;white-space:nowrap;overflow:hidden;}
  .ab-share a:focus-visible {outline-offset:-2px;}
  @media(min-width:48rem) {
    .ab-analytics {
      --bottom: 2rem; margin:-2rem 0; min-height:calc(100% + 4rem);
      padding-block:32px; padding-inline:0;
    }
  }
  @media(min-width:600px) and (max-width:899px), (min-width:1120px) {
    .ab-link-row {grid-template-columns:minmax(0,1fr) minmax(100px,38%) minmax(60px,auto);gap:clamp(16px,2vw,32px);}
    .ab-click-bar {grid-row:auto;grid-column:auto;}
  }
  @media(min-width:900px) {
    .ab-analytics {
      --giant:clamp(170px,19vw,270px); --gap:clamp(10px,1.4vw,22px);
      padding:40px 0 52px;
    }
    .ab-ranges button {padding-inline:20px;}
    .ab-overview-grid {
      grid-template-columns:clamp(254px,26vw,330px) minmax(0,1fr);
      column-gap:clamp(32px,5vw,84px); padding-block:48px;
    }
    .ab-analytics-bottom {
      grid-template-columns:minmax(0,1fr) clamp(288px,27vw,340px);
      gap:clamp(32px,4.5vw,72px);padding-top:48px;
    }
    .ab-share {padding:clamp(20px,2vw,28px);}
  }
  @media(max-width:345px) {
    .ab-overview-grid {margin-inline:-10px; padding-inline:10px;}
    .ab-columns {margin-inline:-10px;}
    .ab-share {padding:16px;}
    .ab-share-button {font-size:14px;gap:5px;}
    .ab-ranges button {font-size:13px;padding-inline:2px;}
  }
  @keyframes ab-views-fall { from {transform:translateY(-60px);opacity:0} to {transform:translateY(0);opacity:1} }
  @media(prefers-reduced-motion:reduce) {
    :is(.ab-analytics,.ab-analytics-dialog,.ab-analytics-menu),
    :is(.ab-analytics,.ab-analytics-dialog,.ab-analytics-menu) * {
      animation:none!important;transition:none!important;
    }
  }
  :is(.ab-analytics,.ab-analytics-menu,.ab-analytics-dialog),
  :is(.ab-analytics,.ab-analytics-menu,.ab-analytics-dialog) * {
    color:#331400!important;
  }
  :is(.ab-analytics,.ab-analytics-menu,.ab-analytics-dialog) ::placeholder {
    color:#331400!important;
  }
  .dark :is(.ab-analytics,.ab-analytics-menu,.ab-analytics-dialog),
  .dark :is(.ab-analytics,.ab-analytics-menu,.ab-analytics-dialog) * {
    color:#F5EEE4!important;
  }
  .dark .ab-analytics .ab-ranges button[aria-pressed=true],
  .dark .ab-analytics .ab-solid {
    color:#111113!important;
  }
  .dark :is(.ab-analytics,.ab-analytics-menu,.ab-analytics-dialog) ::placeholder {
    color:#F5EEE4!important;
  }
`;
