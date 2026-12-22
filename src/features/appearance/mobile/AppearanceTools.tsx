import { createPortal } from "react-dom";
import { useEffect, useRef, useState } from "react";
import {
  Check,
  Italic,
  Pipette,
  Underline,
  Upload,
  UserRound,
  X,
} from "lucide-react";
import { getPlatformIcon } from "@/shared/components/PlatformIcon";
import { toast } from "@/shared/lib/toast";
import { ColorPicker } from "../components/ColorPicker";
import { ThemeSelector } from "../components/ThemeSelector";
import { FONT_OPTIONS, themePreviewStyle } from "../lib";
import SharpEdgeIcon from "/icons/sharpedge.svg";
import CurvedEdgeIcon from "/icons/curvededge.svg";
import RoundEdgeIcon from "/icons/roundedge.svg";
import ShadowNoneIcon from "/icons/tabler_shadowoff.svg";
import ShadowIcon from "/icons/tabler_shadow.svg";
import ShadowHardIcon from "/icons/tablerhard.svg";
import type { WallpaperConfig } from "../types";
import type { Editor } from "./useMobileDraft";

import type { Tool } from "./useMobileDraft";
type Props = { editor: Editor };
const SUGGESTED_COLORS = [
  "#8B5E2B",
  "#77716B",
  "#E0CB00",
  "#C9783E",
  "#C99A56",
  "#A9A39B",
  "#827A00",
  "#7B4526",
  "#FFFFFF",
  "#000000",
];
const gradients = [
  ["#FFC68C", "#C7B0FE"],
  ["#B5F5F6", "#628BF7"],
  ["#D9FA96", "#39BFA9"],
  ["#FFB9C9", "#F15068"],
];
type Hsv = [number, number, number];
type PickerPosition = { left: number; top: number; width: number };

function hexToHsv(hex: string): Hsv {
  const clean = hex.replace("#", "");
  const r = parseInt(clean.slice(0, 2), 16) / 255;
  const g = parseInt(clean.slice(2, 4), 16) / 255;
  const b = parseInt(clean.slice(4, 6), 16) / 255;
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const delta = max - min;
  let hue = 0;
  if (delta) {
    if (max === r) hue = ((g - b) / delta) % 6;
    else if (max === g) hue = (b - r) / delta + 2;
    else hue = (r - g) / delta + 4;
  }
  hue = (hue * 60 + 360) % 360;
  return [hue, max ? delta / max : 0, max];
}

function hsvToHex([hue, saturation, brightness]: Hsv): string {
  const h = ((hue % 360) + 360) % 360;
  const chroma = brightness * saturation;
  const x = chroma * (1 - Math.abs(((h / 60) % 2) - 1));
  const offset = brightness - chroma;
  const rgb =
    h < 60
      ? [chroma, x, 0]
      : h < 120
        ? [x, chroma, 0]
        : h < 180
          ? [0, chroma, x]
          : h < 240
            ? [0, x, chroma]
            : h < 300
              ? [x, 0, chroma]
              : [chroma, 0, x];
  return (
    "#" +
    rgb
      .map((channel) =>
        Math.round((channel + offset) * 255)
          .toString(16)
          .padStart(2, "0"),
      )
      .join("")
      .toUpperCase()
  );
}
function gradient(a: string, b: string): WallpaperConfig {
  return {
    type: "gradient",
    backgroundColor: [
      { color: a, amount: 0.5 },
      { color: b, amount: 1 },
    ],
  };
}
function Choices<T extends string>({
  items,
  value,
  onPick,
}: {
  items: readonly T[];
  value: string;
  onPick: (item: T) => void;
}) {
  return (
    <div className="ab-segments">
      {items.map((item) => (
        <button
          key={item}
          aria-pressed={item === value}
          onClick={() => onPick(item)}
        >
          {item}
        </button>
      ))}
    </div>
  );
}
function Color({
  label,
  value,
  onPick,
  onClear,
}: {
  label: string;
  value: string;
  onPick: (color: string) => void;
  onClear?: () => void;
}) {
  const empty = !value || value === "transparent";
  return (
    <fieldset className="ab-swatches-field">
      <legend className="sr-only">{label}</legend>
      <div className="ab-swatch-title">
        <span>{label}</span>
      </div>
      <ColorPicker
        value={empty ? null : value}
        allowNone={!!onClear}
        onChange={(c) => (c ? onPick(c) : onClear?.())}
      />
    </fieldset>
  );
}

