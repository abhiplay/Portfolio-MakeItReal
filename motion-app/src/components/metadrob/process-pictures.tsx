import type { ReactNode } from "react";
import { Check, MousePointer2, RotateCcw, ShoppingBag, Store, Target } from "lucide-react";

/* One picture per step of the design process, each showing what that step's text says, in the look of the shop.
   Only facts from the page's own copy are used. The pictures are decoration for screen readers: the text says it all. */

const SHOP = "/projects/metadrob/walk/";
const PAPER = "bg-[#FBF7F0] shadow-[0_10px_24px_-10px_rgba(60,40,18,0.5)]";
const INK = "text-[#2A2019]";

const Picture = ({ children, className = "" }: { children: ReactNode; className?: string }) => (
  <div aria-hidden className={`relative h-[300px] select-none overflow-hidden rounded-[16px] md:h-[330px] ${className}`}>
    {children}
  </div>
);

/** A face from the walk's last picture. `x` and `y` are where it is, in percent. */
const Face = ({ x, y }: { x: number; y: number }) => (
  <span className="block h-12 w-12 rounded-full border-2 border-white bg-[#E8C6A8]" style={{ backgroundImage: `url(${SHOP}still-3.webp)`, backgroundSize: "1150px auto", backgroundPosition: `${-x * 11.5 + 22}px ${-y * 6.47 + 22}px` }} />
);

/** Research notes pinned to the shop's wall. */
function Discover() {
  const notes = [
    { title: "Merchant needs", icon: <Store />, at: "left-[7%] top-[7%] -rotate-3", tone: "bg-[#FBF7F0]" },
    { title: "User goals", icon: <Target />, at: "right-[7%] top-[9%] rotate-2", tone: "bg-[#F3D9A4]" },
  ];
  const note = "absolute flex h-[41%] w-[41%] flex-col justify-between p-4 shadow-[0_12px_22px_-10px_rgba(60,40,18,0.55)]";
  const pin = <span className="absolute left-1/2 top-2 h-2.5 w-2.5 -translate-x-1/2 rounded-full bg-[#D9633A] shadow-[0_2px_3px_rgba(60,30,10,0.5)]" />;
  return (
    <Picture className="bg-[#CFD3BA]">
      {notes.map((n) => (
        <div key={n.title} className={`${note} ${n.at} ${n.tone}`}>
          {pin}
          <span className="mt-2 text-[#6B4226] [&>svg]:h-9 [&>svg]:w-9 [&>svg]:stroke-[1.4]">{n.icon}</span>
          <span className={`text-[15px] font-medium leading-tight ${INK}`}>{n.title}</span>
        </div>
      ))}
      <div className={`${note} bottom-[5%] left-[27%] !w-[46%] rotate-1 bg-[#F0C3A6]`}>
        {pin}
        {/* a shelf with one place still empty */}
        <span className="mt-3 flex items-end gap-2 border-b-2 border-[#6B4226] pb-0.5 text-[#6B4226]">
          <ShoppingBag className="h-7 w-7" strokeWidth={1.5} />
          <span className="h-7 w-7 rounded-[4px] border-[1.5px] border-dashed border-[#6B4226]" />
          <ShoppingBag className="h-7 w-7" strokeWidth={1.5} />
        </span>
        <span className={`text-[15px] font-medium leading-tight ${INK}`}>Market gaps</span>
      </div>
    </Picture>
  );
}

/** The brief: problem, two personas, one measure of success. */
function Define() {
  const label = "text-[13px] text-[#6E5F52]";
  return (
    <Picture className="bg-[#E8C6A8]">
      <div className={`absolute inset-x-[7%] bottom-0 top-[9%] flex flex-col gap-3 rounded-t-[6px] px-5 pt-5 ${PAPER} ${INK}`}>
        <div>
          <p className={label}>Problem</p>
          <p className="mt-0.5 text-[16px] font-medium leading-snug">Online stores rarely feel like real ones.</p>
        </div>
        <div className="grid grid-cols-2 gap-3 border-t border-[#6E5F52]/25 pt-3">
          {[
            { who: "Merchant", does: "Builds and publishes", x: 32.8, y: 58.6 },
            { who: "Shopper", does: "Explores and buys", x: 2.75, y: 63.2 },
          ].map((p) => (
            <div key={p.who}>
              <Face x={p.x} y={p.y} />
              <p className="mt-1.5 text-[15px] font-medium">{p.who}</p>
              <p className="text-[13px] leading-snug text-[#4A3C31]">{p.does}</p>
            </div>
          ))}
        </div>
        <div className="border-t border-[#6E5F52]/25 pt-3">
          <p className={label}>Success</p>
          <p className="mt-0.5 text-[15px] font-medium">New store builder registrations</p>
        </div>
      </div>
    </Picture>
  );
}

