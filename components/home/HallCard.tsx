import type { Route } from "next";
import Image from "next/image";
import Link from "next/link";
import { DiningIcon } from "@/components/ui/DiningIcon";
import { HALL_GUIDES } from "@/lib/hall-guides";
import type { DiningHall } from "@/lib/types";

export type HallCardStatus = {
  state: "open" | "closed";
  menuConfirmed: boolean;
  mealLabel?: string;
  detail: string;
  updatedLabel?: string;
  sourceLabel?: string;
};

type HallCardProps = {
  hall: DiningHall;
  href: Route;
  status?: HallCardStatus;
  priority?: boolean;
};

export function HallCard({ hall, href, status, priority = false }: HallCardProps) {
  const map = HALL_GUIDES[hall.id];
  const title = hall.name.replace(/ Dining (Hall|Commons)$/, "");

  return <article className="home-hallCard" aria-labelledby={`home-${hall.id}-title`}>
    <Link href={href} className="home-hallLink" aria-label={`Explore ${hall.name} map and menu`} aria-describedby={`home-${hall.id}-meta home-${hall.id}-hours`}>
      <div className="home-mapPreview">
        <Image src={map.image.src} alt={`${map.name} station layout preview`} width={map.image.width} height={map.image.height}
          sizes="(max-width: 680px) 90px, 300px" priority={priority} className="home-mapImage" />
      </div>
      <div className="home-cardBody" data-hours={status?.state}>
        <h2 id={`home-${hall.id}-title`}>{title}{hall.shortName !== title && <small>{hall.shortName}</small>}</h2>
        <div id={`home-${hall.id}-hours`}>{status?.state === "open" && status.mealLabel !== "Typical hours" && status.mealLabel
          ? `Typical ${status.mealLabel.toLowerCase()} hours` : status?.detail}</div>
        <div id={`home-${hall.id}-meta`} className="home-cardSource">
          <span className={status?.menuConfirmed ? "livi-liveDot" : "livi-unknownDot"} />
          <span>{status?.sourceLabel ?? "Menu status unavailable"}</span>
          {status?.updatedLabel && <span className="home-time">{status.updatedLabel}</span>}
          <span className="sr-only">{map.campus} · {map.zones.length} mapped stations</span>
        </div>
      </div>
      <span className="home-arrow"><span>View menu</span><DiningIcon name="arrow" /></span>
    </Link>
  </article>;
}
