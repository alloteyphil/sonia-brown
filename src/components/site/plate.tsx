import Image from "next/image";
import { images } from "@/brand/images";
import { cn } from "@/lib/utils";

export type PlateName = keyof typeof images.plates;

/**
 * A plate on the blue table. Size and place it with `className`. Plates are
 * decorative unless `labelled`, since the dishes are named in the copy.
 */
export function Plate({
  name,
  className,
  sizes,
  delay = 0,
  labelled,
  preload,
}: {
  name: PlateName;
  className?: string;
  sizes: string;
  /** Seconds before this plate is "set down" on load. */
  delay?: number;
  labelled?: boolean;
  preload?: boolean;
}) {
  const plate = images.plates[name];
  return (
    <div className={cn("plate plate-set aspect-square", className)} style={{ "--set-delay": `${delay}s` } as React.CSSProperties}>
      <Image src={plate.src} alt={labelled ? plate.alt : ""} width={1200} height={1200} sizes={sizes} preload={preload} className="plate-turn size-full" />
    </div>
  );
}
