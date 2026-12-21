import {
  animate,
  motion,
  useMotionValue,
  useReducedMotion,
} from "framer-motion";
import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type PointerEvent,
} from "react";
import { Link } from "@tanstack/react-router";
import { ChevronLeft, Redo2, Undo2, UserRound } from "lucide-react";
import { useGetAllLinks } from "@/features/links/hooks/use-links";
import { useCurrentUser } from "@/features/auth/hooks/use-auth";
import { PhoneDisplay } from "@/shared/components/PhoneDisplay";
import { Loader } from "@/shared/components/loader";
import { toast } from "@/shared/lib/toast";
import { useGetSettings } from "../hooks/use-settings";
import {
  cornerConfigToButtonStyle,
  ensureGoogleFontsLoaded,
  fontConfigToFontStyle,
  themePreviewStyle,
  wallpaperToSelectedTheme,
} from "../lib";
import {
  initialDraft,
  useMobileDraft,
  tools,
  type Tool,
  type Draft,
} from "./useMobileDraft";
import { AppearanceTools } from "./AppearanceTools";
import "./mobile-appearance.css";

// Vibration is progressive enhancement. Visual feedback works without it.
function tick(duration = 8) {
  if (
    !navigator.vibrate ||
    window.matchMedia("(prefers-reduced-motion: reduce)").matches
  )
    return;
  try {
    navigator.vibrate(duration);
  } catch {
    /* Embedding policies can disable vibration. */
  }
}

type Props = { onDirty: (value: boolean) => void };
export function MobileAppearance({ onDirty }: Props) {
  const settings = useGetSettings();
  const user = useCurrentUser();
  const links = useGetAllLinks();
  const profile = user.data?.profile;
  if (!settings.data || !user.data || !profile || !links.data) {
    const failed =
      settings.isError ||
      user.isError ||
      links.isError ||
      (!settings.isPending && !user.isPending && !links.isPending);
    return (
      <div className="ab-editor ab-loading">
        {failed ? (
          <>
            <p>Could not load your profile and appearance.</p>
            <button
              className="ab-save"
              onClick={() => {
                void settings.refetch();
                void user.refetch();
                void links.refetch();
              }}
            >
              Retry
            </button>
            <Link to="/dashboard">Back to dashboard</Link>
          </>
        ) : (
          <Loader />
        )}
      </div>
    );
  }
  const initial = initialDraft(
    settings.data,
    {
      displayName: user.data.name ?? "",
      bio: profile.bio ?? "",
      location: profile.location ?? "",
      username: profile.username ?? "",
      avatarUrl: profile.avatarUrl ?? null,
      isVerified: user.data.isVerified,
    },
    links.data,
  );
  return <Workspace key={profile.id} initial={initial} onDirty={onDirty} />;
}

