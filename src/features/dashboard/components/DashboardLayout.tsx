import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { Link, Outlet, useNavigate } from "@tanstack/react-router";
import {
  ArrowUpRight,
  ChevronRight,
  X,
  Bell,
  CreditCard,
  LogOut,
  MoreHorizontal,
  Search,
  Settings as SettingsIcon,
  UserRound,
} from "lucide-react";

import { Dialog } from "@base-ui/react/dialog";
import { useQuery } from "@tanstack/react-query";
import { getAllLinks } from "@/features/links/api/links.api";
import { queryKeys } from "@/shared/lib/query-keys";
import { normalizeWhatsAppUrl } from "@/features/onboarding/data";
import { Moon, Sun } from "lucide-react";

import { useLogout } from "@/features/auth/hooks/use-auth";
import { useAuthUser } from "@/features/auth";
import { useTheme } from "@/shared/hooks/use-theme";

interface NavItem {
  title: string;
  url: string;
  icon?: string;
  activeIcon?: string;
  Icon?: typeof SettingsIcon;
}

const NAV_ITEMS: NavItem[] = [
  {
    title: "My Abio",
    url: "/dashboard",
    icon: "/icons/dashboard.svg",
    activeIcon: "/icons/dashboard-fill.svg",
  },
  {
    title: "Appearance",
    url: "/dashboard/appearance",
    icon: "/icons/appearance.svg",
    activeIcon: "/icons/appearance-fill.svg",
  },
  {
    title: "Analytics",
    url: "/dashboard/statistics",
    icon: "/icons/statistics.svg",
    activeIcon: "/icons/statistics-fill.svg",
  },
  {
    title: "Store",
    url: "/dashboard/store",
    icon: "/icons/store.svg",
    activeIcon: "/icons/store-fill.svg",
  },
];

function NavLink({
  item,
  orientation,
}: {
  item: NavItem;
  orientation: "vertical" | "horizontal";
}) {
  return (
    <Link
      to={item.url}
      activeOptions={{ exact: item.url === "/dashboard" }}
      className={
        orientation === "vertical"
          ? "group flex flex-col items-center gap-1 px-3 py-2.5 text-[#331400]/50 hover:bg-[#331400]/5 hover:text-[#331400] [&.active]:bg-[#FED45C]/20 [&.active]:text-[#331400] dark:text-[#F5EEE4]/40 dark:hover:bg-white/5 dark:hover:text-[#F5EEE4] dark:[&.active]:bg-[#FED45C]/10 dark:[&.active]:text-[#F5EEE4]"
          : "ab-tab"
      }
    >
      {({ isActive }) => (
        <>
          {item.Icon ? (
            <item.Icon
              className={`${orientation === "horizontal" ? "h-5 w-5" : "h-6 w-6"} shrink-0`}
              strokeWidth={isActive ? 2.25 : 1.75}
            />
          ) : (
            <img
              src={isActive ? item.activeIcon : item.icon}
              alt=""
              className={`${orientation === "horizontal" ? "ab-tab-art" : "h-8 w-8"} object-contain dark:invert`}
            />
          )}

          <span
            className={`${orientation === "horizontal" ? "ab-tab-label" : "text-[10px]"} font-medium`}
          >
            {item.title}
          </span>
        </>
      )}
    </Link>
  );
}

