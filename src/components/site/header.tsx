"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState, type MouseEvent } from "react";
import { Menu, X } from "lucide-react";
import { Wordmark } from "./logo";
import { scrollToId } from "./hash-scroll";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

const nav = [
  { href: "/services", label: "Services & menus" },
  { href: "/about", label: "About" },
  { href: "/#faq", label: "FAQ" },
  { href: "/contact", label: "Contact" },
];

function scrollToHash(hash: string) {
  window.history.pushState(null, "", `/#${hash}`);
  scrollToId(hash, "instant");
  // Retries cover fonts/images and the mobile drawer unmounting after close.
  for (const ms of [120, 320, 600]) {
    window.setTimeout(() => scrollToId(hash, "instant"), ms);
  }
}

export function SiteHeader() {
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const pathname = usePathname();

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  function onNavClick(e: MouseEvent<HTMLAnchorElement>, href: string) {
    const hash = href.includes("#") ? href.split("#")[1] : "";
    if (!hash) {
      setOpen(false);
      return;
    }
    const path = href.split("#")[0] || "/";
    // Already on home: Next Link won't scroll to the hash, so we do it.
    // Close the mobile drawer first — scrolling while it's open measures the
    // wrong Y, then the drawer unmounts and FAQ ends up above the viewport.
    if (pathname === path) {
      e.preventDefault();
      setOpen(false);
      window.setTimeout(() => scrollToHash(hash), 180);
    } else {
      setOpen(false);
    }
  }

  return (
    <header className="sticky top-0 z-40 px-3 pt-3 sm:px-5">
      <div
        className={cn(
          "mx-auto flex h-16 max-w-[78rem] items-center justify-between rounded-full bg-white pl-3 pr-2.5 transition-shadow duration-200",
          scrolled || open ? "shadow-[0_10px_30px_-8px_rgba(11,34,57,0.28)]" : "shadow-[0_2px_10px_-2px_rgba(11,34,57,0.12)]",
        )}
      >
        <Link href="/" aria-label="Sonia Brown home" onClick={() => setOpen(false)} className="rounded-full">
          <Wordmark />
        </Link>
        <nav className="hidden items-center gap-1 md:flex" aria-label="Main">
          {nav.map((n) => (
            <Link
              key={n.href}
              href={n.href}
              onClick={(e) => onNavClick(e, n.href)}
              aria-current={pathname === n.href ? "page" : undefined}
              className={cn(
                "rounded-full px-4 py-2 text-[15px] font-medium text-night-sky/80 transition-colors hover:bg-sky-mist hover:text-night-sky",
                pathname === n.href && "bg-sky-mist text-night-sky",
              )}
            >
              {n.label}
            </Link>
          ))}
          <Button asChild className="ml-2 px-6">
            <Link href="/book">Book Sonia</Link>
          </Button>
        </nav>
        <div className="flex items-center gap-1 md:hidden">
          <Button asChild className="px-5">
            <Link href="/book">Book</Link>
          </Button>
          <button
            className="flex size-11 items-center justify-center rounded-full transition-colors hover:bg-raised"
            aria-label={open ? "Close menu" : "Open menu"}
            aria-expanded={open}
            onClick={() => setOpen((o) => !o)}
          >
            {open ? <X className="size-5" /> : <Menu className="size-5" />}
          </button>
        </div>
      </div>
      {open && (
        <nav className="absolute inset-x-3 top-[5.25rem] rounded-[1.75rem] bg-white p-3 shadow-[0_18px_40px_-10px_rgba(11,34,57,0.35)] sm:inset-x-5 md:hidden" aria-label="Mobile">
          <ul>
            {nav.map((n) => (
              <li key={n.href}>
                <Link
                  href={n.href}
                  onClick={(e) => onNavClick(e, n.href)}
                  aria-current={pathname === n.href ? "page" : undefined}
                  className={cn("block rounded-2xl px-4 py-3.5 font-display text-2xl font-semibold", pathname === n.href && "bg-sky-mist")}
                >
                  {n.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      )}
    </header>
  );
}
