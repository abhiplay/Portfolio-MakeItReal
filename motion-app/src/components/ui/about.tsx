"use client";

import type * as React from "react";
import type { ReactNode } from "react";
import {
  siClaude,
  siCss,
  siFramer,
  siGoogleanalytics,
  siGooglegemini,
  siHotjar,
  siHtml5,
  siJavascript,
  siLottiefiles,
  siNextdotjs,
  siRive,
  siTypescript,
  type SimpleIcon,
} from "simple-icons";
import LanyardBadge from "@/components/ui/lanyard-badge";
import { TabbyCat } from "@/components/ui/tabby-cat";

/* ---------------- About ----------------
   Laid out like a profile page: a big numbered header, a physics lanyard with
   an ID card on the left (drag it, tap to flip it), the introduction in the
   middle, and the tools on the right.
   Answers: WHO IS THIS PERSON, UP CLOSE? */

const PHOTO = "/art/about-photos.webp";
const EMAIL = "abhinesh.productdesign@gmail.com";
const LINKEDIN = "https://www.linkedin.com/in/abhibhadoria/";

function hideOnError(e: React.SyntheticEvent<HTMLImageElement>) {
  e.currentTarget.style.display = "none";
}

/* Hover: the tile lifts and grows with a springy ease, its shadow deepens, and a
   small name label fades in underneath. */
const TILE_FX =
  "group relative flex h-[54px] w-[54px] cursor-default items-center justify-center rounded-2xl shadow-[0_6px_18px_rgba(0,0,0,0.10)] transition-[transform,box-shadow] duration-300 ease-[cubic-bezier(.3,1.6,.5,1)] hover:z-30 hover:-translate-y-1.5 hover:scale-110 hover:shadow-[0_16px_26px_-6px_rgba(0,0,0,0.28)] motion-reduce:transition-none motion-reduce:hover:transform-none";

function TileTip({ label }: { label: string }) {
  return (
    <span
      aria-hidden
      className="pointer-events-none absolute left-1/2 top-full z-10 mt-2 -translate-x-1/2 translate-y-1 whitespace-nowrap rounded-md bg-neutral-900 px-2 py-1 text-[11px] font-medium text-white opacity-0 transition duration-200 group-hover:translate-y-0 group-hover:opacity-100"
    >
      {label}
    </span>
  );
}

function Tile({ label, children }: { label: string; children: ReactNode }) {
  return (
    <span className={`${TILE_FX} bg-white`}>
      {children}
      <span className="sr-only">{label}</span>
      <TileTip label={label} />
    </span>
  );
}

function BrandTile({ icon }: { icon: SimpleIcon }) {
  return (
    <Tile label={icon.title}>
      <svg aria-hidden viewBox="0 0 24 24" className="h-7 w-7" fill={`#${icon.hex}`}>
        <path d={icon.path} />
      </svg>
    </Tile>
  );
}

/* Adobe app tiles: a dark square with the two-letter mark, as on the apps themselves. */
function AdobeTile({ abbr, label, bg, fg }: { abbr: string; label: string; bg: string; fg: string }) {
  return (
    <span className={`${TILE_FX} text-[22px] font-bold leading-none`} style={{ background: bg, color: fg }}>
      <span aria-hidden>{abbr}</span>
      <span className="sr-only">{label}</span>
      <TileTip label={label} />
    </span>
  );
}

function LogoTile({ src, label }: { src: string; label: string }) {
  return (
    <Tile label={label}>
      <img src={src} alt="" className="h-7 w-7 object-contain" />
    </Tile>
  );
}

function ToolGroup({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div>
      <h3 className="text-[15px] font-bold text-neutral-950">{title}</h3>
      <div className="mt-4 flex flex-wrap gap-3">{children}</div>
    </div>
  );
}

function CvGroup({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div>
      <h4 className="inline-block border-b-2 border-[#FF4B16] pb-1 text-[16px] font-extrabold tracking-tight text-neutral-950">{title}</h4>
      <div className="mt-4 space-y-5">{children}</div>
    </div>
  );
}

function CvItem({ title, meta }: { title: string; meta: string }) {
  return (
    <p className="text-[15px] font-semibold leading-snug text-neutral-950">
      {title}
      <span className="mt-1 block text-[12.5px] font-medium leading-snug text-neutral-600">{meta}</span>
    </p>
  );
}

