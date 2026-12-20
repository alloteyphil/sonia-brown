"use client";
import Link from "next/link";
import { useState } from "react";
import { Minus, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { PublicService } from "@/brand/content";
import { formatMoney } from "@/lib/domain/money";
import { computeQuote } from "@/lib/domain/pricing";
import { cn } from "@/lib/utils";

/** Pick a service and guest count, see the real price, then carry both into booking. */
export function QuickQuote({ services: all, depositPercent }: { services: PublicService[]; depositPercent: number }) {
  // Prices need a whole number of guests, so round any odd limits inwards.
  const services = all
    .map((s) => ({ ...s, minGuests: Math.max(1, Math.ceil(s.minGuests)), maxGuests: Math.floor(s.maxGuests) }))
    .filter((s) => s.minGuests <= s.maxGuests);
  const [slug, setSlug] = useState(services[0]?.slug);
  const [wanted, setWanted] = useState(4);
  const service = services.find((s) => s.slug === slug) ?? services[0];
  if (!service) return null;

  const guests = Math.min(service.maxGuests, Math.max(service.minGuests, wanted));
  const quote = computeQuote(service, guests, depositPercent);
  const step = "flex size-11 shrink-0 items-center justify-center rounded-full bg-sky-mist transition-colors hover:bg-sky disabled:opacity-40 disabled:hover:bg-sky-mist";

  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-x-8 gap-y-5 rounded-[2rem] bg-white p-5 shadow-[0_24px_60px_-18px_rgba(11,34,57,0.35)] sm:p-6 lg:grid-cols-[1fr_auto_auto_auto] lg:items-end">
      <fieldset className="min-w-0">
        <legend className="mb-2 text-sm font-medium text-muted">What are we making?</legend>
        <div className="flex flex-wrap gap-2">
          {services.map((s) => (
            <label
              key={s.slug}
              className={cn(
                "flex h-11 cursor-pointer items-center rounded-full px-4 text-[15px] font-semibold transition-colors has-focus-visible:outline-3 has-focus-visible:outline-offset-2 has-focus-visible:outline-harbour",
                s.slug === service.slug ? "bg-night-sky text-white" : "bg-sky-mist hover:bg-sky",
              )}
            >
              <input type="radio" name="quote-service" className="sr-only" checked={s.slug === service.slug} onChange={() => setSlug(s.slug)} />
              {s.name}
            </label>
          ))}
        </div>
      </fieldset>
      <div className="flex items-end justify-between gap-3 lg:contents">
        <div role="group" aria-label="Guests">
          <p className="mb-2 text-sm font-medium text-muted">Guests</p>
          <div className="flex items-center gap-1">
            <button type="button" className={step} aria-label="Fewer guests" disabled={guests <= service.minGuests} onClick={() => setWanted(guests - 1)}>
              <Minus className="size-4" />
            </button>
            <output className="w-11 text-center font-display text-2xl font-extrabold tabular-nums">{guests}</output>
            <button type="button" className={step} aria-label="More guests" disabled={guests >= service.maxGuests} onClick={() => setWanted(guests + 1)}>
              <Plus className="size-4" />
            </button>
          </div>
        </div>
        <div className="text-right lg:min-w-44 lg:text-left" aria-live="polite">
          <p className="text-sm font-medium text-muted">Everything included</p>
          <p className="font-display text-3xl font-extrabold sm:text-[2.1rem] leading-tight tabular-nums">{formatMoney(quote.total)}</p>
        </div>
      </div>
      <Button asChild size="lg">
        <Link href={`/book?service=${service.slug}&guests=${guests}`}>See free dates</Link>
      </Button>
    </div>
  );
}
