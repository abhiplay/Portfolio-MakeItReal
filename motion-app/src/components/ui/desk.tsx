"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { CSSProperties, ReactNode } from "react";
import { Link } from "react-router";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";

/* ---------------- Desk ----------------
   A flat illustration of my desk. Five things on it are hotspots: point at
   one (or tap it, or Tab to it) to see what it stands for.
   Answers: HOW DO THESE TOOLS CONNECT TO MY WORK? */

const INK = "#1d1d1f";
const ORANGE = "#FF4B16";
const SLATE = "#5b6475";

type Hotspot = {
  id: number;
  label: string;
  title: string;
  blurb: string;
  cta: string;
  href: string;
  /** Card: small label, big line, hint, and photos fanned out behind it. */
  kicker: string;
  big: string;
  sub: string;
  fan?: string[];
  /** YouTube video id: the card becomes a small music player. */
  youtube?: string;
  /** Badge position in SVG units (viewBox 1200 x 720). */
  bx: number;
  by: number;
};

const HOTSPOTS: Hotspot[] = [
  {
    id: 1,
    label: "Monitor",
    title: "Case studies",
    blurb: "Product work from the first sketch to shipped screens.",
    cta: "See my work",
    kicker: "*01 CASE STUDIES.",
    big: "3 projects",
    sub: "click to open",
    fan: ["/projects/metadrob-hero.webp", "/projects/cbl-cba.png", "/projects/mothers-grace-plate.webp"],
    href: "#work",
    bx: 372,
    by: 206,
  },
  {
    id: 2,
    label: "Laptop",
    title: "Prototypes and experiments",
    blurb: "Framer, ProtoPie and Rive builds I make to find out whether an idea works.",
    cta: "See the lab",
    kicker: "*02 PROTOTYPES.",
    big: "The Lab",
    sub: "click to open",
    fan: ["/projects/exploring-protopie.png", "/projects/auroscholar-home.webp", "/projects/auroscholar-dashboard.webp"],
    href: "#lab",
    bx: 925,
    by: 338,
  },
  {
    id: 3,
    label: "Sketchbook",
    title: "How I build",
    blurb: "Sketches first, then flows, then something you can click.",
    cta: "See the process",
    kicker: "*03 PROCESS.",
    big: "How I build",
    sub: "click to open",
    fan: ["/projects/mothers-grace-beginning-photo.webp", "/projects/mothers-grace-role-plate.webp", "/projects/mothers-grace-outcome-plate.webp"],
    href: "#build",
    bx: 312,
    by: 352,
  },
  {
    id: 4,
    label: "Headphones",
    title: "How I think",
    blurb: "Outcomes, constraints and trade-offs. The thinking behind the screens.",
    cta: "See my work",
    kicker: "*04 ON REPEAT.",
    big: "Now playing",
    sub: "press play, headphones on",
    youtube: "m3FyfsRz7cc",
    href: "#work",
    bx: 714,
    by: 528,
  },
  {
    id: 5,
    label: "Phone",
    title: "Say hello",
    blurb: "Got a hard problem to build? Send me a message.",
    cta: "Get in touch",
    kicker: "*05 CONTACT.",
    big: "Say hello",
    sub: "click to open",
    href: "#contact",
    bx: 1031,
    by: 372,
  },
];

/* Hover and ambient motion. Every animation stops under prefers-reduced-motion. */
const DESK_CSS = `
.dk-svg { overflow: visible; }
.dk-svg .dk-hot { transform-box: fill-box; transform-origin: 50% 100%;
  transition: transform .45s cubic-bezier(.3,1.6,.5,1), filter .4s; }
.dk-svg .dk-hot.on { transform: translateY(-8px) scale(1.04);
  filter: drop-shadow(0 16px 14px rgba(29,29,31,.28)); }
.dk-svg.poked .dk-hot:not(.on) { filter: saturate(.7); }
.dk-svg .dk-badge { transform-box: fill-box; transform-origin: center; transition: transform .35s cubic-bezier(.3,1.6,.5,1); }
.dk-svg .on .dk-badge { transform: scale(1.18); }
.dk-svg .dk-shot { opacity: 0; transition: opacity .5s; }
.dk-svg .on .dk-shot { opacity: 1; }
.dk-svg .dk-peek { opacity: 0; transform-box: fill-box; transform-origin: center; transform: scale(.6);
  transition: opacity .35s .1s, transform .45s .1s cubic-bezier(.3,1.6,.5,1); }
.dk-svg .on .dk-peek { opacity: 1; transform: scale(1); }
.dk-svg .dk-dim { opacity: .5; transition: opacity .5s; }
.dk-svg .on .dk-dim { opacity: 0; }

/* sketchbook: the pencil wiggles and the scribble draws itself */
.dk-svg .dk-pencil { transform-box: fill-box; transform-origin: 100% 50%; }
.dk-svg .on .dk-pencil { animation: dk-write .5s ease-in-out infinite; }
.dk-svg .dk-scribble { stroke-dasharray: 60; stroke-dashoffset: 0; }
.dk-svg .on .dk-scribble { animation: dk-draw 1.1s ease-out; }
@keyframes dk-write { 0%,100% { transform: rotate(0); } 50% { transform: rotate(-7deg) translateY(-2px); } }
@keyframes dk-draw { from { stroke-dashoffset: 60; } to { stroke-dashoffset: 0; } }

/* headphones: bob to the beat, sound waves pulse */
.dk-svg .dk-cans { transform-box: fill-box; transform-origin: 50% 100%; }
.dk-svg .on .dk-cans { animation: dk-bob .6s ease-in-out infinite; }
.dk-svg .dk-wave { opacity: 0; }
.dk-svg .on .dk-wave { animation: dk-wave 1.2s ease-out infinite; }
.dk-svg .on .dk-wave.w2 { animation-delay: .4s; }
@keyframes dk-bob { 0%,100% { transform: translateY(0); } 50% { transform: translateY(-3px); } }
@keyframes dk-wave { 0% { opacity: .9; } 100% { opacity: 0; transform: translateX(var(--wx, 6px)); } }

/* phone: buzzes twice and the screen lights up in the accent colour */
.dk-svg .dk-phone-scr { transition: fill .4s; }
.dk-svg .on .dk-phone-scr { fill: #FF4B16; }
.dk-svg .dk-phone-ui { transition: fill .4s; }
.dk-svg .on .dk-phone-ui { fill: #fff; }
.dk-svg .on .dk-phone { animation: dk-buzz .5s linear 2; }
@keyframes dk-buzz { 0%,100% { translate: 0; } 25% { translate: -2px; } 75% { translate: 2px; } }

/* ambient */
.dk-svg .dk-beam { animation: dk-beam 5s ease-in-out infinite; }
.dk-svg .dk-plant { transform-box: view-box; transform-origin: 156px 446px; animation: dk-sway 5s ease-in-out infinite; }
.dk-svg .dk-today { transform-box: fill-box; transform-origin: center; animation: dk-today 2.6s ease-in-out infinite; }
.dk-svg .dk-steam { animation: dk-steam 3s ease-out infinite; }
.dk-svg .dk-steam.s2 { animation-delay: 1.4s; }
.dk-svg .dk-drawer { transform-box: fill-box; transform-origin: 50% 0; transition: transform .55s cubic-bezier(.3,1.5,.5,1); }
.dk-svg .dk-drawer:hover { transform: translateY(3px); }
@keyframes dk-beam { 0%,100% { opacity: .75; } 50% { opacity: 1; } }
@keyframes dk-sway { 0%,100% { transform: rotate(-1.5deg); } 50% { transform: rotate(1.5deg); } }
@keyframes dk-today { 0%,100% { transform: scale(1); } 50% { transform: scale(1.15); } }
@keyframes dk-steam { 0% { opacity: 0; transform: translateY(8px); } 40% { opacity: .9; } 100% { opacity: 0; transform: translateY(-12px); } }

@media (prefers-reduced-motion: reduce) {
  .dk-svg, .dk-svg * { animation: none !important; transition: none !important; }
}
`;

