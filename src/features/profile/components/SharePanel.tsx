import { QRCodeCanvas } from "qrcode.react";
import { useBlocker, useNavigate, Link } from "@tanstack/react-router";
import {
  Bell,
  Copy,
  CreditCard,
  Eye,
  LogOut,
  MoreHorizontal,
  Moon,
  QrCode,
  Settings as SettingsIcon,
  Share2,
  Sun,
  UserRound,
  ChevronLeft,
} from "lucide-react";
import { useEffect, useRef, useState } from "react";
import {
  FaFacebook,
  FaInstagram,
  FaPinterest,
  FaWhatsapp,
  FaXTwitter,
} from "react-icons/fa6";

import { Dialog as PreviewDialog } from "@base-ui/react/dialog";
import { ensureGoogleFontsLoaded } from "@/features/appearance/lib";
import { PhoneDisplay } from "@/shared/components/PhoneDisplay";
import { useAuthUser } from "@/features/auth";
import { useLogout } from "@/features/auth/hooks/use-auth";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/shared/components/ui/dialog";
import { Button } from "@/shared/components/ui/button";
import { usePhoneDisplayProps } from "@/shared/hooks/usePhoneDisplayProps";
import { useTheme } from "@/shared/hooks/use-theme";
import { toast } from "@/shared/lib/toast";

interface SharePanelProps {
  username: string | null;
}

