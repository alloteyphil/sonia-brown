import type { Metadata } from "next";
import Image from "next/image";
import { images } from "@/brand/images";
import { container, CtaBand, Gallery, SectionHeading, underHeader } from "@/components/site/sections";
import { cn } from "@/lib/utils";

export const metadata: Metadata = {
  title: "About Sonia",
  description: "Meet Sonia Brown, a private chef in Accra cooking Ghanaian classics, Southern soul food and international dishes in your home.",
};

const values = [
  { title: "Local first", body: "Fresh fish from the coast, produce from Makola and Madina, herbs I grow myself." },
  { title: "Personal menus", body: "No set packages. Every menu starts with a conversation about you and your guests." },
  { title: "Spotless kitchen", body: "I leave your kitchen cleaner than I found it. That's a promise." },
];

export default function AboutPage() {
  const photo = images.sonia ?? images.table;
  return (
    <>
      <section className={cn("bg-sky", underHeader)}>
        <div className={cn(container, "grid items-end gap-x-16 gap-y-10 pb-16 pt-12 sm:pt-20 md:grid-cols-[1.15fr_1fr] md:pb-24")}>
          <div className="enter">
            <h1 className="text-[4rem] leading-[0.92] sm:text-8xl lg:text-[7rem]">Hi, I&apos;m Sonia</h1>
            <p className="mt-8 max-w-xl text-xl leading-relaxed sm:text-2xl">
              I learned to cook beside my grandmother, measuring by eye and tasting everything. Food was how our family said
              welcome, congratulations and I&apos;m sorry.
            </p>
          </div>
          <div className="relative aspect-[4/5] overflow-hidden rounded-[2.5rem] bg-raised">
            <Image src={photo.src} alt={photo.alt} fill preload sizes="(min-width: 768px) 45vw, 100vw" className="object-cover" />
          </div>
        </div>
      </section>

      <section className={cn(container, "grid gap-x-16 gap-y-6 pt-20 text-lg text-muted sm:pt-28 md:grid-cols-2 md:text-xl md:leading-relaxed")}>
        <h2 className="sr-only">My story</h2>
        <p>After years cooking in restaurant and hotel kitchens around Accra, I started cooking privately so I could do what I love most: get to know the people I&apos;m feeding.</p>
        <p>My food is Ghanaian at heart, with a big helping of Southern soul food and a lot of curiosity: familiar flavours, beautifully plated, with a few surprises. Whether it&apos;s dinner for two or a naming ceremony for sixty, I&apos;ll make it feel effortless for you.</p>
      </section>

      <section className={cn(container, "pt-14 sm:pt-20")}>
        <h2 className="sr-only">How I work</h2>
        <dl className="grid gap-4 sm:gap-5 md:grid-cols-3">
          {values.map((v) => (
            <div key={v.title} className="rounded-[2rem] bg-sky-mist p-7">
              <dt className="font-display text-3xl font-extrabold">{v.title}</dt>
              <dd className="mt-3 text-night-sky/80">{v.body}</dd>
            </div>
          ))}
        </dl>
      </section>

      <section className={cn(container, "pt-20 sm:pt-28")}>
        <SectionHeading title="Food I love to cook" />
        <Gallery />
      </section>
      <CtaBand />
    </>
  );
}
