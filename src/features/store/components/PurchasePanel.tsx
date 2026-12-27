import { useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import { useQueryClient } from "@tanstack/react-query";
import { Minus, Plus, Truck } from "lucide-react";
import { toast } from "@/shared/lib/toast";
import { getApiErrorMessage } from "@/shared/lib/api-error";
import { addToCart, setCartLine } from "@/features/commerce/cart-actions";
import { DELIVERY_SUMMARY } from "@/features/commerce/delivery";
import type { CartItem, Product, ProductColor } from "../types";

type Design = Pick<
  CartItem,
  "customUsername" | "preferredColor" | "instructions" | "artworkUrl"
>;

export function PurchasePanel({
  product,
  activeColor,
  design,
  blocked = false,
  onAdded,
}: {
  product: Product;
  activeColor?: ProductColor;
  design?: Design;
  blocked?: boolean;
  onAdded?: () => void;
}) {
  const navigate = useNavigate();
  const cache = useQueryClient();
  const [saving, setSaving] = useState(false);
  const [qty, setQty] = useState(1);
  const custom = product.type === "custom";
  const available = custom || Boolean(activeColor && activeColor.stockQty > 0);
  const limit = custom ? 99 : Math.min(99, activeColor?.stockQty ?? 0);
  const disabled = !available || blocked || saving;
  const selection = (): CartItem => ({
    productId: product.id,
    variantId: activeColor?.id,
    colorName: activeColor?.name ?? null,
    quantity: Math.min(qty, limit),
    ...(custom ? design : {}),
  });

  const handleAddToCart = async () => {
    if (disabled) return;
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
    if (disabled) return;
    setSaving(true);
    try {
      await setCartLine(selection(), cache);
      await navigate({ to: "/checkout" });
    } catch (error) {
      toast.error(getApiErrorMessage(error, "Could not start checkout."));
      setSaving(false);
    }
  };

  return (
    <>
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
          disabled={disabled}
          onClick={() => void handleAddToCart()}
        >
          {available ? "Add to bag" : "Out of stock"}
        </button>
      </div>
      <button
        className="cta wide"
        disabled={disabled}
        onClick={() => void handleBuyNow()}
      >
        Buy now
      </button>
      <div className="row benefit">
        <Truck className="ic" />
        {DELIVERY_SUMMARY}
      </div>
      {custom && product.description && (
        <details>
          <summary>
            About this card <Plus className="ic" />
          </summary>
          <p>{product.description}</p>
        </details>
      )}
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
    </>
  );
}