/* A tiny YouTube player: a thumbnail with a play button; the embed only loads after the click
   (so sound is allowed, and nothing is fetched from the player until then). */
function MusicPlayer({ id, play, onPlay }: { id: string; play: boolean; onPlay: () => void }) {
  return (
    <div className="relative aspect-video w-full overflow-hidden rounded-lg bg-neutral-900">
      {play ? (
        <iframe
          src={`https://www.youtube-nocookie.com/embed/${id}?autoplay=1&rel=0&playsinline=1`}
          title="Music"
          allow="autoplay; encrypted-media; picture-in-picture"
          allowFullScreen
          className="absolute inset-0 h-full w-full border-0"
        />
      ) : (
        <button type="button" onClick={onPlay} aria-label="Play the music" className="group absolute inset-0">
          <img src={`https://i.ytimg.com/vi/${id}/hqdefault.jpg`} alt="" className="h-full w-full object-cover opacity-90 transition group-hover:opacity-100" />
          <span className="absolute left-1/2 top-1/2 grid h-12 w-12 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full bg-[#FF4B16] pl-0.5 text-lg text-white shadow-lg transition group-hover:scale-110">
            ▶
          </span>
        </button>
      )}
    </div>
  );
}

/* The whole hover card is one link: a router link for pages, a plain anchor for #sections. */
function CardAnchor({ href, className, children }: { href: string; className: string; children: ReactNode }) {
  if (href.startsWith("/")) {
    return (
      <Link to={href} className={className}>
        {children}
      </Link>
    );
  }
  return (
    <a href={href} className={className}>
      {children}
    </a>
  );
}

function CardLink({ href, children }: { href: string; children: ReactNode }) {
  const cls = "mt-3 inline-block text-[13px] font-semibold text-[#FF4B16] underline underline-offset-4";
  if (href.startsWith("/")) {
    return (
      <Link to={href} className={cls}>
        {children}
      </Link>
    );
  }
  return (
    <a href={href} className={cls}>
      {children}
    </a>
  );
}

/* ---------- shared soft-3D paint ---------- */

function Paint() {
  const lin = (id: string, a: string, b: string, x2 = 0, y2 = 1) => (
    <linearGradient id={id} x1="0" y1="0" x2={x2} y2={y2}>
      <stop offset="0" stopColor={a} />
      <stop offset="1" stopColor={b} />
    </linearGradient>
  );
  return (
    <>
      {lin("gDark", "#555b69", "#262830")}
      {lin("gSlate", "#707a8e", "#434a5a")}
      {lin("gLeg", "#565b6e", "#2a2d37", 1, 0)}
      {lin("gTop", "#EFB27A", "#CC8343")}
      {lin("gTopFace", "#F7C897", "#EDB07A")}
      {lin("gOrange", "#FF8A4C", "#E83F0C")}
      {lin("gCream", "#FFFFFF", "#EFE3D6")}
      {lin("gFloor", "#F3CFAA", "#E2AA7A")}
      {lin("gPot", "#FFFFFF", "#E9DACB", 1, 0)}
      {lin("gBook", "#FFFFFF", "#F1E8DC", 1, 0)}
      <linearGradient id="gGlare" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stopColor="#fff" stopOpacity=".28" />
        <stop offset=".5" stopColor="#fff" stopOpacity=".06" />
        <stop offset="1" stopColor="#fff" stopOpacity="0" />
      </linearGradient>
      <filter id="dkWood" x="0" y="0" width="100%" height="100%">
        <feTurbulence type="fractalNoise" baseFrequency="0.004 0.2" numOctaves="3" seed="7" />
        <feColorMatrix values="0 0 0 0 .42  0 0 0 0 .21  0 0 0 0 .06  0 0 0 -1.6 1" />
        <feComposite in2="SourceGraphic" operator="in" />
      </filter>
      <filter id="dkBlur" x="-30%" y="-200%" width="160%" height="500%">
        <feGaussianBlur stdDeviation="5" />
      </filter>
      <filter id="dkBlurL" x="-30%" y="-30%" width="160%" height="160%">
        <feGaussianBlur stdDeviation="16" />
      </filter>
      <filter id="dkGrain" x="0" y="0" width="100%" height="100%">
        <feTurbulence type="fractalNoise" baseFrequency=".9" numOctaves="2" seed="3" />
        <feColorMatrix values="0 0 0 0 .3  0 0 0 0 .2  0 0 0 0 .1  0 0 0 .9 -.25" />
      </filter>
      <radialGradient id="gPool" cx=".5" cy=".5" r=".5">
        <stop offset="0" stopColor="#fff3c4" stopOpacity=".75" />
        <stop offset="1" stopColor="#fff3c4" stopOpacity="0" />
      </radialGradient>
      <filter id="dkShadow" x="-20%" y="-20%" width="140%" height="150%">
        <feDropShadow dx="0" dy="7" stdDeviation="6" floodColor="#7a3f1e" floodOpacity=".28" />
      </filter>
      <filter id="dkShadowSm" x="-30%" y="-30%" width="160%" height="170%">
        <feDropShadow dx="0" dy="3" stdDeviation="3" floodColor="#7a3f1e" floodOpacity=".3" />
      </filter>
    </>
  );
}

