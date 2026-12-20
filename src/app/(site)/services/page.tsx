import type { Metadata } from "next";
import { getBusinessInfo, getServices } from "@/lib/server-data";
import { container, CtaBand, PageHero, SectionHeading, ServiceTiles } from "@/components/site/sections";
import { MenuTabs } from "@/components/site/menu-tabs";
import { sampleMenus } from "@/brand/content";
import { formatMoney } from "@/lib/domain/money";
import { cn } from "@/lib/utils";

export const revalidate = 300;
export const metadata: Metadata = {
  title: "Services & sample menus",
  description: "Private dinners, weekly meal prep and event catering in Accra. See pricing and sample menus.",
};

export default async function ServicesPage() {
  const [services, info] = await Promise.all([getServices(), getBusinessInfo()]);
  return (
    <>
      <PageHero
        plate="plantain"
        title="Pick the table you're setting"
        body={`Prices include ingredients, cooking, serving and cleanup.${info.depositPercent > 0 ? ` A ${info.depositPercent}% deposit holds your date.` : ""}`}
      />
      <section className={cn(container, "pt-12 sm:pt-16")}>
        <h2 className="sr-only">Services</h2>
        <ServiceTiles services={services} whatsapp={info.whatsapp} />
      </section>

      <section className={cn(container, "pt-20 sm:pt-28")}>
        <SectionHeading title="How the price is worked out" body="A booking fee for the day, plus a price for each guest." />
        <div className="mt-10 overflow-x-auto rounded-[2rem] bg-white px-5 py-3 sm:px-8">
          <table className="w-full text-left">
            <caption className="sr-only">Pricing by service</caption>
            <thead className="border-b border-night-sky/15 align-bottom text-sm text-muted">
              <tr>
                <th className="py-3 pr-2 sm:pr-5 font-medium">Service</th>
                <th className="px-2 py-3 text-right sm:px-5 font-medium">Booking fee</th>
                <th className="px-2 py-3 text-right sm:px-5 font-medium">Per guest</th>
                <th className="py-3 pl-2 sm:pl-5 text-right font-medium">Guests</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-horizon text-[15px] tabular-nums sm:text-lg">
              {services.map((s) => (
                <tr key={s.slug}>
                  <td className="py-5 pr-2 sm:pr-5 font-display font-semibold">{s.name}</td>
                  <td className="px-2 py-4 text-right sm:px-5">{formatMoney(s.basePrice)}</td>
                  <td className="px-2 py-4 text-right sm:px-5">{formatMoney(s.pricePerGuest)}</td>
                  <td className="py-4 pl-2 sm:pl-5 text-right">{s.minGuests}&ndash;{s.maxGuests}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className={cn(container, "pt-20 sm:pt-28")}>
        <SectionHeading title="A few menus I love cooking" body="Every menu is planned with you. These are starting points, not set lists." />
        <MenuTabs
          groups={services
            .map((s) => ({ slug: s.slug, name: s.name, menus: sampleMenus.filter((m) => m.service === s.slug) }))
            .filter((g) => g.menus.length > 0)}
        />
      </section>
      <CtaBand />
    </>
  );
}