export function SharePanel({ username }: SharePanelProps) {
  const navigate = useNavigate();
  const user = useAuthUser();
  const logoutMutation = useLogout();
  const { theme, toggleTheme } = useTheme();
  const [isQrOpen, setIsQrOpen] = useState(false);
  const [isShareOpen, setIsShareOpen] = useState(false);
  const [isPreviewOpen, setIsPreviewOpen] = useState(false);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const accountMenuRef = useRef<HTMLDetailsElement>(null);
  const previewButton = useRef<HTMLButtonElement>(null);
  useBlocker({
    disabled: !isPreviewOpen,
    enableBeforeUnload: false,
    shouldBlockFn: ({ action }) => {
      if (action !== "BACK") return false;
      setIsPreviewOpen(false);
      return true;
    },
  });
  useEffect(() => {
    if (!isPreviewOpen) return;
    const desktop = window.matchMedia("(min-width: 1024px)");
    const close = () => {
      if (desktop.matches) setIsPreviewOpen(false);
    };
    desktop.addEventListener("change", close);
    return () => desktop.removeEventListener("change", close);
  }, [isPreviewOpen]);

  useEffect(() => {
    const handleDocumentClick = (event: MouseEvent) => {
      const menu = accountMenuRef.current;
      if (menu?.open && !menu.contains(event.target as Node)) {
        menu.open = false;
      }
    };

    document.addEventListener("click", handleDocumentClick, true);
    return () => {
      document.removeEventListener("click", handleDocumentClick, true);
    };
  }, []);

  const profileLink = username ? `${window.location.origin}/${username}` : null;
  const displayName =
    user?.name?.trim() || user?.email?.split("@")[0] || "Your account";

  const handleLogout = () => {
    logoutMutation.mutate(undefined, {
      onSuccess: () => navigate({ to: "/auth/sign-in" }),
    });
  };

  const handleCopy = async () => {
    if (!profileLink) return;
    try {
      await navigator.clipboard.writeText(profileLink);
      toast.success("Link copied to clipboard");
    } catch {
      toast.error("Failed to copy link");
    }
  };

  const handleShare = async () => {
    if (!profileLink) return;

    // Always open the custom dialog
    setIsShareOpen(true);
  };

  const handleDownloadQr = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const link = document.createElement("a");
    link.download = `abio-qr-${username}.png`;
    link.href = canvas.toDataURL("image/png");
    link.click();
  };

  const openShareUrl = (url: string) =>
    window.open(url, "_blank", "noopener,noreferrer");

  return (
    <>
      <div className="ml-auto flex w-fit max-w-full min-w-0 items-center gap-3">
        <button
          type="button"
          onClick={() => setIsQrOpen(true)}
          disabled={!profileLink}
          className="hidden md:flex h-11 w-11 items-center justify-center border shadow-lg border-[#331400]/15 text-[#331400] hover:bg-[#331400]/5 disabled:opacity-40 dark:border-[#F5EEE4]/15 dark:text-[#F5EEE4]"
        >
          <QrCode className="h-5 w-5" />
        </button>
        <button
          type="button"
          ref={previewButton}
          aria-label="Preview"
          aria-haspopup="dialog"
          aria-expanded={isPreviewOpen}
          onClick={() => {
            pulse();
            setIsPreviewOpen(true);
          }}
          disabled={!profileLink}
          className="flex h-10 lg:hidden w-10 items-center justify-center border shadow-lg border-[#331400]/15 text-[#331400] hover:bg-[#331400]/5 disabled:opacity-40 dark:border-[#F5EEE4]/15 dark:text-[#F5EEE4]"
        >
          <Eye className="h-5 w-5" />
        </button>
        <button
          type="button"
          onClick={handleCopy}
          disabled={!profileLink}
          className="md:flex hidden  h-11 w-11 items-center justify-center border shadow-lg border-[#331400]/15 text-[#331400] hover:bg-[#331400]/5 disabled:opacity-40 dark:border-[#F5EEE4]/15 dark:text-[#F5EEE4]"
        >
          <Copy className="h-5 w-5" />
        </button>
        <button
          type="button"
          onClick={handleShare}
          disabled={!profileLink}
          className="flex lg:h-11 h-10 w-10 lg:w-11 items-center justify-center border shadow-lg border-[#331400]/15 text-[#331400] hover:bg-[#331400]/5 disabled:opacity-40 dark:border-[#F5EEE4]/15 dark:text-[#F5EEE4]"
        >
          <Share2 className="h-5 w-5" />
        </button>
        <details ref={accountMenuRef} className="group relative md:hidden">
          <summary className="flex h-10 w-10 cursor-pointer list-none items-center justify-center border border-[#331400]/15 text-[#331400] shadow-lg marker:hidden hover:bg-[#331400]/5 dark:border-[#F5EEE4]/15 dark:text-[#F5EEE4] dark:hover:bg-white/5 [&::-webkit-details-marker]:hidden">
            <MoreHorizontal className="h-5 w-5" aria-hidden="true" />
            <span className="sr-only">Open account menu</span>
          </summary>
          <div className="absolute right-0 top-full z-50 mt-2 max-h-[80vh] w-64 max-w-[calc(100vw-1rem)] overflow-y-auto border border-[#331400]/15 bg-white text-left text-[#331400] shadow-xl dark:border-[#F5EEE4]/15 dark:bg-[#20160f] dark:text-[#F5EEE4]">
            <div className="border-b border-[#331400]/10 px-4 py-3 dark:border-[#F5EEE4]/10">
              <p className="truncate text-sm font-semibold">{displayName}</p>
              <p className="truncate text-xs text-[#331400]/55 dark:text-[#F5EEE4]/55">
                {user?.email}
              </p>
            </div>
            <nav aria-label="Account menu" className="py-1">
              <Link
                to="/dashboard"
                onClick={(event) =>
                  event.currentTarget
                    .closest("details")
                    ?.removeAttribute("open")
                }
                className="flex items-center gap-3 px-4 py-3 text-sm hover:bg-[#331400]/5 dark:hover:bg-white/5"
              >
                <UserRound className="h-4 w-4" /> Profile
              </Link>
              <Link
                to="/dashboard/settings"
                search={{ section: "notifications" }}
                onClick={(event) =>
                  event.currentTarget
                    .closest("details")
                    ?.removeAttribute("open")
                }
                className="flex items-center gap-3 px-4 py-3 text-sm hover:bg-[#331400]/5 dark:hover:bg-white/5"
              >
                <Bell className="h-4 w-4" /> Notifications
              </Link>
              <Link
                to="/orders"
                onClick={(event) =>
                  event.currentTarget
                    .closest("details")
                    ?.removeAttribute("open")
                }
                className="flex items-center gap-3 px-4 py-3 text-sm hover:bg-[#331400]/5 dark:hover:bg-white/5"
              >
                <CreditCard className="h-4 w-4" /> Purchase
              </Link>
              <Link
                to="/dashboard/settings"
                search={{ section: "account" }}
                onClick={(event) =>
                  event.currentTarget
                    .closest("details")
                    ?.removeAttribute("open")
                }
                className="flex items-center gap-3 border-t border-[#331400]/10 px-4 py-3 text-sm hover:bg-[#331400]/5 dark:border-[#F5EEE4]/10 dark:hover:bg-white/5"
              >
                <SettingsIcon className="h-4 w-4" /> Account Settings
              </Link>
              <button
                type="button"
                onClick={toggleTheme}
                className="flex w-full items-center gap-3 border-t border-[#331400]/10 px-4 py-3 text-left text-sm hover:bg-[#331400]/5 dark:border-[#F5EEE4]/10 dark:hover:bg-white/5"
              >
                {theme === "dark" ? (
                  <Sun className="h-4 w-4" />
                ) : (
                  <Moon className="h-4 w-4" />
                )}
                {theme === "dark"
                  ? "Switch to light mode"
                  : "Switch to dark mode"}
              </button>
              <button
                type="button"
                onClick={(event) => {
                  event.currentTarget
                    .closest("details")
                    ?.removeAttribute("open");
                  handleLogout();
                }}
                disabled={logoutMutation.isPending}
                className="flex w-full items-center gap-3 border-t border-[#331400]/10 px-4 py-3 text-left text-sm text-red-600 hover:bg-red-500/5 disabled:opacity-50 dark:border-[#F5EEE4]/10 dark:text-red-400"
              >
                <LogOut className="h-4 w-4" />
                {logoutMutation.isPending ? "Signing out…" : "Sign Out"}
              </button>
            </nav>
          </div>
        </details>
        {profileLink && (
          <span
            className="hidden min-w-0 flex-1 truncate text-sm cursor-pointer sm:block"
            onClick={() => window.open(profileLink, "_blank")}
          >
            <span className="text-red-500">{window.location.origin}</span>
            <span className="text-[#666464] dark:text-[#F5EEE4]/50">
              /{username}
            </span>
          </span>
        )}
      </div>

      {profileLink && (
        <PreviewDialog.Root
          open={isPreviewOpen}
          onOpenChange={setIsPreviewOpen}
        >
          <PreviewDialog.Portal>
            <PreviewDialog.Popup
              finalFocus={previewButton}
              className="abio-live-preview fixed inset-0 z-50 flex h-dvh w-full flex-col overflow-hidden bg-white text-black outline-none dark:bg-black dark:text-white"
            >
              <MobilePreview
                address={profileLink}
                close={() => setIsPreviewOpen(false)}
              />
            </PreviewDialog.Popup>
          </PreviewDialog.Portal>
        </PreviewDialog.Root>
      )}

      <Dialog open={isQrOpen} onOpenChange={setIsQrOpen}>
        <DialogContent>
          <DialogHeader className="text-center">
            <DialogTitle>Here is your code!!!</DialogTitle>
            <DialogDescription>
              This is your unique code for another person to scan
            </DialogDescription>
          </DialogHeader>
          <div className="flex flex-col items-center gap-4 py-2">
            {profileLink && (
              <QRCodeCanvas
                ref={canvasRef}
                value={profileLink}
                size={150}
                level="H"
                bgColor="#ffffff"
                fgColor="#000000"
              />
            )}
            <Button
              onClick={handleDownloadQr}
              className="shadow-[4px_4px_0px_0px_#000000] w-full h-10 bg-[#FED45C] text-[#331400] hover:bg-[#FED45C]/90"
            >
              Download
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      <Dialog open={isShareOpen} onOpenChange={setIsShareOpen}>
        <DialogContent className="p-0 overflow-hidden sm:max-w-md">
          <div className="w-full">
            <div className="p-6 border-b border-gray-100 dark:border-[#F5EEE4]/10">
              <DialogHeader className="text-center px-10">
                <DialogTitle className="text-2xl font-bold mb-2 text-gray-900 dark:text-[#F5EEE4]">
                  Share Your Profile
                </DialogTitle>

                <DialogDescription className="text-sm text-gray-500 dark:text-[#F5EEE4]/60">
                  Abio is more effective when you connect with friends!
                </DialogDescription>
              </DialogHeader>

              <div className="mt-6">
                <p className="text-sm font-medium text-gray-700 dark:text-[#F5EEE4]/80 mb-2">
                  Share your link
                </p>

                <div className="flex items-center gap-2 bg-gray-50 dark:bg-[#F5EEE4]/5 border border-gray-200 dark:border-[#F5EEE4]/10 p-3">
                  <input
                    readOnly
                    value={profileLink || ""}
                    className="bg-transparent w-full text-sm text-gray-800 dark:text-[#F5EEE4] outline-none truncate"
                  />

                  <button
                    type="button"
                    onClick={handleCopy}
                    disabled={!profileLink}
                    aria-label="Copy profile link"
                    className="flex-shrink-0 p-2 hover:bg-gray-200 dark:hover:bg-[#F5EEE4]/10 transition-colors"
                  >
                    <Copy className="w-4 h-4 text-[#331400] dark:text-[#F5EEE4]" />
                  </button>
                </div>
              </div>
            </div>

            <div className="p-6">
              <p className="text-sm font-medium text-gray-700 dark:text-[#F5EEE4]/80 mb-4">
                Share to
              </p>

              <div className="grid grid-cols-5 gap-6">
                {/* WhatsApp */}
                <button
                  type="button"
                  onClick={() =>
                    profileLink &&
                    openShareUrl(
                      `https://wa.me/?text=${encodeURIComponent(profileLink)}`,
                    )
                  }
                  className="flex flex-col items-center gap-2 group"
                >
                  <div className="w-12 h-12 bg-green-50 flex items-center justify-center group-hover:scale-110 transition-transform">
                    <FaWhatsapp className="w-5 h-5 text-green-600" />
                  </div>

                  <span className="text-xs font-medium text-gray-600 dark:text-[#F5EEE4]/70">
                    WhatsApp
                  </span>
                </button>

                {/* X */}
                <button
                  type="button"
                  onClick={() =>
                    profileLink &&
                    openShareUrl(
                      `https://twitter.com/intent/tweet?url=${encodeURIComponent(
                        profileLink,
                      )}`,
                    )
                  }
                  className="flex flex-col items-center gap-2 group"
                >
                  <div className="w-12 h-12 bg-gray-100 dark:bg-[#F5EEE4]/10 flex items-center justify-center group-hover:scale-110 transition-transform">
                    <FaXTwitter className="w-5 h-5 text-black dark:text-[#F5EEE4]" />
                  </div>

                  <span className="text-xs font-medium text-gray-600 dark:text-[#F5EEE4]/70">
                    X
                  </span>
                </button>

                {/* Facebook */}
                <button
                  type="button"
                  onClick={() =>
                    profileLink &&
                    openShareUrl(
                      `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(
                        profileLink,
                      )}`,
                    )
                  }
                  className="flex flex-col items-center gap-2 group"
                >
                  <div className="w-12 h-12 bg-blue-50 flex items-center justify-center group-hover:scale-110 transition-transform">
                    <FaFacebook className="w-5 h-5 text-blue-600" />
                  </div>

                  <span className="text-xs font-medium text-gray-600 dark:text-[#F5EEE4]/70">
                    Facebook
                  </span>
                </button>
                {/* instagram */}
                <button
                  type="button"
                  onClick={() =>
                    profileLink &&
                    openShareUrl(
                      `https://www.instagram.com/sharer.php?u=${encodeURIComponent(
                        profileLink,
                      )}`,
                    )
                  }
                  className="flex flex-col items-center gap-2 group"
                >
                  <div className="w-12 h-12 bg-pink-50 flex items-center justify-center group-hover:scale-110 transition-transform">
                    <FaInstagram className="w-5 h-5 text-pink-600" />
                  </div>

                  <span className="text-xs font-medium text-gray-600 dark:text-[#F5EEE4]/70">
                    Instagram
                  </span>
                </button>
                {/* pinterest */}
                <button
                  type="button"
                  onClick={() =>
                    profileLink &&
                    openShareUrl(
                      `https://www.pinterest.com/pin/create/button/?url=${encodeURIComponent(
                        profileLink,
                      )}`,
                    )
                  }
                  className="flex flex-col items-center gap-2 group"
                >
                  <div className="w-12 h-12 bg-red-50 flex items-center justify-center group-hover:scale-110 transition-transform">
                    <FaPinterest className="w-5 h-5 text-red-600" />
                  </div>

                  <span className="text-xs font-medium text-gray-600 dark:text-[#F5EEE4]/70">
                    Pinterest
                  </span>
                </button>
              </div>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}

