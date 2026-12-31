/* Light from a tall window on the wall behind the page, the same as in the 3D classroom. */

const PANES = Array.from({ length: 12 }, (_, i) => i);

export function SunPatch({ className }: { className: string }) {
  return (
    <div aria-hidden className={`pointer-events-none absolute -z-10 grid aspect-[3/4.6] grid-cols-3 gap-[3.2%] blur-[2px] [transform:skew(-17deg,6deg)] [mask-image:radial-gradient(60%_50%_at_30%_78%,rgba(0,0,0,0.45),#000_70%)] ${className}`}>
      {PANES.map((i) => (
        <span key={i} className="bg-[#FFEFC8]/80" />
      ))}
    </div>
  );
}
