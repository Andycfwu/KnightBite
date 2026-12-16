"use client";

import { Navigation } from "@/components/layout/AccountLayout";
import Link from "next/link";
import { useRef, useState } from "react";
import { HallSelector } from "@/components/home/HallSelector";
import type { HallCardStatus } from "@/components/home/HallCard";
import { DiningIcon } from "@/components/ui/DiningIcon";
import { diningHalls } from "@/lib/dining-halls";
import { matchesHallSearch } from "@/lib/hall-guides";
import type { DiningHallId } from "@/lib/types";
import { formatDateLabel } from "@/lib/utils";

type HomeScreenProps = {
  date: string;
  statusByHall: Partial<Record<DiningHallId, HallCardStatus>>;
};

type HallFilter = "all" | "open" | "confirmed";

export function HomeScreen({ date, statusByHall }: HomeScreenProps) {
  const [expanded, setExpanded] = useState(false);
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<HallFilter>("all");
  const searchRef = useRef<HTMLInputElement>(null);
  const openCount = diningHalls.filter((hall) => statusByHall[hall.id]?.state === "open").length;
  const confirmedCount = diningHalls.filter((hall) => statusByHall[hall.id]?.menuConfirmed).length;
  const visibleHalls = diningHalls.filter((hall) => matchesHallSearch(hall, query) &&
    (filter !== "open" || statusByHall[hall.id]?.state === "open") &&
    (filter !== "confirmed" || statusByHall[hall.id]?.menuConfirmed));
  const filters: { id: HallFilter; label: string; count: number }[] = [
    { id: "all", label: "All halls", count: diningHalls.length },
    { id: "open", label: "Within typical hours", count: openCount },
    { id: "confirmed", label: "Menus confirmed", count: confirmedCount }
  ];

  function resetSearch() {
    setQuery("");
    setFilter("all");
    searchRef.current?.focus();
  }

  return <div className="livi-page">
    <Navigation active="halls" />
    <main className="home-content">
      <div className="home-heading">
        <h1>Dining halls</h1>
        <time dateTime={date}>{formatDateLabel(date)}</time>
        <button type="button" aria-label="Search dining halls" aria-expanded={expanded} aria-controls="hall-search"
          onClick={() => {
            setExpanded(!expanded);
            if (expanded) resetSearch();
            else requestAnimationFrame(() => searchRef.current?.focus());
          }}><DiningIcon name="search" /></button>
      </div>
      <div id="hall-search" hidden={!expanded}>
        <input ref={searchRef} type="search" aria-label="Search halls, campuses, or stations" placeholder="Search halls, campuses, stations…" value={query} onChange={event => setQuery(event.target.value)} aria-controls="dining-halls" />
        <div className="home-filterBar"><div className="home-filters" role="group" aria-label="Filter dining halls">
          {filters.map((entry) => <button key={entry.id} type="button" aria-pressed={entry.id === filter} onClick={() => setFilter(entry.id)}>
            {entry.id === "open" ? <span className="livi-liveDot" /> : null}{entry.label}<span className="home-filterCount">{entry.count}</span>
          </button>)}
        </div><p className="home-resultCount" aria-live="polite">{visibleHalls.length} hall{visibleHalls.length === 1 ? "" : "s"}{query || filter !== "all" ? " found" : " to explore"}</p></div>
      </div>
      <section id="dining-halls" aria-label="Dining halls">
        {visibleHalls.length ? <HallSelector halls={visibleHalls} statusByHall={statusByHall} /> :
          <div className="home-empty"><span><DiningIcon name="search" /></span><h2>No halls match your search</h2>
            <p>{filter === "confirmed" && confirmedCount === 0 ? "Menu availability hasn’t been confirmed yet. You can still explore all four station guides." : "Try a hall, campus, or station name, or reset your filters."}</p>
            <button type="button" onClick={resetSearch}>Show all halls<DiningIcon name="arrow" /></button>
          </div>}
      </section>

      <footer>
        <span>{confirmedCount ? `${confirmedCount} menu${confirmedCount === 1 ? "" : "s"} confirmed for today` : "Menu status could not be confirmed"}</span>
        <span>Typical hours may vary. <a href="https://food.rutgers.edu/places-eat" target="_blank" rel="noreferrer">Check Rutgers hours ↗</a></span>
        <Link href="/privacy">Data & privacy</Link>
      </footer>
    </main>
  </div>;
}
