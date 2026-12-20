import { Skeleton } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import { container, underHeader } from "./sections";

/** Accessible wrapper for route-level skeleton screens. */
export function SkeletonScreen({
  children,
  className,
  label = "Loading page",
}: {
  children: React.ReactNode;
  className?: string;
  label?: string;
}) {
  return (
    <div role="status" aria-live="polite" aria-busy="true" className={className}>
      <span className="sr-only">{label}</span>
      {children}
    </div>
  );
}

/** The blue title block every marketing page opens with. */
function HeroBlock({ className }: { className?: string }) {
  return (
    <section className={cn("bg-sky", underHeader)}>
      <div className={cn(container, "flex flex-col justify-end pb-14 md:pb-24", className)}>
        <Skeleton className="h-14 w-[min(100%,26rem)] bg-white/45 sm:h-20" />
        <Skeleton className="mt-3 h-14 w-[min(80%,20rem)] bg-white/45 sm:h-20" />
        <Skeleton className="mt-7 h-5 w-full max-w-md bg-white/45" />
      </div>
    </section>
  );
}

export function HomeHeroSkeleton() {
  return (
    <SkeletonScreen label="Loading home">
      <HeroBlock className="min-h-[40rem]" />
      <section className={cn(container, "py-20 sm:py-28")}>
        <Skeleton className="h-12 w-96 max-w-full" />
        <ServiceTilesSkeleton className="mt-12" />
      </section>
    </SkeletonScreen>
  );
}

function ServiceTilesSkeleton({ className }: { className?: string }) {
  return (
    <div className={cn("grid gap-4 sm:gap-5 md:grid-cols-2 lg:grid-cols-3", className)}>
      <Skeleton className="h-96 rounded-[2rem] md:col-span-2 lg:col-span-3" />
      <Skeleton className="h-96 rounded-[2rem]" />
      <Skeleton className="h-96 rounded-[2rem]" />
      <Skeleton className="h-96 rounded-[2rem]" />
    </div>
  );
}

/** Inner marketing pages: blue title block, then content blocks. */
export function ContentPageSkeleton({ label = "Loading page" }: { label?: string }) {
  return (
    <SkeletonScreen label={label}>
      <HeroBlock className="min-h-[28rem]" />
      <section className={cn(container, "grid gap-5 pt-16 md:grid-cols-3")}>
        <Skeleton className="h-44 rounded-[2rem]" />
        <Skeleton className="h-44 rounded-[2rem]" />
        <Skeleton className="h-44 rounded-[2rem]" />
      </section>
    </SkeletonScreen>
  );
}

export function ServicesPageSkeleton() {
  return (
    <SkeletonScreen label="Loading services">
      <HeroBlock className="min-h-[28rem]" />
      <section className={cn(container, "pt-12 sm:pt-16")}>
        <ServiceTilesSkeleton />
      </section>
    </SkeletonScreen>
  );
}

export function ContactPageSkeleton() {
  return (
    <SkeletonScreen label="Loading contact">
      <HeroBlock className="min-h-[28rem]" />
      <section className={cn(container, "grid gap-5 pt-12 sm:pt-16 md:grid-cols-[1.1fr_1fr]")}>
        <Skeleton className="h-96 rounded-[2rem]" />
        <Skeleton className="h-96 rounded-[2rem]" />
      </section>
    </SkeletonScreen>
  );
}

export function BookingPageSkeleton() {
  return (
    <SkeletonScreen label="Loading booking">
      <section className="mx-auto max-w-7xl px-5 pb-10 pt-12 sm:px-8 sm:pt-16">
        <Skeleton className="h-12 w-[min(100%,28rem)] sm:h-14" />
        <div className="mt-10 space-y-4">
          <Skeleton className="h-4 w-40" />
          <div className="grid gap-4 sm:grid-cols-3">
            <Skeleton className="h-36" />
            <Skeleton className="h-36" />
            <Skeleton className="h-36" />
          </div>
          <Skeleton className="mt-6 h-12 w-40 rounded-[var(--radius-control)]" />
        </div>
      </section>
    </SkeletonScreen>
  );
}