function ColorValue({
  label,
  value,
  onPick,
  onClear,
}: {
  label: string;
  value: string;
  onPick: (color: string) => void;
  onClear?: () => void;
}) {
  const color = /^#[\da-f]{6}$/i.test(value) ? value : null;
  const startingColor = color ?? "#FFFFFF";
  const trigger = useRef<HTMLButtonElement>(null);
  const [open, setOpen] = useState(false);
  const [hex, setHex] = useState(startingColor);
  const [hsv, setHsv] = useState<Hsv>(() => hexToHsv(startingColor));
  const [position, setPosition] = useState<PickerPosition>({
    left: 12,
    top: 12,
    width: 320,
  });
  const supportsEyeDropper =
    typeof window !== "undefined" && "EyeDropper" in window;

  useEffect(() => {
    const nextColor = color ?? "#FFFFFF";
    setHex(nextColor);
    setHsv(hexToHsv(nextColor));
  }, [color]);

  useEffect(() => {
    if (!open) return;
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setOpen(false);
        trigger.current?.focus();
      }
    };
    document.addEventListener("keydown", closeOnEscape);
    return () => document.removeEventListener("keydown", closeOnEscape);
  }, [open]);

  function closePicker() {
    setOpen(false);
    trigger.current?.focus();
  }

  function updateColor(next: Hsv) {
    setHsv(next);
    const nextHex = hsvToHex(next);
    setHex(nextHex);
    onPick(nextHex);
  }

  function updatePlane(clientX: number, clientY: number, rect: DOMRect) {
    const saturation = Math.min(
      1,
      Math.max(0, (clientX - rect.left) / rect.width),
    );
    const brightness =
      1 - Math.min(1, Math.max(0, (clientY - rect.top) / rect.height));
    updateColor([hsv[0], saturation, brightness]);
  }

  async function pickFromScreen() {
    const EyeDropper = (
      window as Window & {
        EyeDropper?: new () => {
          open: () => Promise<{ sRGBHex: string }>;
        };
      }
    ).EyeDropper;
    if (!EyeDropper) return;
    try {
      const result = await new EyeDropper().open();
      updateColor(hexToHsv(result.sRGBHex));
    } catch (error) {
      if (!(error instanceof DOMException && error.name === "AbortError"))
        toast.error("Could not sample a color");
    }
  }

  function openPicker(button: HTMLButtonElement) {
    const rect = button.getBoundingClientRect();
    const width = Math.min(360, window.innerWidth - 24);
    const height = Math.min(450, window.innerHeight - 24);
    const left = Math.max(
      12,
      Math.min(
        rect.left + (rect.width - width) / 2,
        window.innerWidth - width - 12,
      ),
    );
    const below = rect.bottom + 8;
    const top =
      below + height <= window.innerHeight - 12
        ? below
        : Math.max(12, rect.top - height - 8);
    setPosition({ left, top, width });
    setOpen(true);
  }

  return (
    <>
      <div className="ab-color-setting">
        <span className="ab-color-setting-label">{label}</span>
        <div className="ab-color-setting-control">
          <button
            ref={trigger}
            type="button"
            className="ab-color-value"
            aria-haspopup="dialog"
            aria-expanded={open}
            aria-label={`Choose ${label} color`}
            onClick={(event) => openPicker(event.currentTarget)}
          >
            <span
              className="ab-color-chip"
              style={{ backgroundColor: color ?? "transparent" }}
            />
            <span className="ab-color-value-text">
              {color?.toUpperCase() ?? "None"}
            </span>
          </button>
          {onClear && color && (
            <button
              type="button"
              className="ab-color-clear"
              aria-label={`Clear ${label}`}
              onClick={onClear}
            >
              <X size={16} />
            </button>
          )}
        </div>
      </div>
      {open &&
        createPortal(
          <>
            <button
              type="button"
              className="ab-color-picker-backdrop"
              tabIndex={-1}
              aria-label="Close color picker"
              onClick={closePicker}
            />
            <section
              className="ab-color-picker-popover"
              role="dialog"
              aria-modal="true"
              aria-label={`${label} color picker`}
              style={{
                left: position.left,
                top: position.top,
                width: position.width,
              }}
            >
              <div
                className="ab-color-plane"
                role="slider"
                aria-label="Saturation and brightness"
                aria-valuetext={hex}
                aria-valuenow={Math.round(hsv[1] * 100)}
                aria-valuemin={0}
                aria-valuemax={100}
                tabIndex={0}
                style={{ backgroundColor: `hsl(${hsv[0]} 100% 50%)` }}
                onPointerDown={(event) => {
                  event.currentTarget.setPointerCapture(event.pointerId);
                  updatePlane(
                    event.clientX,
                    event.clientY,
                    event.currentTarget.getBoundingClientRect(),
                  );
                }}
                onPointerMove={(event) => {
                  if (event.buttons !== 1) return;
                  updatePlane(
                    event.clientX,
                    event.clientY,
                    event.currentTarget.getBoundingClientRect(),
                  );
                }}
                onKeyDown={(event) => {
                  const step = event.shiftKey ? 0.1 : 0.02;
                  if (event.key === "ArrowLeft")
                    updateColor([hsv[0], Math.max(0, hsv[1] - step), hsv[2]]);
                  else if (event.key === "ArrowRight")
                    updateColor([hsv[0], Math.min(1, hsv[1] + step), hsv[2]]);
                  else if (event.key === "ArrowUp")
                    updateColor([hsv[0], hsv[1], Math.min(1, hsv[2] + step)]);
                  else if (event.key === "ArrowDown")
                    updateColor([hsv[0], hsv[1], Math.max(0, hsv[2] - step)]);
                  else return;
                  event.preventDefault();
                }}
              >
                <span className="ab-color-plane-white" />
                <span className="ab-color-plane-black" />
                <span
                  className="ab-color-plane-cursor"
                  style={{
                    left: `${hsv[1] * 100}%`,
                    top: `${(1 - hsv[2]) * 100}%`,
                  }}
                />
              </div>
              <input
                className="ab-color-hue"
                type="range"
                min={0}
                max={359}
                value={hsv[0]}
                aria-label="Hue"
                onChange={(event) =>
                  updateColor([Number(event.target.value), hsv[1], hsv[2]])
                }
              />
              <div className="ab-color-picker-fields">
                <input
                  type="text"
                  aria-label={`${label} hex value`}
                  value={hex}
                  maxLength={7}
                  spellCheck={false}
                  onChange={(event) => {
                    const next = event.target.value.toUpperCase();
                    setHex(next);
                    if (/^#?[\da-f]{6}$/i.test(next)) {
                      const normalized = next.startsWith("#")
                        ? next
                        : `#${next}`;
                      updateColor(hexToHsv(normalized));
                      setHex(normalized);
                    }
                  }}
                  onBlur={() => setHex(hsvToHex(hsv))}
                />
                <button
                  type="button"
                  aria-label="Pick color from screen"
                  title={
                    supportsEyeDropper
                      ? "Pick color from screen"
                      : "Screen color picker unavailable"
                  }
                  disabled={!supportsEyeDropper}
                  onClick={() => void pickFromScreen()}
                >
                  <Pipette size={21} />
                </button>
              </div>
              <div className="ab-color-suggestions">
                <h3>Suggested</h3>
                <div>
                  {SUGGESTED_COLORS.map((suggested) => (
                    <button
                      key={suggested}
                      type="button"
                      aria-label={`Use ${suggested}`}
                      title={suggested}
                      style={{ backgroundColor: suggested }}
                      className={
                        suggested === "#FFFFFF" ? "is-light" : undefined
                      }
                      onClick={() => updateColor(hexToHsv(suggested))}
                    />
                  ))}
                </div>
              </div>
            </section>
          </>,
          document.body,
        )}
    </>
  );
}

