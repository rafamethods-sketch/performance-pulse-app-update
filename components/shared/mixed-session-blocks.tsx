import type { ReactNode } from "react";
import { getMixedBlockOrder, type MixedBlockOrder } from "@/lib/cardio-prescription";

export function MixedSessionBlocks({ order, strength, cardio }: {
  order?: MixedBlockOrder | null;
  strength: ReactNode;
  cardio: ReactNode;
}) {
  const blocks = { strength, cardio };
  return getMixedBlockOrder(order).map((block) => <div className="contents" key={block}>{blocks[block]}</div>);
}
