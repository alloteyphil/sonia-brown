import Image from "next/image";
import Link from "next/link";
import { Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Plate, type PlateName } from "./plate";
import { formatMoney } from "@/lib/domain/money";
import { serviceImage, images } from "@/brand/images";
import { faqs, howItWorks, testimonials, type PublicService } from "@/brand/content";
import { cn, whatsappLink } from "@/lib/utils";

/** Shared page gutter and width. */
export const container = "mx-auto max-w-7xl px-5 sm:px-8";

/** Pulls a section up behind the floating header (its height plus top gap). */
export const underHeader = "-mt-[4.75rem] pt-[4.75rem]";

export function SectionHeading({ title, body, className }: { title: string; body?: string; className?: string }) {
  return (
    <div className={cn("max-w-3xl", className)}>
      <h2 className="text-balance text-[2.6rem] leading-[0.98] text-night-sky sm:text-6xl">{title}</h2>
      {body && <p className="mt-5 max-w-xl text-lg text-muted">{body}</p>}
    </div>
  );
}

/** Title block for inner pages: the blue table again, with one plate at the edge. */
export function PageHero({ title, body, plate }: { title: string; body?: string; plate: PlateName }) {
  return (
    <section className={cn("relative overflow-hidden bg-sky", underHeader)}>
      <div className="absolute -right-24 top-16 w-72 sm:-right-16 sm:w-96 md:top-12 md:right-[max(-2rem,calc((100vw-84rem)/2))] md:w-80 lg:w-[27rem]">
        <Plate name={plate} sizes="432px" preload />
      </div>
      <div className={cn(container, "relative pb-14 pt-72 md:pb-24 md:pt-24")}>
        <div className="enter md:max-w-[58%]">
          <h1 className="text-balance text-[3.1rem] leading-[0.95] sm:text-7xl lg:text-[5.25rem]">{title}</h1>
          {body && <p className="mt-6 max-w-lg text-lg sm:text-xl">{body}</p>}
        </div>
      </div>
    </section>
  );
}

function hours(mins: number) {
  const h = mins / 60;
  return Number.isInteger(h) ? `${h} hours` : `${h.toFixed(1)} hours`;
}

function ServiceTile({ service, wide }: { service: PublicService; wide?: boolean }) {
  const img = serviceImage(service.slug);
  const article = /^[aeiou]/i.test(service.name) ? "an" : "a";
  return (
    <li className={cn("flex flex-col overflow-hidden rounded-[2rem] bg-white", wide && "md:col-span-2 md:grid md:grid-cols-[1.25fr_1fr] lg:col-span-3")}>
      <div className={cn("relative aspect-[4/3] bg-raised", wide && "md:aspect-auto md:min-h-[27rem]")}>
        <Image src={img.src} alt={img.alt} fill sizes={wide ? "(min-width: 768px) 55vw, 100vw" : "(min-width: 1024px) 33vw, (min-width: 768px) 50vw, 100vw"} className="object-cover" />
      </div>
      <div className={cn("flex flex-1 flex-col p-6 sm:p-7", wide && "md:p-10")}>
        <h3 className={cn("text-3xl font-extrabold leading-none", wide && "md:text-5xl")}>{service.name}</h3>
        <p className={cn("mt-3 text-muted", wide && "md:mt-5 md:text-lg")}>{service.description}</p>
        <p className="mt-3 text-[15px] font-medium">
          {service.minGuests} to {service.maxGuests} guests, about {hours(service.durationMinutes)}
        </p>
        <div className="mt-auto flex items-end justify-between gap-4 pt-7">
          <p className="text-sm text-muted">
            From
            <span className="block font-display text-3xl font-extrabold leading-tight tabular-nums text-night-sky">
              {formatMoney(service.basePrice + service.pricePerGuest * service.minGuests)}
            </span>
          </p>
          <Button asChild>
            <Link href={`/book?service=${service.slug}`} aria-label={`Book ${article} ${service.name.toLowerCase()}`}>Book this</Link>
          </Button>
        </div>
      </div>
    </li>
  );
}

/** Services as photo tiles: the first one wide, then the rest, then an "ask me" tile that fills the row. */
export function ServiceTiles({ services, whatsapp }: { services: PublicService[]; whatsapp: string }) {
  const [first, ...rest] = services;
  const over = rest.length % 3;
  return (
    <ul className="grid gap-4 sm:gap-5 md:grid-cols-2 lg:grid-cols-3">
      {first && <ServiceTile service={first} wide />}
      {rest.map((s) => <ServiceTile key={s.slug} service={s} />)}
      <li
        className={cn(
          "relative flex min-h-80 flex-col justify-between gap-10 overflow-hidden rounded-[2rem] bg-sky p-6 sm:p-7",
          rest.length % 2 === 0 && "md:col-span-2",
          over === 0 ? "lg:col-span-3" : over === 1 ? "lg:col-span-2" : "lg:col-span-1",
        )}
      >
        <div>
          <h3 className="text-3xl font-extrabold leading-none">Something else in mind?</h3>
          <p className="mt-3 max-w-sm">Tell me what you&apos;re planning and I&apos;ll say if I can cook it.</p>
        </div>
        <Button asChild variant="light" className="relative z-10 self-start">
          <a href={whatsappLink(whatsapp, "Hi Sonia, I have something a bit different in mind.")}>Ask on WhatsApp</a>
        </Button>
        <Plate name="shrimpGrits" sizes="(min-width: 1024px) 304px, 224px" className="absolute -bottom-16 -right-14 w-56 lg:-bottom-20 lg:-right-24 lg:w-76" />
      </li>
    </ul>
  );
}