/* a leaf cut into two flat-shaded halves, like a low-poly leaf */
function Leaf({ x, y, r, s = 1, a = "#6fa35c", b = "#4f8a43" }: { x: number; y: number; r: number; s?: number; a?: string; b?: string }) {
  return (
    <g transform={`translate(${x} ${y}) rotate(${r}) scale(${s})`}>
      <path d="M0 0 C-22 -14 -20 -42 0 -62 Z" fill={a} />
      <path d="M0 0 C22 -14 20 -42 0 -62 Z" fill={b} />
      <path d="M0 0 L0 -58" stroke="#2f5a2a" strokeWidth="1.2" opacity=".5" />
      <path d="M0 -20 L-9 -30 M0 -32 L9 -42 M0 -42 L-7 -50" stroke="#2f5a2a" strokeWidth=".8" opacity=".35" fill="none" />
    </g>
  );
}

/* ---------- wall pieces ---------- */

function Calendar({ now }: { now: Date }) {
  const y = now.getFullYear();
  const m = now.getMonth();
  const first = new Date(y, m, 1).getDay();
  const days = new Date(y, m + 1, 0).getDate();
  const title = `${now.toLocaleString("en", { month: "long" }).toUpperCase()} ${y}`;
  const cells = Array.from({ length: days }, (_, i) => {
    const d = i + 1;
    const idx = first + i;
    return { d, x: 112 + (idx % 7) * 22, y: 138 + Math.floor(idx / 7) * 21 };
  });
  return (
    <g transform="translate(-58 0)" filter="url(#dkShadow)">
      <rect x="94" y="66" width="180" height="187" rx="10" fill="#fff" />
      <path d="M94 76 a10 10 0 0 1 10 -10 h160 a10 10 0 0 1 10 10 v20 h-180 z" fill="#2c3550" />
      <text x="184" y="86" textAnchor="middle" fontSize="12" fontWeight="700" fill="#fff" letterSpacing="2.4">
        {title}
      </text>
      <circle cx="130" cy="66" r="6" fill="none" stroke="#9aa3b2" strokeWidth="3" />
      <circle cx="238" cy="66" r="6" fill="none" stroke="#9aa3b2" strokeWidth="3" />
      {["S", "M", "T", "W", "T", "F", "S"].map((w, i) => (
        <text key={i} x={112 + i * 22} y="120" fontSize="9" fontWeight="700" fill={SLATE} textAnchor="middle">
          {w}
        </text>
      ))}
      {cells.map((c) =>
        c.d === now.getDate() ? (
          <g key={c.d}>
            <circle className="dk-today" cx={c.x} cy={c.y - 3} r="10" fill={ORANGE} />
            <text x={c.x} y={c.y} fontSize="10" fontWeight="700" fill="#fff" textAnchor="middle">
              {c.d}
            </text>
          </g>
        ) : (
          <text key={c.d} x={c.x} y={c.y} fontSize="10" fill={INK} textAnchor="middle">
            {c.d}
          </text>
        ),
      )}
    </g>
  );
}

function Clock({ now }: { now: Date }) {
  const h = now.getHours() % 12;
  const mi = now.getMinutes();
  const mDeg = mi * 6;
  const hDeg = h * 30 + mi * 0.5;
  const label = now.toLocaleTimeString("en", { hour: "numeric", minute: "2-digit" }).toLowerCase();
  return (
    <g>
      <g filter="url(#dkShadow)">
        <circle cx="865" cy="205" r="40" fill="#fff" stroke="#2c3040" strokeWidth="5" />
      </g>
      {Array.from({ length: 12 }, (_, i) => (
        <line
          key={i}
          x1="865"
          y1="174"
          x2="865"
          y2={i % 3 === 0 ? "180" : "177"}
          stroke={INK}
          strokeWidth={i % 3 === 0 ? 2 : 1}
          transform={`rotate(${i * 30} 865 205)`}
        />
      ))}
      <line x1="865" y1="205" x2="865" y2="185" stroke={INK} strokeWidth="3" strokeLinecap="round" transform={`rotate(${hDeg} 865 205)`} />
      <line x1="865" y1="205" x2="865" y2="178" stroke={ORANGE} strokeWidth="2" strokeLinecap="round" transform={`rotate(${mDeg} 865 205)`} />
      <circle cx="865" cy="205" r="3" fill={INK} />
      <text x="865" y="266" textAnchor="middle" fontSize="12" fill={INK} letterSpacing="1.5">
        {label}
      </text>
    </g>
  );
}

