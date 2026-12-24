import { validateImage, requireUploadedImage } from "@/shared/lib/image-upload";
import { getApiErrorMessage } from "@/shared/lib/api-error";
import { apiClient } from "@/shared/lib/api-client";
import { useAuthStore } from "@/features/auth/store/auth-store";
import { useNavigate } from "@tanstack/react-router";
import { useQueryClient } from "@tanstack/react-query";
import { StudioCard } from "./StoreHero";
import { SaveProduct, Swatches } from "./ProductCard";
import { useStoreSession, priceLabel } from "../store/storefront";
import {
  ChevronLeft,
  ChevronRight,
  Minus,
  Plus,
  X,
  Upload,
  Truck,
} from "lucide-react";
import { useEffect, useState } from "react";
import { toast } from "@/shared/lib/toast";

import { DELIVERY_SUMMARY } from "@/features/commerce/delivery";

import { getProductPrice } from "../lib/pricing";
import { addToCart, setCartLine } from "@/features/commerce/cart-actions";
import type { CartItem, Product } from "../types";

type Slide =
  | { kind: "image"; src: string }
  | { kind: "front" }
  | { kind: "back" };

function getGallery(product: Product, variantIdx: number): string[] {
  if (product.colors?.[variantIdx]?.gallery.length)
    return product.colors[variantIdx].gallery;
  return product.defaultGallery ?? [product.defaultImage];
}