function BadgeFront() {
  return (
    <div className="flex h-full w-full flex-col bg-white p-4 pt-9">
      <div className="h-[170px] shrink-0 overflow-hidden rounded-xl bg-neutral-900">
        <img
          src={PHOTO}
          alt="Wall of sketches, wireframes and sticky notes"
          draggable={false}
          onError={hideOnError}
          className="h-full w-full object-cover"
          style={{ objectPosition: "72% 22%" }}
        />
      </div>
      <p className="mt-4 text-[15px] font-bold tracking-wide text-neutral-950">ABHINESH BHADORIA</p>
      <p className="mt-1 text-[12px] leading-snug text-neutral-600">
        product designer
        <br />
        UX · prototyping · emerging tech
      </p>
      <div className="mt-auto flex items-center justify-between text-[10px] text-neutral-500">
        <span>ID · 2026</span>
        <span>tap to flip ↻</span>
      </div>
    </div>
  );
}

function BadgeBack() {
  return (
    <div className="flex h-full w-full flex-col bg-white p-4 pt-9">
      <p className="text-[13px] tracking-[0.2em] text-neutral-800">
        say <b>hello</b>
      </p>
      <ul className="mt-6 space-y-5 text-[12px]">
        <li>
          <span className="block text-[10px] uppercase tracking-widest text-neutral-500">email</span>
          <a
            href={`mailto:${EMAIL}`}
            className="mt-1 block break-all font-medium text-neutral-950 underline decoration-[#FF4B16] underline-offset-4"
          >
            {EMAIL}
          </a>
        </li>
        <li>
          <span className="block text-[10px] uppercase tracking-widest text-neutral-500">linkedin</span>
          <a
            href={LINKEDIN}
            target="_blank"
            rel="noreferrer"
            className="mt-1 block font-medium text-neutral-950 underline decoration-[#FF4B16] underline-offset-4"
          >
            /in/abhibhadoria
          </a>
        </li>
      </ul>
      <div className="mt-auto flex items-center justify-between text-[10px] text-neutral-500">
        <span>ID · 2026</span>
        <span>tap to flip ↻</span>
      </div>
    </div>
  );
}

