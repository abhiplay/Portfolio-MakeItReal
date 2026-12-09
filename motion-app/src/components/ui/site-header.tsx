"use client";

import { useLayoutEffect, useState, type MouseEvent } from "react";
import { useLocation, useNavigate } from "react-router";
import { smoothScrollToHref } from "@/components/ui/prisma-hero";

/* ---------------- Site header ----------------
   Fixed top bar per the mockup: ABHI mark left, chapter links centered,
   Let's-talk pill right. Transparent over the hero, fine over dark sections. */

const LINKS = [
  { label: "Work", href: "/allprojects" },
  { label: "About", href: "/about" },
];

export function SiteHeader() {
  const location = useLocation();
  const navigate = useNavigate();

  // Transparent over the hero; gains a blurred backdrop once scrolled.
  const [scrolled, setScrolled] = useState(false);
  // A page can mark a light hero with data-header-tone="light". Under it, the transparent header uses dark text.
  const [lightHero, setLightHero] = useState(false);

  // Chapter anchors live on home; from /allprojects, go home first.
  const goSection = (href: string) => (e: MouseEvent) => {
    // Page links go through the router, so there is no full reload.
    if (href.startsWith("/")) {
      e.preventDefault();
      // a section on the page already open: just glide to it
      const [path, hash] = href.split("#");
      if (hash && path === location.pathname) smoothScrollToHref("#" + hash);
      else navigate(href);
      return;
    }
    if (!href.startsWith("#") || href.length < 2) return;
    e.preventDefault();
    if (location.pathname !== "/") {
      navigate("/");
      window.setTimeout(() => smoothScrollToHref(href), 120);
    } else {
      smoothScrollToHref(href);
    }
  };

  // A layout effect, so the scrolled state is correct in the commit that changes pages.
  useLayoutEffect(() => {
    let raf = 0;
    const update = () => {
      raf = 0;
      setScrolled((s) => {
        const next = window.scrollY > 24;
        return s === next ? s : next;
      });
      // True while a light hero sits under the header's bar.
      const hero = document.querySelector<HTMLElement>('[data-header-tone="light"]');
      const rect = hero?.getBoundingClientRect();
      const light = !!rect && rect.top <= 40 && rect.bottom > 40;
      setLightHero((s) => (s === light ? s : light));
    };
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(update);
    };
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      if (raf) cancelAnimationFrame(raf);
    };
  }, [location.pathname]);

  // The bar is snow white with dark text everywhere, except at the very top of the home
  // page, where it stays transparent with light text over the hero scene.
  const bar = scrolled || location.pathname !== "/";
  const darkText = bar || lightHero;

  // Which nav link is the page you are on: Work covers the archive and every case study.
  const isCurrent = (href: string) =>
    href === "/allprojects"
      ? location.pathname === "/allprojects" || location.pathname.startsWith("/work/")
      : href === "/about"
        ? location.pathname === "/about"
        : false;

  return (
    <header
      className={`vt-site-header fixed inset-x-0 top-0 z-50 transition-colors duration-500 motion-reduce:transition-none ${
        bar
          ? // frosted glass: see-through white, a strong blur, a bright top edge and a soft shadow
            "border-b border-white/50 bg-white/45 shadow-[inset_0_1px_0_rgba(255,255,255,0.7),0_10px_30px_-14px_rgba(0,0,0,0.35)] backdrop-blur-xl backdrop-saturate-150"
          : "border-b border-transparent bg-transparent"
      }`}
    >
      <div className="grid grid-cols-[1fr_auto] items-center px-6 py-4 md:px-[60px] md:py-5">
        <a
          href="#top"
          onClick={(e) => {
            e.preventDefault();
            // From another page, go home; the route change scrolls to the top.
            if (location.pathname !== "/") {
              navigate("/");
              return;
            }
            if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
              window.scrollTo(0, 0);
            } else {
              window.scrollTo({ top: 0, behavior: "smooth" });
            }
          }}
          className={`justify-self-start text-xl font-extrabold tracking-tight ${darkText ? "text-[#17130f]" : "text-white"}`}
        >
          ABHINESH B.
        </a>

        <nav className="hidden items-center gap-8 justify-self-end md:flex lg:gap-12">
          {LINKS.map((item) => {
            const current = isCurrent(item.href);
            return (
              <a
                key={item.label}
                href={item.href}
                onClick={goSection(item.href)}
                aria-current={current ? "page" : undefined}
                className={`relative text-base transition-colors hover:text-[#FF5400] ${
                  current
                    ? `font-semibold after:absolute after:-bottom-1.5 after:left-0 after:h-[2px] after:w-full after:rounded-full after:bg-[#FF5400] ${
                        darkText ? "text-[#17130f]" : "text-white"
                      }`
                    : darkText
                      ? "text-[#17130f]/70"
                      : "text-[#E1E0CC]/70"
                }`}
              >
                {item.label}
              </a>
            );
          })}
        </nav>
      </div>
    </header>
  );
}