function Wall({ now }: { now: Date }) {
  return (
    <g>
      <Calendar now={now} />

      {/* to-do note */}
      <g transform="rotate(-3 285 230)" filter="url(#dkShadowSm)">
        <rect x="238" y="198" width="92" height="62" fill="#FFD98F" />
        <polygon points="238,260 330,260 330,246" fill="#F5C677" />
        <text x="248" y="220" fontSize="10" fontWeight="700" fill={INK}>
          to do:
        </text>
        <text x="248" y="236" fontSize="10" fill={INK}>
          design + test
        </text>
        <text x="248" y="250" fontSize="10" fill={INK}>
          prototype + ship
        </text>
        <circle cx="283" cy="199" r="8" fill="#F26B1D" />
        <circle cx="281" cy="197" r="3" fill="#FFB27F" />
      </g>

      {/* pendant lamp + light cone */}
      <polygon className="dk-beam" points="716,148 788,148 868,430 640,430" fill="url(#deskLight)" />
      <line x1="752" y1="0" x2="752" y2="124" stroke={INK} strokeWidth="2" />
      <path d="M716 152 Q716 122 752 122 Q788 122 788 152 Z" fill="#2c2f3a" />
      <path d="M716 152 Q716 122 752 122 Q744 130 742 152 Z" fill="#454a59" />
      <ellipse cx="752" cy="152" rx="36" ry="5" fill="#fff0b3" />

      <Clock now={now} />

      {/* framed certificate */}
      <g filter="url(#dkShadow)">
        <rect x="940" y="150" width="152" height="112" rx="5" fill="#242630" />
      </g>
      <rect x="949" y="159" width="134" height="94" rx="2" fill="#FBF5EC" />
      <text x="1016" y="184" textAnchor="middle" fontSize="7" letterSpacing="1.5" fill={SLATE}>
        THIS IS TO CERTIFY THAT
      </text>
      <text x="1016" y="204" textAnchor="middle" fontSize="12" fontStyle="italic" fontWeight="700" fill={INK}>
        a very curious human
      </text>
      <text x="1016" y="222" textAnchor="middle" fontSize="7.5" fontWeight="700" letterSpacing="1" fill={INK}>
        PRODUCT DESIGNER
      </text>
      <text x="1016" y="233" textAnchor="middle" fontSize="6.5" fill={SLATE}>
        allergic to generic
      </text>
      <circle cx="1016" cy="244" r="6" fill={ORANGE} />
    </g>
  );
}

/* ---------- room, desk furniture and props ---------- */

function Furniture() {
  return (
    <g>
      <line x1="0" y1="704" x2="1200" y2="704" stroke="#e3dccd" strokeWidth="2" />
      <ellipse cx="600" cy="706" rx="440" ry="12" fill="#FFE3D6" opacity=".7" />
      {/* legs: slim, slightly splayed, with a lit and a shaded face */}
      <polygon points="162,504 182,504 164,704 148,704" fill="url(#gLeg)" />
      <line x1="164" y1="506" x2="150" y2="702" stroke="#9aa3b8" strokeWidth="1.5" opacity=".6" />
      <line x1="1020" y1="506" x2="1040" y2="702" stroke="#9aa3b8" strokeWidth="1.5" opacity=".6" />
      <polygon points="182,504 196,504 180,704 164,704" fill="#2a2d37" />
      <polygon points="1018,504 1038,504 1056,704 1040,704" fill="url(#gLeg)" />
      <polygon points="1004,504 1018,504 1040,704 1024,704" fill="#2a2d37" />
      {/* hanging drawer unit */}
      <g className="dk-drawer" filter="url(#dkShadow)">
        <rect x="830" y="504" width="176" height="122" rx="6" fill="url(#gSlate)" />
        <rect x="830" y="504" width="176" height="6" rx="3" fill="#8b95a9" />
        <rect x="834" y="512" width="168" height="2" fill="#fff" opacity=".12" />
        <rect x="834" y="571" width="168" height="2" fill="#fff" opacity=".1" />
        <line x1="830" y1="565" x2="1006" y2="565" stroke="#262a35" strokeWidth="3" opacity=".7" />
        <rect x="888" y="528" width="60" height="6" rx="3" fill="#F4EFE8" />
        <rect x="888" y="589" width="60" height="6" rx="3" fill="#F4EFE8" />
      </g>
      {/* desk top: a lit upper face and a thick front edge */}
      <g filter="url(#dkShadow)">
        <polygon points="132,474 1068,474 1100,490 100,490" fill="url(#gTopFace)" />
        <rect x="100" y="490" width="1000" height="16" rx="3" fill="url(#gTop)" />
        <rect x="100" y="490" width="1000" height="3" fill="#FFD9AE" opacity=".8" />
      </g>
      <rect x="100" y="490" width="1000" height="16" rx="3" filter="url(#dkWood)" opacity=".55" />
      <polygon points="132,474 1068,474 1100,490 100,490" filter="url(#dkWood)" opacity=".4" />
      <ellipse cx="752" cy="482" rx="190" ry="9" fill="url(#gPool)" />
      {/* contact shadows stay on the table when an object lifts */}
      <g fill="#3b1d0a" opacity=".45" filter="url(#dkBlur)">
        <ellipse cx="510" cy="487" rx="110" ry="7" />
        <ellipse cx="835" cy="487" rx="120" ry="6" />
        <ellipse cx="268" cy="487" rx="86" ry="6" />
        <ellipse cx="1027" cy="487" rx="48" ry="5" />
      </g>
    </g>
  );
}

function Plant() {
  const leaves = [
    { x: 156, y: 452, r: -62, s: 1.0 },
    { x: 156, y: 452, r: -34, s: 1.25 },
    { x: 156, y: 452, r: -8, s: 1.45 },
    { x: 156, y: 452, r: 20, s: 1.3 },
    { x: 156, y: 452, r: 48, s: 1.1 },
    { x: 156, y: 452, r: 72, s: 0.85 },
    { x: 156, y: 452, r: -86, s: 0.7 },
  ];
  return (
    <>
      {/* cream pot */}
      <g filter="url(#dkShadowSm)">
        <path d="M130 452 H182 L176 486 Q156 492 136 486 Z" fill="url(#gPot)" />
        <rect x="127" y="444" width="58" height="12" rx="5" fill="#FFFFFF" />
        <ellipse cx="156" cy="446" rx="25" ry="3.5" fill="#4a3426" />
        <path d="M156 456 L182 456 L176 486 Q166 489 156 490 Z" fill="#000" opacity=".06" />
      </g>
    <g className="dk-plant">
      {/* trailing vine hanging down past the table */}
      <path d="M130 480 C108 520 120 570 108 640" fill="none" stroke="#4f8a43" strokeWidth="3" strokeLinecap="round" />
      {[
        [124, 500, 150],
        [112, 540, 200],
        [118, 580, 160],
        [110, 620, 195],
      ].map(([x, y, r], i) => (
        <Leaf key={i} x={x} y={y} r={r} s={0.5} a="#78ad63" b="#52913f" />
      ))}
      <g filter="url(#dkShadowSm)">
        <Leaf x={150} y={452} r={-128} s={0.7} a="#6aa058" b="#4a8540" />
        <Leaf x={164} y={452} r={122} s={0.65} a="#79ad65" b="#55934a" />
        {leaves.map((l, i) => (
          <Leaf key={i} {...l} a={i % 2 ? "#79ad65" : "#6aa058"} b={i % 2 ? "#55934a" : "#4a8540"} />
        ))}
      </g>
    </g>
    </>
  );
}

