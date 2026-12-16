"use client";

import Link from "next/link";
import { AccountLayout } from "@/components/layout/AccountLayout";
import { MacroTotals } from "@/components/plate/MacroTotals";
import { PlateItemRow } from "@/components/plate/PlateItemRow";
import { DiningIcon } from "@/components/ui/DiningIcon";
import { NutritionDisclaimer } from "@/components/ui/NutritionDisclaimer";
import { PlateIcon } from "@/components/ui/PlateIcon";
import { usePlate } from "@/hooks/usePlate";
import { useUserPreferences } from "@/hooks/useUserPreferences";
import { hasCompleteNutrition, formatTotal } from "@/lib/nutrition";

export function PlateScreen() {
  const plate = usePlate();
  const { parsedMacroGoals } = useUserPreferences();
  const showDisclaimer = plate.plate.items.some((item) => item.isCustom || !hasCompleteNutrition(item.nutrition));
  return (
    <AccountLayout active="plate">
      <div className="account-pageHeading">
        <h1>My plate</h1>
        {plate.totalItems > 0 && <Link href="/profile#plate-goals">Edit goals</Link>}
      </div>
      {!plate.totalItems ? <section className="plate-empty">
        <PlateIcon /><h2>Your plate is empty</h2>
        <Link href="/" className="account-primaryButton">Browse dining halls <DiningIcon name="arrow" /></Link>
      </section> : <div className="plate-layout">
        <section className="plate-overview" aria-label="Plate totals">
          <h2>{formatTotal(plate.totals, "calories", " kcal")}</h2>
          {plate.totals.coverage.calories.missing > 0 && <p>Calories unknown for {plate.totals.coverage.calories.missing} serving(s)</p>}
          <MacroTotals totals={plate.totals} goals={parsedMacroGoals} />
          {showDisclaimer && <NutritionDisclaimer className="mt-3" />}
        </section>
        <section className="plate-items" aria-label="Plate items">
          {plate.plate.items.map(item => <PlateItemRow key={item.itemId} item={item} onIncrement={plate.incrementItem} onDecrement={plate.decrementItem} onRemove={plate.removeItem} detailed />)}
          <Link href="/">＋ Add more food</Link>
        </section>
        <details className="extra-nutrition">
          <summary>Additional nutrition</summary>
          <dl>
            <div><dt>Sodium</dt><dd>{formatTotal(plate.totals, "sodium", " mg")}</dd></div>
            <div><dt>Total sugars</dt><dd>{formatTotal(plate.totals, "sugar", " g")}</dd></div>
          </dl>
        </details>
        <div className="plate-note">
          <button type="button" onClick={plate.clearPlate}>Clear plate</button>
          <p>Clears on reload. Items keep the nutrition shown when added.</p>
        </div>
      </div>}
    </AccountLayout>
  );
}
