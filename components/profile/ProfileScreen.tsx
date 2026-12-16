"use client";

import Link from "next/link";
import { useState, type ReactNode } from "react";

import { AccountLayout } from "@/components/layout/AccountLayout";
import { DiningIcon } from "@/components/ui/DiningIcon";
import { usePlate } from "@/hooks/usePlate";
import { useUserPreferences } from "@/hooks/useUserPreferences";

const RU_EXPRESS_ACCOUNT_URL =
  "https://cas.rutgers.edu/login?service=https%3A%2F%2Fservices.jsatech.com%2Flogin.php%3Fcid%3D52";

export function ProfileScreen() {
  const { dietaryPreferences, macroGoals, setDietaryPreference, setMacroGoal, resetMacroGoals, saveStatus, saveMessage, clearLocalPreferences } = useUserPreferences();
  const plate = usePlate();
  const hasAnyGoals = Boolean(macroGoals.protein || macroGoals.carbs || macroGoals.fat);
  const [confirmClear, setConfirmClear] = useState(false);

  return (
    <AccountLayout active="profile">
      <h1>Settings</h1>
      <p role="status" className="profile-saveStatus" data-save-status={saveStatus}><span className="account-dot" />{saveMessage}</p>

      <div className="profile-layout">
        <div className="profile-column">
          <ProfileCard title="Dietary preferences" icon="leaf">
            <div className="profile-toggles">
              <ToggleRow label="Vegetarian" checked={dietaryPreferences.vegetarian} onChange={() => setDietaryPreference("vegetarian", !dietaryPreferences.vegetarian)} />
              <ToggleRow label="Vegan" checked={dietaryPreferences.vegan} onChange={() => setDietaryPreference("vegan", !dietaryPreferences.vegan)} />
              <ToggleRow label="Nut-Free" checked={dietaryPreferences.nutFree} onChange={() => setDietaryPreference("nutFree", !dietaryPreferences.nutFree)} />
            </div>
            <p className="profile-preferenceNote">Preferences don’t filter menus. Missing labels don’t establish allergy safety.</p>
          </ProfileCard>

          <ProfileCard title="Plate goals" icon="target" id="plate-goals" trailing={hasAnyGoals ? <button type="button" onClick={resetMacroGoals} className="profile-resetGoals">Reset goals</button> : null}>
            <p className="account-cardDescription">Optional per plate. Leave blank for no target.</p>
            <div className="profile-goalGrid">
              <GoalInput label="Protein" nutrient="protein" value={macroGoals.protein} onChange={(value) => setMacroGoal("protein", value)} />
              <GoalInput label="Carbs" nutrient="carbs" value={macroGoals.carbs} onChange={(value) => setMacroGoal("carbs", value)} />
              <GoalInput label="Fat" nutrient="fat" value={macroGoals.fat} onChange={(value) => setMacroGoal("fat", value)} />
            </div>
          </ProfileCard>
        </div>
        <section className="settings-links">
          <Link href={RU_EXPRESS_ACCOUNT_URL} target="_blank" rel="noreferrer">Meal swipes & RU Express <DiningIcon name="external" /></Link>
          <p>Opens Rutgers NetID in a new tab. KnightBite can’t read your balance.</p>
          <Link href="/privacy">Data & privacy <DiningIcon name="arrow" /></Link>
          <button type="button" aria-expanded={confirmClear} onClick={() => setConfirmClear(!confirmClear)}>Clear local data <DiningIcon name="trash" /></button>
          {confirmClear && <div>
            <p>Remove preferences and goals from this browser and reset your plate? Hosting and analytics records will remain.</p>
            <button type="button" onClick={() => setConfirmClear(false)}>Cancel</button>
            <button type="button" onClick={() => { clearLocalPreferences(); plate.clearPlate(); setConfirmClear(false); }}>Confirm clear</button>
          </div>}
        </section>
      </div>
    </AccountLayout>
  );
}

function ProfileCard({ title, icon, id, trailing, children }: { title: string; icon: "leaf" | "target" | "card" | "lock"; id?: string; trailing?: ReactNode; children: ReactNode }) {
  return <section className="account-card profile-card" id={id}>
    <div className="account-cardHeading"><span className="account-cardIcon"><DiningIcon name={icon} /></span><h2>{title}</h2>{trailing}</div>
    {children}
  </section>;
}

function GoalInput({ label, nutrient, value, onChange }: { label: string; nutrient: string; value: string; onChange: (value: string) => void }) {
  return <label className={`profile-goalInput nutrient-${nutrient}`}>
    <span className="profile-goalLabel">{label}<span className="plate-nutrientDot" /></span>
    <span className="profile-goalValue">
      <input aria-label={`${label} goal in grams`} maxLength={4} inputMode="numeric" pattern="[0-9]*" value={value} onChange={(event) => onChange(event.target.value)} placeholder="—" />
      <span>g</span>
    </span>
  </label>;
}

function ToggleRow({ label, checked, onChange }: { label: string; checked: boolean; onChange: () => void }) {
  return <button type="button" role="switch" aria-checked={checked} aria-label={label} onClick={onChange} className="profile-toggleRow">
    <span><strong>{label}</strong></span>
    <span className="profile-switch" aria-hidden="true"><span>{checked ? <DiningIcon name="check" /> : null}</span></span>
  </button>;
}
