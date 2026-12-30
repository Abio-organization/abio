import { useEffect, useId, useRef, useState } from "react";
import { ArrowUpRight, Pencil, Plus, X } from "lucide-react";

import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogTitle,
  DialogTrigger,
} from "@/shared/components/ui/dialog";
import { getPlatformIcon } from "@/shared/components/PlatformIcon";
import { cn } from "@/shared/lib/utils";
import { Button } from "@/shared/components/ui/button";
import { Input } from "@/shared/components/ui/input";
import { Switch } from "@/shared/components/ui/switch";
import { getApiErrorMessage } from "@/shared/lib/api-error";
import { toast } from "@/shared/lib/toast";

import { useCreateLink, useUpdateLink, type Link } from "@/features/links";
import { LINK_PLATFORM_OPTIONS } from "@/features/links/platforms";
import {
  buildPlatformUrl,
  isValidWhatsAppInput,
  PLATFORMS,
  WHATSAPP_PHONE_FORMAT_ERROR,
} from "@/features/onboarding/data";

const PLATFORM_DOMAINS: Record<string, string[]> = {
  TWITTER: ["twitter.com", "x.com"],
  INSTAGRAM: ["instagram.com"],
  LINKEDIN: ["linkedin.com"],
  GITHUB: ["github.com"],
  FACEBOOK: ["facebook.com", "fb.com"],
  YOUTUBE: ["youtube.com", "youtu.be"],
  TIKTOK: ["tiktok.com"],
  DISCORD: ["discord.com", "discord.gg"],
  TWITCH: ["twitch.tv"],
  SPOTIFY: ["spotify.com"],
  REDDIT: ["reddit.com"],
  PINTEREST: ["pinterest.com", "pin.it"],
  MEDIUM: ["medium.com"],
  whatsapp: ["wa.me", "whatsapp.com"],
  snapchat: ["snapchat.com"],
  telegram: ["t.me", "telegram.me"],
};

const ONBOARDING_PLATFORM_IDS: Record<string, string> = {
  TWITTER: "X",
  INSTAGRAM: "instagram",
  LINKEDIN: "linkedin",
  YOUTUBE: "youtube",
  TIKTOK: "tiktok",
  whatsapp: "whatsapp",
  snapchat: "snapchat",
  telegram: "telegram",
  Website: "Website",
};

const PLATFORM_URL_BASES: Record<string, string> = {
  GITHUB: "https://github.com/",
  FACEBOOK: "https://facebook.com/",
  DISCORD: "https://discord.gg/",
  TWITCH: "https://twitch.tv/",
  SPOTIFY: "https://open.spotify.com/user/",
  REDDIT: "https://reddit.com/user/",
  PINTEREST: "https://pinterest.com/",
  MEDIUM: "https://medium.com/@",
};

function normalizeUrl(raw: string): string {
  const trimmed = raw.trim();
  return /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
}

