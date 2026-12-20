"use client";
import Link from "next/link";
import * as Tabs from "@radix-ui/react-tabs";
import { Button } from "@/components/ui/button";
import { menuSlug, type SampleMenu } from "@/brand/content";

export const tabList = "inline-flex max-w-full gap-1 overflow-x-auto rounded-full bg-sky-mist p-1.5 [scrollbar-width:none]";
export const tabTrigger =
  "h-11 shrink-0 rounded-full px-5 font-display text-lg font-semibold text-night-sky/75 transition-colors duration-150 hover:text-night-sky data-[state=active]:bg-night-sky data-[state=active]:text-white";

type Group = { slug: string; name: string; menus: SampleMenu[] };

/** Sample menus with one tab per service, so phones aren't scrolling through every menu. */
export function MenuTabs({ groups }: { groups: Group[] }) {
  if (groups.length === 0) return null;
  return (
    <Tabs.Root defaultValue={groups[0].slug} className="mt-10">
      <Tabs.List aria-label="Menus by service" className={tabList}>
        {groups.map((g) => (
          <Tabs.Trigger key={g.slug} value={g.slug} className={tabTrigger}>
            {g.name}
          </Tabs.Trigger>
        ))}
      </Tabs.List>
      {groups.map((g) => (
        <Tabs.Content key={g.slug} value={g.slug} className="tabs-panel mt-8 focus-visible:outline-none">
          <div className="grid gap-4 sm:gap-5 md:grid-cols-2 lg:grid-cols-3">
            {g.menus.map((m) => (
              <MenuCard key={m.title} menu={m} href={`/book?service=${g.slug}&menu=${menuSlug(m.title)}`} />
            ))}
          </div>
        </Tabs.Content>
      ))}
    </Tabs.Root>
  );
}

/** A sample menu, course by course. */
export function MenuCard({ menu, href }: { menu: SampleMenu; href?: string }) {
  return (
    <article className="flex flex-col rounded-[2rem] bg-white p-7">
      <div className="flex items-start justify-between gap-4">
        <h3 className="text-[1.75rem] font-extrabold leading-none">{menu.title}</h3>
        {menu.tag && <p className="shrink-0 rounded-full bg-sky-mist px-3 py-1 text-sm font-medium">{menu.tag}</p>}
      </div>
      <ol className="mt-5 flex-1 divide-y divide-horizon">
        {menu.courses.map((c) => (
          <li key={c} className="py-3 leading-snug text-night-sky/85">{c}</li>
        ))}
      </ol>
      {href && (
        <Button asChild variant="secondary" className="mt-6 self-start">
          <Link href={href} aria-label={`Start a booking from the ${menu.title} menu`}>Start from this menu</Link>
        </Button>
      )}
    </article>
  );
}
