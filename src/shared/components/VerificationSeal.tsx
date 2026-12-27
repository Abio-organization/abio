import { useId } from "react";
import { BadgeCheck } from "lucide-react";

export function VerificationSeal({
  caption = "VERIFIED",
  pending = false,
  className = "",
  label,
}: {
  caption?: string;
  pending?: boolean;
  className?: string;
  label?: string;
}) {
  const id = useId();
  return (
    <span
      role={label ? "img" : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
      className={`relative inline-grid aspect-square place-items-center ${className}`}
    >
      <svg viewBox="0 0 168 168" className="absolute inset-0 size-full">
        <circle
          cx="84"
          cy="84"
          r="81"
          strokeWidth="2.5"
          strokeDasharray={pending ? "7 5" : undefined}
          className={`stroke-[#331400] ${pending ? "fill-white" : "fill-[#FF0000]"}`}
        />
        <defs>
          <path id={id} d="M 84,21 A 63,63 0 1,1 84,147 A 63,63 0 1,1 84,21" />
        </defs>
        <g className="origin-center animate-[spin_18s_linear_infinite] motion-reduce:animate-none">
          <text className={`${pending ? "fill-[#331400]" : "fill-white"} text-[15px] font-bold tracking-[0.13em]`}>
            <textPath
              href={"#" + id}
              startOffset="0%"
              textLength="390"
              lengthAdjust="spacing"
              xmlSpace="preserve"
            >
              {(caption + " · ").repeat(2)}
            </textPath>
          </text>
        </g>
      </svg>
      <BadgeCheck
        aria-hidden="true"
        strokeWidth={1.7}
        className={`relative size-[46%] ${pending ? "text-[#331400]" : "text-white"}`}
      />
    </span>
  );
}

export function VerificationIcon({
  className = "",
  label,
}: {
  className?: string;
  label?: string;
}) {
  return (
    <img
      src="/icons/verification.svg"
      alt={label ?? ""}
      aria-hidden={label ? undefined : true}
      className={className}
    />
  );
}