function AccountMenu({
  displayName,
  email,
  isLoggingOut,
  onLogout,
}: {
  displayName: string;
  email?: string;
  isLoggingOut: boolean;
  onLogout: () => void;
}) {
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  // Close on outside click / Escape
  useEffect(() => {
    if (!open) return;

    function handleDocumentClick(event: MouseEvent) {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target as Node)
      ) {
        setOpen(false);
      }
    }

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") setOpen(false);
    }

    document.addEventListener("click", handleDocumentClick, true);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("click", handleDocumentClick, true);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [open]);

  const close = () => setOpen(false);

  return (
    <div ref={containerRef} className="group relative w-full px-2">
      <button
        type="button"
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={() => setOpen((v) => !v)}
        className="mx-auto flex h-10 w-10 cursor-pointer list-none items-center justify-center text-[#331400]/60 hover:bg-[#331400]/5 hover:text-[#331400] dark:text-[#F5EEE4]/60 dark:hover:bg-white/5 dark:hover:text-[#F5EEE4]"
      >
        <MoreHorizontal className="h-6 w-6" aria-hidden="true" />
        <span className="sr-only">Open account menu</span>
      </button>

      {open && (
        <div className="absolute bottom-0  left-[calc(100%+0.75rem)] z-50 w-64 overflow-hidden border border-[#331400]/15 bg-white text-[#331400] shadow-xl dark:border-[#F5EEE4]/15 dark:bg-[#20160f] dark:text-[#F5EEE4]">
          <div className="border-b border-[#331400]/10 px-4 py-3 dark:border-[#F5EEE4]/10">
            <p className="truncate text-sm font-semibold">{displayName}</p>

            <p className="truncate text-xs text-[#331400]/55 dark:text-[#F5EEE4]/55">
              {email}
            </p>
          </div>

          <nav aria-label="Account menu" className="py-1">
            <Link
              to="/dashboard"
              onClick={close}
              className="flex items-center gap-3 px-4 py-2.5 text-sm hover:bg-[#331400]/5 dark:hover:bg-white/5"
            >
              <UserRound className="h-4 w-4" />
              Profile
            </Link>

            <Link
              to="/dashboard/settings"
              search={{ section: "notifications" }}
              onClick={close}
              className="flex items-center gap-3 px-4 py-2.5 text-sm hover:bg-[#331400]/5 dark:hover:bg-white/5"
            >
              <Bell className="h-4 w-4" />
              Notifications
            </Link>

            <Link
              to="/orders"
              onClick={close}
              className="flex items-center gap-3 px-4 py-2.5 text-sm hover:bg-[#331400]/5 dark:hover:bg-white/5"
            >
              <CreditCard className="h-4 w-4" />
              Purchase
            </Link>

            <Link
              to="/dashboard/settings"
              search={{ section: "account" }}
              onClick={close}
              className="flex items-center gap-3 border-t border-[#331400]/10 px-4 py-2.5 text-sm hover:bg-[#331400]/5 dark:border-[#F5EEE4]/10 dark:hover:bg-white/5"
            >
              <SettingsIcon className="h-4 w-4" />
              Account Settings
            </Link>

            <button
              type="button"
              onClick={() => {
                close();
                onLogout();
              }}
              disabled={isLoggingOut}
              className="flex w-full items-center gap-3 border-t border-[#331400]/10 px-4 py-2.5 text-left text-sm text-red-600 hover:bg-red-500/5 disabled:opacity-50 dark:border-[#F5EEE4]/10 dark:text-red-400"
            >
              <LogOut className="h-4 w-4" />

              {isLoggingOut ? "Signing out…" : "Sign Out"}
            </button>
          </nav>
        </div>
      )}
    </div>
  );
}

// Safari can pan the visual viewport to an input without resizing 100dvh.
// Follow the keyboard, but leave pinch zoom and native scrolling alone.
function useDashboardViewport() {
  const shell = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const element = shell.current;
    const viewport = window.visualViewport;
    if (!element || !viewport) return;

    const sync = () => {
      if (viewport.scale !== 1) return;
      const inset = window.innerHeight - viewport.height;
      if (inset > 1) {
        element.style.setProperty("--ab-height", viewport.height + "px");
        element.style.setProperty("--ab-top", viewport.offsetTop + "px");
        element.style.setProperty("--ab-bottom", Math.max(0, inset - viewport.offsetTop) + "px");
      } else {
        element.style.removeProperty("--ab-height");
        element.style.removeProperty("--ab-top");
        element.style.removeProperty("--ab-bottom");
      }
    };
    const resize = () => {
      sync();
      // The scroll pane can change when the keyboard takes up most of the screen.
      const field = document.activeElement;
      if (
        viewport.scale === 1 &&
        window.matchMedia("(max-width: 63.999rem)").matches &&
        field instanceof HTMLElement &&
        field.matches(".ab-profile-content :is(input,textarea)")
      ) {
        field.scrollIntoView({ block: "nearest", inline: "nearest" });
      }
    };
    sync();
    window.addEventListener("resize", resize);
    viewport.addEventListener("resize", resize);
    viewport.addEventListener("scroll", sync);
    return () => {
      window.removeEventListener("resize", resize);
      viewport.removeEventListener("resize", resize);
      viewport.removeEventListener("scroll", sync);
    };
  }, []);
  return shell;
}