function ButtonColors({ editor }: Props) {
  const { corner } = editor.draft;
  const patch = (fields: Partial<typeof corner>, key?: string) =>
    editor.edit({ corner: { ...corner, ...fields } }, key);
  return (
    <>
      <Color
        label="Fill color"
        value={corner.opacity === 0 ? "" : (corner.fillColor ?? "#331400")}
        onClear={() => patch({ opacity: 0 })}
        onPick={(fillColor) =>
          patch(
            { fillColor, ...(corner.opacity === 0 ? { opacity: 1 } : {}) },
            "fill",
          )
        }
      />
      <Color
        label="Border color"
        value={corner.strokeColor ?? ""}
        onClear={() => patch({ strokeColor: null })}
        onPick={(strokeColor) => patch({ strokeColor }, "border")}
      />
    </>
  );
}
function ImageField({
  editor,
  kind,
}: Props & { kind: "avatar" | "wallpaper" }) {
  return (
    <label className="ab-upload">
      <Upload size={17} />
      {kind === "avatar" ? "Change photo" : "Upload wallpaper"}
      <input
        className="sr-only"
        type="file"
        aria-label={kind === "avatar" ? "Change photo" : "Upload wallpaper"}
        accept="image/*"
        onChange={(e) => {
          const file = e.currentTarget.files?.[0];
          if (file) editor.stage(file, kind);
          e.currentTarget.value = "";
        }}
      />
    </label>
  );
}
function Header({ editor }: Props) {
  const { profile, links } = editor.draft;
  return (
    <>
      <div className="ab-row">
        <span className="ab-photo">
          {profile.avatarUrl ? (
            <img src={profile.avatarUrl} alt="" />
          ) : (
            <UserRound />
          )}
        </span>
        <ImageField editor={editor} kind="avatar" />
      </div>
      {(["displayName", "bio", "location"] as const).map((field) => (
        <label className="ab-field" key={field}>
          {
            { displayName: "Display name", bio: "Bio", location: "Location" }[
              field
            ]
          }
          <input
            value={profile[field]}
            maxLength={
              field === "bio" ? 30 : field === "displayName" ? 100 : undefined
            }
            onChange={(e) =>
              editor.edit(
                { profile: { ...profile, [field]: e.target.value } },
                field,
              )
            }
          />
        </label>
      ))}
      {!!links.length && (
        <>
          <h3>Link visibility</h3>
          <p>
            Turning off a link also hides it on your public profile after you
            save.
          </p>
          {links.map((link) => (
            <label key={link.id} className="ab-row">
              {getPlatformIcon(link.platform, "text-xl")}
              <span className="truncate">{link.title}</span>
              <input
                type="checkbox"
                checked={link.isVisible}
                onChange={() =>
                  editor.edit({
                    links: links.map((item) =>
                      item.id === link.id
                        ? { ...item, isVisible: !item.isVisible }
                        : item,
                    ),
                  })
                }
              />
            </label>
          ))}
        </>
      )}
    </>
  );
}

