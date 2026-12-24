import { Link } from "@tanstack/react-router";
import { Wifi } from "lucide-react";

export function StoreHero({
  onShopAll,
  onCustomise,
}: {
  onShopAll: () => void;
  onCustomise?: () => void;
}) {
  return (
    <section className="hero">
      <div className="hero-copy">
        <h1 className="headline">
          One tap.
          <br /> All you<span>.</span>
        </h1>
        <p>Share your Abio profile in a single tap.</p>
        <div className="cluster">
          <button className="cta yellow" onClick={onShopAll}>
            Shop now
          </button>
          {onCustomise && (
            <button className="link" onClick={onCustomise}>
              Design your own
            </button>
          )}
        </div>
      </div>
    </section>
  );
}

export function StudioCard({
  name,
  tone = "#161616",
  artwork,
}: {
  name: string;
  tone?: string;
  artwork?: string;
}) {
  const [r, g, b] = (tone.match(/[\da-f]{2}/gi) ?? ["00", "00", "00"]).map(
    (pair) => {
      const n = parseInt(pair, 16) / 255;
      return n <= 0.04045 ? n / 12.92 : ((n + 0.055) / 1.055) ** 2.4;
    },
  );
  return (
    <div
      className="custom-card"
      style={{
        backgroundColor: tone,
        color:
          0.2126 * r + 0.7152 * g + 0.0722 * b > 0.179 ? "#101010" : "white",
      }}
    >
      <div className="between">
        <Wifi className="ic" />
        <span className="monogram">A</span>
      </div>
      {artwork ? (
        <img className="art" alt="Your artwork" src={artwork} />
      ) : (
        <svg
          className="ripples"
          aria-hidden="true"
          viewBox="0 0 300 200"
          fill="none"
          stroke="currentColor"
          strokeWidth=".7"
        >
          {Array.from({ length: 25 }, (_, i) => (
            <ellipse
              key={i}
              cx="150"
              cy="100"
              rx={30 + i * 5}
              ry={98 - i * 2.2}
              transform={`rotate(${i * 3} 150 100)`}
            />
          ))}
        </svg>
      )}
      <strong>{name || "Your name"}</strong>
    </div>
  );
}
export function StorePromos({ onCustomise }: { onCustomise?: () => void }) {
  return (
    <>
      {onCustomise && (
        <section className="studio-tease">
          <div>
            <h2 className="display">Make it yours.</h2>
            <p>
              Start with your colour. Add your name or artwork and see your
              Acard take shape.
            </p>
            <button className="cta" onClick={onCustomise}>
              Open custom studio
            </button>
          </div>
          <div aria-hidden="true" className="demo-tilt">
            <StudioCard name="@yourname" />
          </div>
        </section>
      )}
      <section className="team">
        <h2>For teams</h2>
        <p>Give everyone the same card design with a name of their own.</p>
        <Link to="/business" className="cta outline">
          Plan a team order
        </Link>
      </section>
    </>
  );
}
