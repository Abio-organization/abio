import {
  Link as LinkIcon,
  MapPin,
  MoreVertical,
  Share2,
  User as UserIcon,
} from "lucide-react";
import { useState, type CSSProperties } from "react";

import { getPlatformIcon } from "@/shared/components/PlatformIcon";
import { VerificationSeal } from "@/shared/components/VerificationSeal";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/shared/components/ui/dialog";
import { FONT_WEIGHT_CSS } from "@/features/appearance/lib";
import type { ButtonStyle, FontStyle } from "@/features/appearance/types";
import { trackLinkClick } from "@/features/links/api/links.api";
import type { Link } from "@/features/links/types";
import { normalizeWhatsAppUrl } from "@/features/onboarding/data";
import type { PhoneDisplayProfile } from "@/shared/hooks/usePhoneDisplayProps";

export interface PhoneDisplayProps {
  buttonStyle: ButtonStyle;
  fontStyle: FontStyle;
  selectedTheme: string;
  profile: PhoneDisplayProfile;
  links: Link[];
  className?: string;
  fullBleed?: boolean;
  /** Only supplied by the mobile editor. Never navigate or count clicks here. */
  onEdit?: (target: "Header" | "Buttons" | "Text" | "Wallpaper") => void;
  profileHeaderClassName?: string;
  contentClassName?: string;
  onAvatarClick?: () => void;
  onShareProfile?: () => void;
  onShareLink?: (link: Link) => void;
}

function backgroundStyle(selectedTheme: string): CSSProperties {
  if (typeof selectedTheme !== "string" || selectedTheme.length === 0) {
    return { backgroundColor: "#ffffff" };
  }
  if (selectedTheme.startsWith("fill:")) {
    return { backgroundColor: selectedTheme.replace("fill:", "") };
  }
  if (selectedTheme.startsWith("gradient:")) {
    const [, a, b] = selectedTheme.split(":");
    return { background: `linear-gradient(180deg, ${a}, ${b})` };
  }
  return {
    backgroundImage: `url(${selectedTheme})`,
    backgroundSize: "cover",
    backgroundPosition: "center",
  };
}

function withOpacity(hexOrColor: string, opacity: number): string {
  if (!hexOrColor || hexOrColor === "transparent") return hexOrColor;

  const normalized = hexOrColor.replace("#", "");
  if (normalized.length !== 6) return hexOrColor;

  const value = Number.parseInt(normalized, 16);
  const r = (value >> 16) & 255;
  const g = (value >> 8) & 255;
  const b = value & 255;

  return `rgba(${r}, ${g}, ${b}, ${Math.min(Math.max(opacity, 0), 1)})`;
}