function Workspace({ initial, onDirty }: Props & { initial: Draft }) {
  const editor = useMobileDraft(initial);
  const { dirty, busy, draft } = editor;
  const { profile, wallpaper, corner, font } = draft;
  const [tool, setTool] = useState<Tool | null>(null);
  const [expanded, setExpanded] = useState(false);
  const [panel, setPanel] = useState<Tool | null>(null);
  const root = useRef<HTMLDivElement>(null);
  const sheet = useRef<HTMLElement>(null);

  const reduced = useReducedMotion();
  const height = useMotionValue(0);
  const drag = useRef<{
    id: number;
    y: number;
    height: number;
    start: number;
  } | null>(null);
  const [available, setAvailable] = useState(() => window.innerHeight);
  const half = Math.round(available * (available < 650 ? 0.5 : 0.47));
  const full = Math.round(available * 0.79);
  const destination = tool ? (expanded ? full : half) : 0;
  const [snap, setSnap] = useState(0);
  useLayoutEffect(() => {
    const el = root.current;
    if (!el) return;
    const observer = new ResizeObserver(() => setAvailable(el.clientHeight));
    observer.observe(el);
    return () => observer.disconnect();
  }, []);
  useLayoutEffect(() => {
    drag.current = null;
    const controls = animate(height, destination, {
      ...(reduced
        ? { duration: 0 }
        : {
            type: "spring" as const,
            stiffness: 300,
            damping: 36,
            mass: 1.1,
            restDelta: 0.4,
          }),
      onComplete: () => {
        if (!destination) setPanel(null);
      },
    });
    return () => controls.stop();
  }, [height, destination, reduced, snap, tool]);
  function finishDrag(e: PointerEvent<HTMLDivElement>, cancelled = false) {
    const gesture = drag.current;
    if (!gesture || gesture.id !== e.pointerId) return;
    drag.current = null;
    const dy = e.clientY - gesture.y;
    const speed = dy / Math.max(1, e.timeStamp - gesture.start);
    if (!cancelled) {
      if (Math.abs(dy) < 7) setExpanded((v) => !v);
      else if (
        dy > 0 &&
        (height.get() < half * 0.61 ||
          (dy > 42 && speed > 1.4) ||
          (!expanded && dy > 68) ||
          (expanded && dy > full - half + 55))
      )
        open(null);
      else if (Math.abs(dy) > 32 || Math.abs(speed) > 0.45) setExpanded(dy < 0);
      tick(10);
    }
    setSnap((n) => n + 1);
  }
  const buttonStyle = cornerConfigToButtonStyle(corner);
  useEffect(() => {
    onDirty(dirty || busy);
  }, [onDirty, dirty, busy]);
  useEffect(() => {
    ensureGoogleFontsLoaded();
    const viewport = window.visualViewport;
    const resize = () => {
      if (root.current && viewport) {
        root.current.style.height = viewport.height + "px";
        root.current.style.top = viewport.offsetTop + "px";
      }
    };
    resize();
    viewport?.addEventListener("resize", resize);
    viewport?.addEventListener("scroll", resize);
    return () => {
      viewport?.removeEventListener("resize", resize);
      viewport?.removeEventListener("scroll", resize);
    };
  }, []);
  useEffect(() => {
    if (tool) {
      sheet.current?.focus({ preventScroll: true });
      const preview = root.current?.querySelector(".ab-phone");
      if (!preview) return;
      // If the keyboard or expanded drawer leaves very little room, keep
      // the relevant part of the original preview in view.
      const align = () => {
        preview.scrollTop = tool === "Header" ? 0 : preview.scrollHeight;
      };
      align();
      const observer = new ResizeObserver(align);
      observer.observe(preview);
      return () => observer.disconnect();
    }
  }, [tool]);
  function open(next: Tool | null) {
    if (next) setPanel(next);
    setExpanded(false);
    setTool(next);
  }
  async function share() {
    const url = new URL(
      "/" + encodeURIComponent(profile.username),
      location.origin,
    ).href;
    try {
      if (navigator.share) await navigator.share({ url });
      else {
        await navigator.clipboard.writeText(url);
        toast.success("Public profile link copied");
      }
    } catch (error) {
      if (!(error instanceof DOMException && error.name === "AbortError"))
        toast.error("Could not share this profile");
    }
  }
  const background = themePreviewStyle(wallpaper);
  return (
    <div
      className="ab-editor"
      ref={root}
      aria-busy={busy}
      onClickCapture={(event) => {
        const target = event.target as HTMLElement;
        const button = target.closest(
          "button, a, input[type=checkbox],input[type=color]",
        );
        if (button && !button.closest(".ab-handle"))
          tick(button.classList.contains("ab-save") ? 16 : 8);
      }}
      onKeyDown={(e) => {
        if (e.key === "Escape") open(null);
        if (
          (e.metaKey || e.ctrlKey) &&
          !["INPUT", "TEXTAREA"].includes((e.target as HTMLElement).tagName)
        ) {
          const key = e.key.toLowerCase();
          if (key === "z" || key === "y") {
            e.preventDefault();
            editor.history(key === "y" || e.shiftKey);
          }
        }
      }}
    >
      <header className="ab-bar">
        <Link to="/dashboard" aria-label="Back to dashboard">
          <ChevronLeft size={23} />
        </Link>
        <h1>Appearance</h1>
        <button
          aria-label="Undo"
          disabled={!editor.canUndo || busy}
          onClick={() => editor.history(false)}
        >
          <Undo2 size={21} />
        </button>
        <button
          aria-label="Redo"
          disabled={!editor.canRedo || busy}
          onClick={() => editor.history(true)}
        >
          <Redo2 size={21} />
        </button>
        <button
          className="ab-save"
          disabled={!dirty || busy}
          onClick={() => void editor.save()}
        >
          {busy ? "Saving…" : "Save"}
        </button>
      </header>
      <PhoneDisplay
        profile={profile}
        links={draft.links}
        buttonStyle={buttonStyle}
        fontStyle={fontConfigToFontStyle(font)}
        selectedTheme={wallpaperToSelectedTheme(wallpaper)}
        fullBleed
        className="ab-phone"
        profileHeaderClassName="ab-profile"
        contentClassName="ab-links"
        onEdit={open}
        onShareProfile={profile.username ? share : undefined}
      />
      <motion.div className="ab-dock" style={{ height }}>
        <nav
          inert={!!tool}
          className="ab-toolbar"
          aria-label="Appearance tools"
        >
          {tools.map((item) => (
            <button aria-label={item} key={item} onClick={() => open(item)}>
              <span
                className="ab-icon"
                style={
                  item === "Themes" || item === "Wallpaper"
                    ? background
                    : undefined
                }
              >
                {item === "Themes" && (
                  <>
                    <b
                      style={{
                        color: font.fillColor,
                        background: buttonStyle.backgroundColor,
                        fontFamily: font.name,
                      }}
                    >
                      Aa
                    </b>
                    <i
                      style={{
                        background: buttonStyle.backgroundColor,
                      }}
                    />
                  </>
                )}
                {item === "Header" &&
                  (profile.avatarUrl ? (
                    <img src={profile.avatarUrl} alt="" />
                  ) : (
                    <UserRound size={22} />
                  ))}
                {item === "Text" && (
                  <strong style={{ fontFamily: font.name }}>Aa</strong>
                )}
                {item === "Buttons" &&
                  [0, 1].map((i) => (
                    <i
                      key={i}
                      style={{
                        background: buttonStyle.backgroundColor,
                      }}
                    />
                  ))}
                {item === "Colors" && (
                  <span className="ab-pair">
                    <i style={{ background: buttonStyle.backgroundColor }} />
                    <i style={{ background: font.fillColor }} />
                  </span>
                )}
              </span>
              {item}
            </button>
          ))}
        </nav>
        {panel && (
          <motion.section
            style={{ height }}
            initial={{ opacity: 0, y: 10 }}
            animate={tool ? { opacity: 1, y: 0 } : { opacity: 0, y: 10 }}
            transition={
              reduced
                ? { duration: 0 }
                : {
                    opacity: { duration: 0.38, ease: "easeOut" },
                    y: { duration: 0.44, ease: [0.22, 1, 0.36, 1] },
                  }
            }
            inert={!tool}
            tabIndex={-1}
            ref={sheet}
            className="ab-sheet"
            data-expanded={expanded}
            aria-label={panel + " settings"}
          >
            <div
              className="ab-grip"
              onPointerDown={(e) => {
                if (
                  !e.isPrimary ||
                  e.button !== 0 ||
                  (e.target as HTMLElement).closest(".ab-done")
                )
                  return;
                height.stop();
                drag.current = {
                  id: e.pointerId,
                  y: e.clientY,
                  height: height.get(),
                  start: e.timeStamp,
                };
                e.currentTarget.setPointerCapture(e.pointerId);
              }}
              onPointerMove={(e) => {
                const gesture = drag.current;
                if (gesture?.id !== e.pointerId) return;
                const next = gesture.height + gesture.y - e.clientY;
                height.set(
                  Math.max(
                    0,
                    Math.min(
                      full + 12,
                      next > full ? full + (next - full) * 0.14 : next,
                    ),
                  ),
                );
              }}
              onPointerUp={(e) => finishDrag(e)}
              onPointerCancel={(e) => finishDrag(e, true)}
              onLostPointerCapture={(e) => finishDrag(e, true)}
            >
              <button
                className="ab-handle"
                aria-label={expanded ? "Collapse settings" : "Expand settings"}
                aria-expanded={expanded}
                onClick={(e) => {
                  if (e.detail === 0) {
                    tick();
                    setExpanded((v) => !v);
                  }
                }}
              />
              <h2>{panel}</h2>
              <button className="ab-done" onClick={() => open(null)}>
                Done
              </button>
            </div>
            <div
              className="ab-body"
              key={panel}
              inert={busy}
              onFocus={(e) => {
                if (
                  e.target instanceof HTMLInputElement &&
                  e.target.type === "text"
                ) {
                  setExpanded(true);
                  const field = e.target;
                  setTimeout(() => {
                    if (document.activeElement === field)
                      field.scrollIntoView({ block: "nearest" });
                  }, 320);
                }
              }}
            >
              <AppearanceTools tool={panel} editor={editor} open={open} />
            </div>
          </motion.section>
        )}
      </motion.div>
    </div>
  );
}
