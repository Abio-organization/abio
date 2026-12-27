import { useEffect, useRef, useState } from "react";
import { Link } from "@tanstack/react-router";
import { ChevronDown, Upload, Move } from "lucide-react";
import { useAuthStore } from "@/features/auth/store/auth-store";
import { getApiErrorMessage } from "@/shared/lib/api-error";
import {
  centre,
  pan,
  positionStyle,
  prepareArtwork,
  uploadDesign,
  type Position,
  type Artwork,
} from "./studioArtwork";
import { priceLabel } from "../store/storefront";
import { getProductPrice } from "../lib/pricing";
import type { Product } from "../types";
import { SaveProduct } from "./ProductCard";
import { PurchasePanel } from "./PurchasePanel";

function StudioCard({
  tone,
  artwork,
  position,
  onMove,
  disabled,
}: {
  tone: string;
  artwork?: string;
  position: Position;
  onMove: (position: Position) => void;
  disabled: boolean;
}) {
  const card = useRef<HTMLDivElement>(null);
  const drag = useRef<{ x: number; y: number; position: Position } | undefined>(undefined);

  return (
    <div
      ref={card}
      className="custom-card relative aspect-[1.586] w-[79.8%] -rotate-7 overflow-hidden rounded-[4%/6.34%] shadow-lg"
      style={{
        backgroundColor: tone,
        touchAction: artwork && !disabled ? "none" : undefined,
      }}
      onPointerDown={(event) => {
        if (!artwork || disabled) return;
        event.currentTarget.setPointerCapture(event.pointerId);
        drag.current = { x: event.clientX, y: event.clientY, position };
      }}
      onPointerMove={(event) => {
        if (!drag.current || !artwork || disabled) return;
        const rect = card.current?.getBoundingClientRect();
        if (!rect) return;
        const image = card.current?.querySelector("img");
        const naturalWidth =
          image instanceof HTMLImageElement ? image.naturalWidth : 0;
        const naturalHeight =
          image instanceof HTMLImageElement ? image.naturalHeight : 0;
        const displayedWidth = rect.width;
        const displayedHeight = rect.height;
        const overflow = {
          x: naturalWidth
            ? Math.max(
                0,
                displayedWidth -
                  (naturalHeight / naturalWidth) * displayedHeight,
              )
            : 0,
          y: naturalHeight
            ? Math.max(
                0,
                displayedHeight -
                  (naturalWidth / naturalHeight) * displayedWidth,
              )
            : 0,
        };
        onMove(
          pan(
            drag.current.position,
            event.clientX - drag.current.x,
            event.clientY - drag.current.y,
            overflow,
          ),
        );
      }}
      onPointerUp={(event) => {
        if (event.currentTarget.hasPointerCapture(event.pointerId)) {
          event.currentTarget.releasePointerCapture(event.pointerId);
        }
        drag.current = undefined;
      }}
      onPointerCancel={() => {
        drag.current = undefined;
      }}
    >
      {artwork && (
        <img
          src={artwork}
          alt="Card artwork preview"
          draggable={false}
          className="absolute inset-0 size-full object-cover select-none"
          style={{ objectPosition: positionStyle(position) }}
        />
      )}
      <svg
        aria-hidden="true"
        viewBox="0 0 1586 1000"
        className="absolute inset-0 size-full"
        fill="none"
        stroke={
          artwork
            ? "#ffffff"
            : tone === "#f7f7f5" || tone === "#ffd559"
              ? "#101010"
              : "#ffffff"
        }
        strokeLinecap="round"
      >
        <g transform="translate(98 98) scale(2.5)" strokeWidth="4.2">
          <circle cx="6" cy="26" r="2.3" stroke="none" fill="currentColor" />
          <path d="M15 18Q21 26 15 34M24 10Q36 26 24 42M33 3Q51 26 33 49" />
        </g>
        <g transform="translate(1369 760)">
          <rect x="1.6" y="1.6" width="116" height="139" strokeWidth="3.2" />
          <path
            d="M23 115L55 29H64L96 115M33 89H86"
            strokeWidth="8"
            strokeLinecap="butt"
            strokeLinejoin="round"
          />
        </g>
      </svg>
    </div>
  );
}

type StudioProps = {
  products: Product[];
  loading?: boolean;
  retry?: () => void;
  onAdded?: () => void;
};

