"use client";
import { useRef } from "react";
import Image from "next/image";
import * as Tabs from "@radix-ui/react-tabs";
import { ArrowLeft, ArrowRight } from "lucide-react";
import type { Dish } from "@/brand/content";
import { tabList, tabTrigger } from "./menu-tabs";

type Cuisine = { id: string; label: string; dishes: Dish[]; more: string[] };

/** Lines a full-bleed rail up with the page container. */
const railPad = "px-5 scroll-px-5 sm:px-[max(2rem,calc((100vw-80rem)/2+2rem))] sm:scroll-px-[max(2rem,calc((100vw-80rem)/2+2rem))]";

/** Signature dishes: one tab per cuisine, each a row of photos to swipe through. */
export function DishTabs({ cuisines }: { cuisines: Cuisine[] }) {
  return (
    <Tabs.Root defaultValue={cuisines[0].id} className="mt-10">
      <div className="mx-auto max-w-7xl px-5 sm:px-8">
        <Tabs.List aria-label="Dishes by cuisine" className={tabList}>
          {cuisines.map((c) => (
            <Tabs.Trigger key={c.id} value={c.id} className={tabTrigger}>{c.label}</Tabs.Trigger>
          ))}
        </Tabs.List>
      </div>
      {cuisines.map((c) => (
        <Tabs.Content key={c.id} value={c.id} className="tabs-panel focus-visible:outline-none">
          <DishRail label={c.label} dishes={c.dishes} more={c.more} />
        </Tabs.Content>
      ))}
    </Tabs.Root>
  );
}

function DishRail({ label, dishes, more }: { label: string; dishes: Dish[]; more: string[] }) {
  const rail = useRef<HTMLUListElement>(null);
  const move = (dir: 1 | -1) => {
    const el = rail.current;
    const card = el?.firstElementChild;
    if (!el || !card) return;
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    el.scrollBy({ left: dir * (card.clientWidth + 20) * 2, behavior: calm ? "auto" : "smooth" });
  };
  const arrow = "flex size-12 items-center justify-center rounded-full bg-sky-mist transition-colors hover:bg-sky";
  return (
    <>
      <ul ref={rail} tabIndex={0} aria-label={`${label} dishes`} className={`mt-8 flex snap-x snap-mandatory gap-4 overflow-x-auto pb-2 [scrollbar-width:none] sm:gap-5 ${railPad}`}>
        {dishes.map((d) => (
          <li key={d.name} className="w-[18rem] shrink-0 snap-start sm:w-[25rem]">
            <div className="relative aspect-[4/3] overflow-hidden rounded-[2rem] bg-raised">
              <Image src={d.image} alt={d.alt} fill sizes="(min-width: 640px) 400px, 288px" className="object-cover" />
            </div>
            <h3 className="mt-5 text-2xl font-extrabold">{d.name}</h3>
            <p className="mt-1.5 text-[15px] text-muted">{d.description}</p>
          </li>
        ))}
      </ul>
      <div className="mx-auto mt-8 flex max-w-7xl items-start justify-between gap-10 px-5 sm:px-8">
        <p className="max-w-3xl text-muted">
          <span className="font-semibold text-night-sky">Also on request:</span> {more.join(", ").toLowerCase()}
        </p>
        <div className="hidden shrink-0 gap-2 sm:flex">
          <button type="button" className={arrow} aria-label="Previous dishes" onClick={() => move(-1)}><ArrowLeft className="size-5" /></button>
          <button type="button" className={arrow} aria-label="More dishes" onClick={() => move(1)}><ArrowRight className="size-5" /></button>
        </div>
      </div>
    </>
  );
}
