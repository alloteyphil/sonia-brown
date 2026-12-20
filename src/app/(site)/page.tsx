import Image from "next/image";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { images } from "@/brand/images";
import { brand } from "@/brand/tokens";
import { faqs, ghanaianDishes, moreGhanaianDishes, moreSoulFoodDishes, soulFoodDishes } from "@/brand/content";
import { getBusinessInfo, getServices, siteUrl } from "@/lib/server-data";
import { container, CtaBand, Faq, HowItWorks, SectionHeading, ServiceTiles, Testimonials, underHeader } from "@/components/site/sections";
import { Plate } from "@/components/site/plate";
import { QuickQuote } from "@/components/site/quick-quote";
import { DishTabs } from "@/components/site/dish-tabs";
import { cn } from "@/lib/utils";

export const revalidate = 300;
export default async function HomePage() {
  const [services, info] = await Promise.all([getServices(), getBusinessInfo()]);
  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": ["LocalBusiness", "FoodEstablishment"],
        name: brand.name,
        description: `${brand.descriptor} in ${info.serviceArea}`,
        url: siteUrl(),
        telephone: info.phone,
        email: info.email,
        image: `${siteUrl()}/opengraph-image`,
        areaServed: info.serviceArea,
        address: { "@type": "PostalAddress", addressLocality: "Accra", addressCountry: "GH" },
        priceRange: "GH₵GH₵",
        servesCuisine: ["Ghanaian", "West African", "Soul food", "Southern"],
        sameAs: info.instagram ? [`https://instagram.com/${info.instagram}`] : [],
      },
      {
        "@type": "FAQPage",
        mainEntity: faqs.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })),
      },
    ],
  };

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />

      {/* Hero: a blue table seen from above, with the price card laid across its edge. */}
      <section className={cn("relative", underHeader)}>
        <div className="absolute inset-x-0 bottom-28 top-0 overflow-hidden bg-sky lg:bottom-16">
          <Plate
            name="friedRice"
            labelled
            preload
            sizes="(min-width: 1024px) 576px, (min-width: 768px) 416px, 320px"
            className="absolute -right-12 top-[5.5rem] w-80 md:-right-24 md:top-28 md:w-[26rem] lg:top-[6.25rem] lg:right-[max(-3rem,calc((100vw-84rem)/2))] lg:w-[36rem]"
          />
          <Plate
            name="plantain"
            delay={0.12}
            sizes="(min-width: 1280px) 208px, 160px"
            className="absolute -left-20 top-[15rem] w-36 md:hidden xl:left-[calc(50%-10rem)] xl:top-[28.5rem] xl:block xl:w-52"
          />
          <Plate
            name="macCheese"
            delay={0.2}
            sizes="208px"
            className="absolute -right-20 bottom-2 hidden w-52 min-[1400px]:block"
          />
        </div>
        <div className={cn(container, "relative")}>
          <div className="enter pb-10 pt-[22.5rem] md:pb-14 md:pt-16 lg:pt-[4.5rem]">
            <h1 className="max-w-[11ch] text-[3.25rem] leading-[0.93] sm:text-7xl md:max-w-[9ch] lg:max-w-[10.5ch] lg:text-[5.4rem]">
              Ghanaian and soul food, cooked at your table
            </h1>
            <p className="mt-6 max-w-[27rem] text-pretty text-lg leading-relaxed sm:text-xl">
              I&apos;m Sonia, a private chef in {info.serviceArea.trim()}. I shop, cook in your kitchen, serve and clean up.
            </p>
            <div className="mt-8 flex flex-wrap items-center gap-3">
              <Button asChild size="lg">
                <Link href="/book">Book Sonia</Link>
              </Button>
              <Button asChild size="lg" variant="light">
                <Link href="/services">See menus</Link>
              </Button>
            </div>
          </div>
          <QuickQuote services={services} depositPercent={info.depositPercent} />
          <p className="mt-4 px-2 text-[15px] text-muted">
            Ingredients, cooking, serving and cleanup included. Book with {info.leadTimeHours} hours&apos; notice and pay by MoMo or card.
          </p>
        </div>
      </section>

      {/* Services */}
      <section className={cn(container, "py-20 sm:py-28")}>
        <SectionHeading title="Food for every kind of table" />
        <div className="mt-12">
          <ServiceTiles services={services} whatsapp={info.whatsapp} />
        </div>
      </section>

      {/* Signature dishes */}
      <section className="bg-white py-20 sm:py-28">
        <div className={container}>
          <SectionHeading
            title="Jollof one night, gumbo the next"
            body="The Ghanaian dishes I grew up on and the soul food everyone asks for. Mix them into any menu."
          />
        </div>
        <DishTabs
          cuisines={[
            { id: "ghanaian", label: "Ghanaian", dishes: ghanaianDishes, more: moreGhanaianDishes },
            { id: "soul-food", label: "Soul food", dishes: soulFoodDishes, more: moreSoulFoodDishes },
          ]}
        />
      </section>

      {/* How it works */}
      <section className="bg-night-sky py-20 sm:py-28">
        <div className={container}>
          <SectionHeading title="How booking works" className="[&_h2]:text-white" />
          <HowItWorks />
        </div>
      </section>

      {/* About */}
      <section className={cn(container, "grid items-center gap-x-16 gap-y-10 py-20 sm:py-28 md:grid-cols-2")}>
        <div className="relative aspect-[4/5] overflow-hidden rounded-[2.5rem] bg-raised">
          <Image src={(images.sonia ?? images.table).src} alt={(images.sonia ?? images.table).alt} fill sizes="(min-width: 768px) 50vw, 100vw" className="object-cover" />
        </div>
        <div>
          <SectionHeading title="Cooking is how I take care of people" />
          <p className="mt-7 text-lg text-muted">
            I grew up in a busy Accra kitchen where food was how we celebrated, comforted and welcomed people. I love making a
            dinner at home feel like a night out.
          </p>
          <p className="mt-4 text-lg text-muted">
            Every menu is personal. Tell me who&apos;s coming, what you love and what you can&apos;t eat, and I&apos;ll take it from there.
          </p>
          <Button asChild size="lg" variant="secondary" className="mt-9">
            <Link href="/about">More about me</Link>
          </Button>
        </div>
      </section>

      <Testimonials />

      {/* FAQ */}
      <section id="faq" className={cn(container, "grid scroll-mt-24 gap-x-16 gap-y-10 md:grid-cols-[1fr_1.5fr]")}>
        <SectionHeading title="Good to know" body="The questions people ask before they book." />
        <Faq />
      </section>

      <CtaBand />
    </>
  );
}