function Mug() {
  return (
    <g filter="url(#dkShadowSm)">
      {/* cork coaster */}
      <ellipse cx="623" cy="486" rx="38" ry="6" fill="#B87A45" />
      <ellipse cx="623" cy="484" rx="38" ry="6" fill="#D39A62" />
      <path d="M600 438 H646 V472 Q646 484 623 484 Q600 484 600 472 Z" fill="url(#gCream)" />
      <path d="M646 449 q18 0 18 14 q0 14 -18 14" fill="none" stroke="#F4EBDF" strokeWidth="5" />
      <ellipse cx="623" cy="438" rx="23" ry="5" fill="#6b3b1b" />
      <ellipse cx="623" cy="439" rx="19" ry="3.4" fill="#8a5028" />
      <path d="M604 444 Q603 462 608 474" stroke="#fff" strokeWidth="3" fill="none" opacity=".7" strokeLinecap="round" />
      <path d="M613 464 l10 -16 l10 16 z" fill="#F26B1D" />
      <path className="dk-steam" d="M617 424 q-6 -8 0 -14" fill="none" stroke="#fff" strokeWidth="2" strokeLinecap="round" opacity=".7" />
      <path className="dk-steam s2" d="M629 424 q-6 -8 0 -14" fill="none" stroke="#fff" strokeWidth="2" strokeLinecap="round" opacity=".7" />
    </g>
  );
}

/* ---------- hotspot objects ---------- */

function Monitor() {
  return (
    <g>
      <rect x="340" y="212" width="340" height="190" rx="24" fill="#ffd9a8" opacity=".28" filter="url(#dkBlurL)" />
      <g filter="url(#dkShadow)">
        <rect x="334" y="204" width="352" height="204" rx="12" fill="url(#gDark)" />
        <rect x="334.5" y="204.5" width="351" height="203" rx="11.5" fill="none" stroke="#9aa3b8" strokeOpacity=".55" />
        <rect x="494" y="408" width="32" height="62" fill="url(#gSlate)" />
        <path d="M444 486 Q444 468 466 468 H554 Q576 468 576 486 Z" fill="url(#gDark)" />
      </g>
      <rect x="346" y="216" width="328" height="170" rx="4" fill={INK} />
      {/* the same project photo at rest (dimmed) and on hover (full colour), with a "peek" button */}
      <clipPath id="dkMonClip">
        <rect x="346" y="216" width="328" height="170" rx="4" />
      </clipPath>
      <image href="/projects/metadrob-cover.webp" x="346" y="216" width="328" height="170" preserveAspectRatio="xMidYMid slice" clipPath="url(#dkMonClip)" />
      <polygon points="346,216 520,216 430,386 346,386" fill="url(#gGlare)" clipPath="url(#dkMonClip)" />
      <polygon points="560,216 620,216 530,386 470,386" fill="#fff" opacity=".05" clipPath="url(#dkMonClip)" />
      <rect x="346" y="378" width="328" height="8" fill="#000" opacity=".25" clipPath="url(#dkMonClip)" />
      <circle cx="510" cy="210" r="1.8" fill="#0d0e12" />
      <g className="dk-peek">
        <circle cx="510" cy="301" r="26" fill={INK} />
        <text x="510" y="305" textAnchor="middle" fontSize="11" fontWeight="700" fill="#fff">peek</text>
      </g>
      <rect className="dk-dim" x="346" y="216" width="328" height="170" rx="4" fill={INK} />
    </g>
  );
}

/* The laptop screen is a looping video: a still frame (dimmed) at rest, playing on hover. */
function LaptopScreen({ on }: { on: boolean }) {
  const ref = useRef<HTMLVideoElement>(null);
  useEffect(() => {
    const v = ref.current;
    if (!v) return;
    if (on) void v.play().catch(() => {});
    else v.pause();
  }, [on]);
  return (
    <foreignObject x="760" y="348" width="149" height="98">
      <video
        ref={ref}
        src="/art/laptop-demo.mp4#t=0.1"
        muted
        loop
        playsInline
        preload="metadata"
        aria-hidden
        style={{ width: "100%", height: "100%", objectFit: "cover", display: "block", borderRadius: 2, background: INK }}
      />
    </foreignObject>
  );
}

function Laptop({ on }: { on: boolean }) {
  return (
    <g>
      <g transform="translate(0 12)">
      <g filter="url(#dkShadow)">
        <rect x="752" y="340" width="165" height="116" rx="8" fill="url(#gDark)" />
        <rect x="752.5" y="340.5" width="164" height="115" rx="7.5" fill="none" stroke="#a3abbf" strokeOpacity=".5" />
        <path d="M730 456 H940 L936 467 Q834 472 734 467 Z" fill="#C9CFDA" />
        <path d="M730 456 H940 L939 459 H731 Z" fill="#E6EAF1" />
        <path d="M734 467 Q834 472 936 467 L935 470 Q834 475 735 470 Z" fill="#8f97a8" />
      </g>
      <rect x="760" y="348" width="149" height="98" rx="3" fill={INK} />
      <LaptopScreen on={on} />
      <polygon points="760,348 840,348 800,446 760,446" fill="url(#gGlare)" />
      <rect className="dk-dim" x="760" y="348" width="149" height="98" rx="3" fill={INK} />
      <rect x="800" y="461" width="70" height="3" rx="1.5" fill="#aab1c0" />
      </g>
    </g>
  );
}