function useArtwork() {
  const signedIn = useAuthStore((state) => state.isAuthenticated);
  const [local, setLocal] = useState<Artwork>();
  const [choice, setChoice] = useState<Artwork>();
  const [enabled, setEnabled] = useState(false);
  const [positions, setPositions] = useState<Record<string, Position>>({});
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const pending = useRef(0);
  const uploaded = useRef(new Map<string, string>());
  const position = choice ? (positions[choice.src] ?? choice.initial) : centre;

  useEffect(
    () => () => {
      pending.current += 1;
    },
    [],
  );
  useEffect(
    () => () => {
      if (local) URL.revokeObjectURL(local.src);
    },
    [local],
  );

  function select(item: Artwork) {
    setChoice(item);
    setEnabled(true);
    setError("");
  }
  function move(p: Position) {
    if (!choice) return;
    setPositions((previous) => ({ ...previous, [choice.src]: p }));
  }
  function remove() {
    pending.current += 1;
    setEnabled(false);
    setLocal(undefined);
    setChoice(undefined);
    setPositions({});
    setError("");
    setBusy(false);
    uploaded.current.clear();
  }
  async function choose(file: File) {
    const ticket = ++pending.current;
    setBusy(true);
    setError("");
    try {
      const art = await prepareArtwork(file);
      if (ticket !== pending.current) {
        URL.revokeObjectURL(art.src);
        return;
      }
      setLocal(art);
      select(art);
      return true;
    } catch (cause) {
      if (ticket === pending.current)
        setError(getApiErrorMessage(cause, "Could not open your image."));
    } finally {
      if (ticket === pending.current) setBusy(false);
    }
  }
  async function save(finish: string) {
    if (!choice) throw new Error("Upload artwork before saving.");
    const { src } = choice;
    const key = JSON.stringify([src, position.x, position.y, finish]);
    const saved = uploaded.current.get(key);
    if (saved) return saved;
    setError("");
    try {
      const url = await uploadDesign(src, position, finish);
      uploaded.current.set(key, url);
      return url;
    } catch (cause) {
      const message = getApiErrorMessage(
        cause,
        "Could not upload artwork. Please try again.",
      );
      setError(message);
      throw new Error(message, { cause });
    }
  }
  return {
    signedIn,
    local,
    choice,
    position,
    enabled,
    setEnabled,
    move,
    select,
    choose,
    remove,
    save,
    busy,
    error,
  };
}

