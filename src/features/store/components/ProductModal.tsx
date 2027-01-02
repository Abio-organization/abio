import { ChevronLeft, ChevronRight, LockKeyhole, X } from "lucide-react";
import { useEffect, useState } from "react";
import { SaveProduct, Swatches } from "./ProductCard";
import { useStoreSession, priceLabel } from "../store/storefront";
import { accessFor, canOrder } from "../lib/product-access";
import { QuoteRequest } from "./QuoteRequest";
import { getProductPrice } from "../lib/pricing";
import type { Product } from "../types";
import { AcardStudio } from "./AcardStudio";
import { PurchasePanel } from "./PurchasePanel";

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

  const content =
    product.type === "custom" && canOrder(product) ? (
      <AcardStudio products={[product]} onAdded={onAdded} />
    ) : (
      <StandardProduct product={product} onAdded={onAdded} />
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

function StandardProduct({
  product,
  onAdded,
}: {
  product: Product;
  onAdded?: () => void;
}) {
  const chosen = useStoreSession((s) => s.variants[product.id]);
  const select = useStoreSession((s) => s.select);
  const variantIdx = Math.max(
    0,
    product.colors?.findIndex((c) => c.id === chosen) ?? 0,
  );
  const [imgIdx, setImgIdx] = useState(0);
  const activeColor = product.colors?.[variantIdx];
  const access = accessFor(product);
  const price = getProductPrice(product, activeColor);
  // Gallery = product images + (front, back) card faces when preview is enabled
  const preview = product.metadata?.preview;
  const faceColor = activeColor?.code ?? preview?.defaultColor ?? "#000000";
  const slides: Slide[] = [
    ...getGallery(product, variantIdx).map(
      (src): Slide => ({ kind: "image", src }),
    ),
    ...(preview?.enabled
      ? ([{ kind: "front" }, { kind: "back" }] as Slide[])
      : []),
  ];
  // A product with no photos still gets one placeholder slide.
  if (!slides.length) slides.push({ kind: "image", src: "" });
  const slide: Slide = slides[imgIdx] ?? slides[0];
  const changeVariant = (i: number) => {
    const next = product.colors?.[i];
    if (next) select(product.id, next.id);
    setImgIdx(0);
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

  return (
    <div className="detail">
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
          {access === "locked"
            ? "Locked"
            : access === "business"
              ? "Business only"
              : product.badge || product.tagline || "Ready-made"}
        </div>
        <h1 className="display">{product.name}</h1>
        {access === "retail" && (
          <div className="item-price">{priceLabel(price)}</div>
        )}
        {access !== "retail" && product.tagline && <p>{product.tagline}</p>}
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
        {access === "locked" ? (
          <button type="button" className="cta wide" disabled>
            <LockKeyhole size={17} aria-hidden="true" /> Locked · Coming soon
          </button>
        ) : access === "business" ? (
          <QuoteRequest productName={product.name} />
        ) : (
          <PurchasePanel
            key={activeColor?.id}
            product={product}
            activeColor={activeColor}
            onAdded={onAdded}
          />
        )}
      </div>
    </div>
  );
}