function Sketchbook() {
  return (
    <g>
      <g filter="url(#dkShadow)">
        {/* book stack under it */}
        <rect x="196" y="450" width="140" height="14" rx="3" fill="url(#gDark)" />
        <rect x="204" y="464" width="124" height="10" rx="2" fill="#dcd5c6" />
        <rect x="192" y="474" width="148" height="12" rx="3" fill="url(#gSlate)" />
        {/* open sketchbook lying flat: cover, two pages, spine */}
        <rect x="198" y="382" width="128" height="68" rx="6" fill="url(#gDark)" />
      </g>
      <path d="M204 386 Q233 380 262 388 L262 446 Q233 438 204 444 Z" fill="url(#gBook)" />
      <path d="M262 388 Q291 380 320 386 L320 444 Q291 438 262 446 Z" fill="#faf5ec" />
      <line x1="262" y1="388" x2="262" y2="446" stroke="#cfc8b8" strokeWidth="2" />
      {/* left page: a small wireframe sketch and a squiggle */}
      <rect x="214" y="398" width="34" height="22" rx="2" fill="none" stroke={SLATE} strokeWidth="2" />
      <line x1="214" y1="406" x2="248" y2="406" stroke={SLATE} strokeWidth="1.5" />
      <path className="dk-scribble" d="M214 430 q8 -9 16 0 t16 -1" fill="none" stroke={ORANGE} strokeWidth="2.5" strokeLinecap="round" />
      {/* right page: lines of notes */}
      <line x1="272" y1="398" x2="308" y2="396" stroke="#9aa3b2" strokeWidth="2" strokeLinecap="round" />
      <line x1="272" y1="410" x2="304" y2="408" stroke="#9aa3b2" strokeWidth="2" strokeLinecap="round" />
      <line x1="272" y1="422" x2="298" y2="420" stroke="#9aa3b2" strokeWidth="2" strokeLinecap="round" />
      {/* pencil resting across the right page */}
      <g transform="rotate(-16 300 430)">
        <g className="dk-pencil">
          <rect x="286" y="426" width="54" height="7" rx="1" fill="url(#gOrange)" />
          <rect x="334" y="426" width="6" height="7" fill="#f1d6b0" />
          <polygon points="286,426 286,433 276,429.5" fill="#f1d6b0" />
          <polygon points="280,428 280,431 276,429.5" fill={INK} />
        </g>
      </g>
    </g>
  );
}

/* Hung from a hook under the table top, left of the drawers. */
function Headphones() {
  return (
    <g>
      <path d="M772 504 q0 13 6 13 q6 0 6 -13" fill="none" stroke="#8b95a9" strokeWidth="3.5" strokeLinecap="round" />
      <g className="dk-cans" filter="url(#dkShadowSm)">
        <line x1="778" y1="517" x2="778" y2="532" stroke="#2a2d37" strokeWidth="4" strokeLinecap="round" />
        {/* headband: a proper arch over the top */}
        <path d="M750 574 C750 514 806 514 806 574" fill="none" stroke="#2a2d37" strokeWidth="9" strokeLinecap="round" />
        <path d="M752 572 C752 520 788 516 800 540" fill="none" stroke="#5a6072" strokeWidth="2.5" strokeLinecap="round" opacity=".8" />
        {/* ear cups: orange shells, dark cushions */}
        <rect x="737" y="560" width="28" height="46" rx="13" fill="url(#gOrange)" />
        <rect x="791" y="560" width="28" height="46" rx="13" fill="url(#gOrange)" />
        <rect x="756" y="567" width="10" height="32" rx="5" fill="#23252c" />
        <rect x="790" y="567" width="10" height="32" rx="5" fill="#23252c" />
        <ellipse cx="746" cy="580" rx="4" ry="12" fill="#fff" opacity=".4" />
        <ellipse cx="810" cy="580" rx="4" ry="12" fill="#fff" opacity=".4" />
      </g>
      {/* sound waves, shown while hovered */}
      <path className="dk-wave" style={{ "--wx": "-6px" } as CSSProperties} d="M729 575 q-5 9 0 18" fill="none" stroke={ORANGE} strokeWidth="3" strokeLinecap="round" />
      <path className="dk-wave w2" style={{ "--wx": "-6px" } as CSSProperties} d="M720 569 q-8 15 0 30" fill="none" stroke={ORANGE} strokeWidth="3" strokeLinecap="round" />
      <path className="dk-wave" style={{ "--wx": "6px" } as CSSProperties} d="M827 575 q5 9 0 18" fill="none" stroke={ORANGE} strokeWidth="3" strokeLinecap="round" />
    </g>
  );
}

function Phone() {
  return (
    <g transform="translate(-55 0)">
      <g filter="url(#dkShadow)">
        {/* little stand */}
        <path d="M1042 486 L1056 468 L1108 468 L1122 486 Z" fill="url(#gSlate)" />
        <rect x="1058" y="462" width="48" height="7" rx="3" fill="#2a2d37" />
      </g>
      <g className="dk-phone">
        <g transform="rotate(7 1082 466)">
          <rect x="1056" y="384" width="52" height="84" rx="11" fill="url(#gDark)" />
          <rect x="1056.5" y="384.5" width="51" height="83" rx="10.5" fill="none" stroke="#a3abbf" strokeOpacity=".6" />
          <rect className="dk-phone-scr" x="1061" y="390" width="42" height="72" rx="7" fill="#fdf3ea" />
          <rect x="1073" y="393" width="18" height="4" rx="2" fill={INK} />
          <rect className="dk-phone-ui" x="1067" y="405" width="30" height="28" rx="6" fill="url(#gOrange)" />
          <rect x="1067" y="441" width="30" height="4" rx="2" fill="#cfc8b8" />
          <rect x="1067" y="450" width="20" height="4" rx="2" fill="#cfc8b8" />
          <polygon points="1061,390 1085,390 1061,430" fill="#fff" opacity=".35" />
        </g>
      </g>
    </g>
  );
}

