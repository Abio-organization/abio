import { toast } from "@/shared/lib/toast";
import { useState } from "react";
import { Check, Italic, Underline, Upload, UserRound } from "lucide-react";
import { getPlatformIcon } from "@/shared/components/PlatformIcon";
import { ColorPicker } from "../components/ColorPicker";
import { ThemeSelector } from "../components/ThemeSelector";
import { FONT_OPTIONS, themePreviewStyle } from "../lib";
import type { WallpaperConfig } from "../types";
import type { Editor } from "./useMobileDraft";

import type { Tool } from "./useMobileDraft";
type Props = { editor: Editor };
const gradients = [
  ["#FFC68C", "#C7B0FE"],
  ["#B5F5F6", "#628BF7"],
  ["#D9FA96", "#39BFA9"],
  ["#FFB9C9", "#F15068"],
];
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
  const [editing, setEditing] = useState<string | null>(null);
  const empty = !value || value === "transparent";
  return (
    <fieldset className="ab-swatches-field">
      <legend className="sr-only">{label}</legend>
      <div className="ab-swatch-title">
        <span>{label}</span>
        <input
          className="ab-hex"
          aria-label={label + " hex"}
          maxLength={7}
          value={editing ?? (empty ? "None" : value.toUpperCase())}
          autoComplete="off"
          spellCheck={false}
          onFocus={(e) => e.target.select()}
          onKeyDown={(e) => {
            if (e.key === "Enter") e.currentTarget.blur();
          }}
          onBlur={() => {
            if (editing !== null && !/^#?[0-9a-f]{6}$/i.test(editing))
              toast.warning(
                "Use six hex digits. The last valid color was kept.",
              );
            setEditing(null);
          }}
          onChange={(e) => {
            const text = e.target.value;
            setEditing(text);
            if (/^#?[a-f0-9]{6}$/i.test(text))
              onPick("#" + text.replace("#", ""));
          }}
        />
      </div>
      <ColorPicker
        value={empty ? null : value}
        allowNone={!!onClear}
        onChange={(c) => (c ? onPick(c) : onClear?.())}
      />
    </fieldset>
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
  return (
    <>
      <h3>Shape</h3>
      <div className="ab-cards">
        {(["sharp", "curved", "round"] as const).map((type) => (
          <button
            key={type}
            aria-pressed={corner.type === type}
            onClick={() => editor.edit({ corner: { ...corner, type } })}
          >
            <i
              style={{
                borderRadius: type === "round" ? 99 : type === "curved" ? 8 : 0,
              }}
            />
            {type}
          </button>
        ))}
      </div>
      <h3>Shadow</h3>
      <Choices
        items={["none", "soft", "hard"] as const}
        value={corner.shadow ?? "none"}
        onPick={(shadow) => editor.edit({ corner: { ...corner, shadow } })}
      />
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
function Colors({ editor, open }: Props & { open: (tool: Tool) => void }) {
  const { font, wallpaper } = editor.draft;
  return (
    <>
      <Color
        label="Text color"
        value={font.fillColor ?? "#FFFFFF"}
        onPick={(fillColor) =>
          editor.edit({ font: { ...font, fillColor } }, "text")
        }
      />
      <ButtonColors editor={editor} />
      <button className="ab-row" onClick={() => open("Wallpaper")}>
        <span>Wallpaper</span>
        <i className="ab-color" style={themePreviewStyle(wallpaper)} />
        {wallpaper.type === "fill" ? "Solid" : wallpaper.type} ›
      </button>
    </>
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