function Buttons({ editor }: Props) {
  const { corner } = editor.draft;
  const shapes = [
    { type: "sharp", icon: SharpEdgeIcon },
    { type: "curved", icon: CurvedEdgeIcon },
    { type: "round", icon: RoundEdgeIcon },
  ] as const;
  const shadows = [
    { type: "none", icon: ShadowNoneIcon },
    { type: "soft", icon: ShadowIcon },
    { type: "hard", icon: ShadowHardIcon },
  ] as const;
  return (
    <>
      <h3>Shape</h3>
      <div className="ab-cards ab-option-icons">
        {shapes.map(({ type, icon }) => (
          <button
            key={type}
            aria-pressed={corner.type === type}
            onClick={() => editor.edit({ corner: { ...corner, type } })}
          >
            <img
              src={icon}
              alt=""
              className="h-4 w-4 object-contain brightness-0 dark:invert"
            />
            {type}
          </button>
        ))}
      </div>
      <h3>Shadow</h3>
      <div className="ab-cards ab-option-icons">
        {shadows.map(({ type, icon }) => (
          <button
            key={type}
            aria-pressed={(corner.shadow ?? "none") === type}
            onClick={() => editor.edit({ corner: { ...corner, shadow: type } })}
          >
            <img
              src={icon}
              alt=""
              className="h-4 w-4 object-contain brightness-0 dark:invert"
            />
            {type}
          </button>
        ))}
      </div>
      <label className="ab-range">
        Opacity <span>{Math.round((corner.opacity ?? 1) * 100)}%</span>
        <input
          type="range"
          min={0}
          max={100}
          value={Math.round((corner.opacity ?? 1) * 100)}
          onChange={(e) =>
            editor.edit(
              { corner: { ...corner, opacity: Number(e.target.value) / 100 } },
              "opacity",
            )
          }
        />
      </label>
      <ButtonColors editor={editor} />
    </>
  );
}
function TextPanel({ editor }: Props) {
  const { font } = editor.draft;
  return (
    <>
      <h3>Font</h3>
      <div className="ab-cards ab-fonts">
        {FONT_OPTIONS.map((name) => (
          <button
            aria-label={name}
            key={name}
            aria-pressed={font.name === name}
            onClick={() => editor.edit({ font: { ...font, name } })}
          >
            <strong style={{ fontFamily: name }}>Aa</strong>
            {name}
          </button>
        ))}
      </div>
      <h3>Weight</h3>
      <Choices
        items={["regular", "medium", "semibold", "bold"] as const}
        value={font.weight ?? "regular"}
        onPick={(weight) => editor.edit({ font: { ...font, weight } })}
      />
      <div className="ab-row">
        <span>Style</span>
        <button
          aria-label="Italic"
          aria-pressed={!!font.italic}
          onClick={() =>
            editor.edit({ font: { ...font, italic: !font.italic } })
          }
        >
          <Italic size={19} />
        </button>
        <button
          aria-label="Underline"
          aria-pressed={!!font.underline}
          onClick={() =>
            editor.edit({ font: { ...font, underline: !font.underline } })
          }
        >
          <Underline size={19} />
        </button>
      </div>
      <Color
        label="Text color"
        value={font.fillColor ?? "#FFFFFF"}
        onPick={(fillColor) =>
          editor.edit({ font: { ...font, fillColor } }, "text")
        }
      />
    </>
  );
}
function Wallpaper({ editor }: Props) {
  const { wallpaper } = editor.draft;
  const [upload, setUpload] = useState<WallpaperConfig | null>(null);
  const mode =
    upload === wallpaper
      ? "image"
      : wallpaper.type === "fill"
        ? "solid"
        : wallpaper.type;
  const colors = Array.isArray(wallpaper.backgroundColor)
    ? wallpaper.backgroundColor.map((c) => c.color)
    : gradients[0];
  const [a, b] = [colors[0] ?? "#FFC68C", colors[1] ?? "#C7B0FE"];
  const solid =
    typeof wallpaper.backgroundColor === "string"
      ? wallpaper.backgroundColor
      : "#F9E2CE";
  return (
    <>
      <Choices
        items={["solid", "gradient", "image"] as const}
        value={mode}
        onPick={(type) => {
          setUpload(type === "image" ? wallpaper : null);
          if (
            type === "image" ||
            type === wallpaper.type ||
            (type === "solid" && wallpaper.type === "fill")
          )
            return;
          editor.edit({
            wallpaper:
              type === "solid"
                ? { type: "fill", backgroundColor: solid }
                : gradient(a, b),
          });
        }}
      />
      {mode === "image" ? (
        <>
          {wallpaper.type === "image" && (
            <div className="ab-sample" style={themePreviewStyle(wallpaper)} />
          )}
          <ImageField editor={editor} kind="wallpaper" />
          <p>Choose an image up to 5 MB. It uploads when you save.</p>
        </>
      ) : mode === "gradient" ? (
        <>
          <div className="ab-swatches">
            {gradients.map(([x, y], index) => (
              <button
                key={x}
                aria-pressed={x === a && y === b}
                aria-label={["Sunset", "Ocean", "Mint", "Rose"][index]}
                style={themePreviewStyle(gradient(x, y))}
                onClick={() => editor.edit({ wallpaper: gradient(x, y) })}
              >
                {x === a && y === b && <Check />}
              </button>
            ))}
          </div>
          <h3>Gradient colors</h3>
          <div
            className="ab-gradient"
            style={{ background: `linear-gradient(to right,${a},${b})` }}
          />
          <Color
            label="Top"
            value={a}
            onPick={(color) =>
              editor.edit({ wallpaper: gradient(color, b) }, "top")
            }
          />
          <Color
            label="Bottom"
            value={b}
            onPick={(color) =>
              editor.edit({ wallpaper: gradient(a, color) }, "bottom")
            }
          />
        </>
      ) : (
        <>
          <div className="ab-sample" style={{ backgroundColor: solid }} />
          <Color
            label="Background"
            value={solid}
            onPick={(color) =>
              editor.edit(
                { wallpaper: { type: "fill", backgroundColor: color } },
                "solid",
              )
            }
          />
        </>
      )}
    </>
  );
}
function Colors({ editor }: Props) {
  const { font, corner, wallpaper } = editor.draft;
  const backgroundColor = Array.isArray(wallpaper.backgroundColor)
    ? wallpaper.backgroundColor[0]?.color ?? "#FFFFFF"
    : wallpaper.backgroundColor ?? "#FFFFFF";
  return (
    <div className="ab-color-settings">
      <ColorValue
        label="Background"
        value={backgroundColor}
        onPick={(color) =>
          editor.edit(
            { wallpaper: { type: "fill", backgroundColor: color } },
            "background",
          )
        }
      />
      <ColorValue
        label="Buttons"
        value={corner.fillColor ?? "#331400"}
        onPick={(fillColor) =>
          editor.edit(
            {
              corner: {
                ...corner,
                fillColor,
                ...(corner.opacity === 0 ? { opacity: 1 } : {}),
              },
            },
            "fill",
          )
        }
      />
      <ColorValue
        label="Text color"
        value={font.fillColor ?? "#FFFFFF"}
        onPick={(fillColor) =>
          editor.edit({ font: { ...font, fillColor } }, "text")
        }
      />
      <ColorValue
        label="Border"
        value={corner.strokeColor ?? ""}
        onClear={() =>
          editor.edit({ corner: { ...corner, strokeColor: null } }, "border")
        }
        onPick={(strokeColor) =>
          editor.edit({ corner: { ...corner, strokeColor } }, "border")
        }
      />
    </div>
  );
}
function Themes({ editor }: Props) {
  return (
    <div className="ab-gallery">
      <ThemeSelector
        selectedThemeId={editor.draft.theme}
        onSelect={(theme) =>
          editor.edit({
            font: theme.font_config,
            corner: theme.corner_config,
            wallpaper: theme.wallpaper_config,
            theme: theme.id,
          })
        }
      />
    </div>
  );
}
export function AppearanceTools({
  tool,
  editor,
  open,
}: Props & { tool: Tool; open: (tool: Tool) => void }) {
  const Panel = { Header, Themes, Wallpaper, Text: TextPanel, Buttons, Colors }[
    tool
  ];
  return <Panel editor={editor} open={open} />;
}