/** The flow, and a wireframe of the screen it leads to. */
function Design() {
  return (
    <Picture className="bg-[#DDD0BE]">
      <div className={`absolute inset-x-[7%] top-[9%] flex items-center text-[14px] font-medium ${INK}`}>
        {["Build", "Publish", "Shop"].map((s, i) => (
          <div key={s} className={`flex items-center ${i ? "flex-1" : ""}`}>
            {i > 0 && <span className="h-[1.5px] flex-1 bg-[#6B4226]" />}
            <span className="rounded-full border-[1.5px] border-[#6B4226] bg-[#FBF7F0] px-3.5 py-1.5">{s}</span>
          </div>
        ))}
      </div>
      <div className="absolute inset-x-[7%] bottom-0 top-[27%] overflow-hidden rounded-t-[10px] border-[1.5px] border-b-0 border-[#6B4226] bg-[#F3EADD]">
        <div className="flex h-7 items-center gap-1.5 border-b-[1.5px] border-[#6B4226] px-3">
          <span className="h-2 w-14 rounded-full bg-[#6B4226]/35" />
          <span className="ml-auto h-3 w-10 rounded-full border-[1.5px] border-[#6B4226]" />
        </div>
        {/* the walk's own line drawing of the empty shop */}
        <img src={`${SHOP}stage-2.webp`} alt="" loading="lazy" className="h-full w-full object-cover object-[50%_62%]" />
        <div className="absolute bottom-5 left-4 top-11 grid w-[27%] content-start gap-2 rounded-[6px] border-[1.5px] border-dashed border-[#6B4226] bg-[#FBF7F0] p-2.5">
          <span className="h-2 w-3/4 rounded-full bg-[#6B4226]/35" />
          {[0, 1, 2].map((i) => (
            <span key={i} className="h-8 rounded-[4px] border-[1.5px] border-[#6B4226]/60" />
          ))}
        </div>
      </div>
    </Picture>
  );
}

/** The editor: a room put together from ready-made parts. */
function Build() {
  return (
    <Picture>
      <img src={`${SHOP}still-1.webp`} alt="" loading="lazy" className="h-full w-full object-cover object-[50%_40%]" />
      <div className="absolute inset-x-4 bottom-4 mx-auto max-w-[380px] rounded-[16px] bg-[#1F1813] p-3 text-[#F6F0E6] shadow-[0_18px_44px_-16px_rgba(20,12,6,0.8)]">
        <p className="mb-2 text-[14px] font-medium">Products</p>
        <div className="grid grid-cols-4 gap-2">
          {["olive", "clay", "shelf", "plant"].map((t) => (
            <span key={t} className={`grid h-16 place-items-center rounded-[10px] bg-[#F6F0E6] ${t === "clay" ? "shadow-[0_0_0_2px_#E0693A]" : ""}`}>
              <img src={`${SHOP}thumbs/${t}.webp`} alt="" loading="lazy" className="h-12 w-12 object-contain" />
            </span>
          ))}
        </div>
        <MousePointer2 className="absolute bottom-1 left-[42%] h-7 w-7 fill-[#2A2019] text-white" strokeWidth={1.6} />
      </div>
    </Picture>
  );
}

/** Both sides try it, then it goes round again. */
function Validate() {
  const tested = (who: string) => (
    <span className={`absolute bottom-4 left-4 inline-flex items-center gap-2 rounded-full py-1.5 pl-2 pr-4 text-[14px] font-medium ${PAPER} ${INK}`}>
      <Check className="h-5 w-5 rounded-full bg-[#A9B08E] p-1" strokeWidth={3.5} />
      {who}
    </span>
  );
  return (
    <Picture className="grid grid-cols-2 gap-1 bg-[#EBE1D4]">
      <div className="relative overflow-hidden">
        <img src="/projects/metadrob/real-create.webp" alt="" loading="lazy" className="h-full w-full object-cover object-left" />
        {tested("Merchants")}
      </div>
      <div className="relative overflow-hidden">
        <img src={`${SHOP}still-3.webp`} alt="" loading="lazy" className="absolute left-0 top-0 h-[150%] max-w-none origin-top-left -translate-x-[24%] -translate-y-[27%]" />
        {tested("Shoppers")}
      </div>
      <span className={`absolute left-1/2 top-1/2 inline-flex -translate-x-1/2 -translate-y-1/2 items-center gap-2 rounded-full bg-[#1F1813] px-4 py-2.5 text-[14px] font-medium text-[#F6F0E6] shadow-[0_12px_30px_-8px_rgba(20,12,6,0.8)]`}>
        <RotateCcw className="h-4 w-4" />
        Iterate
      </span>
    </Picture>
  );
}

/** In the order of the steps in data/case-studies.ts. */
const STEPS = [Discover, Define, Design, Build, Validate];

export function ProcessPicture({ step }: { step: number }) {
  const Step = STEPS[step];
  return Step ? <Step /> : null;
}