export function ProductModal({
  product,
  onClose,
  inline = false,
  onAdded,
}: {
  product: Product;
  inline?: boolean;
  onAdded?: () => void;
  onClose: () => void;
}) {
  const navigate = useNavigate();
  const cache = useQueryClient();
  const [saving, setSaving] = useState(false);

  const chosen = useStoreSession((s) => s.variants[product.id]);
  const select = useStoreSession((s) => s.select);
  const variantIdx = Math.max(
    0,
    product.colors?.findIndex((c) => c.id === chosen) ?? 0,
  );
  const custom = product.type === "custom";
  const [imgIdx, setImgIdx] = useState(() =>
    custom && product.metadata?.preview?.enabled !== false
      ? getGallery(product, variantIdx).length
      : 0,
  );
  const [qty, setQty] = useState(1);

  const activeColor = product.colors?.[variantIdx];
  const price = getProductPrice(product, activeColor);
  const [customUsername, setCustomUsername] = useState("");
  const [preferredColor, setPreferredColor] = useState(
    product.metadata?.preview?.defaultColor ?? "#000000",
  );
  const [instructions, setInstructions] = useState("");
  const authenticated = useAuthStore((s) => s.isAuthenticated);
  const [artworkUrl, setArtworkUrl] = useState("");
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState("");
  const available =
    product.type === "custom" ||
    Boolean(activeColor && activeColor.stockQty > 0);
  const limit =
    product.type === "standard" ? Math.min(99, activeColor?.stockQty ?? 0) : 99;

  // Gallery = product images + (front, back) card faces when preview is enabled
  const preview = product.metadata?.preview;
  const faceColor = activeColor?.code ?? preferredColor;
  const slides: Slide[] = [
    ...getGallery(product, variantIdx).map(
      (src): Slide => ({ kind: "image", src }),
    ),
    ...(preview?.enabled || (custom && !preview)
      ? ([{ kind: "front" }, { kind: "back" }] as Slide[])
      : []),
  ];
  // A product with no photos still gets one placeholder slide.
  if (!slides.length) slides.push({ kind: "image", src: "" });
  const slide: Slide = slides[imgIdx] ?? slides[0];
  const frontIdx = slides.findIndex((s) => s.kind === "front");

  useEffect(() => {
    if (inline) return;
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleEsc);
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", handleEsc);
      document.body.style.overflow = "unset";
    };
  }, [onClose, inline]);

  const changeVariant = (i: number) => {
    const next = product.colors?.[i];
    if (next) select(product.id, next.id);
    setImgIdx(0);
    setQty(1);
  };

  const selection = (): CartItem => ({
    productId: product.id,
    variantId: activeColor?.id,
    colorName: activeColor?.name ?? null,
    quantity: Math.min(qty, limit),
    ...(product.type === "custom"
      ? {
          customUsername: customUsername.trim() || undefined,
          preferredColor,
          instructions: instructions.trim() || undefined,
          artworkUrl: artworkUrl || undefined,
        }
      : {}),
  });

  const handleAddToCart = async () => {
    if (!available || saving) return;
    setSaving(true);
    try {
      await addToCart(selection(), cache);
      onAdded?.();
      toast.success(`Added ${qty} × ${product.name} to cart`, {
        description: activeColor ? `Color: ${activeColor.name}` : undefined,
      });
    } catch (error) {
      toast.error(getApiErrorMessage(error, "Could not add to cart."));
    } finally {
      setSaving(false);
    }
  };

  // Buy now puts exactly this selection in the cart (never on top of an
  // earlier Add to cart) and goes straight to the one-page checkout.
  const handleBuyNow = async () => {
    if (!available || saving) return;
    setSaving(true);
    try {
      await setCartLine(selection(), cache);
      await navigate({ to: "/checkout" });
    } catch (error) {
      toast.error(getApiErrorMessage(error, "Could not start checkout."));
      setSaving(false);
    }
  };

  // Renders a slide either full-size (main frame) or as a small thumbnail
  const renderSlide = (s: Slide, mini = false) => {
    if (s.kind === "image") {
      return (
        <img
          src={s.src || "/icons/A.bio.svg"}
          alt={mini ? "" : product.name}
          className={
            mini
              ? "absolute inset-0 h-full w-full object-cover"
              : "absolute inset-0 h-full w-full object-contain p-8"
          }
        />
      );
    }

    const overlay =
      s.kind === "front" ? preview?.frontOverlayUrl : preview?.backOverlayUrl;

    if (s.kind === "front" && custom && !overlay)
      return (
        <StudioCard
          tone={preferredColor}
          name={customUsername}
          artwork={artworkUrl}
        />
      );
    if (mini) {
      return (
        <div
          className="absolute inset-0"
          style={{ backgroundColor: faceColor }}
        >
          {overlay && (
            <img
              src={overlay}
              alt=""
              className="absolute inset-0 h-full w-full object-contain"
            />
          )}
        </div>
      );
    }

    return (
      <div className="absolute inset-0 flex items-center justify-center p-6 md:p-8">
        <div
          className="relative aspect-[1.987] w-full max-w-md overflow-hidden shadow-lg"
          style={{ backgroundColor: faceColor }}
          aria-label={`${s.kind} card preview in ${faceColor}`}
        >
          {overlay && (
            <img
              src={overlay}
              alt={`${s.kind} artwork`}
              className="absolute inset-0 h-full w-full object-contain"
            />
          )}
          {s.kind === "front" && artworkUrl && (
            <img
              className="absolute inset-x-1/4 top-[18%] h-1/2 w-1/2 object-contain"
              src={artworkUrl}
              alt="Your artwork"
            />
          )}
          {s.kind === "front" && customUsername && (
            <span className="absolute bottom-3 left-3 max-w-[85%] truncate bg-black/65 px-2 py-1 text-sm text-white">
              {customUsername}
            </span>
          )}
          {!overlay && (
            <span className="absolute inset-0 flex items-center justify-center text-sm text-white mix-blend-difference">
              {s.kind === "front" ? product.name : "Back preview"}
            </span>
          )}
        </div>
      </div>
    );
  };

  const slideLabel = (s: Slide) =>
    s.kind === "front"
      ? "Front"
      : s.kind === "back"
        ? "Back"
        : (activeColor?.name ?? "Default");

  const revealFront = () => {
    if (frontIdx >= 0) setImgIdx(frontIdx);
  };
  const previewImage = slide.kind === "image";
  const content = (
    <div className={"detail" + (custom ? " is-studio" : "")}>
      <div className="custom-area">
        <div className="itemview">
          {renderSlide(slide)}
          <SaveProduct product={product} />
          {slides.length > 1 && (
            <>
              <button
                className="ico gallery-prev"
                aria-label="Previous image"
                onClick={() =>
                  setImgIdx((imgIdx + slides.length - 1) % slides.length)
                }
              >
                <ChevronLeft className="ic" />
              </button>
              <button
                className="ico gallery-next"
                aria-label="Next image"
                onClick={() => setImgIdx((imgIdx + 1) % slides.length)}
              >
                <ChevronRight className="ic" />
              </button>
            </>
          )}
        </div>
        {slides.length > 1 && (
          <div className="gallery-tabs">
            {slides.map((s, i) => (
              <button
                key={i}
                aria-pressed={imgIdx === i}
                className="thumb"
                aria-label={slideLabel(s) + " " + (i + 1)}
                onClick={() => setImgIdx(i)}
              >
                {s.kind === "image" ? renderSlide(s, true) : slideLabel(s)}
              </button>
            ))}
          </div>
        )}
      </div>
      <div className="itemText">
        <div className="overline">
          {product.badge ||
            product.tagline ||
            (custom ? "Custom studio" : "Ready-made")}
        </div>
        <h1 className="display">{product.name}</h1>
        <div className="item-price">{priceLabel(price)}</div>
        {product.description && <p>{product.description}</p>}
        {!!product.colors?.length && (
          <div className="group">
            <strong>Colour</strong> · {activeColor?.name}
            <Swatches
              colors={product.colors}
              value={activeColor?.id}
              choose={(c) => changeVariant(product.colors!.indexOf(c))}
            />
          </div>
        )}
        {custom && (
          <div className="group inputs" onChange={revealFront}>
            <label className="field">
              Name / username
              <input
                value={customUsername}
                maxLength={80}
                placeholder="Your name"
                onChange={(e) => setCustomUsername(e.target.value)}
              />
            </label>
            <div className="field">
              Preferred colour
              <div className="colour-row">
                {[
                  "#161616",
                  "#ffd559",
                  "#ff471e",
                  "#f1afc8",
                  "#f7f7f5",
                  "#2045da",
                ].map((tone) => (
                  <button
                    className={
                      "swatch" + (preferredColor === tone ? " chosen" : "")
                    }
                    key={tone}
                    aria-pressed={preferredColor === tone}
                    aria-label={"Choose " + tone}
                    onClick={() => {
                      setPreferredColor(tone);
                      revealFront();
                    }}
                  >
                    <i style={{ backgroundColor: tone }} />
                  </button>
                ))}
                <input
                  aria-label="Custom colour"
                  type="color"
                  value={preferredColor}
                  onChange={(e) => setPreferredColor(e.target.value)}
                />
              </div>
              <small>{preferredColor.toUpperCase()}</small>
            </div>
            <label className="upload">
              <Upload className="ic" />
              <span>Upload artwork (optional)</span>
              <input
                type="file"
                accept="image/*"
                disabled={!authenticated || uploading}
                onChange={async (e) => {
                  const file = e.target.files?.[0];
                  if (!file) return;
                  setUploading(true);
                  setUploadError("");
                  try {
                    validateImage(file);
                    const body = new FormData();
                    body.append("artwork", file);
                    const response = await apiClient.post(
                      "/cart/artwork",
                      body,
                    );
                    setArtworkUrl(requireUploadedImage(response.data.data.url));
                  } catch (error) {
                    setUploadError(
                      getApiErrorMessage(
                        error,
                        "Could not upload artwork. Please try again.",
                      ),
                    );
                  } finally {
                    setUploading(false);
                  }
                }}
              />
            </label>
            {!authenticated && <small>Sign in to upload custom artwork.</small>}
            {uploading && <p role="status">Uploading artwork…</p>}
            {uploadError && <p role="alert">{uploadError}</p>}
            {artworkUrl && (
              <div className="between">
                <img
                  src={artworkUrl}
                  alt="Uploaded artwork"
                  className="h-16 w-16 object-contain"
                />
                <button className="link" onClick={() => setArtworkUrl("")}>
                  Remove artwork
                </button>
              </div>
            )}
            <label className="field">
              Instructions
              <textarea
                maxLength={1000}
                value={instructions}
                onChange={(e) => setInstructions(e.target.value)}
                placeholder="Anything we should know?"
              />
            </label>
            {previewImage && frontIdx >= 0 && (
              <button className="link" onClick={revealFront}>
                Preview design
              </button>
            )}
          </div>
        )}
        <div className="buyrow">
          <div className="stepper" role="group" aria-label="Quantity">
            <button
              className="ico"
              disabled={qty <= 1 || saving}
              aria-label="Decrease quantity"
              onClick={() => setQty((q) => q - 1)}
            >
              <Minus className="ic" />
            </button>
            <span>{qty}</span>
            <button
              className="ico"
              disabled={qty >= limit || saving}
              aria-label="Increase quantity"
              onClick={() => setQty((q) => q + 1)}
            >
              <Plus className="ic" />
            </button>
          </div>
          <button
            className="cta yellow"
            disabled={!available || uploading || saving}
            onClick={() => void handleAddToCart()}
          >
            {available ? "Add to bag" : "Out of stock"}
          </button>
        </div>
        <button
          className="cta wide"
          disabled={!available || uploading || saving}
          onClick={() => void handleBuyNow()}
        >
          Buy now
        </button>
        <div className="row benefit">
          <Truck className="ic" />
          {DELIVERY_SUMMARY}
        </div>
        {!!product.features?.length && (
          <details open>
            <summary>
              Product details
              <Plus className="ic" />
            </summary>
            <ul>
              {product.features.map((feature) => (
                <li key={feature}>{feature}</li>
              ))}
            </ul>
          </details>
        )}
        <details>
          <summary>
            Delivery and payment
            <Plus className="ic" />
          </summary>
          <p>
            {custom && "Made to order. "}
            {DELIVERY_SUMMARY}. Secure payment by card or bank transfer through
            Bachs.
          </p>
        </details>
      </div>
    </div>
  );
  return inline ? (
    content
  ) : (
    <div
      className="ab-store product-modal"
      role="dialog"
      aria-modal="true"
      aria-label={product.name}
    >
      <button className="ico" onClick={onClose} aria-label="Close">
        <X className="ic" />
      </button>
      {content}
    </div>
  );
}
