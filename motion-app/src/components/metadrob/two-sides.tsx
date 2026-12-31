import { DragCompare } from "@/components/ui/drag-compare";

/* One shop from both sides: the merchant's shop in the making and the same shop open to customers. Both pictures
   are the last view of the walk, taken from exactly the same spot. */

const SHOP = "/projects/metadrob/walk/";
const LABEL = "absolute top-3 rounded-full px-3.5 py-1.5 text-[14px] font-medium md:top-5 md:px-4 md:py-2 md:text-[15px]";
const PICTURE = "absolute inset-0 h-full w-full object-cover";

export function TwoSides() {
  return (
    <DragCompare
      label="Change between the merchant's view and the customers' view of the same shop"
      leftName="merchant's view"
      rightName="customers' view"
      right={
        <>
            <img src={`${SHOP}still-3.webp`} alt="" loading="lazy" draggable={false} className={PICTURE} />
            <span className={`${LABEL} right-3 bg-[#FBF7F0] text-[#2A2019] md:right-5`}>Customers shop</span>
        </>
      }
      left={
        <>
          <img src={`${SHOP}view-merchant.webp`} alt="" loading="lazy" draggable={false} className={PICTURE} />
          {/* the bag the merchant is placing: positions are in the uncropped 16:9 picture */}
          <div className="absolute left-1/2 top-0 aspect-video h-full -translate-x-1/2">
            <div className="absolute left-[12.6%] top-[53%] h-[39%] w-[19.6%] border-2 border-[#D9633A]">
              {["-left-1.5 -top-1.5", "-right-1.5 -top-1.5", "-bottom-1.5 -left-1.5", "-bottom-1.5 -right-1.5"].map((c) => (
                <span key={c} className={`absolute h-2.5 w-2.5 border-2 border-[#D9633A] bg-white ${c}`} />
              ))}
            </div>
          </div>
          <span className={`${LABEL} left-3 bg-[#1F1813] text-[#F6F0E6] md:left-5`}>Merchants build</span>
        </>
      }
    />
  );
}
