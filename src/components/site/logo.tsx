import { cn } from "@/lib/utils";

/** "SB" monogram, set on a sky-blue plate with a white rim. */
export function Monogram({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 64" className={cn("size-10", className)} aria-hidden="true">
      <circle cx="32" cy="32" r="32" fill="#7CC3EE" />
      <circle cx="32" cy="32" r="26" fill="none" stroke="#FFFFFF" strokeWidth="2.5" />
      <text x="32" y="40.5" textAnchor="middle" style={{ fontFamily: "var(--display)", fontWeight: 800 }} fontSize="24" fill="#0B2239">
        SB
      </text>
    </svg>
  );
}

export function Wordmark({ className, inverted }: { className?: string; inverted?: boolean }) {
  return (
    <span className={cn("flex items-center gap-2.5", className)}>
      <Monogram />
      <span className="leading-none">
        <span className={cn("block font-display text-[1.35rem] font-extrabold", inverted ? "text-white" : "text-night-sky")}>Sonia Brown</span>
        <span className={cn("mt-0.5 block whitespace-nowrap text-xs", inverted ? "text-white/70" : "text-muted")}>
          Private chef &amp; catering
        </span>
      </span>
    </span>
  );
}
