import { ArrowUpRight } from "lucide-react";

export function StoreHero({ onCustomise }: { onCustomise: () => void }) {
  return (
    <div className="hardware-heading">
      <h1 id="store-title">
        Abio hardware<span>.</span>
      </h1>
      <p>
        Share your profile, introduce your team or bring your menu to the table
        with a tap.
      </p>
      <button type="button" className="studio-link" onClick={onCustomise}>
        Custom studio <ArrowUpRight size={17} aria-hidden="true" />
      </button>
    </div>
  );
}