export function AcardStudio({
  products,
  loading,
  retry,
  onAdded,
}: StudioProps) {
  const [selected, setSelected] = useState("");
  const product = products.find((item) => item.id === selected) ?? products[0];
  const preview = product?.metadata?.preview;
  const [name, setName] = useState("");
  const [notes, setNotes] = useState("");
  const [face, setFace] = useState(0);
  const art = useArtwork();
  const locked = art.busy;
  const chooseFile = (file: File) => {
    if (locked) return;
    void art.choose(file).then((ok) => {
      if (ok) setFace(1);
    });
  };
  const reset = () => {
    art.remove();
    setFace(0);
    setNotes("");
    setName("");
  };
  const fallback = preview?.defaultColor;
  const tone =
    fallback && /^#[0-9a-f]{6}$/i.test(fallback)
      ? fallback.toLowerCase()
      : "#161616";
  const photos = (product?.defaultGallery ?? [product?.defaultImage]).filter(
    (src): src is string => Boolean(src),
  );
  const views = [
    { kind: "design", label: "Default card", src: "" },
    { kind: "design", label: "With artwork", src: "" },
    ...(preview?.enabled && preview.backOverlayUrl
      ? [{ kind: "back", label: "Back", src: preview.backOverlayUrl }]
      : []),
    ...photos.map((src, i) => ({
      kind: "photo",
      label: "Photo " + (i + 1),
      src,
    })),
  ];
  const view = views[face] ?? views[0];

  const cardName = product?.name.trim();
  const price = product && priceLabel(getProductPrice(product));

  return (
    <section
      aria-label="Custom NFC card"
      className="@container"
      aria-busy={locked}
      onPaste={(event) => {
        const file = event.clipboardData.files[0];
        if (file) {
          event.preventDefault();
          chooseFile(file);
        }
      }}
      onDragOver={(event) => {
        if (event.dataTransfer.types.includes("Files")) event.preventDefault();
      }}
      onDrop={(event) => {
        const file = event.dataTransfer.files[0];
        if (file) {
          event.preventDefault();
          chooseFile(file);
        }
      }}
    >
      <div className="grid grid-cols-1 items-start gap-6 @3xl:grid-cols-[minmax(0,1.2fr)_minmax(0,0.92fr)] @3xl:gap-[6.5cqw]">
        <div className="top-(--head) z-10 min-w-0 bg-(--bg) [@media(min-height:640px)]:sticky @3xl:top-[calc(var(--head)+1rem)]">
          <div className="relative isolate grid grid-cols-1 h-[min(69cqw,33svh)] w-full place-items-center overflow-hidden bg-[#efefef] [container-type:size] dark:bg-(--pale) @3xl:aspect-[1.065] @3xl:h-auto @3xl:max-h-[max(26rem,calc(100svh-var(--head)-6rem))] [&_.custom-card]:w-[min(79.8%,120cqh)]! [&_.heart]:right-2! [&_.heart]:top-2! @3xl:[&_.heart]:right-4! @3xl:[&_.heart]:top-4!">
            {view.kind === "design" ? (
              <StudioCard
                tone={tone}
                artwork={art.enabled ? art.choice?.src : undefined}
                position={art.position}
                onMove={art.move}
                disabled={locked}
              />
            ) : view.kind === "back" ? (
              <div
                className="relative aspect-[1.586] w-[min(79.8%,120cqh)] -rotate-7 overflow-hidden rounded-[4%/6.34%] shadow-lg"
                style={{ backgroundColor: tone }}
              >
                <img
                  alt="Back of card"
                  src={view.src}
                  className="absolute inset-0 size-full object-contain"
                />
              </div>
            ) : (
              <img
                className="absolute inset-0 size-full object-contain p-6"
                alt={cardName + " · " + view.label}
                src={view.src}
              />
            )}
            {product && <SaveProduct product={product} />}
          </div>
          <div className="flex min-w-0 items-center justify-between gap-3 border-b border-(--line)">
            <div
              role="group"
              aria-label="Product views"
              className="flex min-w-0 gap-4 overflow-x-auto [scrollbar-width:none] @3xl:gap-6"
            >
              {views.map((item, i) => (
                <button
                  key={item.label}
                  type="button"
                  aria-pressed={view === item}
                  disabled={locked}
                  onClick={() => {
                    setFace(i);
                    if (item.kind === "design") art.setEnabled(i === 1);
                  }}
                  className="relative min-h-12! shrink-0 text-sm! font-medium! aria-pressed:font-bold! aria-pressed:after:absolute aria-pressed:after:inset-x-0 aria-pressed:after:bottom-0 aria-pressed:after:h-[3px] aria-pressed:after:bg-current focus-visible:outline-offset-[-3px]!"
                >
                  {item.label}
                </button>
              ))}
            </div>
            {art.enabled && view.kind === "design" && (
              <span className="hidden shrink-0 items-center gap-1 text-sm text-(--grey)! @min-[330px]:inline-flex">
                <Move className="size-4" aria-hidden="true" />
                Drag to position
              </span>
            )}
          </div>
        </div>

        <div className="@container itemText min-w-0 pt-0! @3xl:pt-3!">
          <div className="mb-3 flex items-center justify-between gap-4">
            <div className="text-xs font-bold tracking-[0.1em] text-(--grey)! uppercase">
              Custom studio
            </div>
            <button
              type="button"
              onClick={reset}
              disabled={locked}
              className="-my-3 text-sm!"
            >
              Reset
            </button>
          </div>
          <h1 className="font-display! text-[9.7cqw] leading-none! font-extrabold tracking-normal! uppercase">
            Acard Studio
          </h1>
          {product && (
            <div
              className="mt-5 text-2xl font-bold tracking-tight"
              aria-live="polite"
            >
              {price}
            </div>
          )}
          <p className="mt-5! max-w-[52ch] text-base! text-(--grey)!">
            Choose a finish or cover the card with your artwork. The NFC symbol
            and Abio logo stay in place.
          </p>
          <fieldset
            disabled={locked}
            className="mt-6 grid border-0 p-0 min-w-0 grid-cols-1 gap-5 [&_input]:scroll-mt-[calc(var(--head)+34svh+4rem)] [&_textarea]:scroll-mt-[calc(var(--head)+34svh+4rem)]"
          >
            {products.length > 1 ? (
              <label className="field">
                Card
                <span className="select">
                  <select
                    value={product?.id}
                    onChange={(e) => {
                      setSelected(e.target.value);
                      setFace(art.enabled ? 1 : 0);
                    }}
                    disabled={art.busy}
                  >
                    {products.map((item) => (
                      <option key={item.id} value={item.id}>
                        {item.name}
                      </option>
                    ))}
                  </select>
                  <ChevronDown
                    className="ic pointer-events-none"
                    aria-hidden="true"
                  />
                </span>
              </label>
            ) : (
              cardName &&
              !["acard studio", "custom nfc card"].includes(
                cardName.toLowerCase(),
              ) && (
                <div className="font-bold [overflow-wrap:anywhere]">
                  {cardName}
                </div>
              )
            )}
            <label className="field">
              <span className="flex flex-wrap items-center justify-between gap-x-3">
                Name or username{" "}
                <small className="font-medium text-(--grey)!">
                  Order details only
                </small>
              </span>
              <input
                aria-label="Name or username"
                type="text"
                placeholder="Your name"
                autoComplete="off"
                value={name}
                maxLength={80}
                onChange={(e) => {
                  setName(e.target.value);
                }}
              />
            </label>
            <div className="grid min-w-0 grid-cols-1 gap-1">
              <label className="upload hover:bg-(--pale) has-disabled:opacity-60">
                <Upload className="ic" aria-hidden="true" />
                <span>
                  {art.busy
                    ? "Opening artwork…"
                    : art.local
                      ? "Replace artwork"
                      : "Upload your artwork"}
                </span>
                <input
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  disabled={art.busy}
                  className="h-full!"
                  onChange={(e) => {
                    const file = e.currentTarget.files?.[0];
                    e.currentTarget.value = "";
                    if (file) chooseFile(file);
                  }}
                />
              </label>
              <small className="text-(--grey)!">
                PNG, JPG or WebP · Up to 5 MB.{" "}
                {art.enabled
                  ? "Your crop is uploaded when you add the card to your bag or buy it."
                  : "Artwork fills the entire card."}
              </small>
              {art.error && (
                <div role="alert" className="text-sm font-bold">
                  {art.error}
                </div>
              )}
              {art.enabled && (
                <div className="flex flex-wrap items-center justify-between gap-x-4">
                  <button
                    type="button"
                    className="link"
                    onClick={() => {
                      art.remove();
                      setFace(0);
                    }}
                  >
                    Remove artwork
                  </button>
                  <button
                    type="button"
                    className="text-sm! text-(--grey)!"
                    onClick={() => {
                      art.move(centre);
                      setFace(1);
                    }}
                  >
                    Centre image
                  </button>
                </div>
              )}
              {art.enabled && !art.signedIn && product && (
                <div role="status" className="text-sm">
                  <Link className="link" to="/auth/sign-in">
                    Sign in
                  </Link>{" "}
                  to order a card with artwork.{" "}
                  {art.local && "Select your file again after signing in."}
                </div>
              )}
            </div>
            <label className="field">
              Print instructions (optional)
              <textarea
                rows={3}
                value={notes}
                maxLength={1000}
                placeholder="Anything we should know?"
                onChange={(e) => setNotes(e.target.value)}
              />
            </label>
          </fieldset>
          {product ? (
            <PurchasePanel
              key={product.id}
              product={product}
              onAdded={onAdded}
              blocked={art.busy || (art.enabled && !art.signedIn)}
              design={{
                customUsername: name.trim() || undefined,
                preferredColor: tone,
                instructions: notes.trim() || undefined,
              }}
            />
          ) : (
            <div
              className="mt-6 border-t border-(--line) py-5 text-sm"
              role="status"
            >
              {loading ? (
                "Checking card availability…"
              ) : retry ? (
                <>
                  Preview only. We couldn’t load the catalogue.{" "}
                  <button type="button" className="link" onClick={retry}>
                    Try again
                  </button>
                </>
              ) : (
                "Preview only. No custom cards are available to order right now."
              )}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
