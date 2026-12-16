"use client";

import { plateItemIdentity } from "@/lib/plate";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { PlateDrawer } from "@/components/plate/PlateDrawer";
import { Navigation } from "@/components/layout/AccountLayout";
import { foodLabel } from "@/lib/food-label";
import { DiningIcon } from "@/components/ui/DiningIcon";
import { NutritionDisclaimer } from "@/components/ui/NutritionDisclaimer";
import { MealUnavailable } from "@/components/menu/MealUnavailable";
import { useMealRecovery } from "@/hooks/useMealRecovery";
import { useMealSelection } from "@/hooks/useMealSelection";
import { usePlate } from "@/hooks/usePlate";
import { diningHalls } from "@/lib/dining-halls";
import { groupMapStations, getStationMenuStatus, type StationMap } from "@/lib/station-map";
import { filterMenuStations, matchesMenuFilter, MENU_FILTERS, type MenuFilter } from "@/lib/menu-filters";
import { MEAL_ORDER, MEAL_LABELS } from "@/lib/constants";
import { hasMeaningfulNutrition, hasCompleteNutrition, formatNutrient } from "@/lib/nutrition";
import { formatDateLabel, formatUpdatedTime } from "@/lib/utils";
import type { DailyMenu, MenuItem, MealType, Station } from "@/lib/types";