/** Small drawings of each step, made from the things a client actually sees. */
function StepPicture({ step }: { step: number }) {
  if (step === 0) {
    const open = [3, 4, 9, 10, 11, 16, 18, 19];
    return (
      <div className="grid w-full max-w-72 grid-cols-7 gap-1.5 self-center rounded-3xl bg-white p-4 shadow-lg">
        {Array.from({ length: 21 }, (_, i) => (
          <span
            key={i}
            className={cn(
              "flex aspect-square items-center justify-center rounded-lg text-[13px] font-semibold tabular-nums",
              i === 11 ? "bg-night-sky text-white" : open.includes(i) ? "bg-sky-mist" : "text-night-sky/30",
            )}
          >
            {i + 1}
          </span>
        ))}
      </div>
    );
  }
  if (step === 1) {
    return (
      <div className="flex w-full max-w-80 flex-col gap-2.5 self-center text-[15px] leading-snug">
        <p className="self-end rounded-3xl rounded-br-md bg-night-sky px-4 py-3 text-white">Eight of us. Two vegetarians and one nut allergy</p>
        <p className="max-w-[88%] self-start rounded-3xl rounded-bl-md bg-white px-4 py-3 shadow-lg">Perfect. Koose to start, then red red and grilled tilapia?</p>
      </div>
    );
  }
  return <Plate name="plantain" sizes="288px" className="absolute left-1/2 top-8 w-72 -translate-x-1/2" />;
}

export function HowItWorks() {
  return (
    <ol className="mt-12 grid gap-4 sm:gap-5 md:grid-cols-3">
      {howItWorks.map((s, i) => (
        <li key={s.title} className="flex flex-col overflow-hidden rounded-[2rem] bg-white">
          <div className="relative flex h-60 justify-center overflow-hidden bg-sky px-5" aria-hidden>
            <StepPicture step={i} />
          </div>
          <div className="p-6 text-night-sky sm:p-7">
            <h3 className="text-2xl font-extrabold">{i + 1}. {s.title}</h3>
            <p className="mt-2 text-muted">{s.body}</p>
          </div>
        </li>
      ))}
    </ol>
  );
}

export function Gallery() {
  return (
    <div className="mt-12 columns-2 gap-3 sm:gap-5 md:columns-3 [&>*]:mb-3 sm:[&>*]:mb-5">
      {images.gallery.map((g) => (
        <div key={g.src} className={`relative overflow-hidden rounded-2xl bg-raised sm:rounded-[2rem] ${g.tall ? "aspect-[3/4]" : "aspect-square"}`}>
          <Image src={g.src} alt={g.alt} fill sizes="(min-width: 768px) 33vw, 50vw" className="object-cover" />
        </div>
      ))}
    </div>
  );
}

/** Client reviews. Renders nothing until real testimonials are added in content.ts. */
export function Testimonials() {
  if (testimonials.length === 0) return null;
  return (
    <section className={cn(container, "pb-20 sm:pb-28")}>
      <SectionHeading title="From people I've cooked for" />
      <ul className="mt-12 grid gap-4 sm:gap-5 md:grid-cols-3">
        {testimonials.map((t) => (
          <li key={t.name + t.occasion} className="flex flex-col rounded-[2rem] bg-sky-mist p-7">
            <blockquote className="flex-1 font-display text-2xl leading-tight">&ldquo;{t.quote}&rdquo;</blockquote>
            <p className="mt-8 font-semibold">{t.name}</p>
            <p className="text-sm text-muted">{t.occasion}</p>
          </li>
        ))}
      </ul>
    </section>
  );
}

export function Faq() {
  return (
    <div className="space-y-3">
      {faqs.map((f) => (
        <details key={f.q} className="group rounded-3xl bg-white open:bg-sky-mist [&_summary::-webkit-details-marker]:hidden">
          <summary className="flex cursor-pointer list-none items-center justify-between gap-6 rounded-3xl px-6 py-5 font-display text-xl font-semibold">
            {f.q}
            <Plus className="size-5 shrink-0 transition-transform duration-200 group-open:rotate-45" aria-hidden />
          </summary>
          <p className="max-w-2xl px-6 pb-6 text-night-sky/80">{f.a}</p>
        </details>
      ))}
    </div>
  );
}

/** Closing invitation, flush on top of the footer. */
export function CtaBand() {
  return (
    <section className="relative -mb-24 mt-24 overflow-hidden bg-sky">
      <div className={cn(container, "relative z-10 pb-72 pt-20 md:py-32")}>
        <h2 className="max-w-[11.5ch] text-[3.6rem] leading-[0.92] sm:text-8xl">Let me cook for you</h2>
        <p className="mt-6 max-w-sm text-lg sm:text-xl">Check my calendar and hold your date in under two minutes.</p>
        <Button asChild size="lg" className="mt-8">
          <Link href="/book">Book Sonia</Link>
        </Button>
      </div>
      <Plate name="waakye" sizes="(min-width: 768px) 480px, 288px" className="absolute -bottom-24 -right-10 w-72 md:-bottom-16 md:-right-24 md:w-80 lg:-bottom-28 lg:right-[4%] lg:w-[26rem] xl:w-[30rem]" />
      <Plate name="macCheese" sizes="(min-width: 768px) 256px, 160px" className="absolute -bottom-10 left-6 w-40 md:hidden xl:-top-16 xl:bottom-auto xl:left-auto xl:right-[36%] xl:block xl:w-64" />
    </section>
  );
}