function pulse() {
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  try {
    navigator.vibrate?.(8);
  } catch {
    /* Optional device feedback. */
  }
}

function MobilePreview({
  address,
  close,
}: {
  address: string;
  close: () => void;
}) {
  const phone = usePhoneDisplayProps();
  const { profile, links } = phone;
  const username = profile.username;
  const wallpaper =
    username === "ootn"
      ? "/themes/ootn.jpeg"
      : username === "dnabygaza"
        ? "/themes/theme7.jpg"
        : phone.selectedTheme;
  useEffect(() => {
    ensureGoogleFontsLoaded();
  }, []);
  async function share(url: string, title: string) {
    try {
      if (navigator.share) await navigator.share({ url, title });
      else {
        await navigator.clipboard.writeText(url);
        toast.success("Link copied");
      }
    } catch (error) {
      if (!(error instanceof DOMException && error.name === "AbortError"))
        toast.error("Unable to share this link");
    }
  }
  return (
    <>
      <style>{`
      .abio-live-preview{padding:env(safe-area-inset-top) env(safe-area-inset-right) 0 env(safe-area-inset-left);transition:transform .28s cubic-bezier(.2,.8,.2,1),opacity .2s}
      .abio-live-preview[data-starting-style],.abio-live-preview[data-ending-style]{transform:translateX(12%);opacity:0}
      .abio-live-preview[data-ending-style]{transition-duration:.16s}
      .abio-live-preview header button{transition:transform .14s;cursor:pointer}
      .abio-live-preview header button:active{transform:scale(.95)}
      .abio-live-preview .preview-profile{background:white;min-height:150px;padding-bottom:24px}
      .abio-live-preview .preview-profile>button{height:auto;max-width:100%}
      .abio-live-preview .preview-profile>.mb-2{margin-bottom:0}
      .abio-live-preview .preview-links{padding-bottom:calc(22px + env(safe-area-inset-bottom))}
      .abio-live-preview .preview-links a{min-height:32px}
      .abio-live-preview .preview-canvas>div:first-child{min-height:260px}
      .abio-live-preview .preview-canvas{overflow-y:auto;scrollbar-width:none}
      @media(prefers-reduced-motion:reduce){.abio-live-preview,.abio-live-preview header button{transition:none}}
    `}</style>
      <header className="relative z-10 flex shrink-0 items-center gap-3 border-b border-current/15 px-3 py-2">
        <button
          type="button"
          aria-label="Back to dashboard"
          className="grid size-11 place-items-center bg-current/5"
          onClick={() => {
            pulse();
            close();
          }}
        >
          <ChevronLeft size={23} />
        </button>
        <PreviewDialog.Title className="mr-auto text-xl font-bold tracking-tight">
          Preview
        </PreviewDialog.Title>
      </header>
      <PreviewDialog.Description className="sr-only">
        Preview your saved public profile.
      </PreviewDialog.Description>
      <PrivacyNotice />
      <div
        className="min-h-0 flex-1 bg-white"
        onClickCapture={(event) => {
          // Keep native link navigation while skipping PhoneDisplay's analytics handler.
          if ((event.target as HTMLElement).closest("a"))
            event.stopPropagation();
        }}
      >
        {phone.isLoading ? (
          <p role="status" className="p-8 text-center text-sm text-black">
            Loading preview…
          </p>
        ) : (
          <PhoneDisplay
            fullBleed
            className="preview-canvas h-full w-full shadow-[0_-4px_12px_rgba(0,0,0,0.12)]"
            profileHeaderClassName="preview-profile"
            contentClassName="preview-links"
            profile={
              username === "ootn"
                ? { ...profile, displayName: "one of those nights" }
                : profile
            }
            selectedTheme={wallpaper}
            fontStyle={phone.fontStyle}
            buttonStyle={phone.buttonStyle}
            links={links}
            onShareProfile={() => void share(address, profile.displayName)}
            onShareLink={(link) => void share(link.url, link.title)}
          />
        )}
      </div>
    </>
  );
}
function PrivacyNotice() {
  const user = useAuthUser();
  return user?.profile?.isPublic === false ? (
    <div role="status" className="border-b border-current/15 px-4 py-2 text-xs">
      Private profile · Visitors cannot see this page yet.
    </div>
  ) : null;
}
