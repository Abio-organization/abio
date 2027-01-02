import { useState } from "react";
import { Copy } from "lucide-react";
import { toast } from "@/shared/lib/toast";

export function QuoteRequest({ productName }: { productName: string }) {
  const [quantity, setQuantity] = useState("2");
  const [draft, setDraft] = useState("");

  async function copyDraft() {
    try {
      await navigator.clipboard.writeText(draft);
      toast.success("Quote request copied");
    } catch {
      toast.error("Select and copy the message below.");
    }
  }

  return (
    <form
      className="grid gap-4"
      onSubmit={(event) => {
        event.preventDefault();
        setDraft(
          `We’d like a quote for ${Number(quantity)} × ${productName} for our team. Please include your price per card, total cost and delivery timeline.`,
        );
      }}
    >
      <label className="grid gap-2 text-sm font-semibold">
        Number of cards
        <input
          type="number"
          inputMode="numeric"
          className="h-12 w-full border border-(--line) bg-transparent px-3"
          required
          min={2}
          step={1}
          value={quantity}
          onChange={(event) => {
            setQuantity(event.target.value);
            setDraft("");
          }}
        />
      </label>
      <button type="submit" className="cta yellow">
        Preview quote request
      </button>
      {draft && (
        <div className="grid gap-3 bg-(--pale) p-4" role="status">
          <p>{draft}</p>
          <button
            className="link justify-self-start"
            type="button"
            onClick={copyDraft}
          >
            <Copy size={16} aria-hidden="true" /> Copy request
          </button>
          <small>Preview only. No request has been sent.</small>
        </div>
      )}
    </form>
  );
}