const OBJECTS: Record<number, (on: boolean) => ReactNode> = {
  1: () => <Monitor />,
  2: (on) => <Laptop on={on} />,
  3: () => <Sketchbook />,
  4: () => <Headphones />,
  5: () => <Phone />,
};

/* ---------- section ---------- */

export function Desk() {
  const reduce = useReducedMotion();
  const [now, setNow] = useState(() => new Date());
  const [active, setActive] = useState<number | null>(null);
  const wrapRef = useRef<HTMLDivElement>(null);
  const closeTimer = useRef<number | undefined>(undefined);

  useEffect(() => {
    const t = window.setInterval(() => setNow(new Date()), 30_000);
    return () => window.clearInterval(t);
  }, []);

  const open = useCallback((id: number) => {
    window.clearTimeout(closeTimer.current);
    setActive(id);
  }, []);
  const closeSoon = useCallback(() => {
    window.clearTimeout(closeTimer.current);
    closeTimer.current = window.setTimeout(() => setActive(null), 160);
  }, []);

  useEffect(() => {
    if (active === null) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setActive(null);
    const onDown = (e: PointerEvent) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target as Node)) setActive(null);
    };
    window.addEventListener("keydown", onKey);
    window.addEventListener("pointerdown", onDown);
    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("pointerdown", onDown);
    };
  }, [active]);

  useEffect(() => () => window.clearTimeout(closeTimer.current), []);

  const current = useMemo(() => HOTSPOTS.find((h) => h.id === active) ?? null, [active]);

  // The drawing scales with its box; track the width so the card can be placed
  // in pixels and kept inside the box, with its arrow still on the badge.
  // The music card stays mounted once the song has started, so it keeps playing
  // when the card is hidden.
  const [musicOn, setMusicOn] = useState(false);
  const music = HOTSPOTS.find((h) => h.youtube);
  const musicShown = !!music && active === music.id;
  const [boxW, setBoxW] = useState(1200);
  useEffect(() => {
    const el = wrapRef.current;
    if (!el) return;
    const ro = new ResizeObserver(() => setBoxW(el.clientWidth || 1200));
    ro.observe(el);
    setBoxW(el.clientWidth || 1200);
    return () => ro.disconnect();
  }, []);
  const badgeX = current ? current.bx * (boxW / 1200) : 0;
  const cardLeft = Math.min(Math.max(badgeX, 136), Math.max(136, boxW - 136));

  return (
    <section
      id="desk"
      data-sticker="my desk"
      className="relative ml-[calc(50%-50vw)] w-screen snap-start overflow-hidden bg-[#F4F0E8] text-neutral-900"
      style={{
        backgroundImage:
          "linear-gradient(rgba(29,29,31,0.05) 1px, transparent 1px), linear-gradient(90deg, rgba(29,29,31,0.05) 1px, transparent 1px)",
        backgroundSize: "44px 44px",
      }}
    >
      <style>{DESK_CSS}</style>
      <div className="relative z-10 px-6 pb-16 pt-20 sm:px-8 md:px-[60px] md:pb-24 md:pt-28">
        <h2 className="font-display text-[clamp(36px,4.6vw,64px)] font-bold leading-[1.05] tracking-[-0.02em] text-neutral-950">
          design for people.
        </h2>
        <p className="mt-4 text-base text-neutral-800 md:text-lg">
          point at the things on my desk to take a peek{" "}
          <span className="text-sm text-neutral-500">(5 things to find)</span>
        </p>

        <div ref={wrapRef} className="relative mx-auto mt-10 w-full max-w-[1200px]">
          <svg
            viewBox="0 0 1200 720"
            role="group"
            aria-label="My desk. Point at the monitor, laptop, sketchbook, headphones or phone."
            className={`dk-svg block h-auto w-full overflow-visible${active !== null ? " poked" : ""}`}
          >
            <defs>
              <Paint />
              <linearGradient id="deskLight" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0" stopColor="#fff6c9" stopOpacity=".75" />
                <stop offset="1" stopColor="#fff6c9" stopOpacity="0" />
              </linearGradient>
            </defs>

            <Furniture />
            <Wall now={now} />
            <Plant />
            <Mug />

            {HOTSPOTS.map((h) => {
              const isOn = active === h.id;
              return (
                <g
                  key={h.id}
                  tabIndex={0}
                  role="button"
                  aria-label={`${h.id}. ${h.label}: ${h.title}`}
                  aria-expanded={isOn}
                  className={`cursor-pointer outline-none [&:focus-visible_.ring]:stroke-[#1d1d1f]${isOn ? " on" : ""}`}
                  onMouseEnter={() => open(h.id)}
                  onMouseLeave={closeSoon}
                  onFocus={() => open(h.id)}
                  onBlur={closeSoon}
                  onClick={() => (isOn ? setActive(null) : open(h.id))}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault();
                      setActive(isOn ? null : h.id);
                    }
                  }}
                >
                  <g className={`dk-hot${isOn ? " on" : ""}`}>{OBJECTS[h.id](isOn)}</g>
                  <g className="dk-badge">
                    {!reduce && (
                      <circle
                        cx={h.bx}
                        cy={h.by}
                        r="15"
                        fill={ORANGE}
                        opacity=".35"
                        className="animate-ping [transform-box:fill-box] origin-center"
                      />
                    )}
                    <circle className="ring" cx={h.bx} cy={h.by} r="15" fill={isOn ? ORANGE : "#fff"} stroke={ORANGE} strokeWidth="3" style={{ transition: "fill .35s" }} />
                    <text
                      x={h.bx}
                      y={h.by + 5}
                      textAnchor="middle"
                      fontSize="14"
                      fontWeight="700"
                      fill={isOn ? "#fff" : INK}
                      pointerEvents="none"
                    >
                      {h.id}
                    </text>
                  </g>
                </g>
              );
            })}
          </svg>

          <AnimatePresence>
            {current && !current.youtube && (
              <motion.div
                key={current.id}
                initial={reduce ? false : { opacity: 0, scale: 0.85, y: 8 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={reduce ? { opacity: 0 } : { opacity: 0, scale: 0.9 }}
                transition={{ duration: reduce ? 0 : 0.38, ease: [0.3, 1.5, 0.5, 1] }}
                onMouseEnter={() => open(current.id)}
                onMouseLeave={closeSoon}
                className="absolute z-20 hidden w-[270px] sm:block"
                style={{
                  left: `${cardLeft}px`,
                  // Always above the badge, so the card never covers the neighbouring badges.
                  top: `${(current.by - 26) * (boxW / 1200)}px`,
                  translate: "-50% -100%",
                  transformOrigin: "50% 100%",
                }}
              >
                {/* photos fanned out behind the card */}
                {current.fan && (
                  <div aria-hidden className="pointer-events-none absolute inset-x-0 -top-[58px] h-[90px]">
                    {current.fan.map((src, i) => {
                      const rot = [-9, 3, 11][i] ?? 0;
                      const x = [-8, 66, 138][i] ?? 0;
                      return (
                        <motion.img
                          key={src}
                          src={src}
                          alt=""
                          initial={reduce ? false : { opacity: 0, y: 26, rotate: 0 }}
                          animate={{ opacity: 1, y: i === 1 ? -6 : 0, rotate: rot }}
                          transition={{ duration: reduce ? 0 : 0.5, delay: reduce ? 0 : 0.06 * i, ease: [0.3, 1.5, 0.5, 1] }}
                          className="absolute top-0 h-[84px] w-[132px] rounded-lg border-[3px] border-white object-cover shadow-[0_8px_20px_rgba(29,29,31,0.25)]"
                          style={{ left: x }}
                        />
                      );
                    })}
                  </div>
                )}
                  <CardAnchor
                    href={current.href}
                    className="relative block rounded-xl bg-white px-5 pb-4 pt-4 shadow-[0_2px_6px_rgba(29,29,31,0.12),0_30px_60px_-26px_rgba(29,29,31,0.6)]"
                  >
                    <p className="text-[10.5px] font-semibold uppercase tracking-[0.12em] text-neutral-900">{current.kicker}</p>
                    <div className="mt-6 flex items-end justify-between gap-3">
                      <div>
                        <p className="text-[26px] font-bold leading-none tracking-tight text-neutral-950">{current.big}</p>
                        <p className="mt-1.5 text-[12px] text-neutral-500">{current.sub}</p>
                      </div>
                      <span
                        aria-hidden
                        className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-neutral-900 text-[16px] text-white"
                      >
                        ↗
                      </span>
                    </div>
                    {/* little arrow pointing at the badge */}
                    <span
                      aria-hidden
                      className="absolute -bottom-[6px] h-4 w-4 rotate-45 bg-white"
                      style={{ left: `calc(50% - ${cardLeft - badgeX}px - 8px)` }}
                    />
                  </CardAnchor>
              </motion.div>
            )}
          </AnimatePresence>

          {music && music.youtube && (musicShown || musicOn) && (
            <div
              onMouseEnter={() => open(music.id)}
              onMouseLeave={closeSoon}
              className={`absolute z-20 hidden w-[270px] origin-bottom transition-[opacity,transform] duration-300 ease-[cubic-bezier(.3,1.5,.5,1)] sm:block ${musicShown ? "scale-100 opacity-100" : "pointer-events-none scale-90 opacity-0"}`}
              style={{
                left: `${Math.min(Math.max(music.bx * (boxW / 1200), 136), Math.max(136, boxW - 136))}px`,
                top: `${(music.by - 26) * (boxW / 1200)}px`,
                translate: "-50% -100%",
              }}
            >
              <div className="relative rounded-xl bg-white p-3 shadow-[0_2px_6px_rgba(29,29,31,0.12),0_30px_60px_-26px_rgba(29,29,31,0.6)]">
                <MusicPlayer id={music.youtube} play={musicOn} onPlay={() => setMusicOn(true)} />
                <div className="mt-3 flex items-end justify-between gap-3 px-1 pb-1">
                  <div>
                    <p className="text-[10.5px] font-semibold uppercase tracking-[0.12em] text-neutral-900">{music.kicker}</p>
                    <p className="mt-1 text-[22px] font-bold leading-none tracking-tight text-neutral-950">{music.big}</p>
                    <p className="mt-1 text-[12px] text-neutral-500">{musicOn ? "playing, hover away and it keeps going" : music.sub}</p>
                  </div>
                </div>
                <span
                  aria-hidden
                  className="absolute -bottom-[6px] left-1/2 h-4 w-4 -translate-x-1/2 rotate-45 bg-white"
                />
              </div>
            </div>
          )}
        </div>

        {/* Legend pills: hovering one lifts the matching object on the desk. */}
        <div className="mt-6 hidden flex-wrap justify-center gap-2 sm:flex">
          {HOTSPOTS.map((h) => (
            <button
              key={h.id}
              type="button"
              onMouseEnter={() => open(h.id)}
              onMouseLeave={closeSoon}
              onFocus={() => open(h.id)}
              onBlur={closeSoon}
              className="inline-flex items-center gap-2 rounded-full border border-neutral-300 bg-white py-[7px] pl-[7px] pr-4 text-[12.5px] text-neutral-900 transition-all duration-300 hover:-translate-y-0.5 hover:border-neutral-900"
            >
              <i className="grid h-[22px] w-[22px] place-items-center rounded-full bg-[#FF4B16] text-[11px] font-semibold not-italic text-white">
                {h.id}
              </i>
              <b className="font-bold">{h.label}</b>
              <span className="font-light text-neutral-500">{h.title}</span>
            </button>
          ))}
        </div>

        {/* Small screens: the popovers are too cramped, so list the five things. */}
        <ol className="mt-8 space-y-4 sm:hidden">
          {HOTSPOTS.map((h) => (
            <li key={h.id} className="rounded-2xl bg-white p-4 shadow-[0_6px_18px_rgba(0,0,0,0.08)]">
              <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-neutral-500">
                {h.id} · {h.label}
              </p>
              <p className="mt-1 text-base font-bold text-neutral-950">{h.title}</p>
              <p className="mt-1 text-sm leading-relaxed text-neutral-700">{h.blurb}</p>
              {!h.youtube && <CardLink href={h.href}>{h.cta} →</CardLink>}
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