export function About() {
  return (
    <section
      id="about"
      data-sticker="that's me"
      data-hp-stage="about"
      className="relative ml-[calc(50%-50vw)] w-screen snap-start overflow-hidden bg-[#F4F0E8] font-['Montserrat',sans-serif] text-neutral-900"
    >
      <div className="relative z-10 px-6 pb-20 pt-24 sm:px-8 md:px-[60px] md:pb-28 md:pt-32">
        {/* One grid for the header too, so the text column and the tools column
            sit at fixed widths and the extra space on wide screens is shared
            evenly between the three columns. */}
        <div className="grid items-start gap-y-14 lg:grid-cols-[340px_minmax(0,680px)_240px] lg:grid-rows-[auto_1fr] lg:justify-between lg:gap-x-12 lg:gap-y-16">
          <div className="flex items-end gap-4 lg:col-start-2 lg:row-start-1" data-hp="about-head">
            {/* an orange tabby where the chapter number was: tap, hover, leave it idle, or scroll and it goes for a walk */}
            <TabbyCat />
            <h2 className="pb-1 text-base font-medium text-neutral-500 md:text-lg">the person behind the pixels</h2>
          </div>

          <div data-hp="about-polaroids" className="-mt-8 lg:col-start-1 lg:row-span-2 lg:row-start-1 lg:-mt-32">
            <LanyardBadge
              front={<BadgeFront />}
              back={<BadgeBack />}
              strapText="product designer"
              strapLabel="ABHINESH B."
              strapColor="#2E4DE8"
              inkColor="#DCE4FF"
              flipButton={false}
              cardWidth={240}
              height="760px"
              className="!overflow-visible"
            />
          </div>

          <div className="lg:col-start-2 lg:row-start-2">
            <p className="text-[26px] font-medium tracking-[0.55em] text-neutral-950">hello!</p>
            <p className="mt-3 text-lg text-neutral-800 md:text-xl">Got a moment? Let me introduce myself.</p>

            <h3 className="mt-10 text-xl font-bold text-neutral-950">about me</h3>
            <div className="mt-4 max-w-2xl space-y-5 text-justify text-[15px] leading-[1.75] text-neutral-700">
              <p>
                I&apos;m a product designer with 7+ years of experience across education technology, B2B SaaS,
                mobile apps and 3D/XR commerce. I turn complex, multi-role workflows into clear information
                architecture, interaction design and production-ready interfaces.
              </p>
              <p>
                I&apos;ve shipped AuroScholar, a learning app with about 2 million users, and a no-code 3D virtual
                store editor. Right now I&apos;m focused on AI product design: human-in-the-loop workflows,
                recommendation and review states, and AI-assisted prototyping.
              </p>
              <p>
                I believe creative work needs focus. That&apos;s why I keep my process tight and my involvement
                high, so every project gets my full attention.
              </p>
              <p className="font-medium italic text-neutral-600">
                Professional overthinker. Nerding out on design. Allergic to generic.
              </p>
            </div>

            <div className="mt-12 grid gap-x-10 gap-y-8 sm:grid-cols-2">
              <div className="space-y-8">
                <CvGroup title="Experience">
                  <CvItem
                    title="Senior Executive, UI/UX Designer"
                    meta="Sri Aurobindo Society, Delhi (Sep 2024 – present)"
                  />
                  <CvItem title="Product Designer" meta="Metadrob / Yeppar (Jan 2021 – Sep 2024)" />
                  <CvItem title="UI/UX Designer" meta="Prosquetech (Jan 2020 – Jan 2021)" />
                  <CvItem title="3D Visual Designer" meta="Fragrance Flowers (May 2016 – Jan 2020)" />
                </CvGroup>
                <CvGroup title="Education">
                  <CvItem title="Jaipur National University" meta="2018 – 2021" />
                </CvGroup>
              </div>
              <div className="space-y-8">
                <CvGroup title="Certifications">
                  <CvItem title="Google UX Design Professional Certificate" meta="Coursera (2024)" />
                  <CvItem title="Generative AI Design" meta="LinkedIn Learning (2024)" />
                  <CvItem title="Gen AI Agents: Transform Your Organization" meta="Google Cloud (2026)" />
                  <CvItem title="Gaming and Esports Design" meta="Hero Vired (2023)" />
                </CvGroup>
              </div>
            </div>

            <p className="font-hand mt-10 whitespace-pre-line text-3xl leading-snug text-neutral-900 md:text-4xl">
              {"Curious by default.\nSlightly obsessed with\nfiguring things out."}
            </p>
            <svg
              aria-hidden
              viewBox="0 0 120 14"
              className="mt-2 h-3.5 w-28 text-[#FF4B16]"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.5"
              strokeLinecap="round"
            >
              <path d="M3 10 C 30 3, 60 12, 117 6" />
            </svg>
          </div>

          <div className="space-y-10 lg:col-start-3 lg:row-start-2">
            <ToolGroup title="UI & UX">
              <LogoTile src="/logos/figma.png" label="Figma" />
              <BrandTile icon={siFramer} />
              <LogoTile src="/logos/protopie.png" label="ProtoPie" />
              <BrandTile icon={siRive} />
              <BrandTile icon={siLottiefiles} />
            </ToolGroup>
            <ToolGroup title="Visual design">
              <AdobeTile abbr="Ps" label="Photoshop" bg="#001E36" fg="#31A8FF" />
              <AdobeTile abbr="Ai" label="Illustrator" bg="#330000" fg="#FF9A00" />
              <AdobeTile abbr="Id" label="InDesign" bg="#49021F" fg="#FF3366" />
              <AdobeTile abbr="Pr" label="Premiere Pro" bg="#00005B" fg="#9999FF" />
              <AdobeTile abbr="Ae" label="After Effects" bg="#00005B" fg="#9999FF" />
            </ToolGroup>
            <ToolGroup title="AI and building">
              <BrandTile icon={siClaude} />
              <LogoTile src="/logos/chatgpt-green.png" label="ChatGPT" />
              <BrandTile icon={siGooglegemini} />
              <LogoTile src="/logos/lovable.png" label="Lovable" />
            </ToolGroup>
            <ToolGroup title="Research and analytics">
              <BrandTile icon={siHotjar} />
              <BrandTile icon={siGoogleanalytics} />
            </ToolGroup>
            <ToolGroup title="Front-end">
              <BrandTile icon={siHtml5} />
              <BrandTile icon={siCss} />
              <BrandTile icon={siJavascript} />
              <BrandTile icon={siTypescript} />
              <BrandTile icon={siNextdotjs} />
            </ToolGroup>
          </div>
        </div>
      </div>
    </section>
  );
}