export function DashboardLayout({ children }: { children?: ReactNode }) {
  const shell = useDashboardViewport();
  const navigate = useNavigate();
  const logoutMutation = useLogout();
  const user = useAuthUser();
  const { theme, toggleTheme } = useTheme();

  const displayName =
    user?.name?.trim() || user?.email?.split("@")[0] || "Your account";

  const handleLogout = () => {
    logoutMutation.mutate(undefined, {
      onSuccess: () => navigate({ to: "/auth/sign-in" }),
    });
  };

  return (
    <div ref={shell} className="ab-dashboard flex h-dvh min-h-0 overflow-hidden bg-[#FFFFFF] dark:bg-[#1C1611]">
      {/* Desktop sidebar */}
      <aside className="hidden h-full w-30 shrink-0 flex-col items-center border-r border-[#331400]/10 bg-white py-6 md:flex dark:border-[#F5EEE4]/10 dark:bg-[#20160f]">
        <Link to="/" className="mb-15 flex items-center justify-center">
          <img src="/icons/A.bio.svg" alt="A.Bio" width={38} height={38} />
        </Link>

        <nav className="flex min-h-0 flex-1 flex-col gap-6">
          {NAV_ITEMS.map((item) => (
            <NavLink key={item.url} item={item} orientation="vertical" />
          ))}
        </nav>

        <button
          onClick={toggleTheme}
          aria-label={
            theme === "dark" ? "Switch to light mode" : "Switch to dark mode"
          }
          className="mb-4 flex h-9 w-9 shrink-0 items-center justify-center text-[#331400]/50 transition-colors hover:bg-black/10 dark:text-[#F5EEE4] dark:hover:bg-white/10"
        >
          {theme === "dark" ? (
            <Sun className="h-4.5 w-4.5" />
          ) : (
            <Moon className="h-4.5 w-4.5" />
          )}
        </button>

        <AccountMenu
          displayName={displayName}
          email={user?.email}
          isLoggingOut={logoutMutation.isPending}
          onLogout={handleLogout}
        />
      </aside>

      {/* Dashboard content */}
      <div className="flex h-full min-h-0 min-w-0 flex-1 flex-col">
        <main className="ab-dashboard-main min-h-0 min-w-0 flex-1 overflow-y-auto overflow-x-hidden overscroll-y-contain p-4 md:p-8">
          {children ?? <Outlet />}
        </main>
      </div>

      <MobileNavigation />
    </div>
  );
}

function MobileNavigation() {
  const [open, setOpen] = useState(false);
  useEffect(() => {
    if (!open) return;
    const desktop = window.matchMedia("(min-width: 48rem)");
    const closeOnDesktop = () => {
      if (desktop.matches) setOpen(false);
    };
    desktop.addEventListener("change", closeOnDesktop);
    return () => desktop.removeEventListener("change", closeOnDesktop);
  }, [open]);
  return (
    <nav aria-label="Main navigation" className="ab-nav md:hidden">
      <style>{navStyles}</style>
      {/* Position the path at the midpoint without stretching its circular recess. */}
      <svg
        aria-hidden="true"
        className="ab-nav-surface"
        width="100%"
        height="100%"
      >
        <svg x="50%" overflow="visible">
          <path
            d="M-900 .5 H-48 C-38 .5 -34 23 -30 32 A33 33 0 0 0 30 32 C34 23 38 .5 48 .5 H900 V320 H-900 Z"
            fill="var(--nav-paper)"
            stroke="var(--nav-line)"
            strokeWidth="1"
          />
        </svg>
      </svg>
      {NAV_ITEMS.slice(0, 2).map((item) => (
        <NavLink key={item.url} item={item} orientation="horizontal" />
      ))}
      <Dialog.Root open={open} onOpenChange={setOpen}>
        <Dialog.Trigger
          className="ab-nav-search"
          aria-label="Search"
          onClick={() => {
            if (
              !window.matchMedia("(prefers-reduced-motion: reduce)").matches
            ) {
              try {
                navigator.vibrate?.(8);
              } catch {
                /* Optional on supported devices. */
              }
            }
          }}
        >
          <span className="ab-nav-disc">
            <Search aria-hidden="true" size={23} strokeWidth={2.2} />
          </span>
        </Dialog.Trigger>
        <Dialog.Portal>
          <Dialog.Backdrop className="ab-search-dim fixed inset-0 z-50 bg-black/35 backdrop-blur-xs" />
          <Dialog.Popup
            className="ab-search-sheet fixed inset-x-0 top-0 z-50 flex max-h-[82dvh] flex-col bg-white px-4 pb-4 pt-[calc(12px+env(safe-area-inset-top))] text-black shadow-xl outline-none dark:bg-[#161616] dark:text-white"
            initialFocus={true}
          >
            <SearchContents close={() => setOpen(false)} />
          </Dialog.Popup>
        </Dialog.Portal>
      </Dialog.Root>
      {NAV_ITEMS.slice(2).map((item) => (
        <NavLink key={item.url} item={item} orientation="horizontal" />
      ))}
    </nav>
  );
}