function resolveLinkUrl(raw: string, platform: string): string | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;

  const parsed = parseLink(trimmed);
  const hasProtocol = /^https?:\/\//i.test(trimmed);
  const looksLikeDomain = /^[\w-]+(?:\.[\w-]+)+(?:[/:?#].*)?$/i.test(trimmed);
  const supportsUsername = Boolean(ONBOARDING_PLATFORM_IDS[platform] || PLATFORM_URL_BASES[platform]);
  const hasPath = /[/?#]/.test(trimmed);
  const isBareDomain = looksLikeDomain && (!supportsUsername || platform === "Website" || hasPath);
  if (parsed && (hasProtocol || parsed.platform || isBareDomain)) {
    return parsed.platform === "whatsapp" || platform === "whatsapp"
      ? buildPlatformUrl("whatsapp", parsed.url)
      : parsed.url;
  }

  const username = trimmed.replace(/^@/, "");
  const onboardingPlatform = ONBOARDING_PLATFORM_IDS[platform];
  const generatedUrl = onboardingPlatform
    ? buildPlatformUrl(onboardingPlatform, username)
    : PLATFORM_URL_BASES[platform]
      ? `${PLATFORM_URL_BASES[platform]}${username}`
      : "";

  return generatedUrl ? (parseLink(generatedUrl)?.url ?? null) : null;
}

function parseLink(raw: string): { url: string; platform: string | null } | null {
  try {
    const url = new URL(normalizeUrl(raw));
    if (!["http:", "https:"].includes(url.protocol) || !url.hostname.includes(".")) {
      return null;
    }

    const hostname = url.hostname.toLowerCase().replace(/^www\./, "");
    const platform =
      Object.entries(PLATFORM_DOMAINS).find(([, domains]) =>
        domains.some((domain) => hostname === domain || hostname.endsWith(`.${domain}`)),
      )?.[0] ?? null;

    return { url: url.toString(), platform };
  } catch {
    return null;
  }
}

type Option = (typeof LINK_PLATFORM_OPTIONS)[number];
type Platform = Option["value"];
type Colors = readonly [background: string, foreground: "#000" | "#fff"];

const DEFAULT_COLORS: Colors = ["var(--primary-foreground)", "#fff"];
const PLATFORM_COLORS: Partial<Record<Platform, Colors>> = {
  TWITTER: ["#000000", "#fff"],
  INSTAGRAM: ["#C838AA", "#000"],
  LINKEDIN: ["#0A66C2", "#fff"],
  GITHUB: ["#24292F", "#fff"],
  FACEBOOK: ["#0866FF", "#fff"],
  YOUTUBE: ["#FF0302", "#000"],
  TIKTOK: ["#00F2EA", "#000"],
  whatsapp: ["#03D230", "#000"],
  snapchat: ["#FFFC00", "#000"],
  telegram: ["#29B6F6", "#000"],
  DISCORD: ["#5865F2", "#fff"],
  TWITCH: ["#9146FF", "#fff"],
  SPOTIFY: ["#1ED760", "#000"],
  REDDIT: ["#FF4500", "#000"],
  PINTEREST: ["#E60019", "#fff"],
  MEDIUM: ["#000000", "#fff"],
};

function colors(option?: Option) {
  return (option && PLATFORM_COLORS[option.value]) ?? DEFAULT_COLORS;
}

function findPlatform(raw: string) {
  const term = raw.trim().toLowerCase();
  return LINK_PLATFORM_OPTIONS.find(
    (option) =>
      option.label
        .toLowerCase()
        .split(/[\s/]+/)
        .includes(term) || option.value.toLowerCase() === term,
  );
}

function detectLink(raw: string, chosen?: Option) {
  const text = raw.trim();
  // URL() can interpret a short phone number as an IPv4 address.
  if (!text || text.startsWith("@") || /^[+\d() -]+$/.test(text)) return null;
  const parsed = parseLink(text);
  if (!parsed || parsed.platform || !chosen || /[/:?#]/.test(text)) return parsed;

  // Keep dotted usernames when the app's existing URL builder treats them as handles.
  const id = ONBOARDING_PLATFORM_IDS[chosen.value];
  if (id && id !== "whatsapp" && parseLink(buildPlatformUrl(id, text))?.platform === chosen.value) {
    return null;
  }
  return parsed;
}

function previewHandle(raw: string, parsed: ReturnType<typeof parseLink>, platform?: Platform) {
  const text = raw.trim();
  if (!text) return "Your link shows up here";
  if (!parsed) return platform === "whatsapp" ? text : "@" + text.replace(/^@/, "");
  const url = new URL(parsed.url);
  const host = url.hostname.replace(/^www\./, "");
  const segment = url.pathname.split("/").filter(Boolean).at(-1);
  if (parsed.platform === "whatsapp") {
    const phone = url.searchParams.get("phone") || segment;
    if (phone) return "+" + phone.replace(/^\+/, "");
  }
  if (!parsed.platform || !segment) return host;
  if (
    url.searchParams.has("v") ||
    /\/(watch|shorts|p|reel|track|album|playlist|status)\b/.test(url.pathname)
  ) {
    return host + url.pathname;
  }
  return "@" + segment.replace(/^@/, "");
}

function PlatformTile({ option }: { option?: Option }) {
  const id = option?.value;
  const [background, foreground] = colors(option);
  const icon = id && PLATFORMS.find((item) => item.id === ONBOARDING_PLATFORM_IDS[id]);
  // Use the app's monochrome glyphs on flat fills for the two gradient assets.
  const solid = id === "INSTAGRAM" || id === "whatsapp";
  const src =
    id === "CUSTOM"
      ? "/assets/platform-icons/links/custom.svg"
      : icon && !solid
        ? (icon.linksIcon ?? icon.icon)
        : null;
  return (
    <span
      aria-hidden="true"
      className="ab-link-tile relative grid size-14 shrink-0 place-items-center bg-primary text-[30px] text-primary-foreground"
      style={option ? { backgroundColor: background, color: solid ? "#fff" : foreground } : undefined}
    >
      {src ? (
        <img src={src} alt="" draggable={false} className="size-full object-cover" />
      ) : (
        getPlatformIcon(id ?? "CUSTOM")
      )}
    </span>
  );
}

function WordWall({ option, entering }: { option?: Option; entering?: boolean }) {
  const [backgroundColor, color] = colors(option);
  const text = ((option?.label ?? "Add Link") + " ").repeat(11).trim();
  return (
    <div
      aria-hidden="true"
      className={cn(
        "pointer-events-none absolute inset-0 overflow-hidden select-none",
        entering && "ab-link-enter",
      )}
      style={{ backgroundColor, color }}
    >
      <div className="ab-link-words absolute top-1/2 left-1/2 w-[1100px] -translate-1/2 -rotate-[9deg] text-[92px] leading-[.92] font-[750] tracking-[-.06em] whitespace-nowrap opacity-[.14]">
        {Array.from({ length: 9 }, (_, i) => (
          <div key={i} className="flex justify-center">
            {text}
          </div>
        ))}
      </div>
    </div>
  );
}

function PlatformRow({
  selected,
  onPick,
  disabled,
}: {
  selected?: Option;
  onPick: (option: Option) => void;
  disabled: boolean;
}) {
  const row = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const rail = row.current;
    if (!rail) return;
    // Let a mouse wheel browse the rail. At either end, the form can scroll normally.
    const scrollSideways = (event: WheelEvent) => {
      if (event.ctrlKey || event.shiftKey || Math.abs(event.deltaX) >= Math.abs(event.deltaY)) return;
      const before = rail.scrollLeft;
      rail.scrollLeft += event.deltaY;
      if (rail.scrollLeft !== before) event.preventDefault();
    };
    rail.addEventListener("wheel", scrollSideways, { passive: false });
    return () => rail.removeEventListener("wheel", scrollSideways);
  }, []);

  useEffect(() => {
    const rail = row.current;
    const active = rail?.querySelector<HTMLElement>('[aria-pressed="true"]');
    if (!rail || !active) return;
    const item = active.getBoundingClientRect();
    const view = rail.getBoundingClientRect();
    if (item.left < view.left + 8 || item.right > view.right - 8) {
      rail.scrollTo({
        left: rail.scrollLeft + item.left - view.left + (item.width - view.width) / 2,
        behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth",
      });
    }
  }, [selected]);

  return (
    <div
      ref={row}
      role="group"
      aria-label="Platform"
      className="ab-link-rail no-scrollbar -mx-5 -mt-[7px] -mb-[3px] flex scroll-px-5 items-start overflow-x-auto overscroll-x-contain px-5 pt-2.5 pb-[3px]"
    >
      {LINK_PLATFORM_OPTIONS.map((option) => (
        <button
          key={option.value}
          type="button"
          disabled={disabled}
          aria-pressed={selected === option}
          className="flex min-w-[66px] shrink-0 cursor-pointer flex-col items-center gap-2 text-xs leading-4 tracking-[-.02em] whitespace-nowrap aria-pressed:font-[750] aria-pressed:text-black"
          onClick={() => onPick(option)}
        >
          <PlatformTile option={option} />
          {option.label}
        </button>
      ))}
    </div>
  );
}

const labelClass = "block text-base leading-[22px] font-[650] tracking-tight";
const captionClass = "text-[13px] leading-[18px] font-[450] tracking-[-.01em] text-[#6b5243]";
const inputClass =
  "mt-[7px] block rounded-none border-2 bg-white px-3.5 text-base tracking-[-.015em] text-primary-foreground placeholder:text-[15px] placeholder:text-[#6b5243]/85 focus-visible:border-primary-foreground focus-visible:ring-0 md:text-base dark:bg-white";
const actionClass =
  "ab-link-action rounded-none border-2 border-black bg-primary font-[735] tracking-[-.02em] text-primary-foreground shadow-[6px_6px_0_#000] focus-visible:border-black focus-visible:ring-0 disabled:opacity-100";

type LinkDraft = Pick<Link, "title" | "url" | "platform" | "isVisible">;

interface AddLinkDialogProps {
  staff?: {
    audience: string;
    initial?: LinkDraft;
    disabled: boolean;
    save: (draft: LinkDraft) => Promise<void>;
  };
}

export function AddLinkDialog({ staff }: AddLinkDialogProps) {
  const initial = staff?.initial;
  const [staffSaving, setStaffSaving] = useState(false);
  const [staffError, setStaffError] = useState("");

  const createMutation = useCreateLink();
  const updateMutation = useUpdateLink();
  const saving = staffSaving || createMutation.isPending || updateMutation.isPending;

  const [open, setOpen] = useState(false);
  const [added, setAdded] = useState(false);
  const [url, setUrl] = useState("");
  const [typedTitle, setTypedTitle] = useState<string | null>(null);
  const [isVisible, setIsVisible] = useState(true);
  const [submitted, setSubmitted] = useState(false);
  const [choice, setChoice] = useState<{
    current?: Option;
    previous?: Option | null;
    manual: boolean;
  }>({ manual: false });

  const uid = useId();
  const openSession = useRef(0);
  const heading = useRef<HTMLHeadingElement>(null);
  const result = useRef<HTMLHeadingElement>(null);
  const address = useRef<HTMLInputElement>(null);
  const titleInput = useRef<HTMLInputElement>(null);

  const selected = choice.current;
  const platform = selected?.value;
  const parsed = detectLink(url, choice.manual ? selected : undefined);
  const unknown = parsed && !parsed.platform;
  const title = typedTitle ?? (unknown && !choice.manual ? "" : (selected?.label ?? ""));
  const [surface, ink] = colors(selected);
  const emptyError = submitted && !url.trim();

  useEffect(() => {
    if (added) result.current?.focus({ preventScroll: true });
  }, [added]);

  const reset = () => {
    setAdded(false);
    setSubmitted(false);
    setStaffError("");
    setUrl(initial?.url ?? "");
    setTypedTitle(initial?.title ?? null);
    setChoice({
      current: initial && LINK_PLATFORM_OPTIONS.find((o) => o.value === initial.platform),
      manual: !!initial,
    });
    setIsVisible(initial?.isVisible ?? true);
  };

  const choose = (option?: Option, manual = true) => {
    setChoice((last) => ({
      current: option,
      previous: last.current === option ? last.previous : (last.current ?? null),
      manual,
    }));
  };

  const changeAddress = (value: string) => {
    setUrl(value);
    setSubmitted(false);
    const link = detectLink(value, choice.manual ? selected : undefined);
    if (link) {
      choose(
        LINK_PLATFORM_OPTIONS.find((item) => item.value === (link.platform ?? "CUSTOM")),
        false,
      );
    } else if (!choice.manual && selected) {
      choose(undefined, false);
    }
  };

  // A standalone platform name or ID is a search. An @ prefix forces a literal handle.
  const applyQuickLink = () => {
    const match = findPlatform(url);
    if (!match || saving) return false;
    choose(match);
    setUrl("");
    setSubmitted(false);
    return true;
  };

  let helper = "We'll work out the platform for you.";
  if (emptyError) helper = "Add a link or username first.";
  else if (url.trim()) {
    if (unknown) helper = "Looks like a website. Give it a title.";
    else if (!selected) helper = "Now pick the platform this username is from.";
    else if (parsed?.platform === platform)
      helper = "That's " + selected.label + ". Title filled in below.";
    else if (parsed) helper = "You've selected " + selected.label + ".";
    else helper = "We'll link to this " + selected.label + " account.";
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (saving || added || applyQuickLink()) return;
    setSubmitted(true);
    if (!title.trim() || !url.trim()) {
      toast.warning("Please fill in both title and URL or username");
      if (url.trim() && selected) titleInput.current?.focus();
      else address.current?.focus();
      return;
    }
    if (!platform) {
      toast.warning("Now pick the platform this username is from.");
      address.current?.focus();
      return;
    }
    if (platform === "whatsapp" && !isValidWhatsAppInput(url)) {
      toast.warning("Add the country code to your WhatsApp number", {
        description: WHATSAPP_PHONE_FORMAT_ERROR,
      });
      return;
    }

    const normalizedUrl = resolveLinkUrl(url, platform);
    if (!normalizedUrl) {
      toast.warning("Enter a valid URL or a username for the selected platform");
      return;
    }

    // A late response must not replace a draft opened after Escape.
    const session = openSession.current;
    // A business link belongs only to the selected staff audience.
    if (staff) {
      setStaffSaving(true);
      setStaffError("");
      try {
        await staff.save({ title: title.trim(), url: normalizedUrl, platform, isVisible });
        if (openSession.current === session) setAdded(true);
      } catch (error) {
        if (openSession.current === session) {
          setStaffError(error instanceof Error ? error.message : "Could not save this link. Try again.");
        }
      } finally {
        setStaffSaving(false);
      }
      return;
    }
    createMutation.mutate(
      { title: title.trim(), url: normalizedUrl, platform },
      {
        onSuccess: (res) => {
          const finish = () => {
            toast.success("Link added");
            if (openSession.current === session) setAdded(true);
          };

          if (!isVisible) {
            updateMutation.mutate(
              { id: res.data.id, payload: { isVisible: false } },
              {
                onSuccess: finish,
                onError: (error) => {
                  toast.error("Link added, but visibility could not be updated", {
                    description: getApiErrorMessage(error),
                  });
                  if (openSession.current === session) setOpen(false);
                },
              },
            );
          } else {
            finish();
          }
        },
        onError: (error) =>
          toast.error("Could not add link", {
            description: getApiErrorMessage(error),
          }),
      },
    );
  };

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (next) {
          openSession.current++;
          reset();
        }
        setOpen(next);
      }}
    >
      {staff ? (
        <DialogTrigger
          disabled={staff.disabled}
          aria-label={initial ? "Edit " + initial.title : "Add link"}
          className={cn(
            "inline-flex shrink-0 cursor-pointer items-center justify-center gap-1.5 rounded-full text-[13px] font-medium focus-visible:outline-2 focus-visible:outline-ring disabled:opacity-50",
            initial
              ? "size-11 text-muted-foreground hover:bg-muted sm:size-8"
              : "h-11 bg-zinc-900 px-4 text-white hover:opacity-85 sm:h-8.5 dark:bg-foreground dark:text-background",
          )}
        >
          {initial ? (
            <Pencil size={15} />
          ) : (
            <>
              <Plus size={16} />
              Add link
            </>
          )}
        </DialogTrigger>
      ) : (
        <DialogTrigger
          render={
            <button
              type="button"
              className="flex w-full items-center justify-center gap-2 bg-transparent px-8 py-3 text-sm font-semibold text-[#331400] hover:bg-[#331400]/5 dark:bg-transparent dark:text-[#FED45C] dark:hover:bg-white/5 md:bg-[#331400] md:px-0 md:text-[#FED45C] md:shadow-[4px_4px_0px_0px_#000000] md:hover:bg-[#4a2c1a] md:dark:bg-[#FED45C] md:dark:text-[#331400]"
            />
          }
        >
          <Plus className="h-4 w-4" />
          Add link
        </DialogTrigger>
      )}

      <DialogContent
        showCloseButton={false}
        initialFocus={heading}
        className="abio-add-link isolate flex h-dvh max-h-dvh max-w-none flex-col gap-0 overflow-hidden rounded-none border-0 bg-white p-0 font-sans text-base text-primary-foreground shadow-none sm:max-w-[400px]"
      >
        <style>{modalStyles}</style>
        <div className="ab-link-stage relative isolate grid min-h-0 flex-1 grid-cols-1 place-items-center overflow-hidden bg-primary-foreground">
          {choice.previous !== undefined && <WordWall option={choice.previous ?? undefined} />}
          <WordWall key={platform ?? "empty"} option={selected} entering={choice.previous !== undefined} />
          <div
            className="ab-link-bar absolute right-2.5 left-5 z-10 flex items-center justify-between"
            style={{ color: ink }}
          >
            <DialogTitle
              ref={heading}
              tabIndex={-1}
              className="m-0 text-[22px] leading-[1.2] font-[740] tracking-[-.035em] normal-case outline-none"
              style={{ WebkitTextStroke: "4px " + surface, paintOrder: "stroke fill" }}
            >
              {initial ? (added ? "Link updated" : "Edit link") : added ? "Link added" : "Add Link"}
            </DialogTitle>
            <DialogClose
              aria-label="Close"
              className="grid size-11 cursor-pointer place-items-center active:scale-95"
            >
              <X size={24} strokeWidth={2.2} aria-hidden="true" />
            </DialogClose>
          </div>
          <div
            role="group"
            aria-label="Link preview"
            className={cn(
              "ab-link-card relative flex w-[min(304px,100%-50px)] min-w-0 items-center gap-[13px] border-2 border-black px-3.5 py-4 text-[#110b07]",
              isVisible ? "bg-white shadow-[7px_7px_0_#000]" : "border-dashed bg-[#e9e1db]",
            )}
            style={{
              transform: added
                ? "scale(1.08)"
                : !isVisible
                  ? "translateY(var(--lift)) scale(.94)"
                  : "translateY(var(--lift)) rotate(" +
                    (selected && LINK_PLATFORM_OPTIONS.indexOf(selected) % 2 ? "3deg" : "-4deg") +
                    ")",
            }}
          >
            <PlatformTile option={selected} />
            <div className="min-w-0 flex-1">
              <strong className="block truncate text-xl leading-[1.25] font-[740] tracking-[-.04em]">
                {title.trim() || selected?.label || "New link"}
              </strong>
              <span className="mt-[3px] block truncate text-sm leading-[1.4] tracking-[-.02em] text-[#614d43]">
                {previewHandle(url, parsed, platform)}
              </span>
            </div>
            <ArrowUpRight size={25} strokeWidth={2.1} className="shrink-0 text-black" aria-hidden="true" />
            {(added || !isVisible) && (
              <span
                key={added ? "saved" : "hidden"}
                className="ab-link-sticker absolute -top-[21px] right-2 border-2 border-black bg-primary px-[13px] py-[5px] text-sm leading-5 font-[770] tracking-[-.02em] text-black shadow-[3px_3px_0_#000]"
              >
                {isVisible ? (staff ? "Visible" : "Live") : "Hidden"}
              </span>
            )}
          </div>
        </div>
        <div
          className="ab-link-panel no-scrollbar flex-none overflow-y-auto overscroll-contain"
          data-added={added}
        >
          {added ? (
            <section className="flex min-h-full flex-col justify-between gap-[26px] px-5 pt-[29px] pb-[calc(32px+env(safe-area-inset-bottom))]">
              <div>
                <h3
                  ref={result}
                  tabIndex={-1}
                  className="text-[27px] leading-[1.15] font-[750] tracking-[-.05em] outline-none"
                >
                  {isVisible
                    ? staff
                      ? "Staff preview updated."
                      : "It's on your page."
                    : "Saved for later."}
                </h3>
                <p className="mt-[9px] text-[15px] leading-[1.4] text-[#6b5243]">
                  {isVisible
                    ? staff
                      ? "Visible on " + staff.audience + "."
                      : "People can tap it right now."
                    : "Turn on Visible whenever you want people to see it."}
                </p>
              </div>
              <div className="flex gap-[13px]">
                {!initial && (
                  <Button
                    type="button"
                    className={cn(actionClass, "h-[54px] flex-[1.35] bg-white text-base")}
                    onClick={() => {
                      heading.current?.focus({ preventScroll: true });
                      reset();
                      requestAnimationFrame(() => address.current?.focus({ preventScroll: true }));
                    }}
                  >
                    Add another
                  </Button>
                )}
                <DialogClose
                  render={<Button type="button" className={cn(actionClass, "h-[54px] flex-1 text-base")} />}
                >
                  Done
                </DialogClose>
              </div>
            </section>
          ) : (
            <form
              onSubmit={handleSubmit}
              aria-busy={saving}
              autoComplete="off"
              className="flex flex-col gap-5 px-5 pt-[22px] pb-[calc(28px+env(safe-area-inset-bottom))]"
            >
              <div>
                <label htmlFor={uid + "-url"} className={labelClass}>
                  Link or username
                </label>
                <Input
                  id={uid + "-url"}
                  ref={address}
                  value={url}
                  disabled={saving}
                  type="text"
                  inputMode={platform === "whatsapp" ? "tel" : "url"}
                  spellCheck={false}
                  autoCapitalize="off"
                  aria-describedby={uid + "-help"}
                  aria-invalid={emptyError}
                  placeholder="Paste a URL or type a username"
                  className={cn(inputClass, "h-14 border-primary-foreground")}
                  onChange={(e) => changeAddress(e.target.value)}
                  onBlur={applyQuickLink}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" && !e.nativeEvent.isComposing && applyQuickLink())
                      e.preventDefault();
                  }}
                />
                <div id={uid + "-help"} aria-live="polite" className={cn(captionClass, "mt-1.5")}>
                  <p className={emptyError ? "font-semibold text-[#9d1712]" : undefined}>{helper}</p>
                  {platform === "whatsapp" && (
                    <p>Saved as https://wa.me/&lt;country code&gt;&lt;phone number&gt;</p>
                  )}
                </div>
              </div>
              <PlatformRow selected={selected} onPick={choose} disabled={saving} />
              <div>
                <label htmlFor={uid + "-title"} className={labelClass}>
                  Title
                </label>
                <Input
                  id={uid + "-title"}
                  ref={titleInput}
                  value={title}
                  disabled={saving}
                  aria-invalid={submitted && !!url.trim() && !!selected && !title.trim()}
                  onChange={(e) => setTypedTitle(e.target.value)}
                  placeholder="What people will see"
                  className={cn(inputClass, "h-[52px] border-[#8a7466]")}
                />
              </div>
              <div className="flex min-h-12 items-center justify-between gap-3">
                <div>
                  <label id={uid + "-label"} htmlFor={uid + "-visible"} className={labelClass}>
                    Visible
                  </label>
                  <p id={uid + "-note"} className={cn(captionClass, "mt-1")}>
                    {staff
                      ? (isVisible ? "Show on " : "Hide on ") + staff.audience
                      : isVisible
                        ? "Anyone on your page can tap it"
                        : "Saved, but only you can see it"}
                  </p>
                </div>
                <Switch
                  id={uid + "-visible"}
                  checked={isVisible}
                  onCheckedChange={setIsVisible}
                  disabled={saving}
                  aria-labelledby={uid + "-label"}
                  aria-describedby={uid + "-note"}
                  className="h-11 w-[76px] border-2 border-primary-foreground bg-white p-1 duration-200 focus-visible:ring-0 data-[checked]:bg-primary-foreground [&_[data-slot=switch-thumb]]:size-8 [&_[data-slot=switch-thumb]]:translate-x-0 [&_[data-slot=switch-thumb]]:bg-primary-foreground [&_[data-slot=switch-thumb]]:shadow-none [&[data-checked]_[data-slot=switch-thumb]]:translate-x-8 [&[data-checked]_[data-slot=switch-thumb]]:bg-primary"
                />
              </div>
              {staffError && (
                <p className="text-sm text-destructive" role="alert">
                  {staffError}
                </p>
              )}
              <Button
                type="submit"
                disabled={saving}
                className={cn(actionClass, "h-[58px] w-full text-lg")}
              >
                {initial ? (saving ? "Saving..." : "Save changes") : saving ? "Adding..." : "Add Link"}
              </Button>
            </form>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}

