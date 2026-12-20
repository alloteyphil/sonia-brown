import type { Metadata } from "next";
import Link from "next/link";
import { AtSign, Mail, MapPin, Phone } from "lucide-react";
import { Button } from "@/components/ui/button";
import { container, PageHero } from "@/components/site/sections";
import { getBusinessInfo } from "@/lib/server-data";
import { cn, whatsappLink } from "@/lib/utils";

export const revalidate = 300;
export const metadata: Metadata = {
  title: "Contact",
  description: "Get in touch with Sonia Brown by WhatsApp, phone or email.",
};

export default async function ContactPage() {
  const info = await getBusinessInfo();
  const rows = [
    { icon: Phone, label: "Call", value: info.phone, href: `tel:${info.phone.replace(/\s/g, "")}` },
    { icon: Mail, label: "Email", value: info.email, href: `mailto:${info.email}` },
    ...(info.instagram ? [{ icon: AtSign, label: "Instagram", value: `@${info.instagram}`, href: `https://instagram.com/${info.instagram}` }] : []),
    { icon: MapPin, label: "Area", value: info.serviceArea, href: undefined },
  ];
  return (
    <>
      <PageHero plate="shrimpGrits" title="Let's talk food" body="The quickest way to reach me is WhatsApp. I usually reply within a few hours." />
      <section className={cn(container, "grid items-stretch gap-4 pt-12 sm:gap-5 sm:pt-16 md:grid-cols-[1.1fr_1fr]")}>
        <div className="flex flex-col justify-between gap-12 rounded-[2rem] bg-night-sky p-8 text-white sm:p-10">
          <div>
            <h2 className="text-5xl leading-[0.95] sm:text-6xl">Chat on WhatsApp</h2>
            <p className="mt-5 max-w-sm text-lg text-white/80">Questions about menus, dates or a custom event? Send me a message.</p>
          </div>
          <div>
            <Button asChild variant="whatsapp" size="lg">
              <a href={whatsappLink(info.whatsapp, "Hi Sonia, I'd like to ask about a booking.")}>Message Sonia</a>
            </Button>
            <p className="mt-6 text-white/75">
              Ready to pick a date? <Link href="/book" className="font-medium text-white underline underline-offset-4">Book online</Link>
            </p>
          </div>
        </div>
        <ul className="divide-y divide-horizon rounded-[2rem] bg-white px-7 py-3 sm:px-9">
          {rows.map((r) => (
            <li key={r.label} className="flex items-center gap-4 py-6">
              <span className="flex size-12 shrink-0 items-center justify-center rounded-full bg-sky-mist"><r.icon className="size-5" aria-hidden /></span>
              <div className="min-w-0">
                <p className="text-sm text-muted">{r.label}</p>
                {r.href ? (
                  <a href={r.href} className="break-words font-display text-xl font-semibold underline-offset-4 hover:underline">{r.value}</a>
                ) : (
                  <p className="font-display text-xl font-semibold">{r.value}</p>
                )}
              </div>
            </li>
          ))}
        </ul>
      </section>
    </>
  );
}