function SearchContents({ close }: { close: () => void }) {
  const [text, setText] = useState("");
  const query = text.trim().toLowerCase();
  const {
    data = [],
    isError,
    isLoading,
    refetch,
  } = useQuery({
    queryKey: queryKeys.links,
    queryFn: async () => (await getAllLinks()).data,
    enabled: !!query,
    staleTime: 30000,
  });
  const pages = NAV_ITEMS.filter((item) =>
    item.title.toLowerCase().includes(query),
  );
  const results = query
    ? data.flatMap((link) => {
        const href =
          link.platform === "whatsapp"
            ? normalizeWhatsAppUrl(link.url)
            : link.url;
        if (
          !/^https?:\/\//i.test(href) ||
          ![link.title, link.platform, link.url]
            .join(" ")
            .toLowerCase()
            .includes(query)
        )
          return [];
        return [{ ...link, href }];
      })
    : [];
  const row =
    "flex min-h-13 items-center gap-3 border-b border-current/10 px-1 text-sm font-medium active:bg-current/5";
  return (
    <>
      <Dialog.Title className="sr-only">Search Abio</Dialog.Title>
      <div className="flex items-center gap-3 border-b border-current pb-2">
        <Search aria-hidden="true" size={21} />
        <input
          type="search"
          placeholder="Search pages and links"
          aria-label="Search pages and links"
          value={text}
          onChange={(event) => setText(event.target.value)}
          className="h-11 min-w-0 flex-1 rounded-none bg-transparent text-base outline-none"
          autoComplete="off"
        />
        <Dialog.Close
          aria-label="Close search"
          className="grid size-11 place-items-center"
        >
          <X size={20} />
        </Dialog.Close>
      </div>
      <div className="overflow-y-auto overscroll-contain pb-2">
        {!!pages.length && (
          <h3 className="mt-5 text-xs font-medium opacity-60">Dashboard</h3>
        )}
        {pages.map((item) => (
          <Link key={item.url} to={item.url} onClick={close} className={row}>
            <img className="size-7 dark:invert" src={item.icon} alt="" />
            {item.title}
            <ChevronRight className="ml-auto opacity-50" size={17} />
          </Link>
        ))}
        {!!results.length && (
          <h3 className="mt-5 text-xs font-medium opacity-60">Your links</h3>
        )}
        {results.map((link) => (
          <a
            key={link.id}
            href={link.href}
            onClick={close}
            target="_blank"
            rel="noopener noreferrer"
            className={row}
          >
            <span className="min-w-0 py-2">
              <span className="block truncate">{link.title}</span>
              <span className="block truncate text-xs opacity-60">
                {link.href}
              </span>
            </span>
            <ArrowUpRight size={18} className="ml-auto shrink-0" />
          </a>
        ))}
        <div role="status" className="text-sm">
          {query && isLoading && <p className="py-5">Searching links…</p>}
          {query && isError && (
            <button onClick={() => void refetch()} className="py-5 underline">
              Retry loading links
            </button>
          )}
          {query &&
            !isLoading &&
            !isError &&
            !pages.length &&
            !results.length && (
              <p className="py-5">No matching pages or links.</p>
            )}
        </div>
      </div>
    </>
  );
}

