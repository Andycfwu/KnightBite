import type { Route } from "next";

import { HallCard, HallCardStatus } from "@/components/home/HallCard";
import { DiningHall, DiningHallId } from "@/lib/types";

type HallSelectorProps = {
  halls: DiningHall[];
  statusByHall?: Partial<Record<DiningHallId, HallCardStatus>>;
};

export function HallSelector({ halls, statusByHall }: HallSelectorProps) {
  return (
    <div className="home-hallGrid">
      {halls.map((hall, index) => (
        <HallCard
          key={hall.id}
          hall={hall}
          href={`/hall/${hall.id}` as Route}
          status={statusByHall?.[hall.id]}
          priority={index < 2}
        />
      ))}
    </div>
  );
}