export function HallStationExplorer({ menu: sourceMenu, requestedDate, map, initialMeal }: { menu: DailyMenu | null; requestedDate: string; map: StationMap; initialMeal?: MealType }) {
  const plate = usePlate();
  const { menu, retry, pending, message } = useMealRecovery(sourceMenu, map.hallId, requestedDate);
  const { selectedMeal, setSelectedMeal } = useMealSelection(menu, initialMeal, { hallId: map.hallId, date: requestedDate });
  const [selectedZone, setSelectedZone] = useState(map.defaultZone);
  const [view, setView] = useState<"map" | "list">("map");
  const [collapsed, setCollapsed] = useState(false);
  const [mapExpanded, setMapExpanded] = useState(false);
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<MenuFilter>("all");
  const [plateOpen, setPlateOpen] = useState(false);
  const [announcement, setAnnouncement] = useState("");
  const panelRef = useRef<HTMLElement>(null);
  const mapRef = useRef<HTMLElement>(null);
  const mapViewportRef = useRef<HTMLDivElement>(null);
  const legendRef = useRef<HTMLDivElement>(null);
  const foodListRef = useRef<HTMLDivElement>(null);
  const searchRef = useRef<HTMLInputElement>(null);
  const hallPickerRef = useRef<HTMLDetailsElement>(null);
  const selectedStatus = menu?.mealStatus?.[selectedMeal];
  const meal = menu?.meals.find((entry) => entry.type === selectedMeal) ?? (selectedStatus?.state === "empty"
    ? { id: `${map.hallId}-${selectedMeal}`, type: selectedMeal, label: MEAL_LABELS[selectedMeal], stations: [] } : undefined);
  const retrievedAt = meal ? selectedStatus ? selectedStatus.retrievedAt : sourceMenu?.lastUpdatedAt : undefined;
  const groups = groupMapStations(meal?.stations ?? [], map.zones);
  const statusByZone = Object.fromEntries(groups.map((group) => [group.id, getStationMenuStatus(meal, group.itemCount)]));
  const displayedGroups = groups.filter((group) => group.id !== "other" || group.itemCount > 0);
  const activeGroup = displayedGroups.find(group => group.id === selectedZone) ?? displayedGroups[0];
  const search = query.trim();
  const sourceStations = search || view === "list" ? meal?.stations ?? [] : activeGroup.stations;
  const visibleStations = filterMenuStations(sourceStations, query, filter);
  const availableFilters = MENU_FILTERS.filter((entry) => entry.id === "all" || entry.id === filter ||
    meal?.stations.some((station) => station.items.some((item) => matchesMenuFilter(item, entry.id))));
  const itemCount = visibleStations.reduce((sum, station) => sum + station.items.length, 0);
  const hasIncomplete = visibleStations.some((station) => station.items.some((item) => item.isCustom || !hasCompleteNutrition(item.nutrition)));
  const panelTitle = search ? "Search results" : view === "list" ? "All stations" : activeGroup.name;
  const hallName = diningHalls.find((hall) => hall.id === map.hallId)?.name ?? map.name;

  useEffect(() => {
    const viewport = mapViewportRef.current;
    const zone = map.zones.find((entry) => entry.id === selectedZone);
    if (!map.minCanvasWidth || !viewport || !zone) return;
    const centerSelected = () => {
      viewport.scrollTo({ left: Math.max(0, viewport.scrollWidth * zone.x / 100 - viewport.clientWidth / 2), behavior: "instant" });
      const legend = legendRef.current;
      const selected = legend?.querySelector<HTMLButtonElement>('[aria-pressed="true"]');
      if (legend && selected && legend.scrollWidth > legend.clientWidth) {
        legend.scrollTo({ left: legend.scrollLeft + selected.getBoundingClientRect().left - legend.getBoundingClientRect().left - 4, behavior: "instant" });
      }
    };
    centerSelected();
    const observer = new ResizeObserver(centerSelected);
    observer.observe(viewport);
    return () => observer.disconnect();
  }, [map, selectedZone, view, mapExpanded]);

  useEffect(() => {
    foodListRef.current?.scrollTo({ top: 0, behavior: "instant" });
  }, [selectedMeal, selectedZone, view, query, filter]);

  useEffect(() => {
    function dismissPicker(event: PointerEvent) {
      if (!hallPickerRef.current?.contains(event.target as Node)) hallPickerRef.current?.removeAttribute("open");
    }
    function onEscape(event: KeyboardEvent) {
      if (event.key === "Escape" && hallPickerRef.current?.open) {
        hallPickerRef.current.removeAttribute("open");
        hallPickerRef.current.querySelector("summary")?.focus();
      }
    }
    document.addEventListener("pointerdown", dismissPicker);
    document.addEventListener("keydown", onEscape);
    return () => { document.removeEventListener("pointerdown", dismissPicker); document.removeEventListener("keydown", onEscape); };
  }, []);

  function focusPanel() {
    requestAnimationFrame(() => {
      panelRef.current?.focus({ preventScroll: true });
      if (window.matchMedia("(max-width: 859px)").matches) {
        panelRef.current?.scrollIntoView({ behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth", block: "start" });
      }
    });
  }

  function selectZone(id: string) {
    setSelectedZone(id);
    if (window.matchMedia("(min-width: 860px)").matches) window.scrollTo({top:0, behavior:"instant"});
    setView("map");
    setQuery("");
    focusPanel();
  }

  function showMap() {
    setCollapsed(false);
    window.scrollTo({top: 0, behavior:"instant"});
    setView("map");
    setQuery("");
    requestAnimationFrame(() => {
      mapRef.current?.focus({ preventScroll: true });
      if (window.matchMedia("(max-width: 859px)").matches) mapRef.current?.scrollIntoView({ behavior: "instant", block: "start" });
    });
  }

  function showList() {
    setView("list");
    window.scrollTo({top: 0, behavior:"instant"});
    setQuery("");
    focusPanel();
  }

  function addItem(item: MenuItem) {
    plate.addItem(item);
    const quantity = plate.plate.items.find((entry) => entry.itemId === plateItemIdentity(item))?.quantity ?? 0;
    setAnnouncement(`${item.name} added to your plate. ${quantity + 1} on your plate.`);
  }

  return (
    <main className="livi-page">
      <h1 className="sr-only">{hallName}</h1>
      <Navigation active="halls" onPlate={() => setPlateOpen(true)}>
        <details ref={hallPickerRef} className="livi-hallPicker">
          <summary><DiningIcon name="pin" /><span><strong>{hallName}</strong></span><DiningIcon name="chevron" /></summary>
          <div className="livi-hallOptions"><p>Choose your dining hall</p>{diningHalls.map((hall) =>
            <Link key={hall.id} href={`/hall/${hall.id}`} aria-current={hall.id === map.hallId ? "page" : undefined}
              onClick={() => hallPickerRef.current?.removeAttribute("open")}><DiningIcon name="pin" /><span>{hall.name}</span>{hall.id === map.hallId ? <span aria-hidden="true">✓</span> : null}</Link>
          )}</div>
        </details>
        <button className="hall-search-shortcut" aria-label="Search menu" disabled={!menu} onClick={() => {
          searchRef.current?.focus();
          searchRef.current?.scrollIntoView({ behavior: "instant", block: "center" });
        }}><DiningIcon name="search" /></button>
      </Navigation>
      <div className="livi-content">
        <header className="livi-header">
          <div className="hall-meta">
            <time className="livi-date">{formatDateLabel(menu?.date ?? requestedDate)}</time>
            <div className="livi-source"><span className={meal && menu?.isLiveData ? "livi-liveDot" : "livi-unknownDot"} />
              <span className={meal && menu?.isLiveData && selectedStatus?.state !== "empty" ? "source-listed" : undefined}>{meal ? menu?.isLiveData ? selectedStatus?.state === "empty" ? "No items returned by Rutgers" : "Listed on Rutgers menu" : "Sample menu" : "Menu status unavailable"}</span>
              {menu?.isLiveData && retrievedAt ? <span className="livi-updated">Retrieved {formatUpdatedTime(retrievedAt)}</span> : null}
            </div>
          </div>
          <div className="livi-controls">
              <div className="livi-meals" role="group" aria-label="Choose a meal">
                {MEAL_ORDER.map(type => <button key={type} type="button" aria-pressed={selectedMeal === type}
                  onClick={() => { setSelectedMeal(type); window.scrollTo({top:0, behavior:"instant"}); setQuery(""); setFilter("all"); }}>{MEAL_LABELS[type]}</button>)}
              </div>
              <div className="livi-viewToggle" role="group" aria-label="Menu view">
                <button type="button" aria-pressed={view === "map"} onClick={showMap}><DiningIcon name="map" />Map</button>
                <button type="button" aria-pressed={view === "list"} onClick={showList}><DiningIcon name="list" />Menu</button>
              </div>
            </div>
        </header>

        <div className={`livi-workspace ${view === "list" ? "livi-listWorkspace" : ""}`}>
          {view === "map" ? <section ref={mapRef} tabIndex={-1} className="livi-mapSection" aria-label={`${map.name} illustrated station guide`}>
            <div className={collapsed ? "livi-mapCard is-collapsed" : "livi-mapCard"}>
              <div ref={mapViewportRef} className={`livi-mapViewport ${mapExpanded ? "livi-expandedMap" : ""}`} tabIndex={map.minCanvasWidth ? 0 : undefined}
                style={{ maxWidth: map.maxCanvasWidth, marginInline: map.maxCanvasWidth ? "auto" : undefined }}
                role={map.minCanvasWidth ? "region" : undefined} aria-label={map.minCanvasWidth ? `${map.name} map; scroll horizontally to explore` : undefined}>
                <div className={`livi-mapCanvas ${map.compactLabels ? "livi-compactPins" : ""} ${map.image.height > map.image.width ? "livi-portraitCanvas" : ""}`}
                  style={{ aspectRatio: `${map.image.width} / ${map.image.height}`, minWidth: map.minCanvasWidth }}>
                  <Image src={map.image.src} alt={map.image.alt} width={map.image.width} height={map.image.height} priority
                    sizes={map.minCanvasWidth ? `(min-width: 1100px) ${map.maxCanvasWidth ?? 800}px, ${map.minCanvasWidth}px` : "(min-width: 860px) 750px, 100vw"} className="livi-artwork" />
                  {map.zones.flatMap((zone) => [{ x: zone.x, y: zone.y, label: "" }, ...(zone.additionalSpots ?? [])].map((spot, index) =>
                    <button key={`${zone.id}-${index}`} type="button" className="livi-mapPin" data-menu-state={statusByZone[zone.id].state}
                      aria-describedby={`${map.hallId}-${zone.id}-status`} data-label-side={zone.labelSide}
                      style={{ left: `${spot.x}%`, top: `${spot.y}%` }} aria-label={`Explore ${zone.name}${spot.label ? `, ${spot.label}` : ""}`}
                      aria-pressed={activeGroup.id === zone.id && !search} aria-controls={`${map.hallId}-food-panel`} onClick={() => selectZone(zone.id)}>
                      <span className="livi-pinNumber">{zone.number}{statusByZone[zone.id].state !== "listed" ? <small className="livi-pinStatus" aria-hidden="true">{statusByZone[zone.id].state === "empty" ? "—" : "?"}</small> : null}</span><span className="livi-pinLabel">{zone.shortName}</span>
                    </button>))}
                  {map.entrance ? <span className="livi-mapEntrance" style={{ left: `${map.entrance.x}%`, top: `${map.entrance.y}%` }}><span aria-hidden="true">↑</span> Entrance</span> : null}
                  {map.entrances?.map((entry, index) => <span key={`entrance-${index}`} className="livi-mapEntrance" style={{ left: `${entry.x}%`, top: `${entry.y}%` }}><span aria-hidden="true">{entry.direction === "right" ? "→" : "↑"}</span> Entrance</span>)}
                  {map.landmarks?.map((landmark) => <span key={landmark.name} className="livi-mapLandmark" style={{ left: `${landmark.x}%`, top: `${landmark.y}%` }}>{landmark.name}</span>)}
                </div>
              </div>
              <div className="livi-mapFootnote"><a href="https://food.rutgers.edu/places-eat/dining-hall-tour" target="_blank" rel="noreferrer">Approximate layout ↗</a>
                <button type="button" className="collapse-map" aria-expanded={!collapsed} onClick={() => setCollapsed(!collapsed)}>{collapsed ? "Show map" : "Hide map"}</button><button type="button" className="livi-expandMap" aria-pressed={mapExpanded} onClick={() => setMapExpanded(!mapExpanded)}><DiningIcon name="target" />{mapExpanded ? "Fit map" : "Expand map"}</button><button type="button" className="livi-centerMap" onClick={() => {
                const viewport = mapViewportRef.current;
                if (viewport) viewport.scrollTo({ left: (viewport.scrollWidth - viewport.clientWidth) / 2, behavior: "instant" });
              }}><DiningIcon name="target" />Center map</button></div>
              {mapExpanded ? <p className="livi-mapScrollHint">Swipe the map to explore · Or choose a station below</p> : null}
            </div>
            <div className="livi-stationsCard">
              <select aria-label="Choose a station" value={activeGroup.id} onChange={event => selectZone(event.target.value)}>
                {displayedGroups.map(group => <option key={group.id} value={group.id}>{group.name} · {statusByZone[group.id].label}</option>)}
              </select>
              <div ref={legendRef} className="livi-legend" aria-label="Choose a serving area">
                {displayedGroups.map((group) => <button key={group.id} type="button" data-menu-state={statusByZone[group.id].state} aria-pressed={activeGroup.id === group.id && !search}
                  aria-controls={`${map.hallId}-food-panel`} onClick={() => selectZone(group.id)}>
                  <span className="livi-legendNumber">{map.zones.find((zone) => zone.id === group.id)?.number ?? "+"}</span>
                  <span className="livi-legendText"><span className="livi-legendName">{group.name}</span><span id={`${map.hallId}-${group.id}-status`} className="livi-stationStatus">{statusByZone[group.id].label}</span></span>
                </button>)}
              </div>
            </div>
            {map.guideNote ? <p className="livi-guideNote">{map.guideNote}</p> : null}
          </section> : null}

          <div className="livi-menuColumn">
            <section id={`${map.hallId}-food-panel`} ref={panelRef} tabIndex={-1} className="livi-foodPanel" aria-labelledby={`${map.hallId}-panel-title`}>
              <div className="livi-panelHeader">
                <div className="livi-panelHeading">
                  <h2 className={!search && filter === "all" ? "station-selected" : undefined} id={`${map.hallId}-panel-title`}><span className="sr-only">{MEAL_LABELS[selectedMeal]} MENU · </span>{panelTitle}</h2>
                  <p aria-live="polite">{meal && `${itemCount} item${itemCount === 1 ? "" : "s"}${search ? " across all stations" : ""}`}</p>
                </div>
                <label className="livi-search"><DiningIcon name="search" /><span className="sr-only">Search all {map.name} menu items</span>
                  <input ref={searchRef} type="search" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search food, stations, ingredients…" disabled={!menu} />
                </label>
                {menu ? <div className="livi-filters" role="group" aria-label="Filter menu items">{availableFilters.map((entry) =>
                  <button key={entry.id} type="button" aria-pressed={filter === entry.id} onClick={() => setFilter(entry.id)}>
                    {entry.id === "vegan" ? <span className="livi-liveDot" /> : null}{entry.label}
                  </button>)}</div> : null}
              </div>
              {activeGroup.id === "other" && !search && view === "map" ? <p className="livi-otherNote">These menu sections don’t have a confirmed spot on our illustration yet.</p> : null}
              {activeGroup.note && !search && view === "map" ? <p className="livi-otherNote">{activeGroup.note}</p> : null}
              <div ref={foodListRef} className="livi-foodList" tabIndex={itemCount ? 0 : undefined} aria-label={itemCount ? "Menu items" : undefined} role={itemCount ? "region" : undefined}>
                {view === "list" && itemCount > 0 && <div className="food-columns" aria-hidden="true">
                  <span>Food</span><span>Serving</span><span>Calories</span><span>Protein</span><span>Carbs</span><span>Fat</span>
                </div>}
                {!meal ? <MealUnavailable meal={selectedMeal} status={selectedStatus} pending={Boolean(pending)} onRetry={() => void retry(selectedMeal)} />
                  : !itemCount ? <div className="livi-empty"><DiningIcon name="search" /><h3>{search || filter !== "all" ? "No matching items" : `No items listed for ${meal.type}`}</h3>
                    <p>{search || filter !== "all" ? "Try another search or clear your filter to see more of the menu." : selectedStatus?.state === "empty" ? `Rutgers returned no items for ${selectedMeal} on this date. This does not establish a closure.` : "This doesn’t mean the station is closed. Try another station or explore the full menu."}</p>
                    <button type="button" onClick={() => { setQuery(""); setFilter("all"); setView("list"); }}>See all menu items →</button></div>
                    : visibleStations.map((station) => <FoodSection key={station.id} station={station} hideTitle={station.name.toLowerCase() === panelTitle.toLowerCase()} onAdd={addItem} quantities={plate.plate.items} />)}
                {hasIncomplete ? <NutritionDisclaimer className="livi-nutritionNote" /> : null}
              </div>
            </section>
          </div>
        </div>
      </div>
      <p role="status" className="sr-only">{announcement}</p>
      <p role="status" className="sr-only">{message}</p>
      <PlateDrawer open={plateOpen} onOpenChange={setPlateOpen} plate={plate.plate} totals={plate.totals} totalItems={plate.totalItems}
        onIncrement={plate.incrementItem} onDecrement={plate.decrementItem} onRemove={plate.removeItem} onClear={plate.clearPlate} />
    </main>
  );
}

function FoodSection({ station, onAdd, quantities, hideTitle }: { station: Station; hideTitle: boolean; onAdd: (item: MenuItem) => void; quantities: { itemId: string; quantity: number }[] }) {
  return <section className="livi-foodSection"><h3 className={hideTitle ? "sr-only" : undefined}>{foodLabel(station.name)}</h3>
    {station.items.map((item) => {
      const quantity = quantities.find((entry) => entry.itemId === plateItemIdentity(item))?.quantity ?? 0;
      const limited = item.isCustom || !hasMeaningfulNutrition(item.nutrition);
      const tags = MENU_FILTERS.filter((entry) => entry.id !== "all" && entry.id !== "high-protein" && matchesMenuFilter(item, entry.id) &&
        !(entry.id === "vegetarian" && matchesMenuFilter(item, "vegan")));
      return <article key={item.id} className="livi-foodRow">
        <details className="livi-foodDetails">
          <summary>
            <div className="livi-foodTitle"><h4>{foodLabel(item.name)}</h4>
              {tags.map(tag => <span key={tag.id} className="livi-foodTag">{tag.label}</span>)}
            </div>
            <span>{item.servingSize ?? "Serving size not provided"}</span>
            {limited ? <span className="food-limited">{item.isCustom ? "Nutrition varies" : "Nutrition incomplete"}</span> :
              <>
                <span>{formatNutrient(item.nutrition.calories, " kcal")}</span>
                <span>{formatNutrient(item.nutrition.protein, "g")} <small>protein</small></span>
                <span className="wide-value">{formatNutrient(item.nutrition.carbs, "g")}<small> carbs</small></span>
                <span className="wide-value">{formatNutrient(item.nutrition.fat, "g")}<small> fat</small></span>
              </>}
          </summary>
          <div className="food-info">
            {!item.isCustom && <dl>{([["calories","Calories"," kcal"],["protein","Protein","g"],["carbs","Carbs","g"],["fat","Fat","g"],["sodium","Sodium"," mg"],["sugar","Sugar","g"]] as const).map(([key,label,unit]) =>
              <div key={key}><dt>{label}</dt><dd>{formatNutrient(item.nutrition[key], unit)}</dd></div>)}</dl>}
            {item.ingredients?.length ? <p><strong>Ingredients:</strong> {item.ingredients.join(", ")}</p> : null}
            {item.allergens?.length ? <p><strong>Rutgers allergen labels:</strong> {item.allergens.join(", ")}</p> : null}
          {item.sourceLabels?.length ? <p><strong>Other Rutgers labels:</strong> {item.sourceLabels.join(", ")}</p> : null}<p>Missing labels do not establish allergy safety. Check with Rutgers dining staff.</p>
          </div>
        </details>
        <button type="button" aria-label={`Add ${item.name}${quantity ? `, ${quantity} already on plate` : ""}`} className={quantity ? "livi-added" : ""} onClick={() => onAdd(item)}>
          {quantity ? <><span className="livi-quantity">{quantity}</span><span aria-hidden="true">+</span></> : "+"}
        </button>
      </article>;
    })}
  </section>;
}
