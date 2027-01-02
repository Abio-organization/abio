import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import {
  ArrowUpRight,
  Heart,
  LockKeyhole,
  Plus,
  Loader2,
  Pencil,
} from "lucide-react";
import { addToCart } from "@/features/commerce/cart-actions";
import { getApiErrorMessage } from "@/shared/lib/api-error";
import { toast } from "@/shared/lib/toast";
import { accessFor } from "../lib/product-access";
import { hasPriceRange, lowestPrice } from "../lib/catalog-filters";
import {
  categoryOf,
  categoryTitles,
  priceLabel,
  useFavourites,
  useStoreSession,
} from "../store/storefront";
import type { Product, ProductColor } from "../types";

export function SaveProduct({ product }: { product: Product }) {
  const { ids, toggle } = useFavourites();
  const saved = ids.includes(product.id);
  return (
    <button
      type="button"
      className={`ico heart ${saved ? "liked" : ""}`}
      onClick={() => toggle(product.id)}
      aria-pressed={saved}
      aria-label={(saved ? "Unsave " : "Save ") + product.name}
    >
      <Heart className="ic" />
    </button>
  );
}
export function Swatches({
  colors,
  value,
  choose,
}: {
  colors: ProductColor[];
  value?: string;
  choose: (c: ProductColor) => void;
}) {
  return (
    <div className="colour-row" role="group" aria-label="Choose colour">
      {colors.map((c) => (
        <button
          type="button"
          key={c.id}
          aria-label={c.name + (c.stockQty < 1 ? " · out of stock" : "")}
          title={c.name}
          aria-pressed={value === c.id}
          className={"swatch" + (value === c.id ? " chosen" : "")}
          onClick={() => choose(c)}
        >
          <i style={{ backgroundColor: c.code }} />
        </button>
      ))}
    </div>
  );
}
export function ProductCard({
  product,
  onClick,
  onAdded,
  view = "grid",
}: {
  product: Product;
  onClick: () => void;
  onAdded: () => void;
  view?: "grid" | "list";
}) {
  const [saving, setSaving] = useState(false);
  const [needsColor, setNeedsColor] = useState(false);
  const cache = useQueryClient();
  const selectedId = useStoreSession((s) => s.variants[product.id]);
  const select = useStoreSession((s) => s.select);
  const colors = product.colors ?? [];
  const selected =
    colors.find((c) => c.id === selectedId) ??
    (colors.length === 1 ? colors[0] : undefined);
  const access = accessFor(product);
  const retail = access === "retail";
  const custom = product.type === "custom";
  const sold =
    !custom &&
    !(selected ? selected.stockQty > 0 : colors.some((c) => c.stockQty > 0));
  const image =
    selected?.mainImage || product.defaultImage || "/icons/A.bio.svg";
  const add = async (color: ProductColor) => {
    if (!retail || saving || color.stockQty < 1) return;
    setSaving(true);
    try {
      await addToCart(
        {
          productId: product.id,
          variantId: color.id,
          colorName: color.name,
          quantity: 1,
        },
        cache,
      );
      setNeedsColor(false);
      onAdded();
    } catch (error) {
      toast.error(getApiErrorMessage(error, "Could not add to cart."));
    } finally {
      setSaving(false);
    }
  };
  const quick = () => {
    if (custom) return onClick();
    if (selected) void add(selected);
    else setNeedsColor(true);
  };
  const badge =
    access === "locked"
      ? "Locked"
      : access === "business"
        ? "Business only"
        : sold
          ? "Out of stock"
          : product.badge || "Available";
  const action =
    access === "business"
      ? "Get quote"
      : access === "locked"
        ? "Details"
        : "View";
  return (
    <article className={"product " + (view === "list" ? "line-product" : "")}>
      <div className="stage">
        <button
          type="button"
          className="product-main"
          aria-label={"View " + product.name}
          onClick={onClick}
        >
          <img loading="lazy" className="shot" alt={product.name} src={image} />
        </button>
        <span className="flag">
          {access === "locked" && <LockKeyhole size={13} aria-hidden="true" />}
          {badge}
        </span>
        <SaveProduct product={product} />
        {retail && !sold && (
          <button
            type="button"
            disabled={saving}
            className="ico quick"
            onClick={quick}
            aria-label={
              (custom ? "Customise " : "Add to bag · ") + product.name
            }
          >
            {saving ? (
              <Loader2 className="ic animate-spin" />
            ) : custom ? (
              <Pencil className="ic" />
            ) : (
              <Plus className="ic" />
            )}
          </button>
        )}
      </div>
      <div className="product-copy">
        <div className="product-foot">
          <button type="button" className="catalog-name" onClick={onClick}>
            {product.name}
          </button>
          {colors.length > 1 && (
            <Swatches
              colors={colors}
              value={selected?.id}
              choose={(c) => {
                select(product.id, c.id);
                if (retail && needsColor && c.stockQty > 0) void add(c);
              }}
            />
          )}
        </div>
        <div className="catalog-action">
          <span>
            {access === "locked"
              ? categoryTitles[categoryOf(product)]
              : access === "business"
                ? "Bulk pricing"
                : `${!selected && hasPriceRange(product) ? "From " : ""}${priceLabel(selected?.price ?? lowestPrice(product))}`}
          </span>
          <button
            type="button"
            onClick={onClick}
            aria-label={`${action} · ${product.name}`}
          >
            {action} <ArrowUpRight size={14} aria-hidden="true" />
          </button>
        </div>
        {retail && needsColor && (
          <div className="pick-note" role="status">
            Pick a colour to add
          </div>
        )}
      </div>
    </article>
  );
}
export function ProductCardSkeleton({ view }: { view: "grid" | "list" }) {
  return (
    <div className={view === "list" ? "line-product" : "product"}>
      <div className="stage animate-pulse" />
      <div className="skeleton-line" />
    </div>
  );
}
