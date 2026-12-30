type StoreHeroProps = {
  onShopAll: () => void;
  onCustomise: () => void;
};

export function StoreHero({ onShopAll, onCustomise }: StoreHeroProps) {
  return (
   <section className="my-12 flex flex-col items-start justify-between gap-6 bg-(--pale) p-6 md:flex-row md:items-center md:p-10">
      <div>
        <p className="mb-2 text-sm font-bold uppercase tracking-[0.1em] text-(--grey)!">
          Make it yours
        </p>
        <h2 className="display">Your card, your style.</h2>
        <p className="mt-3 max-w-[52ch] text-(--grey)!">
          Add your own artwork to create a custom NFC card.
        </p>
      </div>
      <button
        type="button"
        className="cta yellow shrink-0"
        onClick={onCustomise}
      >
        Customise your card
      </button>
    </section>
  );
}

export function StorePromos({
  onCustomise,
}: Pick<StoreHeroProps, "onCustomise">) {
  return (
    <section>
      
    </section>
  );
}