export function PhoneDisplay({
  buttonStyle,
  fontStyle,
  selectedTheme,
  profile,
  links,
  className,
  fullBleed = false,
  onEdit,
  profileHeaderClassName,
  contentClassName,
  onAvatarClick,
  onShareProfile,
  onShareLink,
}: PhoneDisplayProps) {
  const [isBioOpen, setIsBioOpen] = useState(false);
  const visibleLinks = links.filter((link) => link.isVisible);
  const name = profile.displayName || profile.username || "Your name";

  return (
    <div
      className={`relative mx-auto overflow-hidden bg-white ${fullBleed ? "border-0 lg:border-2 lg:border-black" : "border-2 border-black"} ${className ?? "h-130 w-70 md:h-150 md:w-75"}`}
    >
      <div className="flex h-full flex-col">
        <div
          className={`relative flex shrink-0 flex-col items-start gap-2 bg-white px-4 pt-4 ${profileHeaderClassName ?? ""}`}
          // Public and editor layouts previously reserved a fixed height and space for an absolute tab.
          style={{ height: "auto", minHeight: 0, paddingBottom: 0 }}
        >
          {onEdit && (
            <button
              type="button"
              aria-label="Edit header"
              className="absolute inset-0 z-10"
              onClick={() => onEdit("Header")}
            />
          )}
          <div className={`relative flex w-full items-center gap-3 ${onShareProfile ? "pr-9" : ""}`}>
            <button
              type="button"
              onClick={onAvatarClick}
              disabled={!onAvatarClick}
              aria-label={
                onAvatarClick ? `View ${name}'s profile photo` : undefined
              }
              className="h-16 w-16 shrink-0 overflow-hidden rounded-full border border-neutral-300 shadow-md disabled:cursor-default"
            >
              {profile.avatarUrl ? (
                <img
                  src={profile.avatarUrl}
                  alt=""
                  className="h-full w-full object-cover"
                />
              ) : (
                <div className="flex h-full w-full items-center justify-center bg-neutral-100">
                  <UserIcon className="h-5 w-5 text-neutral-400" />
                </div>
              )}
            </button>
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-1">
                <h1
                  className="truncate text-sm font-bold text-neutral-900"
                  title={name}
                >
                  {name}
                </h1>
                {profile.isVerified && (
                  <VerificationSeal
                    caption="VERIFIED"
                    label="Verified"
                    className="h-3.5 w-3.5 shrink-0"
                  />
                )}
              </div>
              {profile.username && (
                <p className="truncate text-[10px] font-medium text-neutral-500">
                  /{profile.username}
                </p>
              )}
            </div>
            {onShareProfile && (
              <button
                type="button"
                onClick={onShareProfile}
                aria-label="Share profile"
                className={`${onEdit ? "z-20" : ""} absolute top-0 right-0 flex h-8 w-8 items-center justify-center bg-black/30 text-white backdrop-blur-sm transition-colors hover:bg-black/50`}
              >
                <Share2 className="h-4 w-4" />
              </button>
            )}
          </div>

          {profile.bio ? (
            <button
              type="button"
              onClick={(event) => {
                event.stopPropagation();
                setIsBioOpen(true);
              }}
              aria-label="Read full bio"
              disabled={!!onEdit}
              className="w-full min-w-0 cursor-pointer border-0 bg-transparent p-0 text-left text-[12px] leading-4 font-medium text-neutral-800 [overflow-wrap:anywhere] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FED45C]"
            >
              {profile.bio.length > 30
                ? `${profile.bio.slice(0, 30).trimEnd()}…`
                : profile.bio}
            </button>
          ) : null}

          {profile.location ? (
            <div className="flex max-w-full items-center gap-1 border border-neutral-300 bg-white/70 px-1.5 py-0.5">
              <MapPin className="h-2.5 w-2.5 shrink-0 text-neutral-500" />
              <span className="min-w-0 truncate text-[10px] font-medium text-neutral-500">
                {profile.location}
              </span>
            </div>
          ) : null}
          <div className="flex flex-col gap-1 pt-1">
            <span className="text-[11px] leading-4 font-medium text-black">
              Links
            </span>
            <div aria-hidden="true" className="h-[3px] w-6 bg-red-500" />
          </div>
        </div>

        <div
          className={`min-h-0 flex-1 overflow-y-auto px-4 py-3 [&::-webkit-scrollbar]:hidden ${contentClassName ?? ""}`}
          style={{ ...backgroundStyle(selectedTheme), scrollbarWidth: "none" }}
          onClick={
            onEdit
              ? (e) => {
                  if (e.target === e.currentTarget) onEdit("Wallpaper");
                }
              : undefined
          }
        >
          {visibleLinks.length > 0 ? (
            <div className="space-y-2">
              {visibleLinks.map((link) => (
                <div
                  key={link.id}
                  className="flex items-center justify-between px-3 py-1.5 md:py-2  text-[12px]"
                  style={{
                    borderRadius: buttonStyle.borderRadius,
                    backgroundColor: withOpacity(
                      buttonStyle.backgroundColor,
                      buttonStyle.opacity,
                    ),
                    borderWidth:
                      buttonStyle.borderColor !== "transparent"
                        ? "1.5px"
                        : "0px",
                    borderStyle: "solid", // Add this - it was missing!
                    borderColor:
                      buttonStyle.borderColor === "transparent"
                        ? "transparent"
                        : buttonStyle.borderColor, // Removed withOpacity()
                    boxShadow: buttonStyle.boxShadow,
                    color: fontStyle.fillColor,
                    opacity: 1,
                    fontFamily: fontStyle.fontFamily,
                    fontStyle: fontStyle.italic ? "italic" : "normal",
                    textDecoration: fontStyle.underline ? "underline" : "none",
                    fontWeight: FONT_WEIGHT_CSS[fontStyle.weight ?? "regular"],
                  }}
                >
                  {onEdit ? (
                    <>
                      <button
                        className="ab-link-icon"
                        aria-label={`Style ${link.title} button`}
                        onClick={() => onEdit("Buttons")}
                      >
                        {link.icon_link ? (
                          <img
                            src={link.icon_link}
                            alt=""
                            className="size-6 object-cover"
                          />
                        ) : (
                          getPlatformIcon(link.platform, "text-[17px]")
                        )}
                      </button>
                      <button
                        className="ab-link-text truncate"
                        aria-label={`Style ${link.title} text`}
                        onClick={() => onEdit("Text")}
                      >
                        {link.title}
                      </button>
                      <button
                        className="ab-link-options"
                        aria-label={`Edit ${link.title} shape`}
                        onClick={() => onEdit("Buttons")}
                      >
                        <MoreVertical
                          className="h-4 w-4 opacity-60"
                          aria-hidden
                        />
                      </button>
                    </>
                  ) : (
                    <>
                      <a
                        href={
                          link.platform === "whatsapp"
                            ? normalizeWhatsAppUrl(link.url)
                            : link.url
                        }
                        target="_blank"
                        rel="noopener noreferrer"
                        onClick={() => {
                          void trackLinkClick(link.id).catch(() => {});
                        }}
                        aria-label={link.title}
                        className="flex min-w-0 flex-1 items-center gap-2"
                        style={{
                          color: fontStyle.fillColor,
                          fontFamily: fontStyle.fontFamily,
                          fontWeight:
                            FONT_WEIGHT_CSS[fontStyle.weight ?? "regular"],
                          fontStyle: fontStyle.italic ? "italic" : "normal",
                          textDecoration: fontStyle.underline
                            ? "underline"
                            : "none",
                        }}
                      >
                        <span className="flex h-5 w-5 shrink-0 items-center justify-center">
                          {link.icon_link ? (
                            <img
                              src={link.icon_link}
                              alt=""
                              className="h-6 w-6 max-w-none object-cover"
                            />
                          ) : (
                            getPlatformIcon(link.platform, "text-[17px]")
                          )}
                        </span>
                        <span className="truncate text-[0.88rem] md:text-[12px] ">
                          {link.title}
                        </span>
                      </a>
                      {onShareLink ? (
                        <button
                          type="button"
                          onClick={() => onShareLink(link)}
                          aria-label={`Share ${link.title}`}
                          className="ml-2 flex h-8 w-8 shrink-0 items-center justify-center border-l border-current/15 opacity-70 hover:opacity-100"
                        >
                          <MoreVertical className="h-4 w-4" aria-hidden />
                        </button>
                      ) : (
                        <MoreVertical
                          className="h-4 w-4 shrink-0 opacity-60"
                          aria-hidden
                        />
                      )}
                    </>
                  )}
                </div>
              ))}
            </div>
          ) : (
            <div className="flex h-full flex-col items-center justify-center text-center">
              <LinkIcon className="mb-2 h-8 w-8 text-neutral-400" />
              <p className="text-xs font-medium text-neutral-500">
                No links added yet
              </p>
            </div>
          )}
        </div>
      </div>
      <Dialog open={isBioOpen} onOpenChange={setIsBioOpen}>
        <DialogContent
          className="max-h-[80vh] overflow-y-auto sm:max-w-md"
          onClick={(event) => event.stopPropagation()}
        >
          <DialogHeader>
            <DialogTitle>Bio</DialogTitle>
            <DialogDescription className="whitespace-pre-wrap break-words w-[80%] text-left text-sm leading-6 [overflow-wrap:anywhere]">
              {profile.bio}
            </DialogDescription>
          </DialogHeader>
        </DialogContent>
      </Dialog>
    </div>
  );
}