// Keep the animation and viewport rules local to this dialog's portal.
const modalStyles = `
  .abio-add-link { --lift: 9px; color-scheme: light; }
  .abio-add-link :is(button, input, [role=switch]):focus-visible {
    outline: 3px solid currentColor;
    outline-offset: 3px;
  }
  .abio-add-link [data-slot=dialog-close]:focus-visible { outline-offset: -4px; }
  .ab-link-bar { top: max(8px, env(safe-area-inset-top)); }
  .ab-link-card {
    transition: transform 500ms cubic-bezier(.34,1.56,.64,1), box-shadow .25s, background-color .25s;
  }
  .ab-link-words > div { --shift: -46px; --start: -200px; transform: translateX(var(--shift)); word-spacing: .04em; }
  .ab-link-words > div:nth-child(even) { --shift: 42px; --start: 203px; }
  .ab-link-enter { animation: ab-link-cover 700ms cubic-bezier(.16,1,.3,1) both; }
  .ab-link-enter .ab-link-words > div { animation: ab-link-slide 900ms cubic-bezier(.16,1,.3,1) both; }
  .ab-link-sticker { transform: rotate(8deg); animation: ab-link-stamp .36s cubic-bezier(.3,1.5,.64,1) both; }
  @keyframes ab-link-cover {
    from { clip-path: circle(0% at 50% 100%); }
    to { clip-path: circle(150% at 50% 100%); }
  }
  @keyframes ab-link-slide { from { transform: translateX(var(--start)); } to { transform: translateX(var(--shift)); } }
  @keyframes ab-link-stamp {
    from { transform: rotate(8deg) scale(1.8); opacity: 0; }
    to { transform: rotate(8deg) scale(1); opacity: 1; }
  }
  .ab-link-panel {
    max-height: calc(100% - clamp(200px,29dvh,284px));
    height: calc(515px + env(safe-area-inset-bottom));
    transition: height .54s cubic-bezier(.16,1,.3,1);
  }
  .ab-link-panel[data-added=true] { height: calc(240px + env(safe-area-inset-bottom)); }
  .ab-link-rail { gap: clamp(9px, calc((min(100vw, 400px) - 316px) / 4), 21px); }
  .ab-link-rail .ab-link-tile {
    transition: transform .32s cubic-bezier(.34,1.56,.64,1), box-shadow .22s;
  }
  .ab-link-rail .ab-link-tile::after { content: ""; position:absolute; inset:0; border: 1px solid #0002; }
  .ab-link-rail [aria-pressed=true] .ab-link-tile {
    transform: translate(-2px,-4px) rotate(-5deg);
    box-shadow: 4px 4px 0 black;
  }
  .ab-link-rail [aria-pressed=true] .ab-link-tile::after { border: 2px solid black; }
  .abio-add-link .ab-link-rail button:focus-visible { outline-offset: 0; }
  .abio-add-link [data-slot=switch-thumb] {
    transition: translate .3s cubic-bezier(.34,1.56,.64,1), background-color .22s;
  }
  .ab-link-action { transition: translate .12s, box-shadow .12s; }
  .abio-add-link .ab-link-action:is(:active,:disabled) { translate: 6px 6px; box-shadow: none; }
  @media (min-width: 521px) {
    .abio-add-link {
      width: 400px;
      height: min(860px,100dvh - 40px);
      box-shadow: 0 0 0 2px black, 4px 4px 0 2px black;
    }
  }
  @media (min-width: 401px) and (max-width: 520px) {
    .ab-link-rail { gap: clamp(16px,calc((100vw - 316px) / 4),30px); }
  }
  @media (max-width: 355px) {
    .ab-link-rail { gap: clamp(10px,calc((100vw - 248px) / 3),26px); }
    .ab-link-card { gap: 9px; padding: 13px 11px; }
    .ab-link-card strong { font-size: 18px; }
    .ab-link-card .truncate:not(strong) { font-size: 13px; }
  }
  @media (max-height: 740px) {
    .abio-add-link { --lift: 16px; }
    .ab-link-bar { top: max(5px, env(safe-area-inset-top)); }
  }
  @media (max-height: 455px) {
    .abio-add-link { overflow-y: auto; }
    .ab-link-panel { max-height: none; overflow: visible; }
    .ab-link-stage { flex: none; height: 204px; }
  }
  @media (prefers-reduced-motion: reduce) {
    [data-slot=dialog-overlay]:has(~ .abio-add-link), .abio-add-link, .abio-add-link * {
      animation: none !important;
      transition: none !important;
      scroll-behavior: auto !important;
    }
  }
`;