const navStyles = `
/* This stylesheet unmounts with DashboardLayout. The router's min-h-screen
   wrapper must not keep the document as tall as Safari's expanded viewport. */
@media (max-width:63.999rem) {
  html:has(.ab-dashboard), body:has(.ab-dashboard),
  #root:has(.ab-dashboard), #root > :has(> .ab-dashboard) {
    height:100%; min-height:0; overflow:hidden; overscroll-behavior-y:none;
  }
  .ab-dashboard {
    position:fixed; inset-inline:0; top:var(--ab-top,0px);
    height:100%; height:var(--ab-height,100dvh);
    overflow:clip; overscroll-behavior-y:none;
  }
  .ab-dashboard-main:has(> .ab-profile) { overflow:clip; }
}
@media (min-width:48rem) and (max-width:63.999rem) {
  .ab-dashboard { padding-inline:env(safe-area-inset-left) env(safe-area-inset-right); }
}
@media (min-width:48rem) and (max-width:63.999rem) and (max-height:38rem) {
  .ab-dashboard > aside { padding-block:8px; }
  .ab-dashboard > aside > a { margin-bottom:12px; }
  .ab-dashboard > aside > nav {
    gap:4px; overflow-y:auto; overscroll-behavior-y:contain;
  }
}
@media (max-width:47.999rem) {
  .ab-dashboard {
    --nav-height:68px;
    --search-rise:6px;
  }
  .ab-dashboard-main {
    padding: max(1rem,env(safe-area-inset-top)) max(1rem,env(safe-area-inset-right))
      calc(104px + env(safe-area-inset-bottom,0px)) max(1rem,env(safe-area-inset-left));
  }
  .ab-dashboard-main:has(> .ab-profile) {
    padding-bottom:calc(var(--nav-height) + var(--search-rise) + 12px + env(safe-area-inset-bottom,0px));
  }
}
.ab-nav {
  --nav-paper:#fff; --nav-ink:#100f0e; --nav-muted:#666563;
  --nav-line:rgba(0,0,0,.13); --nav-active:#f4f4f3;
  position:fixed; bottom:var(--ab-bottom,0px); inset-inline:0; z-index:30;
  padding:0 max(3px,env(safe-area-inset-right)) env(safe-area-inset-bottom) max(3px,env(safe-area-inset-left));
  grid-template-columns:repeat(5,minmax(0,1fr)); grid-template-rows:var(--nav-height);
  isolation:isolate; color:var(--nav-muted);
}
@media(max-width:47.999rem){.ab-nav{display:grid}}
.dark .ab-nav{
  --nav-paper:#111; --nav-ink:#fff; --nav-muted:#bbb;
  --nav-line:rgba(255,255,255,.18); --nav-active:#242424
}
.ab-nav-surface{
  position:absolute; inset:0; z-index:-1; pointer-events:none; overflow:hidden;
  filter:drop-shadow(0 -3px 9px rgba(0,0,0,.055))
}
.ab-tab,.ab-nav-search{
  position:relative;display:flex;align-items:center;justify-content:flex-end;flex-direction:column;
  min-width:0; padding-bottom:10px; gap:2px; border-radius:0;
  cursor:pointer; touch-action:manipulation; -webkit-tap-highlight-color:transparent;
  transition:color .16s;
}
.ab-tab::before{
  content:"";position:absolute;inset:6px 2px;z-index:-1;
  background:var(--nav-active);opacity:0;transition:opacity .18s;
}
.ab-tab.active,.ab-tab:active,.ab-nav-search:active{color:var(--nav-ink)}
.ab-tab.active::before,.ab-tab:active::before{opacity:1}
.ab-tab-label{font-size:clamp(10px,2.85vw,11.5px);letter-spacing:-.015em;line-height:16px;white-space:nowrap}
.ab-tab.active .ab-tab-label{font-weight:650}
.ab-tab-art{height:32px;width:32px;opacity:.84;transition:transform .22s ease,opacity .2s}
.ab-tab[href$="/store"] .ab-tab-art{width:28px}
.ab-tab.active .ab-tab-art{opacity:1;transform:translateY(-1px)}
.ab-tab:active .ab-tab-art{transform:scale(.9)}
.ab-nav-disc{
  position:absolute;top:calc(-1 * var(--search-rise));display:grid;place-items:center;
  width:50px;height:50px;border-radius:50%;background:#101010;color:#fed45c;
  box-shadow:0 4px 9px #0002,0 1px 3px #0002,inset 0 0 0 1px #ffffff17;
  transition:transform .32s cubic-bezier(.2,1.75,.4,1);
}
.dark .ab-nav-disc{background:#050505;box-shadow:0 4px 10px #0005,inset 0 0 0 1px #ffffff35}
.ab-nav-search:active .ab-nav-disc{transform:translateY(2px) scale(.91);transition-duration:.09s}
.ab-nav :focus-visible{outline:2px solid var(--nav-ink);outline-offset:-4px}
.ab-search-sheet{transition:transform .24s cubic-bezier(.2,.8,.2,1),opacity .17s}
.ab-search-dim{transition:opacity .2s}
.ab-search-sheet:is([data-starting-style],[data-ending-style]){opacity:0; transform:translateY(-18px)}
.ab-search-dim:is([data-starting-style],[data-ending-style]){opacity:0}
@media(prefers-reduced-motion:reduce){
 .ab-nav *,.ab-nav *::before,.ab-search-sheet,.ab-search-dim{transition:none!important}
 .ab-nav .ab-nav-disc,.ab-nav .ab-tab-art,.ab-search-sheet{transform:none!important}
}
`;
