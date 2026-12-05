"use client";

import { useLayoutEffect, useState, type MouseEvent } from "react";
import { useLocation, useNavigate } from "react-router";
import { smoothScrollToHref } from "@/components/ui/prisma-hero";

/* ---------------- Site header ----------------
   Fixed top bar per the mockup: ABHI mark left, chapter links centered,
   Let's-talk pill right. Transparent over the hero, fine over dark sections. */

const LINKS = [
  { label: "Work", href: "/allprojects" },
  { label: "Process", href: "#build" },
  { label: "Play", href: "#lab" },
  { label: "About", href: "#about" },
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

  // The scrolled bar is snow white, so its text is dark; over a light hero the bare bar is dark too.
  const darkText = scrolled || lightHero;
  // On the home page the bar stays out of the way at the very top and slides in once you scroll.
  const hidden = location.pathname === "/" && !scrolled;

  return (
    <header
      className={`vt-site-header fixed inset-x-0 top-0 z-50 transition-[background-color,border-color,transform,opacity] duration-500 motion-reduce:transition-none ${
        hidden ? "pointer-events-none -translate-y-full opacity-0" : "translate-y-0 opacity-100"
      } ${
        scrolled
          ? "border-b border-black/10 bg-[#FFFAFA]/40 backdrop-blur-md"
          : "border-b border-transparent bg-transparent"
      }`}
    >
      <div className="grid grid-cols-[1fr_auto] items-center px-6 py-4 md:px-[120px] md:py-5">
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
          {LINKS.map((item) => (
            <a
              key={item.label}
              href={item.href}
              onClick={goSection(item.href)}
              className={`text-base transition-colors hover:text-[#FF5400] ${darkText ? "text-[#17130f]/70" : "text-[#E1E0CC]/70"}`}
            >
              {item.label}
            </a>
          ))}
        </nav>
      </div>
    </header>
  );
}
